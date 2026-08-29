import type { AggregatedMood, DayBucket, MoodForecast } from "@/lib/types";
import type { WeeklyReport } from "@/lib/analytics";

export interface StatsResponse {
  aggregate: AggregatedMood;
  weekly: WeeklyReport;
  forecast: MoodForecast;
  tags: { tag: string; count: number }[];
  today: DayBucket | null;
}

export interface EntryResponse {
  id: string;
  date: string;
  moodScore: number;
  energy: number;
  tags: string[];
  note: string | null;
  weather: DayBucket["weather"];
}

export async function fetchStats(deviceId: string): Promise<StatsResponse> {
  const res = await fetch(`/api/stats?deviceId=${encodeURIComponent(deviceId)}`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to load stats");
  const json = (await res.json()) as StatsResponse;
  // Dates travel over JSON as ISO strings; hydrate them back into Date objects so
  // components can call Date methods (formatDay, toDateKey, getUTCDay...) directly.
  const toDate = (d: Date | string): Date => new Date(d);
  json.aggregate.historical.forEach((b) => {
    b.date = toDate(b.date);
  });
  if (json.today) json.today.date = toDate(json.today.date);
  json.forecast.days.forEach((d) => {
    d.date = toDate(d.date);
  });
  return json;
}

export async function createEntry(payload: {
  deviceId: string;
  date: string;
  moodScore: number;
  energy: number;
  tags: string[];
  note?: string;
}): Promise<EntryResponse> {
  const res = await fetch("/api/entries", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error(body?.error ?? "Failed to save check-in");
  }
  return res.json();
}