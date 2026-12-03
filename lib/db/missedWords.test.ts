import { describe, expect, it, vi } from "vitest";

// lib/db creates the Neon client at import; it needs a URL but never connects here.
vi.hoisted(() => {
  process.env.DATABASE_URL ??= "postgres://user:pass@localhost/test";
});

const { missedWordWrites } = await import("./missedWords");

const word = { en: "dog", fi: "koira", level: "easy" as const };
// Every query a batch takes has toSQL(); the BatchItem type just doesn't say so.
type Printable = { toSQL(): { sql: string; params: unknown[] } };
const sqlOf = (correct: boolean) =>
  missedWordWrites("u1", "en-fi", { ...word, correct }).map((q) => (q as unknown as Printable).toSQL());

describe("missedWordWrites", () => {
  it("adds a missed word, or counts another miss in the same statement", () => {
    const [insert, ...rest] = sqlOf(false);
    expect(rest).toEqual([]);
    expect(insert.sql).toMatch(/^insert into "missed_word"/);
    expect(insert.sql).toMatch(/on conflict \("user_id","direction","en","fi"\) do update set/);
    // The new count is computed by the database from the stored row, not sent from here.
    expect(insert.sql).toMatch(/"miss_count" = "missed_word"\."miss_count" \+ 1/);
    expect(insert.sql).toMatch(/"correct_streak" = \$\d+/);
    expect(insert.params).toEqual(expect.arrayContaining(["u1", "en-fi", "dog", "koira", "easy", 1, 0]));
  });

  it("raises the streak, then removes the word once the streak reaches 2", () => {
    const [update, del] = sqlOf(true);
    expect(update.sql).toMatch(/^update "missed_word" set "correct_streak" = "missed_word"\."correct_streak" \+ 1 where/);
    expect(update.params).toEqual(["u1", "en-fi", "dog", "koira"]);
    expect(del.sql).toMatch(/^delete from "missed_word" where .*"missed_word"\."correct_streak" >= \$5/);
    expect(del.params).toEqual(["u1", "en-fi", "dog", "koira", 2]);
  });

  it("never inserts on a right answer, so words not on the list stay off it", () => {
    expect(sqlOf(true).some((q) => q.sql.startsWith("insert"))).toBe(false);
  });
});
