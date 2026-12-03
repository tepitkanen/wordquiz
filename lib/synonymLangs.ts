// Synonym languages and their labels, without the synonym data (lib/synonyms.ts),
// so client code like the stats page's list can use them without shipping the JSON.

/** A synonym quiz is in one language: Finnish words or English words. */
export const SYNONYM_LANGS = ["fi", "en"] as const;
export type SynonymLang = (typeof SYNONYM_LANGS)[number];

export const SYNONYM_LANG_LABELS: Record<SynonymLang, string> = {
  fi: "Suomi → suomi",
  en: "English → English",
};

/** True if a string from the URL is a known synonym language. */
export function isSynonymLang(s: string): s is SynonymLang {
  return (SYNONYM_LANGS as readonly string[]).includes(s);
}
