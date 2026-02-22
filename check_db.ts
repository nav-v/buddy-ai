import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function check() {
  const msgs = await prisma.buddyMessage.findMany({
    where: { role: 'assistant' },
    orderBy: { createdAt: 'desc' },
    take: 5
  });
  console.log("Recent Buddy Messages:");
  msgs.forEach(m => {
    console.log(`\n--- ID: ${m.id} ---`);
    console.log(`Content: ${m.content}`);
    console.log(`RawJson: ${m.rawJson}`);
  });
}
check().finally(() => prisma.$disconnect());
