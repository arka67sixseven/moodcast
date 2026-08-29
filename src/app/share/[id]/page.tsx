import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/server/prisma";
import { ShareCard } from "@/components/share/ShareCard";
import { parseWeather } from "@/lib/analytics";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/share/[id]">): Promise<Metadata> {
  const { id } = await params;
  const entry = await prisma.moodEntry.findUnique({ where: { id } });
  if (!entry) return { title: "Not found" };
  const weather = parseWeather(entry.weather);
  return {
    title: weather.label,
    description: `${weather.description} ${weather.temperature}° · mood ${entry.moodScore}/5 on MoodCast.`,
    openGraph: {
      title: `${weather.label} — MoodCast`,
      description: weather.description,
    },
  };
}

export default async function SharePage({ params }: PageProps<"/share/[id]">) {
  const { id } = await params;
  const entry = await prisma.moodEntry.findUnique({ where: { id } });
  if (!entry) return notFound();

  return (
    <ShareCard
      entry={{
        id: entry.id,
        date: entry.date,
        moodScore: entry.moodScore,
        energy: entry.energy,
        tags: entry.tags,
        note: entry.note,
        weather: parseWeather(entry.weather),
      }}
    />
  );
}