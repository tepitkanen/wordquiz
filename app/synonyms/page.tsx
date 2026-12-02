import type { Metadata } from "next";
import Link from "next/link";
import { SYNONYM_LANG_LABELS, SYNONYM_LANGS } from "@/lib/synonyms";
import { Bi } from "../Bi";
import { Breadcrumb } from "../Breadcrumb";
import { choiceLink } from "../styles";

export const metadata: Metadata = { title: "Synonyymit / Synonyms – Sanavisa" };

export default function SynonymsPage() {
  return (
    <main className="flex flex-1 items-start justify-center px-4 py-12 sm:items-center">
      <div className="flex w-full max-w-xl flex-col gap-8">
        <Breadcrumb label="Murupolku / Breadcrumb" items={[{ href: "/", label: <Bi fi="Etusivu" en="Home" /> }]} />
        <h1 className="text-center text-4xl font-bold tracking-tight">
          <Bi fi="Synonyymit" en="Synonyms" />
        </h1>
        <nav aria-label="Kieli / Language" className="flex flex-col gap-3">
          {SYNONYM_LANGS.map((lang) => (
            <Link key={lang} href={`/synonyms/${lang}`} prefetch={true} lang={lang} className={choiceLink}>
              {SYNONYM_LANG_LABELS[lang]}
            </Link>
          ))}
        </nav>
      </div>
    </main>
  );
}
