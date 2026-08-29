import { z } from "zod";
import { NextResponse } from "next/server";
import { composeWeather } from "@/lib/weather-mapping";
import type { SceneParams } from "@/lib/types";

export const runtime = "nodejs";

const createEntrySchema = z.object({
  deviceId: z.string().min(1).max(120),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "date must be YYYY-MM-DD"),
  moodScore: z.number().int().min(1).max(5),
  energy: z.number().int().min(1).max(5),
  tags: z.array(z.string().trim().min(1).max(40)).max(12).default([]),
  note: z.string().trim().max(2000).optional(),
});

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

function localDateToUTC(dateStr: string): string {
  const m = DATE_RE.exec(dateStr);
  if (!m) throw new Error("bad date");
  const [, y, mo, d] = m;
  return `${y}-${mo}-${d}T00:00:00.000Z`;
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = createEntrySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const { deviceId, date, moodScore, energy, tags, note } = parsed.data;
  const weather: SceneParams = composeWeather({ moodScore, energy, tags });

  const { getOrCreateUser } = await import("@/server/device");
  const user = await getOrCreateUser(deviceId);

  const entry = await prismaCreateUserEntry(user.id, date, {
    moodScore,
    energy,
    tags,
    note,
    weather,
  });

  return NextResponse.json(
    {
      id: entry.id,
      date,
      moodScore: entry.moodScore,
      energy: entry.energy,
      tags: entry.tags,
      note: entry.note,
      weather: JSON.parse(entry.weather),
    },
    { status: 201 },
  );
}

async function prismaCreateUserEntry(
  userId: string,
  date: string,
  data: { moodScore: number; energy: number; tags: string[]; note?: string; weather: SceneParams },
) {
  const { prisma } = await import("@/server/prisma");
  const dateObj = new Date(localDateToUTC(date));

  return prisma.moodEntry.upsert({
    where: { userId_date: { userId, date: dateObj } },
    update: {
      moodScore: data.moodScore,
      energy: data.energy,
      tags: data.tags,
      note: data.note ?? null,
      weather: JSON.stringify(data.weather),
    },
    create: {
      userId,
      date: dateObj,
      moodScore: data.moodScore,
      energy: data.energy,
      tags: data.tags,
      note: data.note ?? null,
      weather: JSON.stringify(data.weather),
    },
  });
}