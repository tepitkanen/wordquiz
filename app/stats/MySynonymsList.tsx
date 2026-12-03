"use client";

import { DIFFICULTIES, DIFFICULTY_LABELS, type Difficulty } from "@/lib/levels";
import { SYNONYM_LANGS, type SynonymLang } from "@/lib/synonymLangs";
import type { SavedSynonym } from "@/lib/synonyms";
import { Bi } from "../Bi";
import { StarButton } from "../StarButton";
import { useSavedSynonyms } from "../useSavedSynonyms";
import { Collapsible } from "./Collapsible";

/** A starred group with its words, resolved on the server so the word lists stay out of the client bundle. */
export type SavedSynonymRow = SavedSynonym & { words: string[]; hint?: string; difficulty: Difficulty };

const LANG_LABELS: Record<SynonymLang, string> = { fi: "Suomi", en: "English" };

/** Groups by language (Finnish first), leaving out empty ones. Within a language: by difficulty, then by key. */
export function groupByLang(rows: SavedSynonymRow[]): { lang: SynonymLang; rows: SavedSynonymRow[] }[] {
  return SYNONYM_LANGS.flatMap((lang) => {
    const inLang = rows
      .filter((r) => r.lang === lang)
      .sort(
        (a, b) => DIFFICULTIES.indexOf(a.difficulty) - DIFFICULTIES.indexOf(b.difficulty) || a.key.localeCompare(b.key, lang),
      );
    return inLang.length > 0 ? [{ lang, rows: inLang }] : [];
  });
}

/**
 * Starred synonym groups on the stats page, in collapsed sections per language. As in
 * MyWordsList, unstarring keeps the row until the next visit.
 */
export function MySynonymsList({ initial }: { initial: SavedSynonymRow[] }) {
  const { isSaved, toggle, notice } = useSavedSynonyms({ initial });

  return (
    <>
      <div className="flex flex-col gap-2 p-2">
        {groupByLang(initial).map(({ lang, rows }) => (
          <Collapsible key={lang} label={<span lang={lang}>{LANG_LABELS[lang]}</span>} count={rows.length}>
            <ul className="flex flex-col">
              {rows.map((r) => {
                const difficulty = DIFFICULTY_LABELS[r.difficulty];
                return (
                  <li
                    key={r.key}
                    className="flex items-center justify-between gap-4 border-b border-slate-100 px-4 py-2 last:border-0 dark:border-slate-700"
                  >
                    <span>
                      <span lang={lang}>
                        <span className="font-semibold">{r.words.join(", ")}</span>
                        {r.hint && <span className="text-sm text-slate-600 dark:text-slate-400"> ({r.hint})</span>}
                      </span>
                      <span className="block text-sm text-slate-600 dark:text-slate-400">
                        <Bi fi={difficulty.fi} en={difficulty.en} />
                      </span>
                    </span>
                    <StarButton
                      saved={isSaved(r)}
                      onClick={() => toggle(r)}
                      label={<Bi fi="Omat synonyymit" en="My synonyms" />}
                      word={r.key}
                      wordLang={lang}
                    />
                  </li>
                );
              })}
            </ul>
          </Collapsible>
        ))}
      </div>
      <p aria-live="polite" className="px-4 text-sm text-red-700 not-empty:pb-2 dark:text-red-400">
        {notice === "full" && (
          <Bi fi="Omat synonyymit on täynnä (500 ryhmää)." en="My synonyms is full (500 groups)." />
        )}
        {notice === "failed" && <Bi fi="Tallennus epäonnistui." en="Couldn't save the change." />}
      </p>
    </>
  );
}
