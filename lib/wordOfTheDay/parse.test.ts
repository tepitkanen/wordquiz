import { describe, expect, it } from "vitest";
import { parseSuomiSanakirja, SOURCE_HOME } from "./parse";

// wod.php response as fetched on 1.12.2026.
const HAIKEA = {
  date: "Tiistai 1.12.2026",
  word: "haikea",
  definition: "melankolinen, surumielinen, nostalgian tunne",
  synonyms: ["alakuloinen", "ankea", "apea", "kaihoisa", "surumielinen", "katkera", "raskas", "tuskainen"],
  example: "Hänellä on haikea ilme kasvoillaan.",
  url: "https://www.suomisanakirja.fi/haikea",
};

describe("parseSuomiSanakirja", () => {
  it("parses a valid response", () => {
    expect(parseSuomiSanakirja(HAIKEA)).toEqual({
      word: "haikea",
      definition: "melankolinen, surumielinen, nostalgian tunne",
      synonyms: HAIKEA.synonyms,
      example: "Hänellä on haikea ilme kasvoillaan.",
      sourceUrl: "https://www.suomisanakirja.fi/haikea",
    });
  });

  it.each([
    ["missing word", { ...HAIKEA, word: undefined }],
    ["empty word", { ...HAIKEA, word: "  " }],
    ["missing definition", { ...HAIKEA, definition: undefined }],
    ["non-string definition", { ...HAIKEA, definition: 42 }],
    ["null body", null],
    ["string body", "haikea"],
  ])("rejects %s", (_, json) => {
    expect(parseSuomiSanakirja(json)).toBeNull();
  });

  it("caps overlong text", () => {
    const parsed = parseSuomiSanakirja({ ...HAIKEA, definition: "a".repeat(1000), example: "b".repeat(1000) })!;
    expect(parsed.definition.length).toBeLessThanOrEqual(400);
    expect(parsed.definition.endsWith("…")).toBe(true);
    expect(parsed.example!.length).toBeLessThanOrEqual(400);
  });

  it.each([
    ["another host", "https://evil.example/haikea"],
    ["a look-alike host", "https://www.suomisanakirja.fi.evil.example/"],
    ["plain http", "http://www.suomisanakirja.fi/haikea"],
    ["a javascript: URL", "javascript:alert(1)"],
    ["not a URL", "haikea"],
    ["a non-string", 5],
  ])("replaces a source link to %s with the home page", (_, url) => {
    expect(parseSuomiSanakirja({ ...HAIKEA, url })!.sourceUrl).toBe(SOURCE_HOME);
  });

  it("drops the word itself, duplicates, non-strings and empties from synonyms, and caps them", () => {
    const synonyms = ["kumulatiivinen", "Kertyvä", "kertyvä", 7, " ", "kasautuva", ...Array(20).fill(0).map((_, i) => `s${i}`)];
    const parsed = parseSuomiSanakirja({ ...HAIKEA, word: "kumulatiivinen", synonyms })!;
    expect(parsed.synonyms[0]).toBe("Kertyvä");
    expect(parsed.synonyms[1]).toBe("kasautuva");
    expect(parsed.synonyms).not.toContain("kumulatiivinen");
    expect(parsed.synonyms).toHaveLength(8);
  });

  it("omits an empty example and handles missing synonyms", () => {
    const parsed = parseSuomiSanakirja({ ...HAIKEA, example: "", synonyms: undefined })!;
    expect(parsed).not.toHaveProperty("example");
    expect(parsed.synonyms).toEqual([]);
  });
});
