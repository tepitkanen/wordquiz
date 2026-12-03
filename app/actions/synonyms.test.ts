import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", () => import("@/test/fakeDb"));
vi.mock("@/lib/auth", () => ({ auth: { api: { getSession: vi.fn() } } }));
vi.mock("next/headers", () => ({ headers: vi.fn(async () => new Headers()) }));

import { auth } from "@/lib/auth";
import { savedSynonym } from "@/lib/db/schema";
import { groupKey, SYNONYMS } from "@/lib/synonyms";
import { arg, queries, queueResult, resetFakeDb } from "@/test/fakeDb";
import { getSavedSynonyms, setSavedSynonym } from "./synonyms";

const getSession = vi.mocked(auth.api.getSession);
const signIn = () => getSession.mockResolvedValue({ user: { id: "u1" } } as never);
const key = groupKey(SYNONYMS.fi.medium[0]);
const group = { lang: "fi", key };

beforeEach(() => {
  resetFakeDb();
  getSession.mockReset();
});

describe("setSavedSynonym", () => {
  it("rejects invalid input before reading the session", async () => {
    expect(await setSavedSynonym({ lang: "sv", key }, true)).toBe("invalid");
    expect(await setSavedSynonym({ lang: "en", key }, true)).toBe("invalid"); // a Finnish group's key
    expect(await setSavedSynonym(group, 1)).toBe("invalid");
    expect(getSession).not.toHaveBeenCalled();
  });

  it("is invalid for a guest", async () => {
    getSession.mockResolvedValue(null);
    expect(await setSavedSynonym(group, true)).toBe("invalid");
    expect(queries).toEqual([]);
  });

  it("stars a group by language and key", async () => {
    signIn();
    queueResult([{ n: 0 }]);
    expect(await setSavedSynonym(group, true)).toBe("ok");
    const insert = queries.find((q) => q.op === "insert")!;
    expect(insert.table).toBe(savedSynonym);
    expect(arg(insert, "values")).toEqual({ userId: "u1", lang: "fi", groupKey: key });
  });

  it("is full at 500 groups and saves nothing", async () => {
    signIn();
    queueResult([{ n: 500 }]);
    expect(await setSavedSynonym(group, true)).toBe("full");
    expect(queries.some((q) => q.op === "insert")).toBe(false);
  });

  it("unstars with a delete", async () => {
    signIn();
    expect(await setSavedSynonym(group, false)).toBe("ok");
    expect(queries.map((q) => [q.op, q.table])).toEqual([["delete", savedSynonym]]);
  });
});

describe("getSavedSynonyms", () => {
  it("returns nothing for a guest", async () => {
    getSession.mockResolvedValue(null);
    expect(await getSavedSynonyms()).toEqual([]);
  });

  it("leaves out unknown languages and groups no longer in any list", async () => {
    signIn();
    queueResult([
      { lang: "fi", key },
      { lang: "fi", key: "ei-ryhmää" },
      { lang: "sv", key },
    ]);
    expect(await getSavedSynonyms()).toEqual([{ lang: "fi", key }]);
  });
});
