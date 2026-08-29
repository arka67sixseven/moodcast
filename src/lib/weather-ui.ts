import type { SceneParams } from "./types";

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

export const conditionStyles: Record<SceneParams["condition"], { bg: string; text: string }> = {
  clear: { bg: "bg-amber-200/20", text: "text-amber-200" },
  sunny: { bg: "bg-amber-300/20", text: "text-amber-100" },
  partly: { bg: "bg-slate-400/20", text: "text-slate-200" },
  drizzle: { bg: "bg-sky-400/20", text: "text-sky-200" },
  rain: { bg: "bg-blue-500/20", text: "text-blue-200" },
  storm: { bg: "bg-indigo-500/25", text: "text-indigo-200" },
  fog: { bg: "bg-slate-500/20", text: "text-slate-300" },
  wind: { bg: "bg-teal-500/20", text: "text-teal-200" },
  snow: { bg: "bg-white/15", text: "text-white" },
};

/** Soft background colour used on calendar cells & stats. */
export function conditionBg(condition: SceneParams["condition"]): string {
  return conditionStyles[condition].bg;
}

export function heatClass(score: number | null): string {
  switch (score) {
    case 1:
      return "bg-indigo-500/40";
    case 2:
      return "bg-blue-500/35";
    case 3:
      return "bg-slate-400/25";
    case 4:
      return "bg-sky-400/30";
    case 5:
      return "bg-amber-300/35";
    default:
      return "bg-white/5";
  }
}