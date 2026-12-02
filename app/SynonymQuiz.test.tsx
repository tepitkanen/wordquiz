import { beforeEach, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("@/lib/synonyms", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/synonyms")>();
  return { ...actual, buildSynonymRound: vi.fn() };
});

import { buildSynonymRound, SYNONYMS, type SynonymLang, type SynonymQuestion } from "@/lib/synonyms";
import SynonymQuiz from "./SynonymQuiz";

// Question i: prompt "p{i}", correct answer is option 1. Question 0 has a hint
// and two other group members; the rest have none.
function fixedRound(): SynonymQuestion[] {
  return Array.from({ length: 10 }, (_, i) => ({
    prompt: `p${i}`,
    correct: `c${i}`,
    options: [`c${i}`, `a${i}`, `b${i}`, `d${i}`],
    others: i === 0 ? ["o1", "o2"] : [],
    ...(i === 0 ? { hint: "not heavy" } : {}),
  }));
}

const mockedBuild = vi.mocked(buildSynonymRound);

beforeEach(() => {
  mockedBuild.mockReset();
  mockedBuild.mockImplementation(() => fixedRound());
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
