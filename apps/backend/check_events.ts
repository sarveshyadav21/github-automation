const { PrismaClient } = require('@prisma/client');

async function main() {
  const prisma = new PrismaClient();
  try {
    const events = await prisma.gitHubEvent.findMany({
      include: { repository: true },
    });
    console.log('--- ALL GITHUB EVENTS IN DB ---');
    console.log(`Total events count: ${events.length}`);
    console.log(JSON.stringify(events, (key, value) => typeof value === 'bigint' ? value.toString() : value, 2));

    const repos = await prisma.repository.findMany();
    console.log('--- ALL REPOSITORIES IN DB ---');
    console.log(`Total repos count: ${repos.length}`);
    console.log(JSON.stringify(repos, (key, value) => typeof value === 'bigint' ? value.toString() : value, 2));

    const users = await prisma.user.findMany();
    console.log('--- ALL USERS IN DB ---');
    console.log(JSON.stringify(users, null, 2));
  } catch (err) {
    console.error('Error querying DB:', err);
  } finally {
    await prisma.$disconnect();
  }
}

main();
