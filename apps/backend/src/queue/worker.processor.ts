import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Worker, Job } from 'bullmq';
import Redis from 'ioredis';
import { PrismaService } from '../common/prisma.service';
import { RulesService } from '../rules/rules.service';
import { AiService } from '../ai/ai.service';
import { GitHubActionsService } from '../actions/github-actions.service';
import { SlackService } from '../slack/slack.service';
import { EventStatus, JobStatus, AttemptStatus } from '@prisma/client';

@Injectable()
export class WorkerProcessor implements OnModuleInit {
  private readonly logger = new Logger(WorkerProcessor.name);
  private worker: Worker | null = null;

  constructor(
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
    private readonly rulesService: RulesService,
    private readonly aiService: AiService,
    private readonly githubActionsService: GitHubActionsService,
    private readonly slackService: SlackService,
  ) {}

  onModuleInit() {
    this.startWorker();
  }

  startWorker() {
    const redisUrl = this.configService.get<string>('REDIS_URL') || 'redis://localhost:6379';

    try {
      const redisConnection = new Redis(redisUrl, {
        maxRetriesPerRequest: null,
        enableReadyCheck: false,
      });

      this.worker = new Worker(
        'github-events-queue',
        async (job: Job<{ eventId: string }>) => {
          await this.processEventJob(job.data.eventId);
        },
        {
          connection: redisConnection,
          concurrency: 5,
        },
      );

      this.worker.on('completed', (job) => {
        this.logger.log(`Worker successfully completed job ${job.id}`);
      });

      this.worker.on('failed', (job, err) => {
        this.logger.error(`Worker job ${job?.id} failed: ${err.message}`);
      });

      this.logger.log('BullMQ Worker processor initialized and listening for jobs.');
    } catch (err: any) {
      this.logger.error(`Failed to start BullMQ Worker processor: ${err.message}`);
    }
  }

  async processEventJob(eventId: string) {
    const startTime = Date.now();
    this.logger.log(`[Worker] Starting processing for event ID ${eventId}`);

    // Load GitHub event with Repository and active Rules
    const event = await this.prisma.gitHubEvent.findUnique({
      where: { id: eventId },
      include: {
        repository: {
          include: {
            rules: {
              where: { enabled: true },
            },
            installation: true,
          },
        },
        job: true,
      },
    });

    if (!event) {
      this.logger.warn(`Event ${eventId} not found in database.`);
      return;
    }

    // Create or update ProcessingJob record
    let job = event.job;
    if (!job) {
      job = await this.prisma.processingJob.create({
        data: {
          eventId: event.id,
          status: JobStatus.PROCESSING,
          attempts: 1,
          startedAt: new Date(),
        },
      });
    } else {
      job = await this.prisma.processingJob.update({
        where: { id: job.id },
        data: {
          status: JobStatus.PROCESSING,
          attempts: { increment: 1 },
          startedAt: new Date(),
        },
      });
    }

    // Mark Event status PROCESSING
    await this.prisma.gitHubEvent.update({
      where: { id: event.id },
      data: { status: EventStatus.PROCESSING },
    });

    try {
      const payload: any = event.payload || {};
      const issueOrPr = payload.issue || payload.pull_request;
      const title = issueOrPr?.title || '';
      const body = issueOrPr?.body || '';
      const author = issueOrPr?.user?.login || payload.sender?.login || 'unknown';
      const issueOrPrNumber = issueOrPr?.number;
      const htmlUrl = issueOrPr?.html_url || payload.repository?.html_url;

      const activeRules = event.repository?.rules || [];
      const matchingRules = activeRules.filter((rule: any) => {
        if (rule.eventType !== event.eventType) return false;
        return this.rulesService.evaluateRule(rule, payload);
      });

      this.logger.log(
        `[Worker] Found ${matchingRules.length} matching rules out of ${activeRules.length} active rules for event ${eventId}`,
      );

      if (matchingRules.length === 0) {
        await this.prisma.gitHubEvent.update({
          where: { id: event.id },
          data: { status: EventStatus.SKIPPED, processedAt: new Date() },
        });
        await this.prisma.processingJob.update({
          where: { id: job.id },
          data: { status: JobStatus.COMPLETED, completedAt: new Date() },
        });

        await this.prisma.processingAttempt.create({
          data: {
            jobId: job.id,
            attemptNumber: job.attempts,
            status: AttemptStatus.SUCCESS,
            durationMs: Date.now() - startTime,
          },
        });
        return;
      }

      // Collect all required actions from matching rules
      let shouldRunAi = false;
      const labelsToAdd: string[] = [];
      const commentsToPost: string[] = [];
      let shouldSendSlack = false;

      for (const rule of matchingRules) {
        const actions = (rule.actions as any[]) || [];
        for (const act of actions) {
          if (act.type === 'AI_TRIAGE') shouldRunAi = true;
          if (act.type === 'SLACK_NOTIFY') shouldSendSlack = true;
          if (act.type === 'ADD_LABEL' && act.value) labelsToAdd.push(act.value);
          if (act.type === 'POST_COMMENT' && act.template) commentsToPost.push(act.template);
        }
      }

      // 1. Run AI analysis if requested
      let aiAnalysisRecord: any = null;
      if (shouldRunAi) {
        this.logger.log(`[Worker] Running AI Triage for event ${eventId}`);
        const { provider, result } = await this.aiService.analyze(event.eventType, title, body);

        if (result.suggestedLabel && !labelsToAdd.includes(result.suggestedLabel)) {
          labelsToAdd.push(result.suggestedLabel);
        }

        aiAnalysisRecord = await this.prisma.aIAnalysis.upsert({
          where: { eventId: event.id },
          update: {
            provider,
            summary: result.summary,
            suggestedLabel: result.suggestedLabel || null,
            priority: (result.priority as any) || 'MEDIUM',
            reasoning: result.reasoning || null,
            rawResponse: result as any,
          },
          create: {
            eventId: event.id,
            provider,
            summary: result.summary,
            suggestedLabel: result.suggestedLabel || null,
            priority: (result.priority as any) || 'MEDIUM',
            reasoning: result.reasoning || null,
            rawResponse: result as any,
          },
        });
      }

      // 2. Execute GitHub write actions (Add Labels / Post Comments)
      const installationId = event.repository?.installation?.installationId || null;
      const owner = event.repository?.owner || payload.repository?.owner?.login || '';
      const repoName = event.repository?.name || payload.repository?.name || '';
      const executedActionSummaries: string[] = [];

      if (issueOrPrNumber && owner && repoName) {
        for (const label of Array.from(new Set(labelsToAdd))) {
          await this.githubActionsService.addLabel(
            installationId,
            owner,
            repoName,
            issueOrPrNumber,
            label,
            event.id,
            job.id,
          );
          executedActionSummaries.push(`Added GitHub label: "${label}"`);
        }

        for (const commentTemplate of commentsToPost) {
          const bodyText = commentTemplate
            .replace('{{summary}}', aiAnalysisRecord?.summary || '')
            .replace('{{priority}}', aiAnalysisRecord?.priority || '');
          await this.githubActionsService.postComment(
            installationId,
            owner,
            repoName,
            issueOrPrNumber,
            bodyText,
            event.id,
            job.id,
          );
          executedActionSummaries.push(`Posted GitHub comment`);
        }
      }

      // 3. Send Slack Notification if requested
      if (shouldSendSlack) {
        await this.slackService.sendNotification({
          eventId: event.id,
          repositoryName: event.repository?.fullName || `${owner}/${repoName}`,
          eventType: event.eventType,
          title,
          author,
          url: htmlUrl,
          aiSummary: aiAnalysisRecord?.summary,
          priority: aiAnalysisRecord?.priority,
          actionsTaken: executedActionSummaries,
        });
      }

      // Update statuses to COMPLETED
      const durationMs = Date.now() - startTime;
      await this.prisma.gitHubEvent.update({
        where: { id: event.id },
        data: { status: EventStatus.COMPLETED, processedAt: new Date() },
      });

      await this.prisma.processingJob.update({
        where: { id: job.id },
        data: { status: JobStatus.COMPLETED, completedAt: new Date(), lastError: null },
      });

      await this.prisma.processingAttempt.create({
        data: {
          jobId: job.id,
          attemptNumber: job.attempts,
          status: AttemptStatus.SUCCESS,
          durationMs,
        },
      });

      this.logger.log(`[Worker] Successfully completed event processing for ${eventId} in ${durationMs}ms`);
    } catch (err: any) {
      const durationMs = Date.now() - startTime;
      this.logger.error(`[Worker] Error processing event ${eventId}: ${err.message}`, err.stack);

      await this.prisma.gitHubEvent.update({
        where: { id: event.id },
        data: { status: EventStatus.FAILED },
      });

      await this.prisma.processingJob.update({
        where: { id: job.id },
        data: {
          status: job.attempts >= job.maxAttempts ? JobStatus.FAILED : JobStatus.RETRYING,
          lastError: err.message,
        },
      });

      await this.prisma.processingAttempt.create({
        data: {
          jobId: job.id,
          attemptNumber: job.attempts,
          status: AttemptStatus.FAILED,
          error: err.message,
          durationMs,
        },
      });

      throw err; // Re-throw so BullMQ initiates backoff retry
    }
  }
}
