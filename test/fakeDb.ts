import { vi } from "vitest";

// A stand-in for lib/db in server action tests. Every query is recorded as a
// Query (operation, table and the chain of builder calls), so tests can check
// what an action would send without a database. Awaiting a select resolves to
// the next result queued with `queueResult`; other queries resolve to undefined.
//
// Use: vi.mock("@/lib/db", () => import("@/test/fakeDb"));

export type Query = {
  op: "select" | "insert" | "update" | "delete";
  table: unknown;
  /** Builder calls after the first, e.g. [["values", [{...}]], ["onConflictDoNothing", []]]. */
  chain: [string, unknown[]][];
};

/** Every query built since the last reset, in order (including those later sent in a batch). */
export const queries: Query[] = [];
/** The queries of each db.batch() call. */
export const batches: Query[][] = [];
const results: unknown[][] = [];
const queryOf = new WeakMap<object, Query>();

/** The rows the next awaited select returns (e.g. [{ n: 3 }] for a count). */
export function queueResult(rows: unknown[]) {
  results.push(rows);
}

export function resetFakeDb() {
  queries.length = 0;
  batches.length = 0;
  results.length = 0;
}

/** A call's argument, e.g. the object given to values() or set(). */
export function arg(query: Query, method: string): unknown {
  return query.chain.find(([m]) => m === method)?.[1][0];
}

function builder(op: Query["op"], table?: unknown) {
  const query: Query = { op, table, chain: [] };
  queries.push(query);
  const proxy: object = new Proxy(
    {},
    {
      get(_, prop) {
        if (prop === "then") {
          const value = op === "select" ? (results.shift() ?? []) : undefined;
          return (resolve: (v: unknown) => unknown, reject: (e: unknown) => unknown) =>
            Promise.resolve(value).then(resolve, reject);
        }
        return (...args: unknown[]) => {
          if (prop === "from") query.table = args[0];
          query.chain.push([String(prop), args]);
          return proxy;
        };
      },
    },
  );
  queryOf.set(proxy, query);
  return proxy;
}

export const db = {
  select: () => builder("select"),
  insert: (table: unknown) => builder("insert", table),
  update: (table: unknown) => builder("update", table),
  delete: (table: unknown) => builder("delete", table),
  batch: vi.fn(async (items: object[]) => {
    batches.push(items.map((i) => queryOf.get(i)!));
  }),
};
