/** A word of the day from Suomi Sanakirja (https://www.suomisanakirja.fi/sivu/api), validated. */
export type FinnishWord = {
  word: string;
  definition: string;
  synonyms: string[];
  example?: string;
  sourceUrl: string;
};

export const SOURCE_HOME = "https://www.suomisanakirja.fi/";
const SOURCE_HOST = "www.suomisanakirja.fi";

const MAX_WORD = 60;
const MAX_TEXT = 400;
const MAX_SYNONYMS = 8;

/** A trimmed, non-empty string capped at `max` characters, or undefined. */
function text(value: unknown, max: number): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  return trimmed.length > max ? `${trimmed.slice(0, max - 1).trimEnd()}…` : trimmed;
}

function sourceUrl(value: unknown): string {
  if (typeof value !== "string") return SOURCE_HOME;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname === SOURCE_HOST ? url.href : SOURCE_HOME;
  } catch {
    return SOURCE_HOME;
  }
}

/**
 * Turns an untrusted wod.php response into a FinnishWord, or null if the word or
 * definition is missing. Text is only ever rendered as plain React text.
 */
export function parseSuomiSanakirja(json: unknown): FinnishWord | null {
  if (typeof json !== "object" || json === null) return null;
  const data = json as Record<string, unknown>;

  const word = text(data.word, MAX_WORD);
  const definition = text(data.definition, MAX_TEXT);
  if (!word || !definition) return null;

  const seen = new Set([word.toLowerCase()]);
  const synonyms: string[] = [];
  for (const s of Array.isArray(data.synonyms) ? data.synonyms : []) {
    const synonym = text(s, MAX_WORD);
    if (!synonym || seen.has(synonym.toLowerCase())) continue;
    seen.add(synonym.toLowerCase());
    synonyms.push(synonym);
    if (synonyms.length === MAX_SYNONYMS) break;
  }

  const example = text(data.example, MAX_TEXT);
  return {
    word,
    definition,
    synonyms,
    ...(example && { example }),
    sourceUrl: sourceUrl(data.url),
  };
}
