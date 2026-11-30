import type { ReactNode } from "react";

/**
 * Star toggle for "My words". A real button with aria-pressed; the accessible
 * name is `label: word`, with the word tagged in its own language.
 */
export function StarButton({
  saved,
  onClick,
  label,
  word,
  wordLang,
}: {
  saved: boolean;
  onClick: () => void;
  label: ReactNode;
  word: string;
  wordLang: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={saved}
      onClick={onClick}
      className="inline-flex min-h-10 min-w-10 shrink-0 items-center justify-center rounded-lg text-2xl leading-none text-accent-800 transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-800 dark:text-accent-300 dark:hover:bg-slate-700 dark:focus-visible:outline-accent-300"
    >
      <span aria-hidden="true">{saved ? "★" : "☆"}</span>
      <span className="sr-only">
        {label}: <span lang={wordLang}>{word}</span>
      </span>
    </button>
  );
}
