import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../common/prisma.service';
import { QueueService } from '../queue/queue.service';

@Injectable()
export class EventsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly queueService: QueueService,
  ) {}

  async getUserEvents(
    userId: string,
    options?: { repositoryId?: string; status?: string; eventType?: string },
  ) {
    const whereClause: any = {
      OR: [
        { repository: { userId } },
        { repositoryId: null }, // Include unlinked/simulator events so signed-in users can audit them!
      ],
    };

    if (options?.repositoryId) {
      whereClause.repositoryId = options.repositoryId;
      delete whereClause.OR;
    }
    if (options?.status) {
      whereClause.status = options.status;
    }
    if (options?.eventType) {
      whereClause.eventType = options.eventType;
    }

    const events = await this.prisma.gitHubEvent.findMany({
      where: whereClause,
      include: {
        repository: {
          select: { id: true, fullName: true, name: true, owner: true },
        },
        job: {
          include: {
            processingAttempts: {
              orderBy: { attemptNumber: 'desc' },
            },
          },
        },
        actions: true,
        notifications: true,
        aiAnalysis: true,
      },
      orderBy: { receivedAt: 'desc' },
      take: 100,
    });

    return events.map((e: any) => ({
      ...e,
      repository: e.repository
        ? {
            ...e.repository,
          }
        : null,
    }));
  }

  async getEventDetail(userId: string, eventId: string) {
    const event = await this.prisma.gitHubEvent.findUnique({
      where: { id: eventId },
      include: {
        repository: true,
        job: {
          include: {
            processingAttempts: {
              orderBy: { attemptNumber: 'desc' },
            },
          },
        },
        actions: true,
        notifications: true,
        aiAnalysis: true,
      },
    });

    if (!event) {
      throw new NotFoundException('Event not found');
    }

    // Tenant authorization check
    if (event.repository && event.repository.userId !== userId) {
      throw new ForbiddenException('Not authorized to view this event');
    }

    return event;
  }

  async retryEvent(userId: string, eventId: string) {
    const event = await this.prisma.gitHubEvent.findUnique({
      where: { id: eventId },
      include: { repository: true, job: true },
    });

    if (!event) {
      throw new NotFoundException('Event not found');
    }

    if (event.repository && event.repository.userId !== userId) {
      throw new ForbiddenException('Not authorized to retry this event');
    }

    // Reset status to QUEUED
    await this.prisma.gitHubEvent.update({
      where: { id: eventId },
      data: { status: 'QUEUED' },
    });

    if (event.job) {
      await this.prisma.processingJob.update({
        where: { id: event.job.id },
        data: { status: 'QUEUED', lastError: null },
      });
    }

    // Enqueue job into BullMQ
    await this.queueService.enqueueEventProcessing(event.id);

    return { success: true, message: 'Event re-queued for processing.' };
  }
}
