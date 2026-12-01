"use server";

import { and, count, desc, eq } from "drizzle-orm";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { savedWord } from "@/lib/db/schema";
import { levelOfPair, MAX_SAVED_WORDS, parseSavedWordInput, type ReviewPair } from "@/lib/progress";

/**
 * The signed-in user's "My words", newest first. Words no longer in any word
 * list are left out. Guests get an empty list.
 */
export async function getSavedWords(): Promise<ReviewPair[]> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return [];
  const rows = await db
    .select({ en: savedWord.en, fi: savedWord.fi })
    .from(savedWord)
    .where(eq(savedWord.userId, session.user.id))
    .orderBy(desc(savedWord.addedAt));
  return rows.flatMap(({ en, fi }) => {
    const level = levelOfPair({ en, fi });
    return level ? [{ en, fi, level }] : [];
  });
}

export type SetSavedResult = "ok" | "full" | "invalid";

/**
 * Stars (`saved` true) or unstars a word for the signed-in user. Setting the
 * wanted state, instead of toggling, keeps repeated or crossed requests harmless.
 * "full" when the list is already at MAX_SAVED_WORDS.
 */
export async function setSavedWord(pair: unknown, saved: unknown): Promise<SetSavedResult> {
  const word = parseSavedWordInput(pair);
  if (!word || typeof saved !== "boolean") return "invalid";
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return "invalid";
  const userId = session.user.id;

  if (!saved) {
    await db
      .delete(savedWord)
      .where(and(eq(savedWord.userId, userId), eq(savedWord.en, word.en), eq(savedWord.fi, word.fi)));
    return "ok";
  }

  // Two tabs starring at the same moment could pass the cap by a word; that's harmless.
  const [{ n }] = await db.select({ n: count() }).from(savedWord).where(eq(savedWord.userId, userId));
  if (n >= MAX_SAVED_WORDS) return "full";
  await db.insert(savedWord).values({ userId, ...word }).onConflictDoNothing();
  return "ok";
}
