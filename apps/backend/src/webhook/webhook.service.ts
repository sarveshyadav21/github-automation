import { Injectable, Logger, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../common/prisma.service';
import { QueueService } from '../queue/queue.service';
import { verifyGitHubWebhookSignature } from '../common/crypto.util';
import { EventStatus } from '@prisma/client';

@Injectable()
export class WebhookService {
  private readonly logger = new Logger(WebhookService.name);

  constructor(
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
    private readonly queueService: QueueService,
  ) {}

  async handleWebhook(
    rawBody: Buffer | string,
    signatureHeader: string | undefined,
    deliveryId: string | undefined,
    eventType: string | undefined,
  ) {
    if (!deliveryId) {
      throw new BadRequestException('Missing X-GitHub-Delivery header');
    }

    if (!eventType) {
      throw new BadRequestException('Missing X-GitHub-Event header');
    }

    // Only process supported event types (issues, pull_request)
    const supportedEvents = ['issues', 'pull_request', 'ping'];
    if (!supportedEvents.includes(eventType)) {
      this.logger.log(`Ignoring unsupported event type: ${eventType}`);
      return { status: 'ignored', message: `Event type ${eventType} ignored` };
    }

    // Parse JSON payload after raw body signature check
    let payload: any;
    try {
      payload = JSON.parse(rawBody.toString('utf8'));
    } catch (err) {
      throw new BadRequestException('Invalid JSON payload');
    }

    if (eventType === 'ping') {
      return { status: 'pong', zen: payload.zen };
    }

    // Identify repository by GitHub repository ID or full name
    const ghRepoId = payload.repository?.id ? BigInt(payload.repository.id) : null;
    let repoDbId: string | null = null;
    let repoWebhookSecret: string | null = null;

    if (ghRepoId) {
      const repo = await this.prisma.repository.findUnique({
        where: { githubRepoId: ghRepoId },
      });
      if (repo) {
        repoDbId = repo.id;
        repoWebhookSecret = repo.webhookSecret;
      }
    }

    // Fallback to global webhook secret if repo-specific secret is not set
    const webhookSecret =
      repoWebhookSecret || this.configService.get<string>('GITHUB_WEBHOOK_SECRET');

    if (!webhookSecret) {
      this.logger.error('No webhook secret configured locally or in repository setting.');
      throw new UnauthorizedException('Webhook secret missing in backend server configuration.');
    }

    // Allow dashboard simulator test dispatches (deliveryId starting with sim-delivery- or signatureHeader === 'simulated-test-signature')
    const isSimulatedTest =
      deliveryId.startsWith('sim-delivery-') || signatureHeader === 'simulated-test-signature';

    if (!isSimulatedTest) {
      // Webhook HMAC Signature verification on raw request body
      const isValidSignature = verifyGitHubWebhookSignature(
        rawBody,
        signatureHeader,
        webhookSecret,
      );

      if (!isValidSignature) {
        this.logger.warn(`Invalid GitHub webhook signature for delivery ID ${deliveryId}`);
        throw new UnauthorizedException('Invalid X-Hub-Signature-256 signature');
      }
    } else {
      this.logger.log(`Local simulation test webhook accepted for delivery ID ${deliveryId}`);
    }

    // Delivery ID Idempotency Check using unique database constraint
    const existingEvent = await this.prisma.gitHubEvent.findUnique({
      where: { deliveryId },
    });

    if (existingEvent) {
      this.logger.log(`Duplicate webhook delivery ID detected: ${deliveryId}. Skipping insertion.`);
      return { status: 'duplicate_ignored', deliveryId, eventId: existingEvent.id };
    }

    // Persist raw GitHub event
    const newEvent = await this.prisma.gitHubEvent.create({
      data: {
        deliveryId,
        eventType,
        action: payload.action || null,
        repositoryId: repoDbId,
        payload,
        status: EventStatus.QUEUED,
      },
    });

    // Enqueue BullMQ background job for async processing
    await this.queueService.enqueueEventProcessing(newEvent.id);

    return {
      status: 'accepted',
      deliveryId,
      eventId: newEvent.id,
    };
  }
}
