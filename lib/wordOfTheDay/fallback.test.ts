import { describe, expect, it } from "vitest";
import {
  FALLBACK_POOL_SIZE,
  STEP,
  dayNumber,
  englishFallbackWord,
  fallbackIndex,
  fallbackWord,
  helsinkiDateKey,
} from "./fallback";

describe("helsinkiDateKey", () => {
  it("flips at Helsinki midnight: 22:00 UTC in winter", () => {
    expect(helsinkiDateKey(new Date("2026-12-01T21:59:59Z"))).toBe("2026-12-01");
    expect(helsinkiDateKey(new Date("2026-12-01T22:00:00Z"))).toBe("2026-12-02");
  });

  it("flips at Helsinki midnight: 21:00 UTC in summer", () => {
    expect(helsinkiDateKey(new Date("2026-07-01T20:59:59Z"))).toBe("2026-07-01");
    expect(helsinkiDateKey(new Date("2026-07-01T21:00:00Z"))).toBe("2026-07-02");
  });
});

describe("fallbackWord", () => {
  it("gives the same word for the same date and a different one the next day", () => {
    expect(fallbackWord("2026-12-01")).toEqual(fallbackWord("2026-12-01"));
    expect(fallbackWord("2026-12-02").word).not.toBe(fallbackWord("2026-12-01").word);
  });

  it("returns a Finnish word with its English gloss and level label", () => {
    const w = fallbackWord("2026-12-01");
    expect(w.word).toBeTruthy();
    expect(w.gloss).toBeTruthy();
    expect(["Helppo", "Keskitaso", "Vaikea"]).toContain(w.levelLabel);
  });

  it("visits every word once before repeating", () => {
    const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
    expect(gcd(STEP, FALLBACK_POOL_SIZE)).toBe(1);
    const start = dayNumber("2026-12-01");
    const seen = new Set<number>();
    for (let d = 0; d < FALLBACK_POOL_SIZE; d++) seen.add(fallbackIndex(start + d, FALLBACK_POOL_SIZE));
    expect(seen.size).toBe(FALLBACK_POOL_SIZE);
  });
});

describe("englishFallbackWord", () => {
  it("gives the same word for the same date and a different one the next day", () => {
    expect(englishFallbackWord("2026-12-01")).toEqual(englishFallbackWord("2026-12-01"));
    expect(englishFallbackWord("2026-12-02").word).not.toBe(englishFallbackWord("2026-12-01").word);
  });

  it("returns an English word with its Finnish gloss and English level label", () => {
    const w = englishFallbackWord("2026-12-01");
    expect(w.word).toBeTruthy();
    expect(w.gloss).toBeTruthy();
    expect(["Easy", "Medium", "Hard"]).toContain(w.levelLabel);
  });

  it("never shows the same pair as the Finnish card", () => {
    const start = dayNumber("2026-12-01");
    for (let d = 0; d < 400; d++) {
      const key = new Date((start + d) * 86_400_000).toISOString().slice(0, 10);
      const fi = fallbackWord(key);
      const en = englishFallbackWord(key);
      expect([en.gloss, en.word]).not.toEqual([fi.word, fi.gloss]);
    }
  });
});
