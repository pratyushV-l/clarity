import type { Mood } from "./types";

const STATIC_PROMPTS: Record<Mood, string[]> = {
  very_sad: [
    "What's one small kindness you can offer yourself right now?",
    "Name a feeling you're experiencing. Where do you notice it in your body?",
    "If a friend felt this way, what would you say to them?",
  ],
  sad: [
    "What felt heavy today, and what helped even a little?",
    "Write about one thing you can let go of tonight.",
    "What support would feel helpful? (people, places, actions)",
  ],
  neutral: [
    "What were three neutral-to-okay moments today?",
    "What small choice could nudge tomorrow 1% better?",
    "Describe your energy level and what influenced it.",
  ],
  happy: [
    "What brought you a moment of ease or joy today?",
    "Who are you grateful for, and why?",
    "Capture a win (even tiny) and how you made it happen.",
  ],
  very_happy: [
    "Bottle this feeling: what created it and how can you revisit it?",
    "Who would you like to share this moment with?",
    "What's a gentle way to pay this forward?",
  ],
};

export function getStaticPrompts(mood: Mood) {
  return STATIC_PROMPTS[mood] ?? STATIC_PROMPTS.neutral;
}

// Very lightweight adaptive choice: prefer prompts not shown recently
export function pickPrompt(
  mood: Mood,
  recentPromptIds: string[] = []
): { id: string; text: string } {
  const base = getStaticPrompts(mood);
  const candidates = base
    .map((text, i) => ({ id: `${mood}-${i}`, text }))
    .filter((p) => !recentPromptIds.includes(p.id));
  if (candidates.length > 0) return candidates[Math.floor(Math.random() * candidates.length)];
  // fallback
  const i = Math.floor(Math.random() * base.length);
  return { id: `${mood}-${i}`, text: base[i] };
}
