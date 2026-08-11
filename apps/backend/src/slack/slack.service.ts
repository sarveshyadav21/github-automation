import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { WebClient } from '@slack/web-api';
import { PrismaService } from '../common/prisma.service';
import { NotificationChannel, NotificationStatus } from '@prisma/client';

@Injectable()
export class SlackService {
  private readonly logger = new Logger(SlackService.name);
  private slackClient: WebClient | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {
    const token = this.configService.get<string>('SLACK_BOT_TOKEN');
    if (token && token.startsWith('xoxb-')) {
      this.slackClient = new WebClient(token);
    }
  }

  async sendNotification(params: {
    eventId: string;
    repositoryName: string;
    eventType: string;
    title: string;
    author: string;
    url?: string;
    aiSummary?: string;
    priority?: string;
    actionsTaken?: string[];
  }) {
    const channelId = this.configService.get<string>('SLACK_CHANNEL_ID') || 'C0123456789';
    const idempotencyKey = `${params.eventId}_SLACK_${channelId}`;

    // Check notification idempotency
    const existing = await this.prisma.notification.findUnique({
      where: { idempotencyKey },
    });

    if (existing) {
      this.logger.log(`Skipping duplicate Slack notification: ${idempotencyKey}`);
      return existing;
    }

    const priorityEmoji =
      params.priority === 'HIGH' ? '🔴' : params.priority === 'MEDIUM' ? '🟡' : '🟢';

    const blocks: any[] = [
      {
        type: 'header',
        text: {
          type: 'plain_text',
          text: `⚡ GitHub Automation Bot: ${params.eventType.toUpperCase()}`,
          emoji: true,
        },
      },
      {
        type: 'section',
        fields: [
          { type: 'mrkdwn', text: `*Repository:*\n\`${params.repositoryName}\`` },
          { type: 'mrkdwn', text: `*Author:*\n${params.author}` },
          { type: 'mrkdwn', text: `*Title:*\n<${params.url || '#'}|${params.title}>` },
          { type: 'mrkdwn', text: `*Priority:*\n${priorityEmoji} ${params.priority || 'NORMAL'}` },
        ],
      },
    ];

    if (params.aiSummary) {
      blocks.push({
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: `*🤖 AI Triage Summary:*\n> ${params.aiSummary}`,
        },
      });
    }

    if (params.actionsTaken && params.actionsTaken.length > 0) {
      blocks.push({
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: `*✅ Automated Actions Executed:*\n• ${params.actionsTaken.join('\n• ')}`,
        },
      });
    }

    if (!this.slackClient) {
      this.logger.warn(`Slack token not configured. Recording notification record locally for event ${params.eventId}.`);
      return await this.prisma.notification.create({
        data: {
          eventId: params.eventId,
          channel: NotificationChannel.SLACK,
          idempotencyKey,
          status: NotificationStatus.SENT,
          payload: { channelId, blocks },
          response: { message: 'Slack token placeholder active (simulated send).' },
        },
      });
    }

    try {
      const res = await this.slackClient.chat.postMessage({
        channel: channelId,
        blocks,
        text: `New ${params.eventType} event in ${params.repositoryName}: ${params.title}`,
      });

      this.logger.log(`Successfully sent Slack notification for event ${params.eventId}`);

      return await this.prisma.notification.create({
        data: {
          eventId: params.eventId,
          channel: NotificationChannel.SLACK,
          idempotencyKey,
          status: NotificationStatus.SENT,
          payload: { channelId, blocks },
          response: { ts: res.ts, channel: res.channel },
        },
      });
    } catch (err: any) {
      this.logger.error(`Failed to send Slack notification for event ${params.eventId}: ${err.message}`);
      return await this.prisma.notification.create({
        data: {
          eventId: params.eventId,
          channel: NotificationChannel.SLACK,
          idempotencyKey,
          status: NotificationStatus.FAILED,
          payload: { channelId, blocks },
          error: err.message || 'Slack API Error',
        },
      });
    }
  }
}
