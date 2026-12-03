"use server";

import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { user } from "@/lib/db/schema";

/**
 * Deletes the signed-in user. The foreign keys cascade, so their sessions,
 * Google account link, rounds, review list, starred words and starred synonyms go with them. The client then
 * signs out to clear the cookie. Returns false for guests.
 */
export async function deleteMyData(): Promise<boolean> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return false;
  await db.delete(user).where(eq(user.id, session.user.id));
  return true;
}
