import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function check() {
  const msgs = await prisma.buddyMessage.findMany({
    where: { content: { contains: "Since you're just sending a quick 'noted'" } }
  });
  console.log("Found:", msgs.length);
  msgs.forEach(m => {
    console.log(`\n--- ID: ${m.id} ---`);
    console.log(`RawJson: ${m.rawJson}`);
  });
}
check().finally(() => prisma.$disconnect());
