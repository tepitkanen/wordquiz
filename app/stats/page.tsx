import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { desc, eq, sql } from "drizzle-orm";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { missedWord, round, savedSynonym, savedWord } from "@/lib/db/schema";
import { levelOfPair } from "@/lib/progress";
import { isDirection } from "@/lib/quiz";
import { summarizeLevels } from "@/lib/stats";
import { findSynonymGroup, isSynonymLang } from "@/lib/synonyms";
import { Bi } from "../Bi";
import { textLink } from "../styles";
import { SignInPrompt } from "./SignInPrompt";
import { StatsView, type StatsData } from "./StatsView";

export const metadata: Metadata = { title: "Tilastot / Stats – Sanavisa" };

export default function StatsPage({ searchParams }: PageProps<"/stats">) {
  return (
    <main className="flex flex-1 justify-center px-4 py-12">
      <div className="flex w-full max-w-2xl flex-col gap-8">
        <p>
          <Link href="/" className={textLink}>
            ← <Bi fi="Etusivulle" en="Home" />
          </Link>
        </p>
        <h1 className="text-4xl font-bold tracking-tight">
          <Bi fi="Tilastot" en="Stats" />
        </h1>
        {/* The session is a request read, so it streams in behind Suspense; the shell stays static. */}
        <Suspense
          fallback={
            <p className="text-slate-600 dark:text-slate-400">
              <Bi fi="Ladataan…" en="Loading…" />
            </p>
          }
        >
          <StatsForUser searchParams={searchParams} />
        </Suspense>
        <footer className="border-t border-slate-200 pt-4 text-sm text-slate-600 dark:border-slate-700 dark:text-slate-400">
          <p lang="fi">
            Tallennamme Google-tilisi nimen, sähköpostin ja profiilikuvan linkin sekä kierroksesi, virheesi, omat sanasi ja omat synonyymisi,
            jotta tilastosi ja kertauslistasi seuraavat sinua laitteelta toiselle. Voit poistaa kaiken milloin
            tahansa.
          </p>
          <p className="mt-2">
            We store your Google name, email and profile picture link, plus your rounds, missed words, starred words and starred synonyms, so
            your stats and review list follow you across devices. You can delete it all at any time.
          </p>
          <p className="mt-2">
            <Link href="/privacy" className={textLink}>
              <Bi fi="Tietosuoja" en="Privacy" />
            </Link>
          </p>
        </footer>
      </div>
    </main>
  );
}

async function StatsForUser({ searchParams }: Pick<PageProps<"/stats">, "searchParams">) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    const { deleted } = await searchParams;
    return (
      <div className="flex flex-col gap-6">
        {deleted === "1" && (
          <p role="status" className="font-medium text-green-700 dark:text-green-400">
            ✓ <Bi fi="Tietosi on poistettu." en="Your data has been deleted." />
          </p>
        )}
        <SignInPrompt />
      </div>
    );
  }
  return <StatsView {...await loadStats(session.user.id)} />;
}

const MOST_MISSED = 10;

async function loadStats(userId: string): Promise<StatsData> {
  const [levelRows, recentRows, missedRows, savedRows, synonymRows] = await Promise.all([
    db
      .select({
        direction: round.direction,
        level: round.level,
        rounds: sql<number>`count(*)`.mapWith(Number),
        correct: sql<number>`sum(${round.score})`.mapWith(Number),
        total: sql<number>`sum(${round.total})`.mapWith(Number),
      })
      .from(round)
      .where(eq(round.userId, userId))
      .groupBy(round.direction, round.level),
    db
      .select({
        direction: round.direction,
        level: round.level,
        score: round.score,
        total: round.total,
        playedAt: round.playedAt,
      })
      .from(round)
      .where(eq(round.userId, userId))
      .orderBy(desc(round.playedAt))
      .limit(10),
    db
      .select({
        direction: missedWord.direction,
        en: missedWord.en,
        fi: missedWord.fi,
        missCount: missedWord.missCount,
      })
      .from(missedWord)
      .where(eq(missedWord.userId, userId))
      .orderBy(desc(missedWord.missCount), desc(missedWord.lastMissedAt))
      // A few extra, so removed words can be dropped below and 10 still remain.
      .limit(MOST_MISSED + 10),
    db
      .select({ en: savedWord.en, fi: savedWord.fi })
      .from(savedWord)
      .where(eq(savedWord.userId, userId))
      .orderBy(desc(savedWord.addedAt)),
    db
      .select({ lang: savedSynonym.lang, key: savedSynonym.groupKey })
      .from(savedSynonym)
      .where(eq(savedSynonym.userId, userId)),
  ]);

  const knownDirection = <T extends { direction: string }>(rows: T[]) =>
    rows.flatMap((r) => (isDirection(r.direction) ? [{ ...r, direction: r.direction }] : []));

  return {
    levels: summarizeLevels(levelRows),
    recent: knownDirection(recentRows),
    // Words no longer in any list are left out, as in the review list.
    missed: knownDirection(missedRows)
      .filter((r) => levelOfPair(r))
      .slice(0, MOST_MISSED),
    // Words no longer in any list are left out, as in the quiz.
    saved: savedRows.flatMap(({ en, fi }) => {
      const level = levelOfPair({ en, fi });
      return level ? [{ en, fi, level }] : [];
    }),
    // Groups no longer in any list are left out too; the words are looked up here, on the server.
    savedSynonyms: synonymRows.flatMap(({ lang, key }) => {
      if (!isSynonymLang(lang)) return [];
      const found = findSynonymGroup(lang, key);
      if (!found) return [];
      const { group, difficulty } = found;
      return [{ lang, key, words: group.words, difficulty, ...(group.hint ? { hint: group.hint } : {}) }];
    }),
  };
}
