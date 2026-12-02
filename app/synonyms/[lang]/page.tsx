import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { isSynonymLang, SYNONYM_LANGS } from "@/lib/synonyms";
import SynonymQuiz from "../../SynonymQuiz";

export const metadata: Metadata = { title: "Synonyymit / Synonyms – Sanavisa" };

// Prerender both languages; unknown ones are rejected by notFound() below.
export function generateStaticParams() {
  return SYNONYM_LANGS.map((lang) => ({ lang }));
}

export default function SynonymQuizPage({ params }: PageProps<"/synonyms/[lang]">) {
  return (
    <main className="flex flex-1 items-start justify-center px-4 py-12 sm:items-center">
      <div className="w-full max-w-xl">
        {/* Reading params inside Suspense keeps the page shell instant on navigation. */}
        <Suspense fallback={null}>
          <SynonymQuizForLang params={params} />
        </Suspense>
      </div>
    </main>
  );
}

async function SynonymQuizForLang({ params }: Pick<PageProps<"/synonyms/[lang]">, "params">) {
  const { lang } = await params;
  if (!isSynonymLang(lang)) notFound();
  return <SynonymQuiz lang={lang} />;
}
