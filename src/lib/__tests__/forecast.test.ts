import { describe, expect, it } from "vitest";
import { forecastNextDays, moodToRoughLabel } from "../forecast";

const day = (offsetFromToday: number, hour = 12): Date => {
  const d = new Date();
  d.setUTCHours(hour, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() + offsetFromToday);
  return d;
};

const shift = (d: Date, days: number) => {
  const n = new Date(d);
  n.setUTCDate(n.getUTCDate() + days);
  return n;
};

describe("forecastNextDays", () => {
  it("returns 7 days with low confidence when there is no history", () => {
    const f = forecastNextDays([]);
    expect(f.days).toHaveLength(7);
    expect(f.confidence).toBe("low");
    for (const d of f.days) {
      expect(d.moodScore).toBeGreaterThanOrEqual(1);
      expect(d.moodScore).toBeLessThanOrEqual(5);
      expect(d.weather.label.length).toBeGreaterThan(0);
    }
  });

  it("stays level against flat history", () => {
    const history = Array.from({ length: 28 }, (_, i) => ({ date: day(i - 28), moodScore: 4 }));
    const f = forecastNextDays(history);
    expect(f.confidence).toBe("high");
    for (const d of f.days) {
      expect(d.moodScore).toBeGreaterThanOrEqual(3);
      expect(d.moodScore).toBeLessThanOrEqual(5);
    }
  });

  it("predicts an upward trend higher than today", () => {
    const history = Array.from({ length: 14 }, (_, i) => ({
      date: day(i - 14),
      moodScore: Math.min(5, 1 + Math.floor((i / 13) * 4)),
    }));
    const f = forecastNextDays(history);
    expect(f.days[6].moodScore).toBeGreaterThanOrEqual(f.days[0].moodScore);
  });

  it("clamps extreme predictions into 1..5", () => {
    const history = Array.from({ length: 21 }, (_, i) => ({
      date: day(i - 21),
      moodScore: i < 18 ? 1 : 5, // sharp recent rise
    }));
    const f = forecastNextDays(history);
    for (const d of f.days) {
      expect(d.moodScore).toBeGreaterThanOrEqual(1);
      expect(d.moodScore).toBeLessThanOrEqual(5);
      expect(d.weather.condition.length).toBeGreaterThan(0);
    }
  });

  it("bends forecasts toward weekday seasonality", () => {
    // All historical entries are calm Mondays and stormy Wednesdays.
    const start = day(-280);
    start.setUTCDate(start.getUTCDate() - start.getUTCDay()); // align back to Sunday of that week
    const history: { date: Date; moodScore: number }[] = [];
    for (let w = 0; w < 40; w++) {
      const monday = shift(start, w * 7 + 1);
      const wednesday = shift(start, w * 7 + 3);
      history.push({ date: monday, moodScore: 5 });
      history.push({ date: wednesday, moodScore: 1 });
    }
    const f = forecastNextDays(history);
    const nextMonday = f.days.find((d) => d.date.getUTCDay() === 1);
    const nextWednesday = f.days.find((d) => d.date.getUTCDay() === 3);
    if (nextMonday && nextWednesday) {
      expect(nextMonday.moodScore).toBeGreaterThan(nextWednesday.moodScore);
    }
  });
});

describe("moodToRoughLabel", () => {
  it("labels edges correctly", () => {
    expect(moodToRoughLabel(1)).toBe("stormy");
    expect(moodToRoughLabel(5)).toBe("clear");
  });
});