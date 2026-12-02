import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("@/lib/synonyms", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/synonyms")>();
  return { ...actual, buildSynonymRound: vi.fn(), buildSavedSynonymRound: vi.fn() };
});
vi.mock("@/app/actions/synonyms", () => ({
  getSavedSynonyms: vi.fn(() => Promise.resolve([])),
  setSavedSynonym: vi.fn(() => Promise.resolve("ok")),
}));
vi.mock("@/lib/auth-client", () => ({ authClient: { useSession: vi.fn() } }));

import { getSavedSynonyms, setSavedSynonym } from "@/app/actions/synonyms";
import { authClient } from "@/lib/auth-client";
import {
  buildSavedSynonymRound,
  buildSynonymRound,
  SYNONYMS,
  type SynonymLang,
  type SynonymQuestion,
} from "@/lib/synonyms";
import SynonymQuiz from "./SynonymQuiz";

// Question i: prompt "p{i}", correct answer is option 1. Question 0 has a hint
// and two other group members; the rest have none.
function fixedRound(): SynonymQuestion[] {
  return Array.from({ length: 10 }, (_, i) => ({
    prompt: `p${i}`,
    correct: `c${i}`,
    options: [`c${i}`, `a${i}`, `b${i}`, `d${i}`],
    key: `k${i}`,
    others: i === 0 ? ["o1", "o2"] : [],
    ...(i === 0 ? { hint: "not heavy" } : {}),
  }));
}

const mockedBuild = vi.mocked(buildSynonymRound);
const mockedBuildSaved = vi.mocked(buildSavedSynonymRound);
const mockedGetSaved = vi.mocked(getSavedSynonyms);
const mockedSetSaved = vi.mocked(setSavedSynonym);

function setSignedIn(signedIn: boolean) {
  vi.mocked(authClient.useSession).mockReturnValue({
    data: signedIn ? { user: { id: "u1", name: "Maija" } } : null,
    isPending: false,
  } as unknown as ReturnType<typeof authClient.useSession>);
}

beforeEach(() => {
  mockedBuild.mockReset();
  mockedBuild.mockImplementation(() => fixedRound());
  mockedBuildSaved.mockReset();
  mockedBuildSaved.mockImplementation(() => fixedRound().slice(0, 2));
  mockedGetSaved.mockReset();
  mockedGetSaved.mockResolvedValue([]);
  mockedSetSaved.mockReset();
  mockedSetSaved.mockResolvedValue("ok");
  setSignedIn(false);
});

async function startQuiz(lang: SynonymLang = "en") {
  const user = userEvent.setup();
  render(<SynonymQuiz lang={lang} />);
  await user.click(screen.getByRole("button", { name: lang === "en" ? "Start" : "Aloita" }));
  return user;
}

const feedback = () => document.querySelector<HTMLElement>('[aria-live="polite"]')!;

it("uses an English interface for English and a breadcrumb back up", () => {
  render(<SynonymQuiz lang="en" />);
  expect(screen.getByText("English → English")).toBeInTheDocument();
  expect(screen.getByRole("group", { name: "Difficulty" })).toBeInTheDocument();
  const crumbs = within(screen.getByRole("navigation", { name: "Breadcrumb" })).getAllByRole("link");
  expect(crumbs.map((l) => [l.textContent, l.getAttribute("href")])).toEqual([
    ["Home", "/"],
    ["Synonyms", "/synonyms"],
  ]);
});

it("uses a Finnish interface for Finnish", () => {
  render(<SynonymQuiz lang="fi" />);
  expect(screen.getByText("Suomi → suomi")).toBeInTheDocument();
  expect(screen.getByRole("group", { name: "Vaikeustaso" })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Synonyymit" })).toHaveAttribute("href", "/synonyms");
});

it("builds the round from the chosen language and difficulty", async () => {
  const user = userEvent.setup();
  render(<SynonymQuiz lang="fi" />);
  await user.click(screen.getByRole("button", { name: "Vaikea" }));
  await user.click(screen.getByRole("button", { name: "Aloita" }));
  expect(mockedBuild).toHaveBeenCalledWith(SYNONYMS.fi.hard, 10);
});

it("shows the prompt with its hint, and the other synonyms after answering", async () => {
  const u = await startQuiz();
  expect(screen.getByText("Pick a synonym")).toBeInTheDocument();
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("p0(not heavy)");
  await u.keyboard("1");
  expect(feedback()).toHaveTextContent("✓ Correct!");
  expect(feedback()).toHaveTextContent("Also: o1, o2");
});

it("shows no hint or 'Also' line when the group has none", async () => {
  const u = await startQuiz();
  await u.keyboard("1");
  await u.click(screen.getByRole("button", { name: "Next" }));
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(/^p1$/);
  await u.keyboard("2");
  expect(feedback()).toHaveTextContent("✗ Correct answer: c1");
  expect(feedback()).not.toHaveTextContent("Also");
});

it("shows the score and every group on the result screen", async () => {
  const u = await startQuiz();
  for (let i = 0; i < 10; i++) {
    await u.keyboard(i === 3 ? "2" : "1");
    await u.click(screen.getByRole("button", { name: i === 9 ? "Results" : "Next" }));
  }
  expect(screen.getByText("9 / 10")).toBeInTheDocument();
  const items = screen.getAllByRole("listitem");
  expect(items).toHaveLength(10);
  expect(items[0]).toHaveTextContent("p0 (not heavy)");
  expect(items[0]).toHaveTextContent("✓ c0");
  expect(items[0]).toHaveTextContent("Also: o1, o2");
  expect(items[3]).toHaveTextContent("✗ a3");
  expect(items[1]).not.toHaveTextContent("✗");

  await u.click(screen.getByRole("button", { name: "Play again" }));
  expect(mockedBuild).toHaveBeenCalledTimes(2);
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("p0");
});

describe("My synonyms", () => {
  it("shows no stars or My synonyms to guests", async () => {
    const u = await startQuiz();
    await u.keyboard("1");
    expect(screen.queryByRole("button", { name: /Add to my synonyms/ })).toBeNull();
    expect(mockedGetSaved).not.toHaveBeenCalled();
  });

  it("stars the answered group by language and key, and reverts if saving fails", async () => {
    setSignedIn(true);
    const u = await startQuiz();
    expect(screen.queryByRole("button", { name: /Add to my synonyms/ })).toBeNull();
    await u.keyboard("1");
    const star = screen.getByRole("button", { name: "Add to my synonyms: p0" });
    expect(star).toHaveAttribute("aria-pressed", "false");

    mockedSetSaved.mockResolvedValueOnce("full");
    await u.click(star);
    expect(mockedSetSaved).toHaveBeenLastCalledWith({ lang: "en", key: "k0" }, true);
    expect(await screen.findByText("My synonyms is full (500 groups).")).toBeInTheDocument();
    expect(star).toHaveAttribute("aria-pressed", "false");

    await u.click(star);
    expect(star).toHaveAttribute("aria-pressed", "true");
    expect(screen.queryByText("My synonyms is full (500 groups).")).toBeNull();
  });

  it("offers a round of this language's starred groups and plays it", async () => {
    setSignedIn(true);
    mockedGetSaved.mockResolvedValue([
      { lang: "fi", key: "iso" },
      { lang: "en", key: "big" },
      { lang: "fi", key: "nopea" },
    ]);
    const user = userEvent.setup();
    render(<SynonymQuiz lang="fi" />);
    await user.click(await screen.findByRole("button", { name: "Omat synonyymit (2)" }));
    expect(mockedBuildSaved).toHaveBeenCalledWith("fi", ["iso", "nopea"], 10);
    expect(screen.getByText("1 / 2 · Omat synonyymit")).toBeInTheDocument();

    for (let i = 0; i < 2; i++) {
      await user.keyboard("1");
      await user.click(screen.getByRole("button", { name: i === 1 ? "Tulokset" : "Seuraava" }));
    }
    // Every result row has a star.
    expect(screen.getAllByRole("button", { name: /Lisää omiin synonyymeihin/ })).toHaveLength(2);
    await user.click(screen.getByRole("button", { name: "Pelaa uudelleen" }));
    expect(mockedBuildSaved).toHaveBeenCalledTimes(2);
  });
});
