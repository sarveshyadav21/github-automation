import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../common/prisma.service';
import { GitHubAppService } from '../github/github-app.service';
import { ActionType, ActionStatus } from '@prisma/client';
import * as crypto from 'crypto';

@Injectable()
export class GitHubActionsService {
  private readonly logger = new Logger(GitHubActionsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly githubAppService: GitHubAppService,
  ) {}

  async addLabel(
    installationId: bigint | number | null,
    owner: string,
    repo: string,
    issueOrPrNumber: number,
    labelName: string,
    eventId: string,
    jobId?: string,
  ) {
    const idempotencyKey = `${eventId}_ADD_LABEL_${labelName}`;

    // Check action idempotency
    const existing = await this.prisma.action.findUnique({
      where: { idempotencyKey },
    });

    if (existing) {
      this.logger.log(`Skipping duplicate GitHub label action: ${idempotencyKey}`);
      return existing;
    }

    if (!installationId) {
      this.logger.warn(`No GitHub installation ID provided for repo ${owner}/${repo}. Recording mock action.`);
      return this.prisma.action.create({
        data: {
          eventId,
          jobId,
          actionType: ActionType.ADD_LABEL,
          idempotencyKey,
          status: ActionStatus.SKIPPED,
          payload: { owner, repo, issueOrPrNumber, labelName },
          error: 'No GitHub App installation ID available.',
        },
      });
    }

    try {
      const octokit = await this.githubAppService.getInstallationOctokit(installationId);
      await octokit.rest.issues.addLabels({
        owner,
        repo,
        issue_number: issueOrPrNumber,
        labels: [labelName],
      });

      this.logger.log(`Successfully added label "${labelName}" to ${owner}/${repo}#${issueOrPrNumber}`);

      return await this.prisma.action.create({
        data: {
          eventId,
          jobId,
          actionType: ActionType.ADD_LABEL,
          idempotencyKey,
          status: ActionStatus.SUCCESS,
          payload: { owner, repo, issueOrPrNumber, labelName },
          result: { success: true },
        },
      });
    } catch (err: any) {
      this.logger.error(`Failed to add label "${labelName}" to ${owner}/${repo}#${issueOrPrNumber}: ${err.message}`);
      return await this.prisma.action.create({
        data: {
          eventId,
          jobId,
          actionType: ActionType.ADD_LABEL,
          idempotencyKey,
          status: ActionStatus.FAILED,
          payload: { owner, repo, issueOrPrNumber, labelName },
          error: err.message || 'GitHub API error',
        },
      });
    }
  }

  async postComment(
    installationId: bigint | number | null,
    owner: string,
    repo: string,
    issueOrPrNumber: number,
    commentBody: string,
    eventId: string,
    jobId?: string,
  ) {
    const hash = crypto.createHash('md5').update(commentBody).digest('hex').substring(0, 8);
    const idempotencyKey = `${eventId}_POST_COMMENT_${hash}`;

    const existing = await this.prisma.action.findUnique({
      where: { idempotencyKey },
    });

    if (existing) {
      this.logger.log(`Skipping duplicate GitHub comment action: ${idempotencyKey}`);
      return existing;
    }

    if (!installationId) {
      this.logger.warn(`No GitHub installation ID provided for repo ${owner}/${repo}. Recording mock action.`);
      return this.prisma.action.create({
        data: {
          eventId,
          jobId,
          actionType: ActionType.POST_COMMENT,
          idempotencyKey,
          status: ActionStatus.SKIPPED,
          payload: { owner, repo, issueOrPrNumber, commentBody },
          error: 'No GitHub App installation ID available.',
        },
      });
    }

    try {
      const octokit = await this.githubAppService.getInstallationOctokit(installationId);
      const res = await octokit.rest.issues.createComment({
        owner,
        repo,
        issue_number: issueOrPrNumber,
        body: commentBody,
      });

      this.logger.log(`Successfully posted comment to ${owner}/${repo}#${issueOrPrNumber}`);

      return await this.prisma.action.create({
        data: {
          eventId,
          jobId,
          actionType: ActionType.POST_COMMENT,
          idempotencyKey,
          status: ActionStatus.SUCCESS,
          payload: { owner, repo, issueOrPrNumber, commentBody },
          result: { commentId: res.data.id, htmlUrl: res.data.html_url },
        },
      });
    } catch (err: any) {
      this.logger.error(`Failed to post comment to ${owner}/${repo}#${issueOrPrNumber}: ${err.message}`);
      return await this.prisma.action.create({
        data: {
          eventId,
          jobId,
          actionType: ActionType.POST_COMMENT,
          idempotencyKey,
          status: ActionStatus.FAILED,
          payload: { owner, repo, issueOrPrNumber, commentBody },
          error: err.message || 'GitHub API error',
        },
      });
    }
  }
}
