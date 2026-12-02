import { describe, expect, it } from "vitest";
import {
  SYNONYMS,
  buildSavedSynonymRound,
  buildSynonymRound,
  findSynonymGroup,
  groupKey,
  isSynonymLang,
  makeSynonymQuestion,
  parseSavedSynonymInput,
  type SynonymGroup,
} from "./synonyms";

const groups: SynonymGroup[] = [
  { pos: "adj", words: ["big", "large", "huge"] },
  { pos: "adj", words: ["small", "little"] },
  { pos: "adj", words: ["fast", "quick"], hint: "not slow" },
  { pos: "adj", words: ["sad", "unhappy"] },
  { pos: "adj", words: ["rich", "wealthy"] },
  { pos: "verb", words: ["to begin", "to start"] },
  { pos: "verb", words: ["to end", "to finish"] },
];

const groupOf = (word: string) => groups.findIndex((g) => g.words.includes(word));

describe("makeSynonymQuestion", () => {
  it("takes the prompt and the answer from the same group, as different words", () => {
    for (let n = 0; n < 50; n++) {
      const q = makeSynonymQuestion(groups, 0);
      expect(groups[0].words).toContain(q.prompt);
      expect(groups[0].words).toContain(q.correct);
      expect(q.prompt).not.toBe(q.correct);
    }
  });

  it("gives 4 unique options, the wrong ones from 3 different other groups of the same class", () => {
    for (let n = 0; n < 50; n++) {
      const q = makeSynonymQuestion(groups, 0);
      expect(q.options).toHaveLength(4);
      expect(new Set(q.options).size).toBe(4);
      expect(q.options).toContain(q.correct);
      const wrongGroups = q.options.filter((o) => o !== q.correct).map(groupOf);
      expect(new Set(wrongGroups).size).toBe(3);
      for (const g of wrongGroups) {
        expect(g).not.toBe(0);
        expect(groups[g].pos).toBe("adj");
      }
    }
  });

  it("falls back to other word classes when its own class is too small", () => {
    const q = makeSynonymQuestion(groups, 5); // only one other verb group
    const wrongGroups = q.options.filter((o) => o !== q.correct).map(groupOf);
    expect(new Set(wrongGroups).size).toBe(3);
    expect(wrongGroups).toContain(6);
  });

  it("lists the rest of the group in `others` and passes the hint through", () => {
    const q = makeSynonymQuestion(groups, 0);
    expect([q.prompt, q.correct, ...q.others].sort()).toEqual([...groups[0].words].sort());
    expect(q.hint).toBeUndefined();

    const two = makeSynonymQuestion(groups, 2);
    expect(two.others).toEqual([]);
    expect(two.hint).toBe("not slow");
  });

  it("uses every member of a group as the prompt over many runs", () => {
    const prompts = new Set<string>();
    for (let n = 0; n < 200; n++) prompts.add(makeSynonymQuestion(groups, 0).prompt);
    expect([...prompts].sort()).toEqual([...groups[0].words].sort());
  });
});

describe("buildSynonymRound", () => {
  it("asks `count` distinct groups", () => {
    const round = buildSynonymRound(groups, 5);
    expect(round).toHaveLength(5);
    expect(new Set(round.map((q) => groupOf(q.correct))).size).toBe(5);
  });

  it("works on the real lists", () => {
    const round = buildSynonymRound(SYNONYMS.fi.hard, 10);
    expect(round).toHaveLength(10);
    for (const q of round) expect(new Set(q.options).size).toBe(4);
  });
});

describe("starred groups", () => {
  const medium = SYNONYMS.en.medium[3];
  const key = groupKey(medium);

  it("keys a question by its group's first word", () => {
    expect(makeSynonymQuestion(groups, 2).key).toBe("fast");
  });

  it("finds a group by language and key", () => {
    expect(findSynonymGroup("en", key)).toEqual({ difficulty: "medium", index: 3, group: medium });
    expect(findSynonymGroup("fi", key)).toBeNull();
    expect(findSynonymGroup("en", "no such word")).toBeNull();
  });

  it("accepts only a known language and the key of a current group", () => {
    expect(parseSavedSynonymInput({ lang: "en", key })).toEqual({ lang: "en", key });
    // Any member other than the first isn't a key.
    expect(parseSavedSynonymInput({ lang: "en", key: medium.words[1] })).toBeNull();
    expect(parseSavedSynonymInput({ lang: "sv", key })).toBeNull();
    expect(parseSavedSynonymInput({ lang: "en", key: 1 })).toBeNull();
    expect(parseSavedSynonymInput(null)).toBeNull();
  });

  it("builds a My synonyms round from the starred groups, with wrong options from each group's own tier", () => {
    const keys = [...SYNONYMS.fi.easy.slice(0, 3), ...SYNONYMS.fi.hard.slice(0, 3)].map(groupKey);
    const round = buildSavedSynonymRound("fi", [...keys, "no such word"], 10);
    expect(round.map((q) => q.key).sort()).toEqual([...keys].sort());
    for (const q of round) {
      const tier = SYNONYMS.fi[findSynonymGroup("fi", q.key)!.difficulty].flatMap((g) => g.words);
      for (const o of q.options) expect(tier).toContain(o);
    }
    expect(buildSavedSynonymRound("fi", keys, 4)).toHaveLength(4);
  });
});

it("recognises the synonym languages", () => {
  expect(isSynonymLang("fi")).toBe(true);
  expect(isSynonymLang("en")).toBe(true);
  expect(isSynonymLang("sv")).toBe(false);
});
