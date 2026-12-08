import { describe, expect, it } from "vitest";
import { parseSuomiSanakirja, parseWordnik, SOURCE_HOME } from "./parse";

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

// Wordnik wordOfTheDay response as fetched on 8.12.2026 (shortened).
const CAPTIOUS = {
  _id: "6b0cade13041027ce61a2d91",
  word: "captious",
  publishDate: "2026-12-08T03:00:00.000Z",
  contentProvider: { name: "wordnik", id: 711 },
  note: "This word comes from the Latin 'capere,' to seize.",
  htmlExtra: "",
  pdd: "2026-12-08",
  definitions: [
    {
      text: "Apt to notice and make much of unimportant faults or defects; disposed to find fault or raise objections; prone to cavil; difficult to please; faultfinding; touchy.",
      partOfSpeech: "adjective",
      source: "century",
      note: null,
    },
    { text: "Capable of receiving; capacious.", partOfSpeech: "adjective", source: "century", note: null },
  ],
  examples: [
    {
      url: "http://www.gutenberg.org/dirs/8/9/4/8941/8941-8.txt",
      text: "Well, my lord, I don't think I could be called captious for saying that the world has not gone over well with me.",
      title: "Lord Kilgobbin",
      id: 1161738570,
    },
  ],
};

describe("parseWordnik", () => {
  it("parses a valid response, taking the first definition and example", () => {
    expect(parseWordnik(CAPTIOUS)).toEqual({
      word: "captious",
      partOfSpeech: "adjective",
      definition: CAPTIOUS.definitions[0].text,
      definitionSource: "century",
      note: CAPTIOUS.note,
      example: CAPTIOUS.examples[0].text,
      exampleSource: { title: "Lord Kilgobbin", url: CAPTIOUS.examples[0].url },
      sourceUrl: "https://www.wordnik.com/words/captious",
    });
  });

  it("only uses an example it can credit, skipping ones with no title or link", () => {
    const parsed = parseWordnik({
      ...CAPTIOUS,
      examples: [{ text: "No source." }, { text: "Credited.", title: "A Book" }],
    })!;
    expect(parsed.example).toBe("Credited.");
    expect(parsed.exampleSource).toEqual({ title: "A Book" });
  });

  it("drops an example when none can be credited", () => {
    const parsed = parseWordnik({ ...CAPTIOUS, examples: [{ text: "No source.", url: "javascript:alert(1)" }] })!;
    expect(parsed).not.toHaveProperty("example");
    expect(parsed).not.toHaveProperty("exampleSource");
  });

  it("names an untitled example by its link's host, and drops non-web links", () => {
    expect(parseWordnik({ ...CAPTIOUS, examples: [{ text: "x", url: "https://www.example.com/a" }] })!.exampleSource).toEqual({
      title: "www.example.com",
      url: "https://www.example.com/a",
    });
    expect(parseWordnik({ ...CAPTIOUS, examples: [{ text: "x", title: "T", url: "javascript:alert(1)" }] })!.exampleSource).toEqual({
      title: "T",
    });
  });

  it.each([
    ["an unpublished date ({})", {}],
    ["missing word", { ...CAPTIOUS, word: undefined }],
    ["no definitions", { ...CAPTIOUS, definitions: [] }],
    ["definitions not an array", { ...CAPTIOUS, definitions: "touchy" }],
    ["only empty definitions", { ...CAPTIOUS, definitions: [{ text: " " }, null, 5] }],
    ["null body", null],
  ])("rejects %s", (_, json) => {
    expect(parseWordnik(json)).toBeNull();
  });

  it("skips empty definitions and takes the part of speech and source from the one it uses", () => {
    const parsed = parseWordnik({
      ...CAPTIOUS,
      definitions: [{ text: "", partOfSpeech: "noun" }, { text: "Second.", partOfSpeech: "verb", source: "wiktionary" }],
    })!;
    expect(parsed).toMatchObject({ definition: "Second.", partOfSpeech: "verb", definitionSource: "wiktionary" });
  });

  it("strips markup tags from text", () => {
    const parsed = parseWordnik({
      ...CAPTIOUS,
      definitions: [{ text: "See <xref>cavil</xref>.", source: "century" }],
      note: "<em>Latin</em> root.",
    })!;
    expect(parsed.definition).toBe("See cavil.");
    expect(parsed.note).toBe("Latin root.");
  });

  it("caps overlong text", () => {
    const parsed = parseWordnik({ ...CAPTIOUS, definitions: [{ text: "a".repeat(1000) }], note: "b".repeat(1000) })!;
    expect(parsed.definition.length).toBeLessThanOrEqual(400);
    expect(parsed.note!.length).toBeLessThanOrEqual(400);
  });

  it("omits optional fields that are missing or the wrong type", () => {
    const parsed = parseWordnik({
      word: "captious",
      definitions: [{ text: "Touchy.", partOfSpeech: 3, source: null }],
      note: "",
      examples: [{ text: 7 }],
    })!;
    expect(parsed).toEqual({ word: "captious", definition: "Touchy.", sourceUrl: "https://www.wordnik.com/words/captious" });
  });

  it("builds the word-page link from the word, encoded, never from the response", () => {
    const parsed = parseWordnik({ ...CAPTIOUS, word: "red herring", url: "https://evil.example/" })!;
    expect(parsed.sourceUrl).toBe("https://www.wordnik.com/words/red%20herring");
  });
});
