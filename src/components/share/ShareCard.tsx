"use client";

import { useRef, useState } from "react";
import { motion } from "framer-motion";
import { WeatherScene, type WeatherSceneHandle } from "@/components/weather/WeatherScene";
import { weatherEmoji } from "@/lib/weather-ui";
import { formatDay } from "@/lib/format";
import type { SceneParams } from "@/lib/types";

interface ShareEntry {
  id: string;
  date: Date;
  moodScore: number;
  energy: number;
  tags: string[];
  note: string | null;
  weather: SceneParams;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

export function ShareCard({ entry }: { entry: ShareEntry }) {
  const sceneRef = useRef<WeatherSceneHandle>(null);
  const [downloading, setDownloading] = useState(false);

  const download = async () => {
    if (!sceneRef.current) return;
    setDownloading(true);
    try {
      const sceneUrl = sceneRef.current.toDataURL(1200, 630);
      const img = await loadImage(sceneUrl);
      const canvas = document.createElement("canvas");
      canvas.width = 1200;
      canvas.height = 630;
      const ctx = canvas.getContext("2d")!;
      ctx.drawImage(img, 0, 0, 1200, 630);

      const grad = ctx.createLinearGradient(0, 260, 0, 630);
      grad.addColorStop(0, "rgba(8,10,20,0)");
      grad.addColorStop(1, "rgba(8,10,20,0.82)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 260, 1200, 370);

      ctx.fillStyle = "rgba(255,255,255,0.85)";
      ctx.font = "600 18px 'Helvetica Neue', Arial, sans-serif";
      ctx.fillText("MOODCAST · DAILY WEATHER", 64, 340);
      ctx.fillStyle = "rgba(226,232,240,0.85)";
      ctx.font = "400 26px 'Helvetica Neue', Arial, sans-serif";
      ctx.fillText(formatDay(entry.date), 64, 378);

      ctx.fillStyle = "#ffffff";
      ctx.font = "700 58px 'Helvetica Neue', Arial, sans-serif";
      ctx.fillText(entry.weather.label, 64, 452);

      ctx.fillStyle = "rgba(226,232,240,0.9)";
      ctx.font = "400 24px 'Helvetica Neue', Arial, sans-serif";
      const words = entry.weather.description.split(" ");
      let line = "";
      let y = 0;
      for (const w of words) {
        if ((line + " " + w).length > 56) {
          ctx.fillText(line, 64, 500 + y);
          y += 34;
          line = w;
        } else {
          line = line ? line + " " + w : w;
        }
        if (y > 90) break;
      }
      if (line) ctx.fillText(line, 64, 500 + y);

      ctx.textAlign = "right";
      ctx.fillStyle = "#ffffff";
      ctx.font = "700 72px 'Helvetica Neue', Arial, sans-serif";
      ctx.fillText(`${entry.weather.temperature}°`, 1136, 496);
      ctx.fillStyle = "rgba(226,232,240,0.85)";
      ctx.font = "400 24px 'Helvetica Neue', Arial, sans-serif";
      ctx.fillText(`${entry.weather.condition} · mood ${entry.moodScore}/5`, 1136, 536);
      ctx.fillText("moodcast.app — your feelings, as weather", 1136, 572);
      ctx.textAlign = "left";

      const a = document.createElement("a");
      a.href = canvas.toDataURL("image/png");
      a.download = `moodcast-${entry.date.toISOString().slice(0, 10)}.png`;
      a.click();
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-6 p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative aspect-[3/4] w-full max-w-3xl overflow-hidden rounded-3xl border border-line shadow-2xl shadow-black/40 sm:aspect-[1200/630]"
      >
        <WeatherScene ref={sceneRef} params={entry.weather} />
        <div className="absolute inset-x-0 top-0 flex items-center justify-between p-5">
          <div className="flex items-center gap-2 rounded-full border border-white/15 bg-black/25 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur">
            ☁️ MoodCast
          </div>
          <div className="rounded-full border border-white/15 bg-black/25 px-3 py-1.5 text-xs text-slate-200 backdrop-blur">
            {formatDay(entry.date)}
          </div>
        </div>
        <div className="absolute inset-x-0 bottom-0 flex flex-col gap-2 bg-gradient-to-t from-black/75 via-black/25 to-transparent p-5 sm:p-7">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h1 className="font-display text-2xl font-bold text-white sm:text-5xl">{entry.weather.label}</h1>
              <p className="mt-1 max-w-lg text-xs text-slate-200 sm:text-base">{entry.weather.description}</p>
            </div>
            <div className="text-right">
              <p className="font-display text-4xl font-bold text-white sm:text-5xl">{entry.weather.temperature}°</p>
              <p className="text-[11px] text-slate-300 capitalize sm:text-xs">{weatherEmoji[entry.weather.condition]} {entry.weather.condition}</p>
            </div>
          </div>
          {entry.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {entry.tags.map((t) => (
                <span key={t} className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs text-slate-200">{t}</span>
              ))}
            </div>
          )}
          {entry.note && <p className="text-sm italic text-slate-300">“{entry.note}”</p>}
          <p className="mt-1 text-[11px] font-semibold uppercase tracking-widest text-slate-400">
            Mood {entry.moodScore}/5 · Energy {entry.energy}/5
          </p>
        </div>
      </motion.div>

      <button onClick={download} disabled={downloading} className="btn-primary">
        {downloading ? "Rendering…" : "⬇ Download card"}
      </button>
    </div>
  );
}