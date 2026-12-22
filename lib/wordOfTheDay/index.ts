import { connection } from "next/server";
import { cacheLife } from "next/cache";
import { dayNumber, englishFallbackWord, fallbackWord, helsinkiDateKey, type FallbackWord } from "./fallback";
import { parseSuomiSanakirja, parseWordnik, type EnglishWord, type FinnishWord } from "./parse";

export type FinnishCard = ({ kind: "api" } & FinnishWord) | ({ kind: "list" } & FallbackWord);
export type EnglishCard = ({ kind: "api" } & EnglishWord) | ({ kind: "list" } & FallbackWord);

const WOD_URL = "https://www.suomisanakirja.fi/wod.php";
const WORDNIK_URL = "https://api.wordnik.com/v4/words.json/wordOfTheDay";

/**
 * Today's Finnish word of the day (server only). Never throws: if the API fails,
 * it returns a word from the app's own lists instead.
 */
export async function getFinnishWordOfTheDay(): Promise<FinnishCard> {
  // Wait for a real request, so the build doesn't bake in the build day's word.
  await connection();
  const dateKey = helsinkiDateKey(new Date());
  try {
    return { kind: "api", ...(await fetchFinnishWord(dateKey)) };
  } catch {
    return { kind: "list", ...fallbackWord(dateKey) };
  }
}

/**
 * Cached per Helsinki date, so the API is called about once a day. Failures throw,
 * so they aren't cached and the next request tries again.
 */
async function fetchFinnishWord(dateKey: string): Promise<FinnishWord> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 3600, expire: 172_800 });
  void dateKey; // Only the cache key.
  const res = await fetch(WOD_URL, { signal: AbortSignal.timeout(3000) });
  if (!res.ok) throw new Error(`wod.php ${res.status}`);
  const word = parseSuomiSanakirja(await res.json());
  if (!word) throw new Error("bad wod.php response");
  return word;
}

/**
 * Today's English word of the day from Wordnik (server only). Never throws: without
 * WORDNIK_API_KEY, or if the API fails, it returns a word from the app's own lists.
 */
export async function getEnglishWordOfTheDay(): Promise<EnglishCard> {
  await connection();
  const dateKey = helsinkiDateKey(new Date());
  if (!process.env.WORDNIK_API_KEY) return { kind: "list", ...englishFallbackWord(dateKey) };
  try {
    return { kind: "api", ...(await fetchEnglishWord(dateKey)) };
  } catch {
    return { kind: "list", ...englishFallbackWord(dateKey) };
  }
}

/**
 * Caches the parsed word (never the raw response) for at most an hour, shared by all
 * visitors: Wordnik confirmed by email (2026-12) that this is allowed under their terms
 * (2(e)). Don't cache the raw response or raise `expire` above an hour. Wordnik
 * publishes at 05:00 Helsinki time; before that, today's date returns `{}`, so it
 * shows the previous day's word until a refresh picks up the new one.
 */
async function fetchEnglishWord(dateKey: string): Promise<EnglishWord> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 1800, expire: 3600 });
  return (await fetchWordnik(dateKey)) ?? (await fetchWordnik(previousDay(dateKey))) ?? fail("no Wordnik word");
}

/** One Wordnik call. The key stays out of every error message. */
async function fetchWordnik(date: string): Promise<EnglishWord | null> {
  const url = `${WORDNIK_URL}?date=${date}&api_key=${encodeURIComponent(process.env.WORDNIK_API_KEY ?? "")}`;
  let res: Response;
  try {
    res = await fetch(url, { signal: AbortSignal.timeout(3000) });
  } catch {
    throw new Error("Wordnik request failed");
  }
  if (!res.ok) throw new Error(`Wordnik ${res.status}`);
  return parseWordnik(await res.json().catch(() => null));
}

function previousDay(dateKey: string): string {
  return new Date((dayNumber(dateKey) - 1) * 86_400_000).toISOString().slice(0, 10);
}

function fail(message: string): never {
  throw new Error(message);
}
