"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useCheckinStore } from "@/store/checkin";
import { composeWeather, moodLabels } from "@/lib/weather-mapping";
import { TAGS } from "@/lib/tags";
import { getDeviceId } from "@/lib/anonymous-user";
import { createEntry } from "@/lib/api";
import { toDateKey } from "@/lib/format";
import { WeatherScene } from "@/components/weather/WeatherScene";

const MOOD_META: Record<number, { emoji: string; hint: string; tint: string }> = {
  1: { emoji: "⛈️", hint: "Storm", tint: "from-slate-600 to-slate-800" },
  2: { emoji: "🌧️", hint: "Rain", tint: "from-sky-700 to-slate-600" },
  3: { emoji: "⛅", hint: "Mixed", tint: "from-slate-400 to-slate-600" },
  4: { emoji: "🌤️", hint: "Fine", tint: "from-sky-400 to-indigo-400" },
  5: { emoji: "☀️", hint: "Clear", tint: "from-amber-300 to-sky-400" },
};

const ENERGY_META = [
  { v: 1, emoji: "🫠", label: "Drained" },
  { v: 2, emoji: "😪", label: "Low" },
  { v: 3, emoji: "😌", label: "Balanced" },
  { v: 4, emoji: "⚡", label: "Charged" },
  { v: 5, emoji: "✨", label: "Electric" },
];

export function CheckInModal({ onSaved }: { onSaved?: () => void }) {
  const { open, closeModal, markSaved } = useCheckinStore();
  const [mood, setMood] = useState(3);
  const [energy, setEnergy] = useState(3);
  const [tags, setTags] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const preview = useMemo(() => composeWeather({ moodScore: mood, energy, tags }), [mood, energy, tags]);

  const toggleTag = (id: string) => {
    setTags((prev) => (prev.includes(id) ? prev.filter((t) => t !== id) : prev.length < 6 ? [...prev, id] : prev));
  };

  const submit = async () => {
    setSaving(true);
    setError(null);
    try {
      await createEntry({
        deviceId: getDeviceId(),
        date: toDateKey(new Date()),
        moodScore: mood,
        energy,
        tags,
        note: note.trim() || undefined,
      });
      closeModal();
      markSaved();
      onSaved?.();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 backdrop-blur-sm sm:items-center sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={closeModal}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            className="glass max-h-[94vh] w-full max-w-lg overflow-y-auto rounded-t-3xl p-6 sm:rounded-3xl"
            initial={{ y: 60, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            transition={{ type: "spring", bounce: 0.18, duration: 0.5 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-5 flex items-start justify-between">
              <div>
                <h2 className="font-display text-xl font-bold">Daily check-in</h2>
                <p className="text-sm text-slate-400">How&apos;s the weather inside today?</p>
              </div>
              <button onClick={closeModal} className="grid h-9 w-9 place-items-center rounded-full bg-white/5 text-slate-300 transition hover:bg-white/10" aria-label="Close">
                ✕
              </button>
            </div>

            {/* Mood */}
            <label className="mb-2 block text-sm font-semibold text-slate-300">Mood</label>
            <div className="mb-5 grid grid-cols-5 gap-2">
              {[1, 2, 3, 4, 5].map((m) => (
                <button
                  key={m}
                  onClick={() => setMood(m)}
                  className={`group flex flex-col items-center gap-1 rounded-2xl border px-2 py-3 transition-all ${
                    mood === m
                      ? "border-slate-200 bg-white/10 shadow-lg"
                      : "border-line bg-white/5 hover:bg-white/10"
                  }`}
                >
                  <span className={`grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br text-xl ${MOOD_META[m].tint} ${mood === m ? "scale-110" : "opacity-80 group-hover:opacity-100"}`}>
                    {MOOD_META[m].emoji}
                  </span>
                  <span className="text-xs font-medium text-slate-300">{moodLabels[m]}</span>
                  <span className="text-[10px] uppercase tracking-wide text-slate-500">{MOOD_META[m].hint}</span>
                </button>
              ))}
            </div>

            {/* Energy */}
            <label className="mb-2 block text-sm font-semibold text-slate-300">Energy</label>
            <div className="mb-5 grid grid-cols-5 gap-2">
              {ENERGY_META.map(({ v, emoji, label }) => {
                const active = energy === v;
                return (
                  <button
                    key={label}
                    onClick={() => setEnergy(v)}
                    aria-label={`Energy ${v} ${label}`}
                    className={`group flex flex-col items-center gap-1.5 rounded-2xl border px-1 py-3 transition-all ${
                      active
                        ? "border-amber-300/70 bg-amber-400/15 shadow-lg shadow-amber-500/10"
                        : "border-line bg-white/5 hover:bg-white/10"
                    }`}
                  >
                    <span className={`text-lg leading-none transition-transform ${active ? "scale-125" : "opacity-80 group-hover:opacity-100"}`}>
                      {emoji}
                    </span>
                    <span className="grid grid-cols-5 gap-[3px]" aria-hidden="true">
                      {Array.from({ length: 5 }, (_, i) => (
                        <span
                          key={i}
                          className={`h-1.5 rounded-full ${
                            i < v ? (active ? "bg-amber-300" : "bg-slate-400") : "bg-slate-700"
                          }`}
                        />
                      ))}
                    </span>
                    <span className={`text-[10px] font-medium ${active ? "text-amber-200" : "text-slate-400"}`}>{label}</span>
                  </button>
                );
              })}
            </div>

            {/* Tags */}
            <label className="mb-2 block text-sm font-semibold text-slate-300">
              What&apos;s on your mind? <span className="text-xs font-normal text-slate-500">({tags.length}/6)</span>
            </label>
            <div className="mb-5 flex flex-wrap gap-2">
              {TAGS.map((t) => (
                <button
                  key={t.id}
                  onClick={() => toggleTag(t.id)}
                  className={`chip ${tags.includes(t.id) ? "border-sky-300/60 bg-sky-400/15 text-sky-100" : "text-slate-400 hover:text-slate-200"}`}
                >
                  <span>{t.emoji}</span> {t.label}
                </button>
              ))}
            </div>

            {/* Note */}
            <label className="mb-2 block text-sm font-semibold text-slate-300">Note <span className="text-xs font-normal text-slate-500">optional</span></label>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={2}
              maxLength={500}
              placeholder="A sentence or two about today…"
              className="mb-5 w-full resize-none rounded-2xl border border-line bg-white/5 px-4 py-3 text-sm text-slate-200 placeholder:text-slate-500 focus:border-slate-400 focus:outline-none"
            />

            {/* Live preview */}
            <div className="relative mb-5 h-28 overflow-hidden rounded-2xl border border-line">
              <WeatherScene params={preview} />
              <div className="absolute inset-x-0 bottom-0 flex items-end justify-between bg-gradient-to-t from-black/70 to-transparent p-3">
                <div>
                  <p className="font-display text-sm font-bold">{preview.label}</p>
                  <p className="text-xs text-slate-300">{preview.temperature}° · {preview.condition}</p>
                </div>
                <p className="text-right text-[11px] text-slate-300">{preview.description}</p>
              </div>
            </div>

            {error && <p className="mb-3 text-sm text-rose-400">{error}</p>}

            <button onClick={submit} disabled={saving} className="btn-primary w-full disabled:opacity-50">
              {saving ? "Saving your sky…" : "Save check-in"}
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}