"use client";

import { DIFFICULTIES, DIFFICULTY_LABELS, parseLevel, TOPIC_LABELS, TOPICS, type Topic } from "@/lib/levels";
import type { ReviewPair } from "@/lib/progress";
import { Bi } from "../Bi";
import { Collapsible } from "./Collapsible";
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
 * Starred translation words on the stats page, in collapsed sections per topic. Unstarring keeps the row (so a
 * slip can be undone with another click); the word is gone from the list on the next visit.
 */
export function MyWordsList({ initial }: { initial: ReviewPair[] }) {
  const { isSaved, toggle, notice } = useSavedWords({ initial });

  return (
    <>
      <div className="flex flex-col gap-2 p-2">
        {groupByTopic(initial).map(({ topic, words }) => {
          const label = topic ? TOPIC_LABELS[topic] : GENERAL_LABEL;
          return (
            <Collapsible key={topic ?? "general"} label={<Bi fi={label.fi} en={label.en} />} count={words.length}>
              <ul className="flex flex-col">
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
            </Collapsible>
          );
        })}
      </div>
      <p aria-live="polite" className="px-4 text-sm text-red-700 not-empty:pb-2 dark:text-red-400">
        {notice === "full" && <Bi fi="Omat sanat on täynnä (500 sanaa)." en="My words is full (500 words)." />}
        {notice === "failed" && <Bi fi="Tallennus epäonnistui." en="Couldn't save the change." />}
      </p>
    </>
  );
}
