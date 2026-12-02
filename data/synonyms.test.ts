import { describe, expect, it } from "vitest";
import fi from "./synonyms/fi.json";
import en from "./synonyms/en.json";
import { DIFFICULTIES } from "@/lib/levels";

const POS = ["verb", "adj", "noun", "adv"];
type Group = { pos: string; words: string[]; hint?: string };
type Tiered = Record<(typeof DIFFICULTIES)[number], Group[]>;

const langs: Record<string, Tiered> = { fi, en };

describe.each(Object.entries(langs))("%s synonyms", (lang, tiers) => {
  describe.each(DIFFICULTIES)("%s tier", (difficulty) => {
    const groups = tiers[difficulty];

    it("has 150 groups", () => {
      expect(groups).toHaveLength(150);
    });

    it("has 2–4 trimmed, lowercase, distinct words per group", () => {
      for (const g of groups) {
        const label = JSON.stringify(g);
        expect(g.words.length, label).toBeGreaterThanOrEqual(2);
        expect(g.words.length, label).toBeLessThanOrEqual(4);
        for (const w of g.words) {
          expect(w.length, label).toBeGreaterThan(0);
          expect(w, label).toBe(w.trim());
          expect(w, label).toBe(w.toLowerCase());
        }
        expect(new Set(g.words).size, label).toBe(g.words.length);
      }
    });

    it("has a valid part of speech and an optional non-empty hint", () => {
      for (const g of groups) {
        expect(POS, JSON.stringify(g)).toContain(g.pos);
        if ("hint" in g) {
          expect(typeof g.hint).toBe("string");
          expect(g.hint!.length, JSON.stringify(g)).toBeGreaterThan(0);
          expect(g.hint, JSON.stringify(g)).toBe(g.hint!.trim());
        }
      }
    });

    it("has at least 10 groups for each part of speech it uses", () => {
      const counts: Record<string, number> = {};
      for (const g of groups) counts[g.pos] = (counts[g.pos] ?? 0) + 1;
      for (const [pos, n] of Object.entries(counts)) {
        expect(n, `${pos} groups`).toBeGreaterThanOrEqual(10);
      }
    });

    if (lang === "en") {
      it("writes verbs as 'to …' and nothing else that way", () => {
        for (const g of groups) {
          for (const w of g.words) {
            expect(w.startsWith("to "), JSON.stringify(g)).toBe(g.pos === "verb");
          }
        }
      });
    }
  });

  it("uses no word in two groups, across all tiers", () => {
    const seen = new Map<string, string>();
    const dups: string[] = [];
    for (const d of DIFFICULTIES) {
      tiers[d].forEach((g, i) => {
        for (const w of g.words) {
          if (seen.has(w)) dups.push(`${w} (${seen.get(w)} and ${d}#${i})`);
          seen.set(w, `${d}#${i}`);
        }
      });
    }
    expect(dups).toEqual([]);
  });
});
