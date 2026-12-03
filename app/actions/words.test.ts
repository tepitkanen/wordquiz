import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", () => import("@/test/fakeDb"));
vi.mock("@/lib/auth", () => ({ auth: { api: { getSession: vi.fn() } } }));
vi.mock("next/headers", () => ({ headers: vi.fn(async () => new Headers()) }));

import { auth } from "@/lib/auth";
import { savedWord } from "@/lib/db/schema";
import { LEVELS } from "@/lib/wordLists";
import { arg, queries, queueResult, resetFakeDb } from "@/test/fakeDb";
import { getSavedWords, setSavedWord } from "./words";

const getSession = vi.mocked(auth.api.getSession);
const signIn = () => getSession.mockResolvedValue({ user: { id: "u1" } } as never);
const word = LEVELS["travel-medium"].words[0];
const pair = { en: word.en, fi: word.fi };

beforeEach(() => {
  resetFakeDb();
  getSession.mockReset();
});

describe("setSavedWord", () => {
  it("rejects invalid input before reading the session", async () => {
    expect(await setSavedWord({ en: "made", fi: "up" }, true)).toBe("invalid");
    expect(await setSavedWord(pair, "yes")).toBe("invalid");
    expect(getSession).not.toHaveBeenCalled();
  });

  it("is invalid for a guest", async () => {
    getSession.mockResolvedValue(null);
    expect(await setSavedWord(pair, true)).toBe("invalid");
    expect(queries).toEqual([]);
  });

  it("stars a word with its level looked up on the server", async () => {
    signIn();
    queueResult([{ n: 0 }]);
    expect(await setSavedWord({ ...pair, level: "easy" }, true)).toBe("ok");
    const insert = queries.find((q) => q.op === "insert")!;
    expect(insert.table).toBe(savedWord);
    expect(arg(insert, "values")).toEqual({ userId: "u1", ...pair, level: "travel-medium" });
    expect(insert.chain.map(([m]) => m)).toContain("onConflictDoNothing");
  });

  it("is full at 500 words and saves nothing", async () => {
    signIn();
    queueResult([{ n: 500 }]);
    expect(await setSavedWord(pair, true)).toBe("full");
    expect(queries.some((q) => q.op === "insert")).toBe(false);
  });

  it("unstars with a delete, even when the list is full", async () => {
    signIn();
    expect(await setSavedWord(pair, false)).toBe("ok");
    expect(queries.map((q) => [q.op, q.table])).toEqual([["delete", savedWord]]);
  });
});

describe("getSavedWords", () => {
  it("returns nothing for a guest", async () => {
    getSession.mockResolvedValue(null);
    expect(await getSavedWords()).toEqual([]);
  });

  it("adds each word's level and leaves out words no longer in any list", async () => {
    signIn();
    queueResult([pair, { en: "gone", fi: "poissa" }]);
    expect(await getSavedWords()).toEqual([{ ...pair, level: "travel-medium" }]);
  });
});
