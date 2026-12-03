import type { Level } from "./levels";
import { LEVELS } from "./wordLists";
import { MY_WORDS, REVIEW } from "./progress";
import { DIRECTIONS, type Direction } from "./quiz";
import type { UiLang } from "./strings";

// Pure helpers for the stats page: labels, ordering and formatting. No database.

type Label = Record<UiLang, string>;

const REVIEW_LABEL: Label = { fi: "Kertaus", en: "Review" };
const MY_WORDS_LABEL: Label = { fi: "Omat sanat", en: "My words" };
const OTHER_LABEL: Label = { fi: "Muu", en: "Other" };

const LEVEL_ORDER = Object.keys(LEVELS) as Level[];

/**
 * Bilingual label for a saved round's level. Levels that no longer exist
 * (e.g. old "literary"/"specialist" rows) are grouped as "Other".
 */
export function roundLevelLabel(level: string): Label {
  if (level === REVIEW) return REVIEW_LABEL;
  if (level === MY_WORDS) return MY_WORDS_LABEL;
  return LEVELS[level as Level]?.label ?? OTHER_LABEL;
}

/** Sort key: word lists in their usual order, then review, My words, and unknown levels. */
const UNKNOWN_RANK = LEVEL_ORDER.length + 2;
function levelRank(level: string): number {
  if (level === REVIEW) return LEVEL_ORDER.length;
  if (level === MY_WORDS) return LEVEL_ORDER.length + 1;
  const i = LEVEL_ORDER.indexOf(level as Level);
  return i === -1 ? UNKNOWN_RANK : i;
}

export type LevelStatsRow = { direction: string; level: string; rounds: number; correct: number; total: number };
export type LevelStats = { direction: Direction; label: Label; rounds: number; percent: number };

/**
 * Per direction × level: rounds played and average score in percent.
 * Unknown directions are dropped; unknown levels are merged into one "Other" row.
 */
export function summarizeLevels(rows: LevelStatsRow[]): LevelStats[] {
  const merged = new Map<string, LevelStatsRow & { rank: number }>();
  for (const row of rows) {
    if (!DIRECTIONS.includes(row.direction as Direction)) continue;
    const rank = levelRank(row.level);
    const key = `${row.direction}\u0000${rank === UNKNOWN_RANK ? "?" : row.level}`;
    const prev = merged.get(key);
    merged.set(
      key,
      prev
        ? {
            ...prev,
            rounds: prev.rounds + row.rounds,
            correct: prev.correct + row.correct,
            total: prev.total + row.total,
          }
        : { ...row, rank },
    );
  }
  return [...merged.values()]
    .sort(
      (a, b) =>
        DIRECTIONS.indexOf(a.direction as Direction) - DIRECTIONS.indexOf(b.direction as Direction) ||
        a.rank - b.rank,
    )
    .map((r) => ({
      direction: r.direction as Direction,
      label: roundLevelLabel(r.level),
      rounds: r.rounds,
      percent: r.total > 0 ? Math.round((r.correct / r.total) * 100) : 0,
    }));
}

const HELSINKI_PARTS = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Helsinki",
  day: "numeric",
  month: "numeric",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** "30.11.2026 20:54" in Finnish time; the same text works in both UI languages. */
export function formatPlayedAt(date: Date): string {
  const p = Object.fromEntries(HELSINKI_PARTS.formatToParts(date).map((x) => [x.type, x.value]));
  // en-GB pads day and month ("01.07."); Finnish style doesn't.
  return `${Number(p.day)}.${Number(p.month)}.${p.year} ${p.hour}:${p.minute}`;
}
