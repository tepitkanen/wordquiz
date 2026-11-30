import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { StatsView } from "./StatsView";

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn() }) }));
vi.mock("../actions/account", () => ({ deleteMyData: vi.fn() }));
vi.mock("@/lib/auth-client", () => ({ authClient: { signOut: vi.fn() } }));

const empty = { levels: [], recent: [], missed: [] };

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
});
