import { NextRequest, NextResponse } from "next/server";
import { getOrCreateUser } from "@/server/device";
import { prisma } from "@/server/prisma";
import { aggregateMood, buildWeeklyReport, toBuckets } from "@/lib/analytics";
import { forecastNextDays } from "@/lib/forecast";
import { toDateKey } from "@/lib/format";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const deviceId = request.nextUrl.searchParams.get("deviceId");
  if (!deviceId) {
    return NextResponse.json({ error: "Missing deviceId" }, { status: 400 });
  }

  const user = await getOrCreateUser(deviceId);

  const entries = await prisma.moodEntry.findMany({
    where: { userId: user.id },
    orderBy: { date: "asc" },
  });

  const buckets = toBuckets(entries);
  const aggregate = aggregateMood(entries);
  const weekly = buildWeeklyReport(buckets.slice(-14));
  const forecast = forecastNextDays(
    entries.map((e) => ({ date: e.date, moodScore: e.moodScore })),
  );

  const tagCounts = new Map<string, number>();
  for (const e of entries) for (const t of e.tags) tagCounts.set(t, (tagCounts.get(t) ?? 0) + 1);
  const tags = [...tagCounts.entries()]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 12);

  const todayKey = toDateKey(new Date());
  const today = buckets.find((b) => toDateKey(b.date) === todayKey) ?? null;

  return NextResponse.json({
    aggregate,
    weekly,
    forecast,
    tags,
    today,
  });
}