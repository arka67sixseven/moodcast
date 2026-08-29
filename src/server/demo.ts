import { composeWeather } from "@/lib/weather-mapping";

type DemoEntryWriter = {
  moodEntry: {
    create: (args: {
      data: {
        userId: string;
        date: Date;
        moodScore: number;
        energy: number;
        tags: string[];
        weather: string;
      };
    }) => Promise<unknown>;
  };
};

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const POSITIVE = ["happy", "grateful", "proud", "loved", "social", "rested", "creative", "calm"];
const NEGATIVE = ["sad", "anxious", "tired", "overwhelmed", "lonely", "bored"];
const MIXED = ["focused", "content", "calm", "social", "tired", "creative"];

/** Generate `days` of deterministic demo mood entries for a user. */
export async function seedDemoMoods(
  prisma: DemoEntryWriter,
  userId: string,
  days = 60,
  seed = 20260828,
) {
  const rng = mulberry32(seed);
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  for (let i = 0; i < days; i++) {
    const date = new Date(today);
    date.setUTCDate(date.getUTCDate() - (days - 1 - i));
    const dow = date.getUTCDay();

    let base = 3.1;
    if (dow === 0 || dow === 6) base += 0.9;
    if (dow === 1) base -= 0.5;
    if (dow === 2 || dow === 4) base -= 0.2;
    base += (i / days) * 0.6;
    const score = Math.min(5, Math.max(1, Math.round(base + (rng() - 0.5) * 1.6)));
    const energy = Math.min(5, Math.max(1, Math.round(score + (rng() - 0.5) * 2.4)));

    const pool = score >= 4 ? POSITIVE : score <= 2 ? NEGATIVE : MIXED;
    const tags: string[] = [];
    const tagA = pool[Math.floor(rng() * pool.length)];
    const tagB = pool[Math.floor(rng() * pool.length)];
    tags.push(tagA);
    if (rng() > 0.4 && tagB !== tagA) tags.push(tagB);

    const weather = composeWeather({ moodScore: score, energy, tags });

    await prisma.moodEntry.create({
      data: {
        userId,
        date,
        moodScore: score,
        energy,
        tags,
        weather: JSON.stringify(weather),
      },
    });
  }
}