export const WEATHER_CONDITIONS = [
  "clear",
  "sunny",
  "partly",
  "drizzle",
  "rain",
  "storm",
  "fog",
  "wind",
  "snow",
] as const;

export type WeatherCondition = (typeof WEATHER_CONDITIONS)[number];

export type WeatherIntensity = 1 | 2 | 3;

export interface WeatherPalette {
  skyTop: string;
  skyBottom: string;
  accent: string;
  isDark: boolean;
}

/**
 * Fully composed weather, produced by the mapping engine.
 * The Canvas renderer only depends on these numeric fields,
 * which keeps scene rendering data-driven and composable.
 */
export interface SceneParams {
  /** Primary condition name */
  condition: WeatherCondition;
  intensity: WeatherIntensity;
  label: string;
  description: string;
  temperature: number;
  /** 0..1 cloud coverage + darkness of the sky */
  clouds: number;
  /** 0..1 rain intensity */
  rain: number;
  /** 0..1 lightning likelihood */
  storm: number;
  /** 0..1 fog opacity */
  fog: number;
  /** 0..1 sun brightness */
  sun: number;
  /** 0..1 wind strength */
  wind: number;
  rainbow: boolean;
  palette: WeatherPalette;
}

/** Raw input to the weather mapping engine */
export interface MoodInput {
  moodScore: number;
  energy: number;
  tags?: string[];
}

export interface ForecastDay {
  date: Date;
  moodScore: number;
  weather: SceneParams;
}

export interface MoodForecast {
  days: ForecastDay[];
  confidence: "low" | "medium" | "high";
  headline: string;
}

export interface DayBucket {
  id: string;
  date: Date;
  moodScore: number | null;
  energy: number | null;
  tags: string[];
  note: string | null;
  weather: SceneParams | null;
}

export interface AggregatedMood {
  historical: DayBucket[];
  streak: number;
  totalEntries: number;
  sunPercent: number;
  rainPercent: number;
  avgMood: number;
}