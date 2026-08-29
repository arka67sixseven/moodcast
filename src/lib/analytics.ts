import type { AggregatedMood, DayBucket, SceneParams } from "./types";

export interface RawEntry {
  id: string;
  date: Date;
  moodScore: number;
  energy: number;
  tags: string[];
  note: string | null;
  weather: string;
}

export function parseWeather(raw: string): SceneParams {
  try {
    return JSON.parse(raw) as SceneParams;
  } catch {
    // Fallback for legacy/broken rows.
    return { condition: "partly", intensity: 2, label: "Partly Cloudy", description: "", temperature: 14, clouds: 0.6, rain: 0, storm: 0, fog: 0, sun: 0.35, wind: 0, rainbow: false, palette: { skyTop: "#64748b", skyBottom: "#cbd5e1", accent: "#e2e8f0", isDark: false } };
  }
}

const dayKey = (d: Date) => {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

export function toBuckets(entries: RawEntry[]): DayBucket[] {
  return entries
    .map((e) => ({
      id: e.id,
      date: new Date(e.date),
      moodScore: e.moodScore,
      energy: e.energy,
      tags: e.tags,
      note: e.note,
      weather: parseWeather(e.weather),
    }))
    .sort((a, b) => a.date.getTime() - b.date.getTime());
}

/** Compute current streak of consecutive tracked days. */
export function currentStreak(buckets: DayBucket[]): number {
  if (buckets.length === 0) return 0;
  const present = new Set(buckets.map((b) => dayKey(b.date)));
  const cursor = new Date();
  cursor.setUTCHours(0, 0, 0, 0);
  if (!present.has(dayKey(cursor))) {
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  let streak = 0;
  while (present.has(dayKey(cursor))) {
    streak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return streak;
}

export function aggregateMood(entries: RawEntry[]): AggregatedMood {
  const buckets = toBuckets(entries);
  const streak = currentStreak(buckets);
  const total = buckets.length;
  const avgMood = total > 0 ? buckets.reduce((a, b) => a + b.moodScore!, 0) / total : 0;
  const sunny = buckets.filter((b) => b.moodScore! >= 4).length;
  const rainy = buckets.filter((b) => b.moodScore! <= 2).length;
  return {
    historical: buckets,
    streak,
    totalEntries: total,
    sunPercent: total > 0 ? (sunny / total) * 100 : 0,
    rainPercent: total > 0 ? (rainy / total) * 100 : 0,
    avgMood,
  };
}

export interface WeeklyReport {
  total: number;
  avgMood: number;
  sunnyDays: number;
  rainyDays: number;
  topTag: string | null;
  mostCommonCondition: string;
  narrative: string;
}

const DOW_LABELS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function buildWeeklyReport(buckets: DayBucket[]): WeeklyReport {
  const total = buckets.length;
  const avgMood = total > 0 ? buckets.reduce((a, b) => a + b.moodScore!, 0) / total : 0;
  const sunny = buckets.filter((b) => b.weather?.condition === "clear" || b.weather?.condition === "sunny").length;
  const rainy = buckets.filter((b) => b.weather?.condition === "rain" || b.weather?.condition === "storm" || b.weather?.condition === "drizzle").length;

  const tagCounts = new Map<string, number>();
  for (const b of buckets) for (const t of b.tags) tagCounts.set(t, (tagCounts.get(t) ?? 0) + 1);
  const topTag = tagCounts.size > 0 ? [...tagCounts.entries()].sort((a, b) => b[1] - a[1])[0][0] : null;

  const condCounts = new Map<string, number>();
  for (const b of buckets) {
    const c = b.weather?.condition ?? "partly";
    condCounts.set(c, (condCounts.get(c) ?? 0) + 1);
  }
  const mostCommonCondition = condCounts.size > 0 ? [...condCounts.entries()].sort((a, b) => b[1] - a[1])[0][0] : "partly";

  const sunFrac = total > 0 ? sunny / total : 0;
  const firstDay = buckets[0];
  const lastDay = buckets[buckets.length - 1];
  let narrative: string;

  if (total === 0) {
    narrative = "No check-ins this week yet. The observations begin when you do.";
  } else if (sunFrac >= 0.6) {
    narrative = `A bright week — ${sunny} sunny days out of ${total}. The climate trend looks healthy.`;
  } else if (sunFrac <= 0.25) {
    narrative = `A heavy week — ${rainy} rainy days out of ${total}. Be extra kind to yourself.`;
  } else {
    narrative = `Mixed skies — ${sunny} sunny, ${rainy} rainy, the rest in between. A very human week.`;
  }

  if (topTag && total >= 3) narrative += ` "${topTag}" showed up most often.`;
  if (firstDay && lastDay) narrative += ` ${DOW_LABELS[firstDay.date.getUTCDay()]} → ${DOW_LABELS[lastDay.date.getUTCDay()]}.`;

  return { total, avgMood, sunnyDays: sunny, rainyDays: rainy, topTag, mostCommonCondition, narrative };
}