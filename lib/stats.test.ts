import { describe, expect, it } from "vitest";
import { formatPlayedAt, roundLevelLabel, summarizeLevels } from "./stats";

describe("roundLevelLabel", () => {
  it("labels general, topic, review and unknown levels", () => {
    expect(roundLevelLabel("easy")).toEqual({ fi: "Helppo", en: "Easy" });
    expect(roundLevelLabel("food-medium")).toEqual({ fi: "Ruoka · Keskitaso", en: "Food · Medium" });
    expect(roundLevelLabel("review")).toEqual({ fi: "Kertaus", en: "Review" });
    expect(roundLevelLabel("my-words")).toEqual({ fi: "Omat sanat", en: "My words" });
    expect(roundLevelLabel("literary")).toEqual({ fi: "Muu", en: "Other" });
  });
});

describe("summarizeLevels", () => {
  const row = (direction: string, level: string, rounds: number, correct: number, total: number) => ({
    direction,
    level,
    rounds,
    correct,
    total,
  });

  it("computes the average score in percent", () => {
    expect(summarizeLevels([row("fi-en", "easy", 3, 25, 30)])).toEqual([
      { direction: "fi-en", label: { fi: "Helppo", en: "Easy" }, rounds: 3, percent: 83 },
    ]);
  });

  it("sorts by direction, then level order, review, My words and unknown last", () => {
    const result = summarizeLevels([
      row("en-fi", "easy", 1, 5, 10),
      row("fi-en", "old-level", 1, 5, 10),
      row("fi-en", "review", 1, 5, 10),
      row("fi-en", "my-words", 1, 5, 10),
      row("fi-en", "food-easy", 1, 5, 10),
      row("fi-en", "hard", 1, 5, 10),
      row("fi-en", "easy", 1, 5, 10),
    ]);
    expect(result.map((r) => `${r.direction} ${r.label.en}`)).toEqual([
      "fi-en Easy",
      "fi-en Food · Easy",
      "fi-en Hard",
      "fi-en Review",
      "fi-en My words",
      "fi-en Other",
      "en-fi Easy",
    ]);
  });

  it("merges unknown levels into one row and drops unknown directions", () => {
    const result = summarizeLevels([
      row("fi-en", "literary", 2, 10, 20),
      row("fi-en", "specialist", 1, 10, 10),
      row("xx-yy", "easy", 1, 10, 10),
    ]);
    expect(result).toEqual([
      { direction: "fi-en", label: { fi: "Muu", en: "Other" }, rounds: 3, percent: 67 },
    ]);
  });
});

describe("formatPlayedAt", () => {
  it("shows Finnish time as d.m.yyyy hh:mm", () => {
    // 18:54 UTC = 20:54 in Helsinki (winter time).
    expect(formatPlayedAt(new Date("2026-11-30T18:54:00Z"))).toBe("30.11.2026 20:54");
    // Summer time is UTC+3.
    expect(formatPlayedAt(new Date("2026-07-01T06:05:00Z"))).toBe("1.7.2026 09:05");
  });
});
