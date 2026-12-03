"use server";

import { and, count, eq, gt, sql } from "drizzle-orm";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { missedWordWrites } from "@/lib/db/missedWords";
import { missedWord, round } from "@/lib/db/schema";
import { levelOfPair, parseRoundInput, type ReviewPair } from "@/lib/progress";
import { isDirection } from "@/lib/quiz";

/**
 * The most rounds saved per user per minute. Far above real play (even one-word
 * review rounds), it only stops a script from flooding the round table.
 */
const MAX_ROUNDS_PER_MINUTE = 20;

/**
 * Saves a finished round for the signed-in user and updates their review list.
 * Does nothing for guests, invalid input, or past MAX_ROUNDS_PER_MINUTE.
 *
 * The right/wrong flags come from the client, so a user could save made-up
 * results; that only affects their own stats. What the server does guarantee:
 * the words are real and fit the round's level, and the score matches the answers.
 */
export async function saveRound(input: unknown): Promise<void> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return;
  const data = parseRoundInput(input);
  if (!data) return;

  const userId = session.user.id;
  const { direction, level, answers } = data;

  // Uses the (user_id, played_at) index. The database clock on both sides, so no
  // time-zone mismatch. Two saves at the same moment can pass the cap by one; harmless.
  const [{ recent }] = await db
    .select({ recent: count() })
    .from(round)
    .where(and(eq(round.userId, userId), gt(round.playedAt, sql`now() - interval '1 minute'`)));
  if (recent >= MAX_ROUNDS_PER_MINUTE) return;

  // parseRoundInput guarantees every word is in a current list (and appears once).
  const writes = answers.flatMap(({ en, fi, correct }) =>
    missedWordWrites(userId, direction, { en, fi, correct, level: levelOfPair({ en, fi })! }),
  );

  // One batch = one transaction on Neon's HTTP driver: all writes or none.
  await db.batch([
    db.insert(round).values({
      userId,
      direction,
      level,
      score: answers.filter((a) => a.correct).length,
      total: answers.length,
    }),
    ...writes,
  ]);
}

/**
 * The signed-in user's review list for one direction, oldest miss first.
 * Words no longer in any word list are left out. Guests get an empty list.
 */
export async function getReviewWords(direction: unknown): Promise<ReviewPair[]> {
  if (typeof direction !== "string" || !isDirection(direction)) return [];
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return [];

  const rows = await db
    .select({ en: missedWord.en, fi: missedWord.fi })
    .from(missedWord)
    .where(and(eq(missedWord.userId, session.user.id), eq(missedWord.direction, direction)))
    .orderBy(missedWord.lastMissedAt);

  return rows.flatMap(({ en, fi }) => {
    const level = levelOfPair({ en, fi });
    return level ? [{ en, fi, level }] : [];
  });
}
