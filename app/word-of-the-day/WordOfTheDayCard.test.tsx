import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { WordOfTheDayCard } from "./WordOfTheDayCard";
import { TeaserLink } from "../WordOfTheDayTeaser";

const API_CARD = {
  kind: "api" as const,
  word: "haikea",
  definition: "melankolinen, surumielinen, nostalgian tunne",
  synonyms: ["alakuloinen", "kaihoisa"],
  example: "Hänellä on haikea ilme kasvoillaan.",
  sourceUrl: "https://www.suomisanakirja.fi/haikea",
};

describe("WordOfTheDayCard", () => {
  it("shows the word, definition, synonyms, example and source link, in Finnish", () => {
    const { container } = render(<WordOfTheDayCard card={API_CARD} />);
    expect(container.querySelector("article")).toHaveAttribute("lang", "fi");
    expect(screen.getByText("haikea")).toBeInTheDocument();
    expect(screen.getByText(API_CARD.definition)).toBeInTheDocument();
    expect(screen.getByText(/alakuloinen, kaihoisa/)).toBeInTheDocument();
    expect(screen.getByText(/haikea ilme/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Suomisanakirja.fi" })).toHaveAttribute("href", API_CARD.sourceUrl);
  });

  it("hides the synonyms and example lines when there are none", () => {
    render(<WordOfTheDayCard card={{ ...API_CARD, synonyms: [], example: undefined }} />);
    expect(screen.queryByText("Synonyymit:")).not.toBeInTheDocument();
    expect(screen.queryByText(/haikea ilme/)).not.toBeInTheDocument();
  });

  it("shows a list word with its English gloss and a note when the API failed", () => {
    render(<WordOfTheDayCard card={{ kind: "list", word: "talo", gloss: "house", levelLabel: "Helppo" }} />);
    expect(screen.getByText("talo")).toBeInTheDocument();
    expect(screen.getByText("house")).toHaveAttribute("lang", "en");
    expect(screen.getByText(/Helppo/)).toBeInTheDocument();
    expect(screen.getByText(/ei saatu haettua/)).toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });
});

describe("TeaserLink", () => {
  it("links to the word of the day page with today's word", () => {
    render(<TeaserLink word="haikea" />);
    const link = screen.getByRole("link");
    expect(link).toHaveAttribute("href", "/word-of-the-day");
    expect(link).toHaveAttribute("lang", "fi");
    expect(link).toHaveTextContent("Päivän sana: haikea");
  });
});
