import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", () => import("@/test/fakeDb"));
vi.mock("@/lib/auth", () => ({ auth: { api: { getSession: vi.fn() } } }));
vi.mock("next/headers", () => ({ headers: vi.fn(async () => new Headers()) }));

import { auth } from "@/lib/auth";
import { user } from "@/lib/db/schema";
import { queries, resetFakeDb } from "@/test/fakeDb";
import { deleteMyData } from "./account";

const getSession = vi.mocked(auth.api.getSession);

beforeEach(() => {
  resetFakeDb();
  getSession.mockReset();
});

describe("deleteMyData", () => {
  it("returns false and deletes nothing for a guest", async () => {
    getSession.mockResolvedValue(null);
    expect(await deleteMyData()).toBe(false);
    expect(queries).toEqual([]);
  });

  it("deletes the signed-in user's row and nothing else (the rest cascades)", async () => {
    getSession.mockResolvedValue({ user: { id: "u1" } } as never);
    expect(await deleteMyData()).toBe(true);
    expect(queries.map((q) => [q.op, q.table])).toEqual([["delete", user]]);
  });
});
