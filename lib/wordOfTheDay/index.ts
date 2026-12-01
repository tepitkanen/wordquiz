import { connection } from "next/server";
import { cacheLife } from "next/cache";
import { fallbackWord, helsinkiDateKey, type FallbackWord } from "./fallback";
import { parseSuomiSanakirja, type FinnishWord } from "./parse";

export type WotdCard = ({ kind: "api" } & FinnishWord) | ({ kind: "list" } & FallbackWord);

const WOD_URL = "https://www.suomisanakirja.fi/wod.php";

/**
 * Today's Finnish word of the day (server only). Never throws: if the API fails,
 * it returns a word from the app's own lists instead.
 */
export async function getFinnishWordOfTheDay(): Promise<WotdCard> {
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
