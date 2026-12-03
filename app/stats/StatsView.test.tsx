import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StatsView } from "./StatsView";

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn() }) }));
vi.mock("../actions/account", () => ({ deleteMyData: vi.fn() }));
vi.mock("@/lib/auth-client", () => ({ authClient: { signOut: vi.fn() } }));
vi.mock("@/app/actions/words", () => ({
  getSavedWords: vi.fn(() => Promise.resolve([])),
  setSavedWord: vi.fn(),
}));
vi.mock("@/app/actions/synonyms", () => ({
  getSavedSynonyms: vi.fn(() => Promise.resolve([])),
  setSavedSynonym: vi.fn(),
}));

import { setSavedSynonym } from "@/app/actions/synonyms";
import { setSavedWord } from "@/app/actions/words";
import { LEVELS } from "@/lib/wordLists";

const empty = { levels: [], recent: [], missed: [], saved: [], savedSynonyms: [] };

describe("StatsView", () => {
  it("shows empty states and the delete button with no data", () => {
    render(<StatsView {...empty} />);
    expect(screen.getByText("You haven't played any rounds yet.", { exact: false })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: /Recent rounds/ })).toBeNull();
    expect(screen.getByText("Your review list is empty.", { exact: false })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Poista tietoni / Delete my data" })).toBeInTheDocument();
  });

  it("shows per-level stats, recent rounds and most-missed words", () => {
    render(
      <StatsView
        levels={[{ direction: "fi-en", label: { fi: "Helppo", en: "Easy" }, rounds: 3, percent: 83 }]}
        recent={[
          {
            direction: "en-fi",
            level: "review",
            score: 7,
            total: 10,
            playedAt: new Date("2026-11-30T18:54:00Z"),
          },
        ]}
        missed={[
          { direction: "fi-en", en: "dog", fi: "koira", missCount: 3 },
          { direction: "en-fi", en: "cat", fi: "kissa", missCount: 1 },
        ]}
        saved={[]}
        savedSynonyms={[]}
      />,
    );

    const row = screen.getAllByRole("row")[1];
    expect(within(row).getAllByRole("cell").map((c) => c.textContent)).toEqual([
      "Suomi → English",
      "Helppo / Easy",
      "3",
      "83 %",
    ]);

    const recent = screen.getByRole("region", { name: /Recent rounds/ });
    expect(recent).toHaveTextContent("English → Suomi · Kertaus / Review");
    expect(recent).toHaveTextContent("30.11.2026 20:54");
    expect(recent).toHaveTextContent("7 / 10");

    const missed = within(screen.getByRole("region", { name: /Most missed/ })).getAllByRole("listitem");
    // The prompt comes first, in the language of the direction, tagged for screen readers.
    expect(missed[0]).toHaveTextContent("koira → dog");
    expect(within(missed[0]).getByText("koira")).toHaveAttribute("lang", "fi");
    expect(missed[1]).toHaveTextContent("cat → kissa");
    expect(missed[0]).toHaveTextContent("3 × wrong");
  });

  it("lists My words with stars that unstar and re-star a word", async () => {
    const user = userEvent.setup();
    vi.mocked(setSavedWord).mockResolvedValue("ok");
    const w = LEVELS.easy.words[0];
    render(<StatsView {...empty} saved={[{ en: w.en, fi: w.fi, level: "easy" }]} />);

    const section = screen.getByRole("region", { name: /My lists \(1\)/ });
    await user.click(within(section).getByText("Käännökset"));
    await user.click(within(section).getByText("Yleinen"));
    expect(within(section).getByRole("listitem")).toHaveTextContent(`${w.fi} / ${w.en}Helppo / Easy`);
    const star = within(section).getByRole("button", { name: `Omat sanat / My words: ${w.fi}` });
    expect(star).toHaveAttribute("aria-pressed", "true");

    await user.click(star);
    expect(star).toHaveAttribute("aria-pressed", "false");
    expect(setSavedWord).toHaveBeenLastCalledWith({ en: w.en, fi: w.fi }, false);
    // The row stays, so the word can be starred again.
    await user.click(star);
    expect(star).toHaveAttribute("aria-pressed", "true");
    expect(setSavedWord).toHaveBeenLastCalledWith({ en: w.en, fi: w.fi }, true);
  });

  it("groups My words into collapsed topic sections with counts", async () => {
    const user = userEvent.setup();
    const word = (level: keyof typeof LEVELS, i: number) => ({ ...LEVELS[level].words[i], level });
    render(
      <StatsView
        {...empty}
        saved={[word("food-hard", 0), word("hard", 0), word("food-easy", 0), word("easy", 0), word("food-easy", 1)]}
      />,
    );
    const section = screen.getByRole("region", { name: /My lists \(5\)/ });
    const sections = section.querySelectorAll(":scope > div > details");
    // Only non-empty kinds are shown.
    expect([...sections].map((d) => d.querySelector("summary")!.textContent)).toEqual([
      "▸Käännökset / Translations (5)",
    ]);
    const groups = sections[0].querySelectorAll("details");
    // Start-screen order (General first), empty topics left out.
    expect([...groups].map((d) => d.querySelector("summary")!.textContent)).toEqual([
      "▸Yleinen / General (2)",
      "▸Ruoka / Food (3)",
    ]);
    expect([...groups].every((d) => !d.open)).toBe(true);

    await user.click(within(groups[1]).getByText("Ruoka"));
    expect(groups[1].open).toBe(true);
    // Easy words first, alphabetically in Finnish, then harder ones.
    const easy = [LEVELS["food-easy"].words[0].fi, LEVELS["food-easy"].words[1].fi].sort((a, b) =>
      a.localeCompare(b, "fi"),
    );
    const order = within(groups[1])
      .getAllByRole("listitem")
      .map((li) => li.querySelector('[lang="fi"]')!.textContent);
    expect(order).toEqual([...easy, LEVELS["food-hard"].words[0].fi]);
  });

  it("says how to add words when My lists is empty", () => {
    render(<StatsView {...empty} />);
    expect(screen.getByRole("heading", { name: /My lists \(0\)/ })).toBeInTheDocument();
    expect(screen.getByText(/Add words or synonyms by clicking the star/)).toBeInTheDocument();
    expect(screen.queryByText("Käännökset")).toBeNull();
  });

  it("lists starred synonym groups per language, with stars that unstar a group", async () => {
    const user = userEvent.setup();
    vi.mocked(setSavedSynonym).mockResolvedValue("ok");
    render(
      <StatsView
        {...empty}
        savedSynonyms={[
          { lang: "en", key: "light", words: ["light", "weightless"], hint: "not heavy", difficulty: "easy" },
          { lang: "fi", key: "työläs", words: ["työläs", "vaivalloinen"], difficulty: "hard" },
          { lang: "fi", key: "iso", words: ["iso", "suuri"], difficulty: "easy" },
        ]}
      />,
    );
    const section = screen.getByRole("region", { name: /My lists \(3\)/ });
    await user.click(within(section).getByText("Synonyymit"));
    const langs = section.querySelectorAll(":scope > div > details details");
    // Finnish first, then English.
    expect([...langs].map((d) => d.querySelector("summary")!.textContent)).toEqual(["▸Suomi (2)", "▸English (1)"]);

    await user.click(within(langs[0] as HTMLElement).getByText("Suomi"));
    // Easy groups before hard ones.
    const rowText = (li: HTMLElement) => li.firstElementChild!.textContent;
    expect(within(langs[0] as HTMLElement).getAllByRole("listitem").map(rowText)).toEqual([
      "iso, suuriHelppo / Easy",
      "työläs, vaivalloinenVaikea / Hard",
    ]);
    await user.click(within(langs[1] as HTMLElement).getByText("English"));
    expect(within(langs[1] as HTMLElement).getByRole("listitem")).toHaveTextContent("light, weightless (not heavy)");

    const star = within(section).getByRole("button", { name: "Omat synonyymit / My synonyms: light" });
    expect(star).toHaveAttribute("aria-pressed", "true");
    await user.click(star);
    expect(star).toHaveAttribute("aria-pressed", "false");
    expect(setSavedSynonym).toHaveBeenLastCalledWith({ lang: "en", key: "light" }, false);
  });
});
