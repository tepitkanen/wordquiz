import Link from "next/link";
import { Suspense } from "react";
import { Bi } from "./Bi";
import { Logo } from "./Logo";
import { choiceLink } from "./styles";
import { TeaserPlaceholder, WordOfTheDayTeaser } from "./WordOfTheDayTeaser";

export default function Home() {
  return (
    <main className="flex flex-1 items-start justify-center px-4 py-12 sm:items-center">
      <div className="flex w-full max-w-xl flex-col gap-6">
        <header className="mb-4 flex flex-col items-center gap-3">
          <Logo className="h-48 w-auto" />
          <h1 lang="fi" className="text-4xl font-bold tracking-tight">
            Sanavisa
          </h1>
        </header>
        <nav aria-label="Visa / Quiz" className="flex flex-col gap-3">
          <Link href="/translations" prefetch={true} className={choiceLink}>
            <Bi fi="Käännökset" en="Translations" />
          </Link>
          <Link href="/synonyms" prefetch={true} className={choiceLink}>
            <Bi fi="Synonyymit" en="Synonyms" />
          </Link>
        </nav>
        <Suspense fallback={<TeaserPlaceholder />}>
          <WordOfTheDayTeaser />
        </Suspense>
      </div>
    </main>
  );
}
