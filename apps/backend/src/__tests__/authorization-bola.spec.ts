import { RepositoriesService } from '../repositories/repositories.service';
import { RulesService } from '../rules/rules.service';
import { EventsService } from '../events/events.service';
import { ForbiddenException, NotFoundException } from '@nestjs/common';

describe('Authorization & BOLA/IDOR Resource Protection Tests', () => {
  const userA_Id = 'user-a-1111';
  const userB_Id = 'user-b-2222';

  const mockPrismaUserA_Repo = {
    id: 'repo-1',
    githubRepoId: BigInt(100),
    owner: 'userA',
    name: 'repoA',
    userId: userA_Id,
  };

  const mockPrismaUserB_Rule = {
    id: 'rule-2',
    name: 'Rule B',
    repository: {
      userId: userB_Id,
    },
  };

  it('should deny User A when attempting to disconnect User B repository (ForbiddenException)', async () => {
    const mockPrisma: any = {
      repository: {
        findUnique: jest.fn().mockResolvedValue(mockPrismaUserA_Repo),
      },
    };

    const reposService = new RepositoriesService(mockPrisma);

    // User B tries to disconnect User A's repo -> DENIED
    await expect(reposService.disconnectRepository(userB_Id, 'repo-1')).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('should deny User A when attempting to update User B rule (ForbiddenException)', async () => {
    const mockPrisma: any = {
      rule: {
        findUnique: jest.fn().mockResolvedValue(mockPrismaUserB_Rule),
      },
    };

    const rulesService = new RulesService(mockPrisma);

    // User A tries to update User B's rule -> DENIED
    await expect(
      rulesService.updateRule(userA_Id, 'rule-2', { name: 'Hacked Rule' }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('should deny User A when attempting to view User B event detail (ForbiddenException)', async () => {
    const mockPrisma: any = {
      gitHubEvent: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'evt-99',
          repository: {
            userId: userB_Id,
          },
        }),
      },
    };

    const eventsService = new EventsService(mockPrisma, null as any);

    // User A tries to view User B's event detail -> DENIED
    await expect(eventsService.getEventDetail(userA_Id, 'evt-99')).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('should deny User A when attempting to trigger manual retry on User B event (ForbiddenException)', async () => {
    const mockPrisma: any = {
      gitHubEvent: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'evt-99',
          repository: {
            userId: userB_Id,
          },
        }),
      },
    };

    const eventsService = new EventsService(mockPrisma, null as any);

    // User A tries to manually retry User B's event -> DENIED
    await expect(eventsService.retryEvent(userA_Id, 'evt-99')).rejects.toThrow(
      ForbiddenException,
    );
  });
});
