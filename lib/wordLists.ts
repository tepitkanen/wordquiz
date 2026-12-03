import easy from "@/data/easy.json";
import medium from "@/data/medium.json";
import hard from "@/data/hard.json";
import literary from "@/data/topics/literary.json";
import specialist from "@/data/topics/specialist.json";
import travel from "@/data/topics/travel.json";
import food from "@/data/topics/food.json";
import sports from "@/data/topics/sports.json";
import {
  DIFFICULTIES,
  DIFFICULTY_LABELS,
  levelFor,
  TOPIC_LABELS,
  TOPICS,
  type Difficulty,
  type Label,
  type Level,
  type Topic,
} from "./levels";
import type { WordPair } from "./quiz";

// The word lists themselves (all of data/*.json, a few hundred KB). Kept apart from
// lib/levels.ts so that code needing only labels doesn't ship them to the browser.

type TieredList = Record<Difficulty, WordPair[]>;
const TOPIC_WORDS: Record<Topic, TieredList> = {
  literary,
  specialist: specialist as TieredList,
  travel,
  food,
  sports,
};
const GENERAL_WORDS: Record<Difficulty, WordPair[]> = { easy, medium, hard };

function buildLevels(): Record<Level, { label: Label; words: WordPair[] }> {
  const levels = {} as Record<Level, { label: Label; words: WordPair[] }>;
  for (const d of DIFFICULTIES) {
    levels[d] = { label: DIFFICULTY_LABELS[d], words: GENERAL_WORDS[d] };
    for (const t of TOPICS) {
      levels[levelFor(d, t)] = {
        label: {
          fi: `${TOPIC_LABELS[t].fi} · ${DIFFICULTY_LABELS[d].fi}`,
          en: `${TOPIC_LABELS[t].en} · ${DIFFICULTY_LABELS[d].en}`,
        },
        words: TOPIC_WORDS[t][d],
      };
    }
  }
  return levels;
}

/** Every word list, keyed by level, with its bilingual label. */
export const LEVELS = buildLevels();
