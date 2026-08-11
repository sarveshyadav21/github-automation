import { PrismaClient, EventStatus, JobStatus, AIPriority, AIProviderType, ActionType, ActionStatus, NotificationChannel, NotificationStatus } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding development database...');

  // Upsert test user
  const user = await prisma.user.upsert({
    where: { githubId: BigInt(12345678) },
    update: {},
    create: {
      githubId: BigInt(12345678),
      username: 'octocat-dev',
      email: 'octocat@github.example',
      avatarUrl: 'https://avatars.githubusercontent.com/u/583231?v=4',
    },
  });

  // Upsert test GitHub Installation
  const installation = await prisma.gitHubInstallation.upsert({
    where: { installationId: BigInt(87654321) },
    update: {},
    create: {
      installationId: BigInt(87654321),
      accountName: 'octocat-dev',
      accountType: 'User',
      userId: user.id,
    },
  });

  // Upsert test Repository
  const repository = await prisma.repository.upsert({
    where: { githubRepoId: BigInt(99887766) },
    update: {},
    create: {
      githubRepoId: BigInt(99887766),
      owner: 'octocat-dev',
      name: 'demo-repo',
      fullName: 'octocat-dev/demo-repo',
      isPrivate: false,
      defaultBranch: 'main',
      webhookSecret: 'test-secret-key-12345',
      installationId: installation.id,
      userId: user.id,
    },
  });

  // Create test Rules
  await prisma.rule.createMany({
    data: [
      {
        repositoryId: repository.id,
        name: 'Auto Label Bug Issues',
        description: 'Automatically labels issue as bug when title contains "bug"',
        eventType: 'issues',
        triggerCondition: {
          field: 'title',
          operator: 'contains',
          value: 'bug',
        },
        actions: [
          { type: 'ADD_LABEL', value: 'bug' },
          { type: 'SLACK_NOTIFY' },
          { type: 'AI_TRIAGE' },
        ],
        enabled: true,
      },
      {
        repositoryId: repository.id,
        name: 'PR Triage & Welcome Comment',
        description: 'Posts a comment on pull requests and performs AI triage',
        eventType: 'pull_request',
        triggerCondition: {
          field: 'action',
          operator: 'equals',
          value: 'opened',
        },
        actions: [
          { type: 'POST_COMMENT', template: 'Thank you for opening this PR! Our AI bot is triaging your changes.' },
          { type: 'SLACK_NOTIFY' },
          { type: 'AI_TRIAGE' },
        ],
        enabled: true,
      },
    ],
    skipDuplicates: true,
  });

  console.log('Seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
