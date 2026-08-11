import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Queue } from 'bullmq';
import Redis from 'ioredis';

@Injectable()
export class QueueService implements OnModuleInit {
  private readonly logger = new Logger(QueueService.name);
  public eventsQueue: Queue | null = null;
  private redisClient: Redis | null = null;

  constructor(private readonly configService: ConfigService) {}

  onModuleInit() {
    const redisUrl = this.configService.get<string>('REDIS_URL') || 'redis://localhost:6379';

    try {
      this.redisClient = new Redis(redisUrl, {
        maxRetriesPerRequest: null,
        enableReadyCheck: false,
      });

      this.redisClient.on('error', (err) => {
        this.logger.warn(`Redis connection warning: ${err.message}`);
      });

      this.eventsQueue = new Queue('github-events-queue', {
        connection: this.redisClient,
        defaultJobOptions: {
          attempts: 3,
          backoff: {
            type: 'exponential',
            delay: 2000,
          },
          removeOnComplete: 100,
          removeOnFail: 500,
        },
      });

      this.logger.log('BullMQ github-events-queue initialized successfully.');
    } catch (err: any) {
      this.logger.error(`Failed to connect BullMQ Redis queue: ${err.message}`);
    }
  }

  async enqueueEventProcessing(eventId: string) {
    if (this.eventsQueue) {
      try {
        await this.eventsQueue.add('process-event', { eventId }, { jobId: eventId });
        this.logger.log(`Enqueued BullMQ job for event ID ${eventId}`);
        return;
      } catch (err: any) {
        this.logger.error(`BullMQ enqueue failed for event ${eventId}: ${err.message}`);
      }
    }
    this.logger.warn(`BullMQ queue offline. Event ${eventId} saved in DB with status QUEUED for worker polling.`);
  }
}
