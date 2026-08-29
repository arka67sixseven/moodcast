"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { getDeviceId } from "@/lib/anonymous-user";
import { useStats } from "@/hooks/useStats";
import { useCheckinStore } from "@/store/checkin";
import { weatherEmoji, heatClass } from "@/lib/weather-ui";
import { DOW_SHORT, monthLabel, toDateKey, formatDay } from "@/lib/format";
import type { DayBucket } from "@/lib/types";

function buildMonthGrid(year: number, month: number, buckets: DayBucket[]) {
  const byKey = new Map(buckets.map((b) => [toDateKey(b.date), b]));
  const first = new Date(Date.UTC(year, month, 1));
  const firstDow = (first.getUTCDay() + 6) % 7; // Monday-first (Sun=6)
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const cells: { day: number | null; bucket: DayBucket | null }[] = [];
  for (let i = 0; i < firstDow; i++) cells.push({ day: null, bucket: null });
  for (let d = 1; d <= daysInMonth; d++) {
    const key = toDateKey(new Date(Date.UTC(year, month, d)));
    cells.push({ day: d, bucket: byKey.get(key) ?? null });
  }
  return cells;
}

export function Archive() {
  const deviceId = getDeviceId();
  const savedAt = useCheckinStore((s) => s.savedAt);
  const { data, loading } = useStats(deviceId, savedAt);
  const openModal = useCheckinStore((s) => s.openModal);
  const [selected, setSelected] = useState<DayBucket | null>(null);

  const today = new Date();
  const [year, setYear] = useState(today.getUTCFullYear());
  const [month, setMonth] = useState(today.getUTCMonth());

  const cells = useMemo(
    () => buildMonthGrid(year, month, data?.aggregate.historical ?? []),
    [year, month, data],
  );

  const monthBuckets = cells.map((c) => c.bucket).filter((b): b is DayBucket => b !== null);
  const sunny = monthBuckets.filter((b) => b.moodScore! >= 4).length;
  const rainy = monthBuckets.filter((b) => b.moodScore! <= 2).length;
  const avg = monthBuckets.length > 0 ? monthBuckets.reduce((a, b) => a + b.moodScore!, 0) / monthBuckets.length : 0;

  const shiftMonth = (delta: number) => {
    let m = month + delta;
    let y = year;
    if (m < 0) {
      m = 11;
      y -= 1;
    } else if (m > 11) {
      m = 0;
      y += 1;
    }
    setMonth(m);
    setYear(y);
    setSelected(null);
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold">Archive</h1>
          <p className="mt-1 text-sm text-slate-400">Scroll through your emotional climate, day by day.</p>
        </div>
        <div className="glass flex items-center gap-1 rounded-full p-1">
          <button onClick={() => shiftMonth(-1)} className="grid h-9 w-9 place-items-center rounded-full text-slate-300 transition hover:bg-white/10" aria-label="Previous month">
            ←
          </button>
          <span className="min-w-[130px] text-center text-sm font-semibold">{monthLabel(year, month)}</span>
          <button onClick={() => shiftMonth(1)} className="grid h-9 w-9 place-items-center rounded-full text-slate-300 transition hover:bg-white/10" aria-label="Next month">
            →
          </button>
        </div>
      </div>

      {/* Month summary */}
      <div className="grid grid-cols-3 gap-4">
        <div className="glass rounded-2xl p-4 text-center">
          <p className="text-xs uppercase tracking-wide text-slate-500">Sunny</p>
          <p className="font-display text-2xl font-bold text-amber-300">{sunny}</p>
        </div>
        <div className="glass rounded-2xl p-4 text-center">
          <p className="text-xs uppercase tracking-wide text-slate-500">Rainy</p>
          <p className="font-display text-2xl font-bold text-blue-300">{rainy}</p>
        </div>
        <div className="glass rounded-2xl p-4 text-center">
          <p className="text-xs uppercase tracking-wide text-slate-500">Avg mood</p>
          <p className="font-display text-2xl font-bold text-slate-200">{monthBuckets.length ? avg.toFixed(1) : "—"}</p>
        </div>
      </div>

      {loading && !data ? (
        <p className="py-16 text-center text-sm text-slate-500">Reading the log…</p>
      ) : (
        <>
          <div className="glass rounded-3xl p-4 sm:p-6">
            <div className="mb-3 grid grid-cols-7 gap-1 text-center text-xs font-medium text-slate-500">
              {DOW_SHORT.map((d) => (
                <span key={d} className="py-1">{d}</span>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1 sm:gap-2">
              {cells.map((cell, i) =>
                cell.day === null ? (
                  <div key={`x${i}`} className="aspect-square" />
                ) : (
                  <button
                    key={cell.day}
                    onClick={() => cell.bucket && setSelected(cell.bucket)}
                    className={`relative flex aspect-square flex-col items-center justify-center rounded-xl text-sm transition-all ${
                      cell.bucket
                        ? `${heatClass(cell.bucket.moodScore)} hover:scale-105 hover:shadow-lg`
                        : "bg-white/5 text-slate-600 hover:bg-white/10"
                    } ${selected?.id === cell.bucket?.id ? "ring-2 ring-sky-300" : ""} ${
                      cell.day === today.getUTCDate() && month === today.getUTCMonth() && year === today.getUTCFullYear()
                        ? "ring-1 ring-white/40"
                        : ""
                    }`}
                  >
                    {cell.bucket ? (
                      <>
                        <span className="text-base leading-none">{weatherEmoji[cell.bucket.weather!.condition]}</span>
                        <span className="mt-1 text-[11px] font-semibold text-slate-200">{cell.day}</span>
                      </>
                    ) : (
                      <span className="text-xs">{cell.day}</span>
                    )}
                  </button>
                ),
              )}
            </div>
          </div>

          {/* Day detail */}
          <AnimatePresence mode="wait">
            {selected && selected.weather ? (
              <motion.div
                key={selected.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 8 }}
                className="glass flex flex-col gap-4 rounded-3xl p-5 sm:flex-row sm:items-center"
              >
                <div className="grid h-20 w-20 shrink-0 place-items-center rounded-2xl bg-white/5 text-4xl">
                  {weatherEmoji[selected.weather.condition]}
                </div>
                <div className="flex-1">
                  <p className="font-display text-lg font-bold">{formatDay(selected.date)}</p>
                  <p className="text-sm text-slate-300">
                    {selected.weather.label} · {selected.weather.temperature}° · mood {selected.moodScore}/5 · energy {selected.energy}/5
                  </p>
                  <p className="mt-1 text-sm text-slate-400">{selected.weather.description}</p>
                  {selected.tags.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {selected.tags.map((t) => (
                        <span key={t} className="rounded-full bg-white/5 px-2 py-0.5 text-xs text-slate-300">{t}</span>
                      ))}
                    </div>
                  )}
                  {selected.note && <p className="mt-2 text-sm italic text-slate-400">“{selected.note}”</p>}
                </div>
                <a
                  href={`/share/${selected.id}`}
                  className="btn-ghost shrink-0 px-4 py-2 text-xs"
                  target="_blank"
                  rel="noreferrer"
                >
                  Share ↗
                </a>
              </motion.div>
            ) : (
              <motion.p key="hint" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center text-sm text-slate-500">
                Tap a tracked day to see its weather.
              </motion.p>
            )}
          </AnimatePresence>

          {monthBuckets.length === 0 && (
            <div className="flex flex-col items-center gap-3 py-8 text-center">
              <p className="text-sm text-slate-500">No check-ins recorded for this month.</p>
              <button onClick={openModal} className="btn-ghost">Record today&apos;s check-in</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}