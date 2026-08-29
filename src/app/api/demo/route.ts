import { z } from "zod";
import { NextResponse } from "next/server";
import { getOrCreateUser } from "@/server/device";
import { prisma } from "@/server/prisma";
import { seedDemoMoods } from "@/server/demo";

export const runtime = "nodejs";

const schema = z.object({
  deviceId: z.string().min(1).max(120),
});

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed" }, { status: 400 });
  }

  const user = await getOrCreateUser(parsed.data.deviceId);
  const existing = await prisma.moodEntry.count({ where: { userId: user.id } });
  if (existing === 0) {
    await seedDemoMoods(prisma, user.id);
  }

  return NextResponse.json({ ok: true, seeded: existing === 0 });
}