import { expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import Home from "./page";

// The teaser is an async server component that fetches; tested on its own.
vi.mock("./WordOfTheDayTeaser", () => ({
  WordOfTheDayTeaser: () => null,
  TeaserPlaceholder: () => null,
}));

it("offers translations first, then synonyms", () => {
  render(<Home />);
  const links = screen.getAllByRole("link");
  expect(links.map((l) => l.textContent)).toEqual(["Käännökset / Translations", "Synonyymit / Synonyms"]);
  expect(links[0]).toHaveAttribute("href", "/translations");
  expect(links[1]).toHaveAttribute("href", "/synonyms");
});

it("shows the logo with the app name as the main heading", () => {
  const { container } = render(<Home />);
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Sanavisa");
  // The icon is decorative, so screen readers skip it and read the wordmark.
  expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
});

it("groups the quiz links for screen readers", () => {
  render(<Home />);
  expect(screen.getByRole("navigation", { name: "Visa / Quiz" })).toBeInTheDocument();
  expect(screen.getAllByRole("heading")).toHaveLength(1);
});
