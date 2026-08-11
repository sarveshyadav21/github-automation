import { Module } from '@nestjs/common';
import { GitHubActionsService } from './github-actions.service';
import { GitHubModule } from '../github/github.module';
import { PrismaService } from '../common/prisma.service';

@Module({
  imports: [GitHubModule],
  providers: [GitHubActionsService, PrismaService],
  exports: [GitHubActionsService],
})
export class ActionsModule {}
