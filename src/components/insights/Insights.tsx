"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
  ScatterChart,
  Scatter,
  ZAxis,
} from "recharts";
import { getDeviceId } from "@/lib/anonymous-user";
import { useStats } from "@/hooks/useStats";
import { useCheckinStore } from "@/store/checkin";
import { weatherEmoji } from "@/lib/weather-ui";
import { DOW_SHORT, formatShort } from "@/lib/format";

const confBadge = {
  low: { label: "Low confidence", cls: "bg-slate-500/20 text-slate-300" },
  medium: { label: "Medium confidence", cls: "bg-amber-400/20 text-amber-200" },
  high: { label: "High confidence", cls: "bg-emerald-400/20 text-emerald-200" },
};

export function Insights() {
  const deviceId = getDeviceId();
  const savedAt = useCheckinStore((s) => s.savedAt);
  const { data } = useStats(deviceId, savedAt);

  const trendData = useMemo(
    () =>
      (data?.aggregate.historical ?? []).slice(-30).map((b) => ({
        label: formatShort(b.date),
        mood: b.moodScore,
        energy: b.energy,
      })),
    [data],
  );

  const weekdays = useMemo(() => {
    const sums = new Array(7).fill(0).map(() => ({ sum: 0, n: 0 }));
    for (const b of data?.aggregate.historical ?? []) {
      const dow = b.date.getUTCDay();
      sums[dow].sum += b.moodScore!;
      sums[dow].n += 1;
    }
    return sums.map((s, i) => ({ day: DOW_SHORT[i], avg: s.n > 0 ? Math.round(s.sum / s.n * 10) / 10 : 0 }));
  }, [data]);

  const rainiestDow = useMemo(() => {
    const counts = new Array(7).fill(0);
    for (const b of data?.aggregate.historical ?? []) {
      if (b.moodScore! <= 2) counts[b.date.getUTCDay()] += 1;
    }
    let idx = -1;
    let max = 0;
    counts.forEach((c, i) => {
      if (c > max) {
        max = c;
        idx = i;
      }
    });
    return idx >= 0 && max > 0 ? DOW_SHORT[idx] : null;
  }, [data]);

  if (!data) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-32 text-slate-400">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-slate-600 border-t-slate-200" />
        <p className="text-sm">Computing your climate stats…</p>
      </div>
    );
  }

  const { weekly, forecast, tags } = data;
  const enough = data.aggregate.totalEntries >= 3;

  return (
    <div className="flex flex-col gap-8">
      <header>
        <h1 className="font-display text-3xl font-bold">Insights</h1>
        <p className="mt-1 text-sm text-slate-400">Your emotional climate, quantified.</p>
      </header>

      {/* Weekly report */}
      <motion.section initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="glass relative overflow-hidden rounded-3xl p-6">
        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-sky-400 via-amber-300 to-indigo-500" />
        <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">Week in review</p>
        <p className="mt-3 text-lg leading-relaxed text-slate-200">{weekly.narrative}</p>
        {weekly.topTag && (
          <p className="mt-2 text-sm text-slate-400">Most frequent feeling: <span className="font-semibold text-slate-200">{weekly.topTag}</span> · Dominant condition: {weekly.mostCommonCondition}.</p>
        )}
        {!enough && <p className="mt-3 text-sm text-amber-300/90">Keep checking in — the patterns need a few more days to show up.</p>}
      </motion.section>

      {/* Forecast */}
      <motion.section initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-3xl p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold">7-day forecast</h2>
          <span className={`rounded-full px-3 py-1 text-xs font-medium ${confBadge[forecast.confidence].cls}`}>{confBadge[forecast.confidence].label}</span>
        </div>
        <p className="mb-4 text-sm text-slate-300">{forecast.headline}</p>
        <div className="grid grid-cols-7 gap-2">
          {forecast.days.map((d, i) => (
            <div
              key={i}
              title={`${d.weather.label} · ${d.weather.temperature}° · mood ${d.moodScore}/5`}
              className="flex flex-col items-center gap-1 rounded-2xl border border-line bg-white/5 p-3 text-center transition hover:bg-white/10"
            >
              <span className="text-2xl">{weatherEmoji[d.weather.condition]}</span>
              <span className="text-xs font-semibold text-slate-200">{d.weather.condition}</span>
              <span className="text-[10px] text-slate-500">{i === 0 ? "Tomorrow" : formatShort(d.date)}</span>
            </div>
          ))}
        </div>
      </motion.section>

      {/* Trend */}
      <motion.section initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-3xl p-6">
        <h2 className="mb-4 font-display text-lg font-bold">Mood trend</h2>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={trendData} margin={{ left: -18, right: 8, top: 4 }}>
              <defs>
                <linearGradient id="moodFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#38bdf8" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="#38bdf8" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="rgba(148,163,184,0.1)" vertical={false} />
              <XAxis dataKey="label" tick={{ fill: "#64748b", fontSize: 11 }} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={24} />
              <YAxis domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} tick={{ fill: "#64748b", fontSize: 11 }} tickLine={false} axisLine={false} />
              <Tooltip contentStyle={{ background: "#0a0f1e", border: "1px solid rgba(148,163,184,0.2)", borderRadius: 12, fontSize: 12 }} />
              <Line type="monotone" dataKey="mood" stroke="#38bdf8" strokeWidth={2.5} dot={false} activeDot={{ r: 5 }} fill="url(#moodFill)" />
              <Line type="monotone" dataKey="energy" stroke="#a78bfa" strokeWidth={1.8} strokeDasharray="5 4" dot={false} activeDot={{ r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </motion.section>

      <div className="grid gap-8 lg:grid-cols-2">
        {/* Energy vs mood */}
        <motion.section initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-3xl p-6">
          <h2 className="mb-4 font-display text-lg font-bold">Energy vs mood</h2>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ left: -18, right: 8, top: 4 }}>
                <CartesianGrid stroke="rgba(148,163,184,0.1)" />
                <XAxis type="number" dataKey="energy" name="energy" domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} tick={{ fill: "#64748b", fontSize: 11 }} tickLine={false} axisLine={false} />
                <YAxis type="number" dataKey="mood" name="mood" domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} tick={{ fill: "#64748b", fontSize: 11 }} tickLine={false} axisLine={false} />
                <ZAxis range={[90, 90]} />
                <Tooltip contentStyle={{ background: "#0a0f1e", border: "1px solid rgba(148,163,184,0.2)", borderRadius: 12, fontSize: 12 }} cursor={{ fill: "rgba(148,163,184,0.08)" }} />
                <Scatter data={trendData.map((d) => ({ energy: d.energy, mood: d.mood }))} fill="#38bdf8" />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </motion.section>

        {/* Weekday pattern */}
        <motion.section initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-3xl p-6">
          <h2 className="mb-1 font-display text-lg font-bold">Weekly rhythm</h2>
          <p className="mb-4 text-sm text-slate-400">
            {rainiestDow ? `Your lowest dips tend to land on ${rainiestDow}s.` : "Add more days to unlock weekday patterns."}
          </p>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weekdays} margin={{ left: -18, right: 8, top: 4 }}>
                <CartesianGrid stroke="rgba(148,163,184,0.1)" vertical={false} />
                <XAxis dataKey="day" tick={{ fill: "#64748b", fontSize: 11 }} tickLine={false} axisLine={false} />
                <YAxis domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} tick={{ fill: "#64748b", fontSize: 11 }} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ background: "#0a0f1e", border: "1px solid rgba(148,163,184,0.2)", borderRadius: 12, fontSize: 12 }} cursor={{ fill: "rgba(148,163,184,0.08)" }} />
                <Bar dataKey="avg" fill="#a78bfa" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.section>
      </div>

      {/* Tags */}
      {tags.length > 0 && (
        <motion.section initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-3xl p-6">
          <h2 className="mb-4 font-display text-lg font-bold">Most frequent feelings</h2>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={tags} layout="vertical" margin={{ left: 8, right: 16 }}>
                <CartesianGrid stroke="rgba(148,163,184,0.1)" horizontal={false} />
                <XAxis type="number" tick={{ fill: "#64748b", fontSize: 11 }} tickLine={false} axisLine={false} />
                <YAxis type="category" dataKey="tag" width={90} tick={{ fill: "#cbd5e1", fontSize: 12 }} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ background: "#0a0f1e", border: "1px solid rgba(148,163,184,0.2)", borderRadius: 12, fontSize: 12 }} cursor={{ fill: "rgba(148,163,184,0.08)" }} />
                <Bar dataKey="count" fill="#38bdf8" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.section>
      )}
    </div>
  );
}