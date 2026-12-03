"use client";

import { useEffect, useRef, useState } from "react";
import { getSavedWords, setSavedWord } from "@/app/actions/words";
// Types only: the hook must not pull the word lists into the stats page's bundle.
import type { ReviewPair } from "@/lib/progress";
import type { WordPair } from "@/lib/quiz";

export type SavedNotice = "full" | "failed" | null;

const same = (a: Pick<WordPair, "en" | "fi">, b: Pick<WordPair, "en" | "fi">) => a.en === b.en && a.fi === b.fi;

/**
 * The signed-in user's "My words". Starring updates the list at once and
 * reverts if the save fails. Pass `initial` when the list is already loaded
 * (the stats page); otherwise it's fetched whenever `userId` changes.
 */
export function useSavedWords({ userId, initial }: { userId?: string; initial?: ReviewPair[] }) {
  const [words, setWords] = useState<ReviewPair[]>(initial ?? []);
  const [notice, setNotice] = useState<SavedNotice>(null);
  const latest = useRef(new Map<string, number>());

  useEffect(() => {
    if (initial) return;
    let cancelled = false;
    if (!userId) {
      // Signed out: forget the previous user's list.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setWords([]);
      return;
    }
    getSavedWords()
      .then((list) => {
        if (!cancelled) setWords(list);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [userId, initial]);

  const isSaved = (pair: Pick<WordPair, "en" | "fi">) => words.some((w) => same(w, pair));

  /** Stars or unstars a word. The caller supplies its level (the server looks it up again). */
  function toggle(pair: ReviewPair) {
    const word = { en: pair.en, fi: pair.fi, level: pair.level };
    const save = !isSaved(word);
    const add = (list: ReviewPair[]) => (list.some((w) => same(w, word)) ? list : [word, ...list]);
    const remove = (list: ReviewPair[]) => list.filter((w) => !same(w, word));
    setWords(save ? add : remove);
    setNotice(null);
    // Only the latest click on a word may revert it; an older failure must not undo a newer click.
    const key = `${word.en}\u0000${word.fi}`;
    const version = (latest.current.get(key) ?? 0) + 1;
    latest.current.set(key, version);
    const revert = (why: SavedNotice) => {
      if (latest.current.get(key) !== version) return;
      setWords(save ? remove : add);
      setNotice(why);
    };
    setSavedWord({ en: word.en, fi: word.fi }, save)
      .then((result) => {
        if (result !== "ok") revert(result === "full" ? "full" : "failed");
      })
      .catch(() => revert("failed"));
  }

  return { words, isSaved, toggle, notice };
}
