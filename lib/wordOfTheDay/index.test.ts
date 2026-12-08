import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/server", () => ({ connection: vi.fn(async () => {}) }));
vi.mock("next/cache", () => ({ cacheLife: vi.fn() }));

import { getEnglishWordOfTheDay, getFinnishWordOfTheDay } from ".";
import { englishFallbackWord, fallbackWord } from "./fallback";

const HAIKEA = {
  word: "haikea",
  definition: "melankolinen, surumielinen, nostalgian tunne",
  synonyms: ["alakuloinen"],
  example: "Hänellä on haikea ilme kasvoillaan.",
  url: "https://www.suomisanakirja.fi/haikea",
};

const fetchMock = vi.fn();

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-01T10:00:00Z"));
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.useRealTimers();
  fetchMock.mockReset();
});

describe("getFinnishWordOfTheDay", () => {
  it("returns the API word on success", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify(HAIKEA)));
    expect(await getFinnishWordOfTheDay()).toEqual({
      kind: "api",
      word: "haikea",
      definition: HAIKEA.definition,
      synonyms: ["alakuloinen"],
      example: HAIKEA.example,
      sourceUrl: HAIKEA.url,
    });
    expect(fetchMock).toHaveBeenCalledWith("https://www.suomisanakirja.fi/wod.php", expect.anything());
  });

  it.each([
    ["an HTTP error", () => fetchMock.mockResolvedValue(new Response("oops", { status: 500 }))],
    ["a timeout", () => fetchMock.mockRejectedValue(new DOMException("timed out", "TimeoutError"))],
    ["a non-JSON body", () => fetchMock.mockResolvedValue(new Response("<html>"))],
    ["a body without a word", () => fetchMock.mockResolvedValue(new Response(JSON.stringify({ definition: "x" })))],
  ])("falls back to a list word on %s", async (_, setup) => {
    setup();
    expect(await getFinnishWordOfTheDay()).toEqual({ kind: "list", ...fallbackWord("2026-12-01") });
  });
});

const CAPTIOUS = {
  word: "captious",
  note: "From the Latin.",
  definitions: [{ text: "Apt to notice unimportant faults.", partOfSpeech: "adjective", source: "century" }],
  examples: [{ text: "He was captious.", title: "A book", url: "http://example.com/" }],
};
const KEY = "test-key-123";

describe("getEnglishWordOfTheDay", () => {
  beforeEach(() => vi.stubEnv("WORDNIK_API_KEY", KEY));

  it("returns the parsed Wordnik word for today's Helsinki date", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify(CAPTIOUS)));
    expect(await getEnglishWordOfTheDay()).toEqual({
      kind: "api",
      word: "captious",
      partOfSpeech: "adjective",
      definition: CAPTIOUS.definitions[0].text,
      definitionSource: "century",
      note: "From the Latin.",
      example: "He was captious.",
      exampleSource: { title: "A book", url: "http://example.com/" },
      sourceUrl: "https://www.wordnik.com/words/captious",
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const url = new URL(fetchMock.mock.calls[0][0]);
    expect(url.origin + url.pathname).toBe("https://api.wordnik.com/v4/words.json/wordOfTheDay");
    expect(url.searchParams.get("date")).toBe("2026-12-01");
    expect(url.searchParams.get("api_key")).toBe(KEY);
  });

  it("uses the previous day's word before today's is published", async () => {
    fetchMock
      .mockResolvedValueOnce(new Response("{}"))
      .mockResolvedValueOnce(new Response(JSON.stringify(CAPTIOUS)));
    expect(await getEnglishWordOfTheDay()).toMatchObject({ kind: "api", word: "captious" });
    expect(new URL(fetchMock.mock.calls[1][0]).searchParams.get("date")).toBe("2026-11-30");
  });

  it.each([
    ["an HTTP error", () => fetchMock.mockResolvedValue(new Response("oops", { status: 401 }))],
    ["a timeout", () => fetchMock.mockRejectedValue(new DOMException("timed out", "TimeoutError"))],
    ["a non-JSON body", () => fetchMock.mockResolvedValue(new Response("<html>"))],
    ["no word on either day", () => fetchMock.mockImplementation(async () => new Response("{}"))],
  ])("falls back to a list word on %s", async (_, setup) => {
    setup();
    expect(await getEnglishWordOfTheDay()).toEqual({ kind: "list", ...englishFallbackWord("2026-12-01") });
  });

  it("falls back without calling Wordnik when there is no key", async () => {
    vi.stubEnv("WORDNIK_API_KEY", "");
    expect(await getEnglishWordOfTheDay()).toEqual({ kind: "list", ...englishFallbackWord("2026-12-01") });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("never puts the key in what it returns", async () => {
    fetchMock.mockRejectedValue(new TypeError(`fetch failed for ?api_key=${KEY}`));
    expect(JSON.stringify(await getEnglishWordOfTheDay())).not.toContain(KEY);
    fetchMock.mockResolvedValue(new Response(JSON.stringify(CAPTIOUS)));
    expect(JSON.stringify(await getEnglishWordOfTheDay())).not.toContain(KEY);
  });
});
