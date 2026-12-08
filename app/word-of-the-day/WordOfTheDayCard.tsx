import Image from "next/image";
import type { ReactNode } from "react";
import type { EnglishCard, FinnishCard } from "@/lib/wordOfTheDay";
import { textLink } from "../styles";

const muted = "text-slate-600 dark:text-slate-400";

function CardShell({ lang, heading, children }: { lang: string; heading: string; children: ReactNode }) {
  return (
    <article
      lang={lang}
      className="flex flex-col gap-3 rounded-2xl border-2 border-slate-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-800"
    >
      <h2 className={`text-sm font-semibold uppercase tracking-wide ${muted}`}>{heading}</h2>
      {children}
    </article>
  );
}

function Word({ children }: { children: ReactNode }) {
  return (
    <p className="text-4xl font-bold tracking-tight break-words text-accent-800 dark:text-accent-300">{children}</p>
  );
}

/** Today's Finnish word, from Suomi Sanakirja or (if that failed) from the app's own lists. */
export function FinnishWordCard({ card }: { card: FinnishCard }) {
  return (
    <CardShell lang="fi" heading="Päivän sana">
      <Word>{card.word}</Word>
      {card.kind === "api" ? (
        <>
          <p className="text-lg">{card.definition}</p>
          {card.synonyms.length > 0 && (
            <p>
              <span className="font-semibold">Synonyymit:</span> {card.synonyms.join(", ")}
            </p>
          )}
          {card.example && <p className="italic">”{card.example}”</p>}
          <p className={`text-sm ${muted}`}>
            Lähde:{" "}
            <a href={card.sourceUrl} className={textLink}>
              Suomisanakirja.fi
            </a>
          </p>
        </>
      ) : (
        <>
          <p className="text-lg">
            <span lang="en">{card.gloss}</span> <span className={muted}>· {card.levelLabel}</span>
          </p>
          <p className={`text-sm ${muted}`}>Päivän sanaa ei saatu haettua – tässä sana Sanavisan listoilta.</p>
        </>
      )}
    </CardShell>
  );
}

/**
 * Today's English word, from Wordnik or (if that failed) from the app's own lists.
 * Wordnik's terms require the word-page link, the unaltered definition source and
 * the "Powered by Wordnik" logo, shown at its native size.
 */
export function EnglishWordCard({ card }: { card: EnglishCard }) {
  return (
    <CardShell lang="en" heading="Word of the day">
      <Word>{card.word}</Word>
      {card.kind === "api" ? (
        <>
          {card.partOfSpeech && <p className={`-mt-2 text-sm italic ${muted}`}>{card.partOfSpeech}</p>}
          <p className="text-lg">
            {card.definition}
            {card.definitionSource && <span className={`text-sm ${muted}`}> — {card.definitionSource}</span>}
          </p>
          {card.note && <p>{card.note}</p>}
          {card.example && card.exampleSource && (
            <figure className="flex flex-col gap-1">
              <blockquote className="italic">“{card.example}”</blockquote>
              <figcaption className={`text-sm ${muted}`}>
                —{" "}
                {card.exampleSource.url ? (
                  <a href={card.exampleSource.url} className={textLink}>
                    {card.exampleSource.title}
                  </a>
                ) : (
                  card.exampleSource.title
                )}
              </figcaption>
            </figure>
          )}
          <div className={`flex flex-wrap items-center justify-between gap-3 text-sm ${muted}`}>
            <p>
              Source:{" "}
              <a href={card.sourceUrl} className={textLink}>
                Wordnik
              </a>
            </p>
            <a href="https://www.wordnik.com" className="rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-800 dark:focus-visible:outline-accent-300">
              <Image
                src="/wordnik-badge.png"
                alt="Powered by Wordnik"
                width={217}
                height={26}
                unoptimized
                className="dark:hidden"
              />
              <Image
                src="/wordnik-badge-dark.png"
                alt="Powered by Wordnik"
                width={217}
                height={26}
                unoptimized
                className="hidden dark:block"
              />
            </a>
          </div>
        </>
      ) : (
        <>
          <p className="text-lg">
            <span lang="fi">{card.gloss}</span> <span className={muted}>· {card.levelLabel}</span>
          </p>
          <p className={`text-sm ${muted}`}>Couldn&apos;t load today&apos;s word – here&apos;s one from Sanavisa&apos;s lists.</p>
        </>
      )}
    </CardShell>
  );
}
