"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { deleteMyData } from "../actions/account";
import { Bi } from "../Bi";
import { secondaryBtn } from "../styles";

const dangerBtn =
  "min-h-12 rounded-xl bg-red-700 px-6 py-3 font-semibold text-white transition-colors hover:bg-red-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 disabled:opacity-60 dark:bg-red-400 dark:text-slate-900 dark:hover:bg-red-300 dark:focus-visible:outline-red-400";

type State = "idle" | "confirm" | "deleting" | "error";

/** "Delete my data" with a confirmation step. Afterwards signs out and shows /stats?deleted=1. */
export function DeleteMyData() {
  const router = useRouter();
  const [state, setState] = useState<State>("idle");
  const openRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLParagraphElement>(null);
  // Focus follows the step: the warning when it opens, the button again on cancel.
  const prevState = useRef<State>(state);
  useEffect(() => {
    if (state === "confirm" && prevState.current === "idle") confirmRef.current?.focus();
    if (state === "idle" && prevState.current === "confirm") openRef.current?.focus();
    prevState.current = state;
  }, [state]);

  async function confirmDelete() {
    if (state === "deleting") return;
    setState("deleting");
    let deleted: boolean;
    try {
      deleted = await deleteMyData();
    } catch {
      setState("error");
      return;
    }
    // The session row is gone (or had already expired); this clears the cookie and the header's session.
    await authClient.signOut().catch(() => {});
    router.replace(deleted ? "/stats?deleted=1" : "/stats");
  }

  if (state === "idle") {
    return (
      <button ref={openRef} type="button" className={secondaryBtn} onClick={() => setState("confirm")}>
        <Bi fi="Poista tietoni" en="Delete my data" />
      </button>
    );
  }

  const busy = state === "deleting";
  return (
    <div className="flex flex-col gap-4 rounded-xl border-2 border-red-700 p-4 dark:border-red-400">
      <p ref={confirmRef} tabIndex={-1} className="outline-none">
        <span lang="fi" className="block">
          Tämä poistaa pysyvästi tilisi, kierroksesi, kertauslistasi, omat sanasi ja omat synonyymisi.
        </span>
        <span className="block">
          This permanently deletes your account, rounds, review list, starred words and starred synonyms.
        </span>
      </p>
      {state === "error" && (
        <p role="alert" className="text-red-700 dark:text-red-400">
          <Bi fi="Poistaminen epäonnistui. Yritä uudelleen." en="Deleting failed. Please try again." />
        </p>
      )}
      <div className="flex flex-col gap-2 sm:flex-row">
        {/* aria-disabled, not disabled: the focused button must keep focus while deleting. */}
        <button type="button" className={dangerBtn} aria-disabled={busy} onClick={confirmDelete}>
          {busy ? (
            <Bi fi="Poistetaan…" en="Deleting…" />
          ) : (
            <Bi fi="Poista pysyvästi" en="Delete permanently" />
          )}
        </button>
        <button type="button" className={secondaryBtn} disabled={busy} onClick={() => setState("idle")}>
          <Bi fi="Peruuta" en="Cancel" />
        </button>
      </div>
    </div>
  );
}
