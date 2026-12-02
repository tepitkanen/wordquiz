import type { ReactNode } from "react";

/**
 * A collapsed-by-default card section with a count in its summary. Native <details>
 * is keyboard and screen-reader friendly; sections can be nested.
 */
export function Collapsible({ label, count, children }: { label: ReactNode; count: number; children: ReactNode }) {
  return (
    <details className="rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800">
      <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 rounded-xl px-4 py-2 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-800 dark:focus-visible:outline-accent-300 [&::-webkit-details-marker]:hidden">
        {/* Only its own <details> turns the arrow (group-open would also react to an open parent). */}
        <span aria-hidden="true" className="transition-transform [details[open]>summary>&]:rotate-90">
          ▸
        </span>
        <span>
          {label} ({count})
        </span>
      </summary>
      <div className="border-t border-slate-200 dark:border-slate-700">{children}</div>
    </details>
  );
}
