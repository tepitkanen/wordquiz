import { DIFFICULTIES } from "@/lib/levels";
import { LEVELS } from "@/lib/wordLists";

/** A word from the app's own lists, shown when the word-of-the-day API fails. */
export type FallbackWord = { word: string; gloss: string; levelLabel: string };

const helsinkiDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Helsinki",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Today's date in Finnish time as "YYYY-MM-DD", so the word changes at Finnish midnight. */
export function helsinkiDateKey(date: Date): string {
  return helsinkiDate.format(date);
}

/** Days since 1970-01-01 for a "YYYY-MM-DD" key. */
export function dayNumber(key: string): number {
  return Math.floor(Date.parse(`${key}T00:00:00Z`) / 86_400_000);
}

/** The general lists (easy, medium, hard), in a fixed order. */
const POOL = DIFFICULTIES.flatMap((d) => LEVELS[d].words.map((w) => ({ ...w, label: LEVELS[d].label })));

/** A prime that doesn't divide the pool size, so stepping by it visits every word before repeating. */
export const STEP = 7919;

export function fallbackIndex(day: number, n: number): number {
  return (((day * STEP) % n) + n) % n;
}

/** The same word for the same date key, a different one each day. */
export function fallbackWord(key: string): FallbackWord {
  const pair = POOL[fallbackIndex(dayNumber(key), POOL.length)];
  return { word: pair.fi, gloss: pair.en, levelLabel: pair.label.fi };
}

/**
 * The English card's fallback: the pair half the pool away from the Finnish pick,
 * turned round, so the two cards never show the same pair.
 */
export function englishFallbackWord(key: string): FallbackWord {
  const i = fallbackIndex(dayNumber(key), POOL.length);
  const pair = POOL[(i + Math.floor(POOL.length / 2)) % POOL.length];
  return { word: pair.en, gloss: pair.fi, levelLabel: pair.label.en };
}

export const FALLBACK_POOL_SIZE = POOL.length;
