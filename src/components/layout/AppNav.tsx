"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";

const LINKS = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/archive", label: "Archive" },
  { href: "/insights", label: "Insights" },
];

export function AppNav() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-ink/70 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-6 py-3 sm:h-16 sm:flex-nowrap sm:gap-y-0 sm:py-0 sm:px-10 lg:px-16">
        <Link href="/" className="flex items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-sky-400 to-indigo-500 text-lg shadow-lg shadow-indigo-500/20">
            ☁️
          </span>
          <span className="font-display text-lg font-bold tracking-tight">MoodCast</span>
        </Link>

        <nav className="flex w-full items-center justify-center gap-1 rounded-full border border-line bg-white/5 p-1 sm:w-auto">
          {LINKS.map((l) => {
            const active = pathname.startsWith(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                className="relative rounded-full px-3 py-1.5 text-sm font-medium text-slate-300 transition-colors hover:text-white sm:px-4"
              >
                {active && (
                  <motion.span
                    layoutId="nav-pill"
                    className="absolute inset-0 rounded-full bg-white/10"
                    transition={{ type: "spring", bounce: 0.2, duration: 0.5 }}
                  />
                )}
                <span className="relative z-10">{l.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}