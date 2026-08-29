export type TagCategory =
  | "positive"
  | "negative"
  | "calm"
  | "burst"
  | "fresh";

export interface MoodTagDef {
  id: string;
  label: string;
  emoji: string;
  category: TagCategory;
}

/**
 * Curated tag catalog. Each tag maps to a flavour phrase and
 * can modulate the composed scene in the weather engine.
 */
export const TAGS: MoodTagDef[] = [
  { id: "happy", label: "Happy", emoji: "😊", category: "positive" },
  { id: "excited", label: "Excited", emoji: "🤩", category: "burst" },
  { id: "grateful", label: "Grateful", emoji: "🙏", category: "positive" },
  { id: "loved", label: "Loved", emoji: "💛", category: "positive" },
  { id: "proud", label: "Proud", emoji: "👏", category: "positive" },
  { id: "calm", label: "Calm", emoji: "😌", category: "calm" },
  { id: "content", label: "Content", emoji: "🌟", category: "calm" },
  { id: "focused", label: "Focused", emoji: "🎯", category: "calm" },
  { id: "tired", label: "Tired", emoji: "😪", category: "negative" },
  { id: "sad", label: "Sad", emoji: "😢", category: "negative" },
  { id: "anxious", label: "Anxious", emoji: "😰", category: "negative" },
  { id: "stressed", label: "Stressed", emoji: "😫", category: "negative" },
  { id: "overwhelmed", label: "Overwhelmed", emoji: "🌊", category: "negative" },
  { id: "angry", label: "Angry", emoji: "😠", category: "negative" },
  { id: "lonely", label: "Lonely", emoji: "🕳️", category: "negative" },
  { id: "bored", label: "Bored", emoji: "🥱", category: "negative" },
  { id: "social", label: "Social", emoji: "👯", category: "fresh" },
  { id: "rested", label: "Rested", emoji: "🛏️", category: "calm" },
  { id: "creative", label: "Creative", emoji: "🎨", category: "fresh" },
] as const;

export type TagId = (typeof TAGS)[number]["id"];

const TAG_LABEL: Record<string, string> = Object.fromEntries(
  TAGS.map((t) => [t.id, t.label]),
);

export function tagLabel(id: string): string {
  return TAG_LABEL[id] ?? id;
}