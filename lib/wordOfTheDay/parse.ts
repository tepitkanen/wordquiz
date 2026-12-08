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

/** A word of the day from Wordnik (https://developer.wordnik.com/), validated. */
export type EnglishWord = {
  word: string;
  partOfSpeech?: string;
  definition: string;
  /** The definition's `source` exactly as Wordnik sends it; their terms require it unaltered. */
  definitionSource?: string;
  note?: string;
  example?: string;
  /** Where the example is quoted from; their terms forbid dropping it. Set whenever `example` is. */
  exampleSource?: { title: string; url?: string };
  sourceUrl: string;
};

const MAX_LABEL = 40;
const MAX_TITLE = 120;

/** An http(s) URL as a string, or undefined; anything else (javascript: etc.) is dropped. */
function webUrl(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : undefined;
  } catch {
    return undefined;
  }
}

function record(value: unknown): Record<string, unknown> | undefined {
  return typeof value === "object" && value !== null ? (value as Record<string, unknown>) : undefined;
}

/** Like `text`, with markup such as `<xref>` removed first. */
function plainText(value: unknown, max: number): string | undefined {
  return typeof value === "string" ? text(value.replace(/<[^>]*>/g, ""), max) : undefined;
}

/**
 * Turns an untrusted Wordnik wordOfTheDay response into an EnglishWord, or null if the
 * word or a definition is missing (an unpublished date returns `{}`). The source link
 * is built from the word, never taken from the response.
 */
export function parseWordnik(json: unknown): EnglishWord | null {
  const data = record(json);
  if (!data) return null;

  const word = text(data.word, MAX_WORD);
  if (!word) return null;

  const definitions = Array.isArray(data.definitions) ? data.definitions : [];
  let entry: Record<string, unknown> | undefined;
  let definition: string | undefined;
  for (const d of definitions) {
    entry = record(d);
    definition = plainText(entry?.text, MAX_TEXT);
    if (definition) break;
  }
  if (!definition || !entry) return null;

  // The first example that has both text and a source (title or link) to credit.
  let example: string | undefined;
  let exampleSource: EnglishWord["exampleSource"];
  for (const e of Array.isArray(data.examples) ? data.examples : []) {
    const ex = record(e);
    const exText = plainText(ex?.text, MAX_TEXT);
    const url = webUrl(ex?.url);
    const title = plainText(ex?.title, MAX_TITLE) ?? (url && new URL(url).hostname);
    if (exText && title) {
      example = exText;
      exampleSource = { title, ...(url && { url }) };
      break;
    }
  }

  const partOfSpeech = text(entry.partOfSpeech, MAX_LABEL);
  const definitionSource = text(entry.source, MAX_LABEL);
  const note = plainText(data.note, MAX_TEXT);
  return {
    word,
    ...(partOfSpeech && { partOfSpeech }),
    definition,
    ...(definitionSource && { definitionSource }),
    ...(note && { note }),
    ...(example && { example, exampleSource }),
    sourceUrl: `https://www.wordnik.com/words/${encodeURIComponent(word)}`,
  };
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
