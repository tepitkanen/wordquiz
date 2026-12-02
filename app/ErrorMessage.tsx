"use client";

import { useEffect, useRef } from "react";
import { Bi } from "./Bi";
import { Logo } from "./Logo";
import { primaryBtn, secondaryBtn } from "./styles";

/**
 * Shared content of the error boundaries (`error.tsx`, `global-error.tsx`).
 * Bilingual, since the direction isn't known. The error itself is only logged, never shown.
 */
export function ErrorMessage({ error, retry }: { error: unknown; retry: () => void }) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    console.error(error);
  }, [error]);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <main className="flex flex-1 items-start justify-center px-4 py-12 sm:items-center">
      <div role="alert" className="flex w-full max-w-xl flex-col items-center gap-6 text-center">
        <Logo className="h-24 w-auto" />
        <h1 ref={headingRef} tabIndex={-1} className="text-3xl font-bold tracking-tight focus:outline-none">
          <Bi fi="Jokin meni pieleen" en="Something went wrong" />
        </h1>
        <p className="text-slate-600 dark:text-slate-400">
          <Bi fi="Yritä uudelleen tai palaa etusivulle." en="Try again or go back to the home page." />
        </p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <button type="button" onClick={() => retry()} className={primaryBtn}>
            <Bi fi="Yritä uudelleen" en="Try again" />
          </button>
          {/* A plain link (full page load), so it works even if client navigation is what broke. */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/" className={`${secondaryBtn} inline-flex items-center justify-center`}>
            <Bi fi="Etusivulle" en="Home" />
          </a>
        </div>
      </div>
    </main>
  );
}
