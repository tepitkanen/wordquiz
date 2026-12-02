import type { Metadata } from "next";
import Link from "next/link";
import { DIRECTIONS, DIRECTION_LABELS } from "@/lib/quiz";
import { Bi } from "../Bi";
import { Breadcrumb } from "../Breadcrumb";
import { choiceLink } from "../styles";

export const metadata: Metadata = { title: "Käännökset / Translations – Sanavisa" };

export default function TranslationsPage() {
  return (
    <main className="flex flex-1 items-start justify-center px-4 py-12 sm:items-center">
      <div className="flex w-full max-w-xl flex-col gap-8">
        <Breadcrumb label="Murupolku / Breadcrumb" items={[{ href: "/", label: <Bi fi="Etusivu" en="Home" /> }]} />
        <h1 className="text-center text-4xl font-bold tracking-tight">
          <Bi fi="Käännökset" en="Translations" />
        </h1>
        <nav aria-label="Suunta / Direction" className="flex flex-col gap-3">
          {DIRECTIONS.map((d) => (
            <Link key={d} href={`/quiz/${d}`} prefetch={true} className={choiceLink}>
              {DIRECTION_LABELS[d]}
            </Link>
          ))}
        </nav>
      </div>
    </main>
  );
}
