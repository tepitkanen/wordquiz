import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", () => import("@/test/fakeDb"));
vi.mock("@/lib/auth", () => ({ auth: { api: { getSession: vi.fn() } } }));
vi.mock("next/headers", () => ({ headers: vi.fn(async () => new Headers()) }));

import { auth } from "@/lib/auth";
import { missedWord, round } from "@/lib/db/schema";
import { LEVELS } from "@/lib/wordLists";
import { arg, batches, queries, queueResult, resetFakeDb } from "@/test/fakeDb";
import { getReviewWords, saveRound } from "./progress";

const getSession = vi.mocked(auth.api.getSession);
const signIn = () => getSession.mockResolvedValue({ user: { id: "u1" } } as never);

const [w0, w1] = LEVELS.easy.words;
const food = LEVELS["food-hard"].words[0];
const round2 = {
  direction: "en-fi",
  level: "easy",
  answers: [
    { en: w0.en, fi: w0.fi, correct: true },
    { en: w1.en, fi: w1.fi, correct: false },
  ],
};

beforeEach(() => {
  resetFakeDb();
  getSession.mockReset();
});

describe("saveRound", () => {
  it("does nothing for a guest", async () => {
    getSession.mockResolvedValue(null);
    await saveRound(round2);
    expect(queries).toEqual([]);
  });

  it("does nothing for invalid input", async () => {
    signIn();
    await saveRound({ ...round2, level: "nope" });
    await saveRound({ ...round2, answers: [{ en: "made", fi: "up", correct: true }] });
    expect(queries).toEqual([]);
  });

  it("saves the round with a score counted from the answers, then each answer's review-list writes", async () => {
    signIn();
    queueResult([{ recent: 0 }]);
    await saveRound(round2);

    expect(batches).toHaveLength(1);
    const [insertRound, ...writes] = batches[0];
    expect(insertRound.op).toBe("insert");
    expect(insertRound.table).toBe(round);
    expect(arg(insertRound, "values")).toEqual({ userId: "u1", direction: "en-fi", level: "easy", score: 1, total: 2 });

    // Right answer (w0): raise the streak, then clear at 2. Wrong answer (w1): upsert a miss.
    expect(writes.map((q) => q.op)).toEqual(["update", "delete", "insert"]);
    expect(writes.every((q) => q.table === missedWord)).toBe(true);
    expect(arg(writes[2], "values")).toMatchObject({ userId: "u1", direction: "en-fi", en: w1.en, fi: w1.fi, level: "easy" });
  });

  it("stores each word's own level in a review round", async () => {
    signIn();
    queueResult([{ recent: 0 }]);
    await saveRound({ direction: "fi-en", level: "review", answers: [{ en: food.en, fi: food.fi, correct: false }] });
    const [insertRound, upsert] = batches[0];
    expect(arg(insertRound, "values")).toMatchObject({ level: "review", score: 0, total: 1 });
    expect(arg(upsert, "values")).toMatchObject({ level: "food-hard" });
  });

  it("skips saving once the user has 20 rounds in the last minute", async () => {
    signIn();
    queueResult([{ recent: 20 }]);
    await saveRound(round2);
    expect(batches).toEqual([]);

    queueResult([{ recent: 19 }]);
    await saveRound(round2);
    expect(batches).toHaveLength(1);
  });
});

describe("getReviewWords", () => {
  it("returns nothing for an unknown direction, without reading the session", async () => {
    expect(await getReviewWords("xx-yy")).toEqual([]);
    expect(await getReviewWords(42)).toEqual([]);
    expect(getSession).not.toHaveBeenCalled();
  });

  it("returns nothing for a guest", async () => {
    getSession.mockResolvedValue(null);
    expect(await getReviewWords("en-fi")).toEqual([]);
    expect(queries).toEqual([]);
  });

  it("adds each word's level and leaves out words no longer in any list", async () => {
    signIn();
    queueResult([{ en: food.en, fi: food.fi }, { en: "gone", fi: "poissa" }]);
    expect(await getReviewWords("en-fi")).toEqual([{ en: food.en, fi: food.fi, level: "food-hard" }]);
  });
});
