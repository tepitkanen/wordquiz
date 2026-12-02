import fi from "@/data/synonyms/fi.json";
import en from "@/data/synonyms/en.json";
import { DIFFICULTIES, type Difficulty } from "./levels";
import { shuffle, type Question } from "./quiz";

export type PartOfSpeech = "verb" | "adj" | "noun" | "adv";

/** 2–4 close synonyms. `hint` names the meaning when a word has several. */
export type SynonymGroup = { pos: PartOfSpeech; words: string[]; hint?: string };

/** A synonym quiz is in one language: Finnish words or English words. */
export const SYNONYM_LANGS = ["fi", "en"] as const;
export type SynonymLang = (typeof SYNONYM_LANGS)[number];

export const SYNONYM_LANG_LABELS: Record<SynonymLang, string> = {
  fi: "Suomi → suomi",
  en: "English → English",
};

/** True if a string from the URL is a known synonym language. */
export function isSynonymLang(s: string): s is SynonymLang {
  return (SYNONYM_LANGS as readonly string[]).includes(s);
}

export const SYNONYMS = { fi, en } as Record<SynonymLang, Record<Difficulty, SynonymGroup[]>>;

/**
 * `key` identifies the group (for starring); `hint` and `others` (its members besides
 * the prompt and the answer) are shown in the feedback.
 */
export type SynonymQuestion = Question & { key: string; hint?: string; others: string[] };

/**
 * A group's stable id: its first word. Unique within a language, because no word
 * is in two groups (data/synonyms.test.ts checks this).
 */
export const groupKey = (group: SynonymGroup) => group.words[0];

/** The most synonym groups a user can star into "My synonyms". */
export const MAX_SAVED_SYNONYMS = 500;

/** A starred group: its language and key. */
export type SavedSynonym = { lang: SynonymLang; key: string };

type GroupRef = { difficulty: Difficulty; index: number };
let refsByKey: Record<SynonymLang, Map<string, GroupRef>> | null = null;

/** Where a group sits in the word lists (its tier and index), or null if it's in none. */
export function findSynonymGroup(lang: SynonymLang, key: string): (GroupRef & { group: SynonymGroup }) | null {
  if (!refsByKey) {
    refsByKey = { fi: new Map(), en: new Map() };
    for (const l of SYNONYM_LANGS) {
      for (const difficulty of DIFFICULTIES) {
        SYNONYMS[l][difficulty].forEach((g, index) => refsByKey![l].set(groupKey(g), { difficulty, index }));
      }
    }
  }
  const ref = refsByKey[lang].get(key);
  return ref ? { ...ref, group: SYNONYMS[lang][ref.difficulty][ref.index] } : null;
}

/** Validates an untrusted starred group: a known language and the key of a current group. */
export function parseSavedSynonymInput(input: unknown): SavedSynonym | null {
  if (typeof input !== "object" || input === null) return null;
  const { lang, key } = input as Record<string, unknown>;
  if (typeof lang !== "string" || !isSynonymLang(lang) || typeof key !== "string") return null;
  return findSynonymGroup(lang, key) ? { lang, key } : null;
}

const OPTION_COUNT = 4;

const pickOne = <T>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)];

/**
 * Builds a question for groups[index]: two different members as the prompt and the
 * correct answer, plus one word from each of 3 other groups. Those groups have the
 * same part of speech when possible, so word class alone doesn't give the answer away.
 */
export function makeSynonymQuestion(
  groups: readonly SynonymGroup[],
  index: number,
): SynonymQuestion {
  const group = groups[index];
  const [prompt, correct, ...others] = shuffle(group.words);
  const rest = groups.filter((_, i) => i !== index);
  const pool = [
    ...shuffle(rest.filter((g) => g.pos === group.pos)),
    ...shuffle(rest.filter((g) => g.pos !== group.pos)),
  ];
  const wrong = pool.slice(0, OPTION_COUNT - 1).map((g) => pickOne(g.words));
  return {
    prompt,
    correct,
    options: shuffle([correct, ...wrong]),
    key: groupKey(group),
    others,
    ...(group.hint ? { hint: group.hint } : {}),
  };
}

/** Picks `count` distinct groups at random and builds a question for each. */
export function buildSynonymRound(
  groups: readonly SynonymGroup[],
  count: number,
): SynonymQuestion[] {
  const indices = shuffle(groups.map((_, i) => i)).slice(0, count);
  return indices.map((i) => makeSynonymQuestion(groups, i));
}

/**
 * A "My synonyms" round: up to `count` of the starred groups at random. Each
 * question's wrong options come from its group's own tier. Unknown keys are skipped.
 */
export function buildSavedSynonymRound(lang: SynonymLang, keys: readonly string[], count: number): SynonymQuestion[] {
  return shuffle(keys.flatMap((key) => findSynonymGroup(lang, key) ?? []))
    .slice(0, count)
    .map(({ difficulty, index }) => makeSynonymQuestion(SYNONYMS[lang][difficulty], index));
}
