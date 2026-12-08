import Link from "next/link";
import { Bi } from "./Bi";
import { Logo } from "./Logo";
import { choiceLink, secondaryBtn } from "./styles";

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
        {/* The words themselves are only on /word-of-the-day, next to their attributions. */}
        <Link href="/word-of-the-day" className={`${secondaryBtn} flex items-center justify-between gap-3`}>
          <Bi fi="Päivän sana" en="Word of the day" />
          <span aria-hidden="true">→</span>
        </Link>
      </div>
    </main>
  );
}
