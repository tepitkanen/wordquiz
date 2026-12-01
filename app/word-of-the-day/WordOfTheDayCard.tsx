import type { WotdCard } from "@/lib/wordOfTheDay";
import { textLink } from "../styles";

const muted = "text-slate-600 dark:text-slate-400";

/** Today's Finnish word, from Suomi Sanakirja or (if that failed) from the app's own lists. */
export function WordOfTheDayCard({ card }: { card: WotdCard }) {
  return (
    <article
      lang="fi"
      className="flex flex-col gap-3 rounded-2xl border-2 border-slate-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-800"
    >
      <p className="text-4xl font-bold tracking-tight text-accent-800 dark:text-accent-300">{card.word}</p>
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
    </article>
  );
}
