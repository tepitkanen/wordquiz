import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/server", () => ({ connection: vi.fn(async () => {}) }));
vi.mock("next/cache", () => ({ cacheLife: vi.fn() }));

import { getFinnishWordOfTheDay } from ".";
import { fallbackWord } from "./fallback";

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
