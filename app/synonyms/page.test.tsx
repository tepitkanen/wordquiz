import { expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import SynonymsPage from "./page";

it("offers both languages, Finnish first, and a link home", () => {
  render(<SynonymsPage />);
  const links = within(screen.getByRole("navigation", { name: "Kieli / Language" })).getAllByRole("link");
  expect(links.map((l) => [l.textContent, l.getAttribute("href"), l.getAttribute("lang")])).toEqual([
    ["Suomi → suomi", "/synonyms/fi", "fi"],
    ["English → English", "/synonyms/en", "en"],
  ]);
  expect(screen.getByRole("link", { name: "Etusivu / Home" })).toHaveAttribute("href", "/");
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Synonyymit / Synonyms");
});
