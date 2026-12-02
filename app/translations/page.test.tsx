import { expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import TranslationsPage from "./page";

it("offers both directions, Suomi → English first, and a link home", () => {
  render(<TranslationsPage />);
  const links = within(screen.getByRole("navigation", { name: "Suunta / Direction" })).getAllByRole("link");
  expect(links.map((l) => [l.textContent, l.getAttribute("href")])).toEqual([
    ["Suomi → English", "/quiz/fi-en"],
    ["English → Suomi", "/quiz/en-fi"],
  ]);
  expect(screen.getByRole("link", { name: "Etusivu / Home" })).toHaveAttribute("href", "/");
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Käännökset / Translations");
});
