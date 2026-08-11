import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './auth/auth.module';
import { GitHubModule } from './github/github.module';
import { RepositoriesModule } from './repositories/repositories.module';
import { RulesModule } from './rules/rules.module';
import { EventsModule } from './events/events.module';
import { WebhookModule } from './webhook/webhook.module';
import { QueueModule } from './queue/queue.module';
import { AiModule } from './ai/ai.module';
import { ActionsModule } from './actions/actions.module';
import { SlackModule } from './slack/slack.module';
import { PrismaService } from './common/prisma.service';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env'],
    }),
    AuthModule,
    GitHubModule,
    RepositoriesModule,
    RulesModule,
    EventsModule,
    WebhookModule,
    QueueModule,
    AiModule,
    ActionsModule,
    SlackModule,
  ],
  providers: [PrismaService],
})
export class AppModule {}
