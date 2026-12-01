import { expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import PrivacyPage from "./page";

it("has a bilingual heading and both language sections, tagged with lang", () => {
  const { container } = render(<PrivacyPage />);
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Tietosuoja / Privacy");
  expect(container.querySelector('section[lang="fi"]')).toBeInTheDocument();
  expect(container.querySelector('section[lang="en"]')).toBeInTheDocument();
});

it("points to data deletion on the stats page and gives a contact email", () => {
  render(<PrivacyPage />);
  for (const name of ["Tilastot-sivulla", "Stats page"]) {
    expect(screen.getByRole("link", { name })).toHaveAttribute("href", "/stats");
  }
  for (const link of screen.getAllByRole("link", { name: /@gmail\.com$/ })) {
    expect(link.getAttribute("href")).toMatch(/^mailto:/);
  }
});
