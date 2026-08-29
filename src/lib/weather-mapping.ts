import { z } from "zod";
import type { MoodInput, SceneParams, WeatherPalette } from "./types";

const moodInputSchema = z.object({
  moodScore: z.number().int().min(1).max(5),
  energy: z.number().int().min(1).max(5),
  tags: z.array(z.string()).max(12).optional().default([]),
});

const PALETTES: Record<string, WeatherPalette> = {
  clear: { skyTop: "#60a5fa", skyBottom: "#bae6fd", accent: "#fde047", isDark: false },
  sunny: { skyTop: "#3b82f6", skyBottom: "#7dd3fc", accent: "#fef08a", isDark: false },
  partly: { skyTop: "#64748b", skyBottom: "#cbd5e1", accent: "#e2e8f0", isDark: false },
  drizzle: { skyTop: "#6b7280", skyBottom: "#d1d5db", accent: "#9ca3af", isDark: true },
  rain: { skyTop: "#4b5563", skyBottom: "#9ca3af", accent: "#cbd5e1", isDark: true },
  storm: { skyTop: "#1f2937", skyBottom: "#4b5563", accent: "#fbbf24", isDark: true },
  fog: { skyTop: "#9ca3af", skyBottom: "#e5e7eb", accent: "#f9fafb", isDark: true },
  wind: { skyTop: "#7da2b8", skyBottom: "#c7dbe8", accent: "#d9e6ee", isDark: false },
  snow: { skyTop: "#9fb6c9", skyBottom: "#e6eef5", accent: "#ffffff", isDark: false },
};

export const moodLabels: Record<number, string> = {
  1: "Drained",
  2: "Low",
  3: "Ok",
  4: "Good",
  5: "Great",
};

const MOOD_VIBE: Record<number, { phrase: string; description: string }> = {
  1: {
    phrase: "Severe Storm",
    description: "Everything feels heavy today. A storm is rolling through.",
  },
  2: {
    phrase: "Steady Rain",
    description: "A grey, drizzly afternoon. Tough day at the joints.",
  },
  3: {
    phrase: "Partly Cloudy",
    description: "A mixed sky — some sun, some clouds. Perfectly human.",
  },
  4: {
    phrase: "Sunny Intervals",
    description: "Bright patches breaking through. Momentum on your side.",
  },
  5: {
    phrase: "Clear Skies",
    description: "Wide open blue. The kind of day that hums.",
  },
};

interface Modifier {
  phrase?: string;
  description?: string;
  clouds?: number;
  rain?: number;
  storm?: number;
  fog?: number;
  sun?: number;
  wind?: number;
  rainbow?: boolean;
  temperature?: number;
}

export const baseSceneByMood = (
  mood: number,
): Omit<SceneParams, "description" | "label" | "temperature" | "palette"> => {
  switch (mood) {
    case 1:
      return { condition: "storm", intensity: 3, clouds: 1, rain: 0.9, storm: 0.85, fog: 0.1, sun: 0, wind: 0.6, rainbow: false };
    case 2:
      return { condition: "rain", intensity: 2, clouds: 0.9, rain: 0.75, storm: 0.25, fog: 0.2, sun: 0, wind: 0.3, rainbow: false };
    case 3:
      return { condition: "partly", intensity: 2, clouds: 0.6, rain: 0.15, storm: 0, fog: 0.1, sun: 0.35, wind: 0.15, rainbow: false };
    case 4:
      return { condition: "sunny", intensity: 2, clouds: 0.35, rain: 0, storm: 0, fog: 0, sun: 0.75, wind: 0.1, rainbow: false };
    case 5:
      return { condition: "clear", intensity: 1, clouds: 0.15, rain: 0, storm: 0, fog: 0, sun: 1, wind: 0, rainbow: false };
    default:
      return { condition: "partly", intensity: 2, clouds: 0.6, rain: 0.15, storm: 0, fog: 0.1, sun: 0.35, wind: 0.15, rainbow: false };
  }
};

const TAG_MODS: Record<string, Modifier> = {
  anxious: { clouds: 0.15, rain: 0.1, storm: 0.2, wind: 0.2, temperature: -2, description: "Tension crackling in the air." },
  stressed: { clouds: 0.15, rain: 0.15, storm: 0.1, temperature: -2, description: "Pressure building like a low front." },
  overwhelmed: { clouds: 0.2, rain: 0.15, storm: 0.25, fog: 0.2, temperature: -3, description: "A system of weather arriving all at once." },
  angry: { storm: 0.3, wind: 0.3, description: "Thunder rolling low in the chest." },
  sad: { clouds: 0.15, rain: 0.2, sun: -0.15, description: "A slow drizzle through the afternoon." },
  lonely: { fog: 0.3, sun: -0.2, temperature: -3, description: "Cold, quiet air. Signals muffled by fog." },
  tired: { fog: 0.25, clouds: 0.1, sun: -0.1, description: "Cotton-wool fog over everything." },
  bored: { fog: 0.2, wind: 0.25, sun: 0.05, description: "Restless breeze, nothing settling." },
  calm: { clouds: -0.15, sun: 0.1, storm: -0.1, description: "Stillness settling like a soft high-pressure day." },
  content: { clouds: -0.1, description: "A quiet, even temperature. Everything in equilibrium." },
  focused: { clouds: 0.1, wind: -0.1, description: "A clear patch — visibility zoomed right in." },
  rested: { fog: -0.15, sun: 0.15, description: "Fog burning off, morning turning golden." },
  social: { sun: 0.15, clouds: -0.1, wind: 0.1, description: "A lively breeze threading through the streets." },
  creative: { wind: 0.15, sun: 0.1, description: "Odd colors drifting across an open sky." },
  happy: { sun: 0.15, clouds: -0.15, description: "Light everywhere. Even the clouds are smiling." },
  excited: { sun: 0.2, wind: 0.15, storm: -0.1, description: "Electric blue sky, energy in the air." },
  grateful: { sun: 0.2, rainbow: true, description: "A full arc of colour, showing up unpaybacked." },
  loved: { sun: 0.2, rainbow: true, clouds: -0.15, description: "Warm golden hour, colours you can feel." },
  proud: { sun: 0.15, clouds: -0.1, description: "Skyline visible in every direction." },
};

const MOOD_TEMP: Record<number, number> = { 1: 6, 2: 9, 3: 14, 4: 19, 5: 23 };

function normalizeTags(tags: string[]): string[] {
  return [...new Set(tags.map((t) => t.trim().toLowerCase()).filter(Boolean))];
}

/** Clamp to [min,max], returning the value. */
function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

export function composeWeather(input: MoodInput): SceneParams {
  const { moodScore, energy, tags } = moodInputSchema.parse(input);
  const normalized = normalizeTags(tags);

  const base = baseSceneByMood(moodScore);
  const vibe = MOOD_VIBE[moodScore];

  let clouds = base.clouds;
  let rain = base.rain;
  let storm = base.storm;
  let fog = base.fog;
  let sun = base.sun;
  let wind = base.wind;
  let rainbow = base.rainbow;
  let tempOffset = 0;

  const phrases: string[] = [];

  for (const tag of normalized) {
    const mod = TAG_MODS[tag];
    if (!mod) continue;
    clouds = clamp(clouds + (mod.clouds ?? 0), 0, 1);
    rain = clamp(rain + (mod.rain ?? 0), 0, 1);
    storm = clamp(storm + (mod.storm ?? 0), 0, 1);
    fog = clamp(fog + (mod.fog ?? 0), 0, 1);
    sun = clamp(sun + (mod.sun ?? 0), 0, 1);
    wind = clamp(wind + (mod.wind ?? 0), 0, 1);
    if (mod.temperature !== undefined) tempOffset += mod.temperature;
    if (mod.rainbow) rainbow = true;
    if (mod.description) phrases.push(mod.description);
  }

  // Energy turns the dial: drained-while-fine => drizzle; rest adds warmth.
  if (moodScore >= 3 && energy <= 2 && rain < 0.5) {
    fog = clamp(fog + 0.2, 0, 1);
    sun = clamp(sun - 0.15, 0, 1);
    phrases.push("Low battery — even the weather feels a little dimmed.");
  }
  if (moodScore >= 4 && energy >= 4) {
    sun = clamp(sun + 0.1, 0, 1);
    wind = clamp(wind + 0.1, 0, 1);
  }

  const temperature = Math.round(
    MOOD_TEMP[moodScore] + (energy - 3) * 0.8 + tempOffset + (normalized.includes("angry") ? 1 : 0),
  );

  // Derive final condition from the combined scene numbers.
  let condition = base.condition;
  if (storm >= 0.55) condition = "storm";
  else if (rain >= 0.5) condition = "rain";
  else if (rain >= 0.2) condition = fog >= 0.4 ? "fog" : "drizzle";
  else if (fog >= 0.5) condition = "fog";
  else if (wind >= 0.5) condition = "wind";
  else if (clouds >= 0.65) condition = "partly";
  else if (sun >= 0.8) condition = "clear";
  else if (sun >= 0.45) condition = "sunny";
  else if (sun > 0.2) condition = "partly";
  else condition = base.condition;

  const intensity =
    storm >= 0.8 || (rain >= 0.85 && storm >= 0.4)
      ? 3
      : rain >= 0.45 || fog >= 0.6 || storm >= 0.55
        ? 2
        : 1;

  const label = labelFor(condition, intensity, moodScore, rainbow);

  let description = vibe.description;
  if (phrases.length > 0) description = `${vibe.description} ${phrases[0]}`;

  const palette = PALETTES[condition];

  return {
    condition,
    intensity,
    label,
    description,
    temperature,
    clouds: round1(clouds),
    rain: round1(rain),
    storm: round1(storm),
    fog: round1(fog),
    sun: round1(sun),
    wind: round1(wind),
    rainbow,
    palette,
  };
}

function round1(v: number): number {
  return Math.round(v * 100) / 100;
}

function labelFor(condition: SceneParams["condition"], intensity: SceneParams["intensity"], moodScore: number, rainbow: boolean): string {
  if (rainbow && (condition === "clear" || condition === "sunny")) return "Rainbow Day";
  switch (condition) {
    case "storm":
      return intensity === 3 ? MOOD_VIBE[1].phrase : "Thunderheads";
    case "rain":
      return intensity >= 2 ? "Steady Rain" : "Light Rain";
    case "drizzle":
      return "Drizzling";
    case "fog":
      return "Foggy Drift";
    case "wind":
      return "Windswept";
    case "snow":
      return "Snowfall";
    case "sunny":
      return "Sunny Intervals";
    case "clear":
      return moodScore === 5 ? "Clear Skies" : "Clearing Up";
    default:
      return MOOD_VIBE[moodScore]?.phrase ?? "Partly Cloudy";
  }
}

export const weatherEmoji: Record<SceneParams["condition"], string> = {
  clear: "☀️",
  sunny: "🌤️",
  partly: "⛅",
  drizzle: "🌦️",
  rain: "🌧️",
  storm: "⛈️",
  fog: "🌫️",
  wind: "🌬️",
  snow: "🌨️",
};