import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { seedDemoMoods } from "../src/server/demo";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

async function main() {
  let user = await prisma.anonymousUser.findUnique({ where: { deviceId: "demo" } });
  if (!user) {
    user = await prisma.anonymousUser.create({
      data: { deviceId: "demo", alias: "Demo" },
    });
  }

  await prisma.moodEntry.deleteMany({ where: { userId: user.id } });
  await seedDemoMoods(prisma, user.id);

  console.log(`Seeded 60 days of demo climate for device "demo".`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());