import { composeWeather } from "./weather-mapping";
import type { MoodForecast, SceneParams } from "./types";

export interface HistoricalPoint {
  date: Date;
  moodScore: number;
}

function clampMood(v: number): number {
  return Math.round(Math.min(5, Math.max(1, v)));
}

function linearTrend(points: HistoricalPoint[]): number {
  // Least-squares slope over the most recent window.
  const n = points.length;
  if (n < 2) return 0;
  const xs = Array.from({ length: n }, (_, i) => i - (n - 1) / 2);
  const ys = points.map((p) => p.moodScore);
  const meanY = ys.reduce((a, b) => a + b, 0) / n;
  const denom = xs.reduce((a, x) => a + x * x, 0);
  if (denom === 0) return 0;
  const num = xs.reduce((a, x, i) => a + x * (ys[i] - meanY), 0);
  return num / denom;
}

function weekdayMeans(points: HistoricalPoint[]): number[] {
  const sums = new Array(7).fill(0) as number[];
  const counts = new Array(7).fill(0) as number[];
  for (const p of points) {
    const dow = p.date.getUTCDay();
    sums[dow] += p.moodScore;
    counts[dow] += 1;
  }
  return sums.map((s, i) => (counts[i] > 0 ? s / counts[i] : -1));
}

/**
 * Rule-based 7-day forecast.
 * Combination of: overall average + weekday seasonality + short-term linear trend.
 * No AI, no external calls — deterministic and free.
 */
export function forecastNextDays(historical: HistoricalPoint[]): MoodForecast {
  const sorted = [...historical].sort((a, b) => a.date.getTime() - b.date.getTime());
  const lastWindow = sorted.slice(-28);

  const overallMean = lastWindow.reduce((a, b) => a + b.moodScore, 0) / Math.max(1, lastWindow.length);
  const means = weekdayMeans(lastWindow);
  const trend = linearTrend(lastWindow.slice(-14));

  const total = sorted.length;
  const confidence: MoodForecast["confidence"] =
    total >= 20 ? "high" : total >= 7 ? "medium" : "low";

  const start = new Date(sorted[sorted.length - 1]?.date ?? new Date());
  start.setUTCDate(start.getUTCDate() + 1);
  start.setUTCHours(12, 0, 0, 0);

  const days = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(start);
    date.setUTCDate(start.getUTCDate() + i);
    const dow = date.getUTCDay();
    const seasonality = means[dow] >= 0 ? means[dow] - overallMean : 0;
    const blend = Math.min(1, Math.max(0.2, total / 28));
    const predicted = overallMean + seasonality * blend + trend * (i + 1);
    return {
      date,
      moodScore: clampMood(predicted),
      weather: null as unknown as SceneParams,
    };
  });

  for (const day of days) {
    day.weather = composeWeather({ moodScore: day.moodScore, energy: 3, tags: [] });
  }

  const avgPredicted = days.reduce((a, d) => a + d.moodScore, 0) / days.length;
  const headline = buildHeadline(avgPredicted, trend, days[0].weather.label, confidence);

  return { days, confidence, headline };
}

function buildHeadline(
  avg: number,
  trend: number,
  firstLabel: string,
  confidence: MoodForecast["confidence"],
): string {
  const confText = confidence === "high" ? "Pretty confident" : confidence === "medium" ? "Best guess" : "Too early to say";
  const trendText =
    trend > 0.25
      ? "your skies look like they're clearing."
      : trend < -0.25
        ? "expect a rough patch — be gentle with yourself."
        : "your emotional weather is settling into a rhythm.";

  if (avg >= 4) return `${confText}: the next week mostly reads ${firstLabel}. ${trendText}`;
  if (avg >= 3) return `${confText}: balanced skies ahead, opening with ${firstLabel}. ${trendText}`;
  return `${confText}: the forecast leans grey, starting with ${firstLabel}. ${trendText}`;
}

export function moodToRoughLabel(score: number): string {
  if (score <= 1.5) return "stormy";
  if (score <= 2.5) return "rainy";
  if (score <= 3.5) return "mixed";
  if (score <= 4.5) return "sunny";
  return "clear";
}