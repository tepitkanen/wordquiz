import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getFinnishWordOfTheDay } from "@/lib/wordOfTheDay";
import { Bi } from "../Bi";
import { textLink } from "../styles";
import { WordOfTheDayCard } from "./WordOfTheDayCard";

export const metadata: Metadata = { title: "Päivän sana / Word of the day – Sanavisa" };

export default function WordOfTheDayPage() {
  return (
    <main className="flex flex-1 justify-center px-4 py-12">
      <div className="flex w-full max-w-2xl flex-col gap-8">
        <p>
          <Link href="/" className={textLink}>
            ← <Bi fi="Etusivulle" en="Home" />
          </Link>
        </p>
        <h1 className="text-4xl font-bold tracking-tight">
          <Bi fi="Päivän sana" en="Word of the day" />
        </h1>
        {/* The word depends on today's date, so it streams in; the shell stays static. */}
        <Suspense
          fallback={
            <p className="text-slate-600 dark:text-slate-400">
              <Bi fi="Ladataan…" en="Loading…" />
            </p>
          }
        >
          <TodaysWord />
        </Suspense>
      </div>
    </main>
  );
}

async function TodaysWord() {
  return <WordOfTheDayCard card={await getFinnishWordOfTheDay()} />;
}
