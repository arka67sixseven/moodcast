import { describe, expect, it } from "vitest";
import { aggregateMood, buildWeeklyReport, currentStreak, parseWeather, toBuckets } from "../analytics";
import { composeWeather } from "../weather-mapping";
import type { RawEntry } from "../analytics";

function entry(date: Date, mood: number, opts: Partial<RawEntry> = {}): RawEntry {
  const weather = JSON.stringify(composeWeather({ moodScore: mood, energy: 3 }));
  return {
    id: opts.id ?? `e-${date.toISOString()}`,
    date,
    moodScore: mood,
    energy: opts.energy ?? 3,
    tags: opts.tags ?? [],
    note: opts.note ?? null,
    weather: opts.weather ?? weather,
  };
}

function todayMidnight(): Date {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  return d;
}

const shift = (d: Date, days: number) => {
  const n = new Date(d);
  n.setUTCDate(n.getUTCDate() + days);
  return n;
};

describe("parseWeather", () => {
  it("parses valid JSON", () => {
    const raw = JSON.stringify(composeWeather({ moodScore: 5, energy: 4 }));
    expect(parseWeather(raw).condition).toBe("clear");
  });

  it("falls back safely on garbage", () => {
    expect(parseWeather("{broken").condition).toBe("partly");
  });
});

describe("currentStreak", () => {
  it("counts consecutive days ending today", () => {
    const t = todayMidnight();
    const buckets = toBuckets([entry(t, 3), entry(shift(t, -1), 4), entry(shift(t, -2), 2)]);
    expect(currentStreak(buckets)).toBe(3);
  });

  it("starts from yesterday if today is unchecked", () => {
    const t = todayMidnight();
    const buckets = toBuckets([entry(shift(t, -1), 3), entry(shift(t, -2), 4), entry(shift(t, -4), 5)]);
    expect(currentStreak(buckets)).toBe(2);
  });

  it("returns 0 with no data", () => {
    expect(currentStreak([])).toBe(0);
  });
});

describe("aggregateMood", () => {
  it("computes percentages and averages", () => {
    const t = todayMidnight();
    const entries = [
      entry(t, 5),
      entry(shift(t, -1), 4),
      entry(shift(t, -2), 3),
      entry(shift(t, -3), 1),
      entry(shift(t, -4), 2),
    ];
    const agg = aggregateMood(entries);
    expect(agg.totalEntries).toBe(5);
    expect(agg.sunPercent).toBe(40); // 2 sunny of 5
    expect(agg.rainPercent).toBe(40); // 2 rainy of 5
    expect(agg.avgMood).toBe(3);
  });
});

describe("buildWeeklyReport", () => {
  it("produces a narrative with available data", () => {
    const t = todayMidnight();
    const buckets = toBuckets([
      entry(t, 5, { tags: ["happy", "grateful"] }),
      entry(shift(t, -1), 4, { tags: ["happy"] }),
      entry(shift(t, -2), 4),
      entry(shift(t, -3), 2),
    ]);
    const report = buildWeeklyReport(buckets);
    expect(report.sunnyDays).toBe(3);
    expect(report.topTag).toBe("happy");
    expect(report.narrative.length).toBeGreaterThan(0);
  });

  it("handles an empty week", () => {
    const report = buildWeeklyReport([]);
    expect(report.total).toBe(0);
    expect(report.narrative).toContain("No check-ins");
  });
});