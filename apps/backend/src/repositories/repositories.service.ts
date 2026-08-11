import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../common/prisma.service';

@Injectable()
export class RepositoriesService {
  constructor(private readonly prisma: PrismaService) {}

  async getUserRepositories(userId: string) {
    const repos = await this.prisma.repository.findMany({
      where: { userId },
      include: {
        rules: true,
        _count: {
          select: { events: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return repos.map((r) => ({
      ...r,
      githubRepoId: r.githubRepoId.toString(),
    }));
  }

  async connectRepository(
    userId: string,
    data: {
      githubRepoId: number | string;
      owner: string;
      name: string;
      fullName: string;
      isPrivate?: boolean;
      defaultBranch?: string;
      webhookSecret?: string;
      installationId?: number | string;
    },
  ) {
    const repoIdBigInt = BigInt(data.githubRepoId);

    // If installation ID supplied, upsert installation first
    let installationDbId: string | null = null;
    if (data.installationId) {
      const inst = await this.prisma.gitHubInstallation.upsert({
        where: { installationId: BigInt(data.installationId) },
        update: { userId },
        create: {
          installationId: BigInt(data.installationId),
          accountName: data.owner,
          accountType: 'User',
          userId,
        },
      });
      installationDbId = inst.id;
    }

    const repo = await this.prisma.repository.upsert({
      where: { githubRepoId: repoIdBigInt },
      update: {
        owner: data.owner,
        name: data.name,
        fullName: data.fullName,
        isPrivate: data.isPrivate ?? false,
        defaultBranch: data.defaultBranch || 'main',
        webhookSecret: data.webhookSecret || null,
        installationId: installationDbId,
        userId,
      },
      create: {
        githubRepoId: repoIdBigInt,
        owner: data.owner,
        name: data.name,
        fullName: data.fullName,
        isPrivate: data.isPrivate ?? false,
        defaultBranch: data.defaultBranch || 'main',
        webhookSecret: data.webhookSecret || null,
        installationId: installationDbId,
        userId,
      },
    });

    return {
      ...repo,
      githubRepoId: repo.githubRepoId.toString(),
    };
  }

  async disconnectRepository(userId: string, repositoryId: string) {
    const repo = await this.prisma.repository.findUnique({
      where: { id: repositoryId },
    });

    if (!repo) {
      throw new NotFoundException('Repository not found');
    }

    // Explicit BOLA/IDOR authorization check
    if (repo.userId !== userId) {
      throw new ForbiddenException('Not authorized to manage this repository');
    }

    await this.prisma.repository.delete({
      where: { id: repositoryId },
    });

    return { success: true };
  }
}
