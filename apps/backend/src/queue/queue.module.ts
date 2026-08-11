import { Module } from '@nestjs/common';
import { QueueService } from './queue.service';
import { WorkerProcessor } from './worker.processor';
import { PrismaService } from '../common/prisma.service';
import { RulesModule } from '../rules/rules.module';
import { AiModule } from '../ai/ai.module';
import { ActionsModule } from '../actions/actions.module';
import { SlackModule } from '../slack/slack.module';

@Module({
  imports: [RulesModule, AiModule, ActionsModule, SlackModule],
  providers: [QueueService, WorkerProcessor, PrismaService],
  exports: [QueueService, WorkerProcessor],
})
export class QueueModule {}
