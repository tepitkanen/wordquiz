import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getEnglishWordOfTheDay, getFinnishWordOfTheDay } from "@/lib/wordOfTheDay";
import { Bi } from "../Bi";
import { textLink } from "../styles";
import { EnglishWordCard, FinnishWordCard } from "./WordOfTheDayCard";

export const metadata: Metadata = { title: "Päivän sana / Word of the day – Sanavisa" };

const loading = (
  <p className="text-slate-600 dark:text-slate-400">
    <Bi fi="Ladataan…" en="Loading…" />
  </p>
);

export default function WordOfTheDayPage() {
  return (
    <main className="flex flex-1 justify-center px-4 py-12">
      <div className="flex w-full max-w-4xl flex-col gap-8">
        <p>
          <Link href="/" className={textLink}>
            ← <Bi fi="Etusivulle" en="Home" />
          </Link>
        </p>
        <h1 className="text-4xl font-bold tracking-tight">
          <Bi fi="Päivän sana" en="Word of the day" />
        </h1>
        {/* The words depend on today's date, so they stream in, each on its own; the shell stays static. */}
        <div className="grid items-start gap-6 md:grid-cols-2">
          <Suspense fallback={loading}>
            <FinnishWord />
          </Suspense>
          <Suspense fallback={loading}>
            <EnglishWord />
          </Suspense>
        </div>
      </div>
    </main>
  );
}

async function FinnishWord() {
  return <FinnishWordCard card={await getFinnishWordOfTheDay()} />;
}

async function EnglishWord() {
  return <EnglishWordCard card={await getEnglishWordOfTheDay()} />;
}
