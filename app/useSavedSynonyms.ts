"use client";

import { useEffect, useRef, useState } from "react";
import { getSavedSynonyms, setSavedSynonym } from "@/app/actions/synonyms";
import type { SavedSynonym } from "@/lib/synonyms";
import type { SavedNotice } from "./useSavedWords";

const same = (a: SavedSynonym, b: SavedSynonym) => a.lang === b.lang && a.key === b.key;

/**
 * The signed-in user's "My synonyms" (both languages), built like useSavedWords:
 * starring updates the list at once and reverts if the save fails. Pass `initial`
 * when the list is already loaded (the stats page); otherwise it's fetched
 * whenever `userId` changes.
 */
export function useSavedSynonyms({ userId, initial }: { userId?: string; initial?: SavedSynonym[] }) {
  const [groups, setGroups] = useState<SavedSynonym[]>(initial ?? []);
  const [notice, setNotice] = useState<SavedNotice>(null);
  const latest = useRef(new Map<string, number>());

  useEffect(() => {
    if (initial) return;
    let cancelled = false;
    if (!userId) {
      // Signed out: forget the previous user's list.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setGroups([]);
      return;
    }
    getSavedSynonyms()
      .then((list) => {
        if (!cancelled) setGroups(list);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [userId, initial]);

  const isSaved = (group: SavedSynonym) => groups.some((g) => same(g, group));

  function toggle({ lang, key }: SavedSynonym) {
    const group = { lang, key };
    const save = !isSaved(group);
    const add = (list: SavedSynonym[]) => (list.some((g) => same(g, group)) ? list : [group, ...list]);
    const remove = (list: SavedSynonym[]) => list.filter((g) => !same(g, group));
    setGroups(save ? add : remove);
    setNotice(null);
    // Only the latest click on a group may revert it; an older failure must not undo a newer click.
    const id = `${lang}\u0000${key}`;
    const version = (latest.current.get(id) ?? 0) + 1;
    latest.current.set(id, version);
    const revert = (why: SavedNotice) => {
      if (latest.current.get(id) !== version) return;
      setGroups(save ? remove : add);
      setNotice(why);
    };
    setSavedSynonym(group, save)
      .then((result) => {
        if (result !== "ok") revert(result === "full" ? "full" : "failed");
      })
      .catch(() => revert("failed"));
  }

  return { groups, isSaved, toggle, notice };
}
