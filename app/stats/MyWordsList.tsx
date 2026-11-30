"use client";

import type { ReviewPair } from "@/lib/progress";
import { Bi } from "../Bi";
import { StarButton } from "../StarButton";
import { useSavedWords } from "../useSavedWords";

/**
 * "My words" on the stats page. Unstarring keeps the row (so a slip can be
 * undone with another click); the word is gone from the list on the next visit.
 */
export function MyWordsList({ initial }: { initial: ReviewPair[] }) {
  const { isSaved, toggle, notice } = useSavedWords({ initial });

  if (initial.length === 0) {
    return (
      <p className="text-slate-600 dark:text-slate-400">
        <Bi
          fi="Et ole vielä lisännyt listaan sanoja. Lisää sanoja listaan painamalla sanan vieressä olevaa tähteä visan aikana."
          en="You haven't added any words to your list yet. Add words to your list by clicking the star next to the words during a quiz."
        />
      </p>
    );
  }

  return (
    <>
      <ul className="flex flex-col gap-2">
        {initial.map((w) => (
          <li
            key={`${w.en}\u0000${w.fi}`}
            className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-4 py-2 dark:border-slate-700 dark:bg-slate-800"
          >
            <span>
              <span lang="fi" className="font-semibold">
                {w.fi}
              </span>{" "}
              / <span lang="en">{w.en}</span>
            </span>
            <StarButton
              saved={isSaved(w)}
              onClick={() => toggle(w)}
              label={<Bi fi="Omat sanat" en="My words" />}
              word={w.fi}
              wordLang="fi"
            />
          </li>
        ))}
      </ul>
      <p aria-live="polite" className="text-sm text-red-700 dark:text-red-400">
        {notice === "full" && <Bi fi="Omat sanat on täynnä (500 sanaa)." en="My words is full (500 words)." />}
        {notice === "failed" && <Bi fi="Tallennus epäonnistui." en="Couldn't save the change." />}
      </p>
    </>
  );
}
