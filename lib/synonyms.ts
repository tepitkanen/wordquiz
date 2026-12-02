import fi from "@/data/synonyms/fi.json";
import en from "@/data/synonyms/en.json";
import type { Difficulty } from "./levels";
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

/** The group's hint, and its members besides the prompt and the answer, for the feedback. */
export type SynonymQuestion = Question & { hint?: string; others: string[] };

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
