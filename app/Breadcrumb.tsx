import Link from "next/link";
import type { ReactNode } from "react";
import { textLink } from "./styles";

/** Links back up the page hierarchy, separated by ›. Lists only the pages above the current one. */
export function Breadcrumb({ items, label }: { items: { href: string; label: ReactNode }[]; label: string }) {
  return (
    <nav aria-label={label}>
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
        {items.map((item, i) => (
          <li key={item.href} className="flex items-center gap-2">
            {i > 0 && (
              <span aria-hidden="true" className="text-slate-500 dark:text-slate-400">
                ›
              </span>
            )}
            <Link href={item.href} className={textLink}>
              {item.label}
            </Link>
          </li>
        ))}
      </ol>
    </nav>
  );
}
