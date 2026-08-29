"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { getDeviceId } from "@/lib/anonymous-user";
import { useStats } from "@/hooks/useStats";
import { useCheckinStore } from "@/store/checkin";
import { WeatherScene } from "@/components/weather/WeatherScene";
import { weatherEmoji, heatClass } from "@/lib/weather-ui";
import { formatDay } from "@/lib/format";
import type { DayBucket } from "@/lib/types";

function StatCard({ label, value, unit, accent }: { label: string; value: string; unit?: string; accent?: string }) {
  return (
    <div className="glass rounded-2xl p-4">
      <p className="text-xs uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 font-display text-2xl font-bold">
        {value}
        {unit && <span className="ml-0.5 text-sm font-medium text-slate-400">{unit}</span>}
      </p>
      {accent && <p className="mt-0.5 text-xs text-slate-400">{accent}</p>}
    </div>
  );
}

function MiniDay({ bucket }: { bucket: DayBucket }) {
  if (!bucket.weather) return null;
  return (
    <div className="glass flex flex-col items-center gap-1 rounded-2xl p-3 text-center">
      <span className="text-lg">{weatherEmoji[bucket.weather.condition]}</span>
      <span className="text-xs text-slate-400">{formatDay(bucket.date).split(",")[0]}</span>
      <span className="text-xs font-semibold text-slate-200">{bucket.moodScore}</span>
    </div>
  );
}

export function Dashboard() {
  const deviceId = getDeviceId();
  const savedAt = useCheckinStore((s) => s.savedAt);
  const { data, loading, error, refresh } = useStats(deviceId, savedAt);
  const openModal = useCheckinStore((s) => s.openModal);
  const [seeding, setSeeding] = useState(false);

  const bootstrapDemo = async () => {
    setSeeding(true);
    try {
      const res = await fetch("/api/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ deviceId }),
      });
      if (res.ok) await refresh();
    } finally {
      setSeeding(false);
    }
  };

  const enterView = {
    initial: { opacity: 0, y: 16 },
    animate: { opacity: 1, y: 0 },
  };

  if (loading && !data) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-32 text-slate-400">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-slate-600 border-t-slate-200" />
        <p className="text-sm">Reading your climate…</p>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-4 py-32 text-center">
        <span className="text-4xl">🌫️</span>
        <p className="text-sm text-slate-400">{error}</p>
        <button onClick={() => void refresh()} className="btn-ghost">Try again</button>
      </div>
    );
  }

  // ── Empty state: fresh user ─────────────────────────────────────────
  if (!data || data.aggregate.totalEntries === 0) {
    const demo = { condition: "sunny" as const, intensity: 2 as const, label: "Fair weather ahead", description: "Somewhere behind those clouds, your daily forecast is waiting to be written.", temperature: 19, clouds: 0.4, rain: 0.1, storm: 0, fog: 0.1, sun: 0.7, wind: 0.1, rainbow: false, palette: { skyTop: "#3b82f6", skyBottom: "#7dd3fc", accent: "#fef08a", isDark: false } };
    return (
      <motion.div initial="initial" animate="animate" variants={{ initial: {}, animate: { transition: { staggerChildren: 0.08 } } }} className="flex flex-col items-center gap-6 py-10 text-center">
        <motion.div variants={enterView} className="relative h-64 w-full max-w-xl overflow-hidden rounded-3xl border border-line">
          <WeatherScene params={demo} />
          <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/60 to-transparent p-5">
            <div>
              <p className="font-display text-lg font-bold">{demo.label}</p>
              <p className="text-xs text-slate-300">{demo.temperature}° · partly clear</p>
            </div>
            <span className="text-3xl">☀️</span>
          </div>
        </motion.div>

        <motion.div variants={enterView} className="max-w-lg">
          <h1 className="font-display text-3xl font-bold sm:text-4xl">Your forecast starts with one check-in.</h1>
          <p className="mt-3 text-slate-400">
            Tell us how the weather inside feels each day, and MoodCast turns it into your very own living climate.
          </p>
        </motion.div>

        <motion.div variants={enterView} className="flex flex-wrap justify-center gap-3">
          <button onClick={openModal} className="btn-primary">
            Record today&apos;s check-in
          </button>
          <button onClick={bootstrapDemo} disabled={seeding} className="btn-ghost disabled:opacity-60">
            {seeding ? "Brewing a little weather…" : "✨ Explore with demo data"}
          </button>
        </motion.div>
      </motion.div>
    );
  }

  const { aggregate, forecast, today } = data;
  const recent = aggregate.historical.slice(-7).reverse();
  const showForecast = recent.length < 5 || today === null;

  return (
    <div className="flex flex-col gap-8">
      {/* ── Today hero ─────────────────────────────────────────────── */}
      <motion.section initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} className="relative h-[46vh] min-h-[300px] w-full overflow-hidden rounded-3xl border border-line">
        {(today?.weather ?? forecast.days[0].weather) && (
          <WeatherScene params={today?.weather ?? forecast.days[0].weather} />
        )}
        <div className="absolute inset-x-0 bottom-0 flex flex-col justify-end gap-3 bg-gradient-to-t from-black/75 via-black/25 to-transparent p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium backdrop-blur">
              🔥 {aggregate.streak}-day streak
            </span>
            <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium backdrop-blur">
              {today ? `${today.energy}/5 energy` : "No check-in yet today"}
            </span>
            {today && (
              <Link href={`/share/${today.id}`} className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium backdrop-blur transition hover:bg-white/20">
                Share ↗
              </Link>
            )}
          </div>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-sm text-slate-300">{formatDay(new Date())}</p>
              <h1 className="font-display text-3xl font-bold sm:text-5xl">
                {today ? today.weather?.label : "Forecast ahead"}
              </h1>
              <p className="mt-1 max-w-xl text-sm text-slate-300">
                {today ? today.weather?.description : forecast.headline}
              </p>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right">
                <p className="font-display text-4xl font-bold">{today?.weather?.temperature ?? forecast.days[0].weather.temperature}°</p>
                <p className="text-xs text-slate-400">feels-like</p>
              </div>
              <button onClick={openModal} className="btn-primary">
                {today ? "Update" : "Check in"}
              </button>
            </div>
          </div>
        </div>
      </motion.section>

      {/* ── Stats ───────────────────────────────────────────────────── */}
      <motion.section className="grid grid-cols-2 gap-4 lg:grid-cols-4" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <StatCard label="Check-ins" value={String(aggregate.totalEntries)} accent="entries recorded" />
        <StatCard label="Sunny days" value={aggregate.sunPercent.toFixed(0)} unit="%" accent="mood 4–5" />
        <StatCard label="Rainy days" value={aggregate.rainPercent.toFixed(0)} unit="%" accent="mood 1–2" />
        <StatCard label="Avg mood" value={aggregate.avgMood.toFixed(1)} unit="/5" accent="your climate" />
      </motion.section>

      {/* ── This week / upcoming ────────────────────────────────────── */}
      <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <h2 className="mb-3 font-display text-lg font-bold">{showForecast ? "This week, upcoming" : "This week"}</h2>
        <div className="grid grid-cols-7 gap-2">
          {(showForecast ? forecast.days : recent).map((d, i) => {
            if ("weather" in d && (d as DayBucket).date) {
              return <MiniDay key={i} bucket={d as DayBucket} />;
            }
            const f = d as { date: Date; moodScore: number; weather: NonNullable<DayBucket["weather"]> };
            return (
              <div key={i} className="glass flex flex-col items-center gap-1 rounded-2xl p-3 text-center">
                <span className="text-lg">{weatherEmoji[f.weather.condition]}</span>
                <span className="text-xs text-slate-400">{formatDay(f.date).split(",")[0]}</span>
                <span className="text-xs font-semibold text-slate-200">{f.weather.condition}</span>
              </div>
            );
          })}
        </div>
      </motion.section>

      {/* ── Recent grid ─────────────────────────────────────────────── */}
      <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold">Recent climate</h2>
          <Link href="/archive" className="text-sm text-sky-300 hover:text-sky-200">Full archive →</Link>
        </div>
        <div className="grid grid-cols-7 gap-2 sm:grid-cols-[repeat(14,minmax(0,1fr))] sm:gap-2">
          {aggregate.historical.slice(-28).map((b) => (
            <div key={b.id} className={`grid aspect-square place-items-center rounded-lg text-xs ${heatClass(b.moodScore)}`} title={`${formatDay(b.date)} · ${b.moodScore}/5`}>
              <span>{b.weather && weatherEmoji[b.weather.condition]}</span>
            </div>
          ))}
        </div>
      </motion.section>
    </div>
  );
}