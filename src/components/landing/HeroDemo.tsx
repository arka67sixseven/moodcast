"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { composeWeather, moodLabels } from "@/lib/weather-mapping";
import { WeatherScene } from "@/components/weather/WeatherScene";

const MOODS = [
  { m: 1, emoji: "⛈️", label: "Stormy", tint: "from-slate-600 to-slate-800" },
  { m: 2, emoji: "🌧️", label: "Rainy", tint: "from-sky-700 to-slate-600" },
  { m: 3, emoji: "⛅", label: "Mixed", tint: "from-slate-400 to-slate-600" },
  { m: 4, emoji: "🌤️", label: "Fine", tint: "from-sky-400 to-indigo-400" },
  { m: 5, emoji: "☀️", label: "Clear", tint: "from-amber-300 to-sky-400" },
];

export function HeroDemo() {
  const [mood, setMood] = useState(3);

  const scene = useMemo(
    () => composeWeather({ moodScore: mood, energy: 3, tags: mood >= 5 ? ["grateful"] : mood === 1 ? ["stressed"] : [] }),
    [mood],
  );

  return (
    <div className="w-full">
      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-3xl border border-line shadow-2xl shadow-indigo-950/60">
        <WeatherScene key={mood} params={scene} />
        <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-3 bg-gradient-to-t from-black/70 via-black/20 to-transparent p-5 sm:p-6">
          <div>
            <AnimatePresence mode="wait">
              <motion.div
                key={scene.label}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25 }}
              >
                <p className="font-display text-2xl font-bold text-white sm:text-3xl">{scene.label}</p>
                <p className="text-xs text-slate-200 sm:text-sm">{scene.temperature}° · {scene.condition}</p>
              </motion.div>
            </AnimatePresence>
          </div>
          <div className="rounded-full border border-white/15 bg-black/30 px-3 py-1.5 text-xs text-slate-200 backdrop-blur">
            tap a mood to see your weather
          </div>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-5 gap-2">
        {MOODS.map(({ m, emoji, label, tint }) => (
          <button
            key={m}
            onClick={() => setMood(m)}
            className={`flex flex-col items-center gap-1 rounded-2xl border px-2 py-3 transition-all ${
              mood === m ? "border-slate-300 bg-white/10 shadow-lg" : "border-line bg-white/5 hover:bg-white/10"
            }`}
          >
            <span className={`grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br text-lg ${tint} ${mood === m ? "scale-110" : "opacity-75"}`}>
              {emoji}
            </span>
            <span className="text-[11px] font-medium text-slate-300">{label}</span>
            <span className="hidden text-[10px] text-slate-500 sm:block">{moodLabels[m]}</span>
          </button>
        ))}
      </div>
    </div>
  );
}