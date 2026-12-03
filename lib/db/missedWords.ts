import { and, eq, gte, sql } from "drizzle-orm";
import type { BatchItem } from "drizzle-orm/batch";
import type { Level } from "../levels";
import { STREAK_TO_CLEAR } from "../progress";
import type { Direction } from "../quiz";
import { db } from "./index";
import { missedWord } from "./schema";

/**
 * The review-list writes for one answer, for saveRound's batch. Each step reads and
 * changes the row in the same statement, so two saves at once (two tabs) can't
 * overwrite each other's counts:
 * - Wrong: add the word with one miss, or count another miss and reset the streak.
 * - Right: raise the streak; the word leaves the list once the streak reaches
 *   STREAK_TO_CLEAR. A word not on the list is left alone.
 */
export function missedWordWrites(
  userId: string,
  direction: Direction,
  answer: { en: string; fi: string; level: Level; correct: boolean },
): BatchItem<"pg">[] {
  const { en, fi, level, correct } = answer;
  const key = and(
    eq(missedWord.userId, userId),
    eq(missedWord.direction, direction),
    eq(missedWord.en, en),
    eq(missedWord.fi, fi),
  );

  if (!correct) {
    const lastMissedAt = new Date();
    return [
      db
        .insert(missedWord)
        .values({ userId, direction, en, fi, level, missCount: 1, correctStreak: 0, lastMissedAt })
        .onConflictDoUpdate({
          target: [missedWord.userId, missedWord.direction, missedWord.en, missedWord.fi],
          set: { level, missCount: sql`${missedWord.missCount} + 1`, correctStreak: 0, lastMissedAt },
        }),
    ];
  }

  return [
    db
      .update(missedWord)
      .set({ correctStreak: sql`${missedWord.correctStreak} + 1` })
      .where(key),
    db.delete(missedWord).where(and(key, gte(missedWord.correctStreak, STREAK_TO_CLEAR))),
  ];
}
