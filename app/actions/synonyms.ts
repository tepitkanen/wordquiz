"use server";

import { and, count, desc, eq } from "drizzle-orm";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { savedSynonym } from "@/lib/db/schema";
import {
  findSynonymGroup,
  isSynonymLang,
  MAX_SAVED_SYNONYMS,
  parseSavedSynonymInput,
  type SavedSynonym,
} from "@/lib/synonyms";
import type { SetSavedResult } from "./words";

/**
 * The signed-in user's "My synonyms" in both languages, newest first. Groups no
 * longer in any list are left out. Guests get an empty list.
 */
export async function getSavedSynonyms(): Promise<SavedSynonym[]> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return [];
  const rows = await db
    .select({ lang: savedSynonym.lang, key: savedSynonym.groupKey })
    .from(savedSynonym)
    .where(eq(savedSynonym.userId, session.user.id))
    .orderBy(desc(savedSynonym.addedAt));
  return rows.flatMap(({ lang, key }) => (isSynonymLang(lang) && findSynonymGroup(lang, key) ? [{ lang, key }] : []));
}

/**
 * Stars (`saved` true) or unstars a synonym group for the signed-in user. Like
 * setSavedWord, it sets the wanted state instead of toggling. "full" when the
 * list is already at MAX_SAVED_SYNONYMS.
 */
export async function setSavedSynonym(group: unknown, saved: unknown): Promise<SetSavedResult> {
  const input = parseSavedSynonymInput(group);
  if (!input || typeof saved !== "boolean") return "invalid";
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return "invalid";
  const userId = session.user.id;
  const values = { userId, lang: input.lang, groupKey: input.key };

  if (!saved) {
    await db
      .delete(savedSynonym)
      .where(
        and(eq(savedSynonym.userId, userId), eq(savedSynonym.lang, values.lang), eq(savedSynonym.groupKey, values.groupKey)),
      );
    return "ok";
  }

  // Two tabs starring at the same moment could pass the cap by a group; that's harmless.
  const [{ n }] = await db.select({ n: count() }).from(savedSynonym).where(eq(savedSynonym.userId, userId));
  if (n >= MAX_SAVED_SYNONYMS) return "full";
  await db.insert(savedSynonym).values(values).onConflictDoNothing();
  return "ok";
}
