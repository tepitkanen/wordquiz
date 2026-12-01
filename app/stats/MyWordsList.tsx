"use client";

import { DIFFICULTIES, DIFFICULTY_LABELS, parseLevel, TOPIC_LABELS, TOPICS, type Topic } from "@/lib/levels";
import type { ReviewPair } from "@/lib/progress";
import { Bi } from "../Bi";
import { StarButton } from "../StarButton";
import { useSavedWords } from "../useSavedWords";

const GENERAL_LABEL = { fi: "Yleinen", en: "General" };

/**
 * Groups words by topic (null = the general lists), in start-screen order,
 * leaving out empty topics. Within a topic: by difficulty, then by the Finnish word.
 */
export function groupByTopic(words: ReviewPair[]): { topic: Topic | null; words: ReviewPair[] }[] {
  return [null, ...TOPICS].flatMap((topic) => {
    const inTopic = words
      .filter((w) => parseLevel(w.level).topic === topic)
      .sort(
        (a, b) =>
          DIFFICULTIES.indexOf(parseLevel(a.level).difficulty) - DIFFICULTIES.indexOf(parseLevel(b.level).difficulty) ||
          a.fi.localeCompare(b.fi, "fi"),
      );
    return inTopic.length > 0 ? [{ topic, words: inTopic }] : [];
  });
}

/**
 * "My words" on the stats page, in collapsed sections per topic. Unstarring keeps the row (so a slip can be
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
      <div className="flex flex-col gap-2">
        {groupByTopic(initial).map(({ topic, words }) => {
          const label = topic ? TOPIC_LABELS[topic] : GENERAL_LABEL;
          return (
            // Collapsed by default, so a long list stays short; native <details> is keyboard and screen-reader friendly.
            <details
              key={topic ?? "general"}
              className="group rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800"
            >
              <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 rounded-xl px-4 py-2 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-800 dark:focus-visible:outline-accent-300 [&::-webkit-details-marker]:hidden">
                <span aria-hidden="true" className="transition-transform group-open:rotate-90">
                  ▸
                </span>
                <span>
                  <Bi fi={label.fi} en={label.en} /> ({words.length})
                </span>
              </summary>
              <ul className="flex flex-col border-t border-slate-200 dark:border-slate-700">
                {words.map((w) => {
                  const difficulty = DIFFICULTY_LABELS[parseLevel(w.level).difficulty];
                  return (
                    <li
                      key={`${w.en}\u0000${w.fi}`}
                      className="flex items-center justify-between gap-4 border-b border-slate-100 px-4 py-2 last:border-0 dark:border-slate-700"
                    >
                      <span>
                        <span lang="fi" className="font-semibold">
                          {w.fi}
                        </span>{" "}
                        / <span lang="en">{w.en}</span>
                        <span className="block text-sm text-slate-600 dark:text-slate-400">
                          <Bi fi={difficulty.fi} en={difficulty.en} />
                        </span>
                      </span>
                      <StarButton
                        saved={isSaved(w)}
                        onClick={() => toggle(w)}
                        label={<Bi fi="Omat sanat" en="My words" />}
                        word={w.fi}
                        wordLang="fi"
                      />
                    </li>
                  );
                })}
              </ul>
            </details>
          );
        })}
      </div>
      <p aria-live="polite" className="text-sm text-red-700 dark:text-red-400">
        {notice === "full" && <Bi fi="Omat sanat on täynnä (500 sanaa)." en="My words is full (500 words)." />}
        {notice === "failed" && <Bi fi="Tallennus epäonnistui." en="Couldn't save the change." />}
      </p>
    </>
  );
}
