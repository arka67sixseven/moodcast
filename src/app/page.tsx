import Link from "next/link";
import { HeroDemo } from "@/components/landing/HeroDemo";

const FEATURES = [
  {
    emoji: "🌦️",
    title: "Mood becomes weather",
    text: "A five-minute check-in turns your feelings into a living sky — rain on hard days, sun on bright ones.",
  },
  {
    emoji: "🗺️",
    title: "Your emotional climate",
    text: "Every entry builds a personal climate log. Watch your sunny-to-rainy ratio shift week to week.",
  },
  {
    emoji: "🔮",
    title: "A real forecast",
    text: "Pattern-matching math — not magic — predicts your next seven days with an honest confidence level.",
  },
  {
    emoji: "🖼️",
    title: "Share your sky",
    text: "Export today's weather as a shareable card. No account, no keys, no strings. It lives on your device.",
  },
];

const STEPS = [
  { n: "01", title: "Check in", text: "Rate your mood & energy, add a few tags." },
  { n: "02", title: "Watch the sky", text: "Your feelings render as live, animated weather." },
  { n: "03", title: "Read the climate", text: "Get insights, a 7-day forecast, and shareable cards." },
];

export default function HomePage() {
  return (
    <div className="min-h-full">
      <header className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-sky-400 to-indigo-500 text-lg shadow-lg shadow-indigo-500/20">☁️</span>
          <span className="font-display text-lg font-bold tracking-tight">MoodCast</span>
        </Link>
        <nav className="flex items-center gap-2">
          <Link href="/dashboard" className="btn-ghost px-4 py-2 text-xs">Open app</Link>
        </nav>
      </header>

      {/* Hero */}
      <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:py-24">
        <div>
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-line bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-300">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            Your feelings, forecast like the weather
          </div>
          <h1 className="font-display text-5xl font-bold leading-[1.05] tracking-tight sm:text-6xl">
            Some days it rains
            <span className="bg-gradient-to-r from-sky-300 via-amber-200 to-indigo-300 bg-clip-text text-transparent"> inside.</span>
          </h1>
          <p className="mt-6 max-w-lg text-lg text-slate-400">
            MoodCast turns your daily check-ins into a living weather system — your own climate, forecast, and archive. No accounts. No judgement.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/dashboard" className="btn-primary">Check in today →</Link>
            <a href="#how" className="btn-ghost">How it works</a>
          </div>
        </div>
        <HeroDemo />
      </section>

      {/* Features */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f) => (
            <div key={f.title} className="glass rounded-3xl p-6 transition-transform hover:-translate-y-1">
              <span className="text-3xl">{f.emoji}</span>
              <h3 className="mt-4 font-display text-lg font-bold">{f.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6">
        <h2 className="font-display text-3xl font-bold">Three steps to your own climate</h2>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <div key={s.n} className="relative rounded-3xl border border-line bg-white/[0.03] p-6">
              <span className="absolute right-6 top-6 font-display text-5xl font-bold text-white/10">{s.n}</span>
              <span className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-br from-sky-400/30 to-indigo-500/30 font-mono text-sm font-bold text-sky-200">
                {["🌤️", "🌧️", "📈"][i]}
              </span>
              <h3 className="mt-4 font-display text-lg font-bold">{s.title}</h3>
              <p className="mt-2 text-sm text-slate-400">{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6">
        <h2 className="font-display text-4xl font-bold">Ready to check your skies?</h2>
        <p className="mt-4 text-slate-400">It takes ten seconds a day. Your climate is waiting.</p>
        <div className="mt-8">
          <Link href="/dashboard" className="btn-primary px-8 py-4 text-base">Start tracking — free</Link>
        </div>
        <p className="mt-6 text-xs text-slate-500">No sign-up · data stays tied to this browser · safe to explore</p>
      </section>

      <footer className="mx-auto max-w-6xl px-4 pb-12 pt-6 text-center sm:px-6">
        <p className="text-xs text-slate-500">MoodCast — a little weather inside us all. ☁️</p>
      </footer>
    </div>
  );
}