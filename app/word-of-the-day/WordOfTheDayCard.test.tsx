import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { EnglishWordCard, FinnishWordCard } from "./WordOfTheDayCard";

const API_CARD = {
  kind: "api" as const,
  word: "haikea",
  definition: "melankolinen, surumielinen, nostalgian tunne",
  synonyms: ["alakuloinen", "kaihoisa"],
  example: "Hänellä on haikea ilme kasvoillaan.",
  sourceUrl: "https://www.suomisanakirja.fi/haikea",
};

const EN_CARD = {
  kind: "api" as const,
  word: "captious",
  partOfSpeech: "adjective",
  definition: "Apt to notice and make much of unimportant faults or defects.",
  definitionSource: "century",
  note: "This word comes from the Latin 'capere,' to seize.",
  example: "Well, my lord, I don't think I could be called captious.",
  exampleSource: { title: "Lord Kilgobbin", url: "http://www.gutenberg.org/dirs/8/9/4/8941/8941-8.txt" },
  sourceUrl: "https://www.wordnik.com/words/captious",
};

describe("FinnishWordCard", () => {
  it("shows the word, definition, synonyms, example and source link, in Finnish", () => {
    const { container } = render(<FinnishWordCard card={API_CARD} />);
    expect(container.querySelector("article")).toHaveAttribute("lang", "fi");
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("Päivän sana");
    expect(screen.getByText("haikea")).toBeInTheDocument();
    expect(screen.getByText(API_CARD.definition)).toBeInTheDocument();
    expect(screen.getByText(/alakuloinen, kaihoisa/)).toBeInTheDocument();
    expect(screen.getByText(/haikea ilme/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Suomisanakirja.fi" })).toHaveAttribute("href", API_CARD.sourceUrl);
  });

  it("hides the synonyms and example lines when there are none", () => {
    render(<FinnishWordCard card={{ ...API_CARD, synonyms: [], example: undefined }} />);
    expect(screen.queryByText("Synonyymit:")).not.toBeInTheDocument();
    expect(screen.queryByText(/haikea ilme/)).not.toBeInTheDocument();
  });

  it("shows a list word with its English gloss and a note when the API failed", () => {
    render(<FinnishWordCard card={{ kind: "list", word: "talo", gloss: "house", levelLabel: "Helppo" }} />);
    expect(screen.getByText("talo")).toBeInTheDocument();
    expect(screen.getByText("house")).toHaveAttribute("lang", "en");
    expect(screen.getByText(/Helppo/)).toBeInTheDocument();
    expect(screen.getByText(/ei saatu haettua/)).toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });
});

describe("EnglishWordCard", () => {
  it("shows the word, part of speech, definition with its source, note and example, in English", () => {
    const { container } = render(<EnglishWordCard card={EN_CARD} />);
    expect(container.querySelector("article")).toHaveAttribute("lang", "en");
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("Word of the day");
    expect(screen.getByText("captious")).toBeInTheDocument();
    expect(screen.getByText("adjective")).toBeInTheDocument();
    expect(screen.getByText(/unimportant faults/)).toHaveTextContent(`${EN_CARD.definition} — century`);
    expect(screen.getByText(EN_CARD.note)).toBeInTheDocument();
    expect(screen.getByText(/called captious/)).toBeInTheDocument();
  });

  it("credits the example's source, linked when it has a URL", () => {
    const { rerender } = render(<EnglishWordCard card={EN_CARD} />);
    expect(screen.getByRole("link", { name: "Lord Kilgobbin" })).toHaveAttribute("href", EN_CARD.exampleSource.url);
    rerender(<EnglishWordCard card={{ ...EN_CARD, exampleSource: { title: "Lord Kilgobbin" } }} />);
    expect(screen.queryByRole("link", { name: "Lord Kilgobbin" })).not.toBeInTheDocument();
    expect(screen.getByText(/Lord Kilgobbin/)).toBeInTheDocument();
  });

  it("links the word page and shows the Powered by Wordnik logo linking to Wordnik", () => {
    render(<EnglishWordCard card={EN_CARD} />);
    expect(screen.getByRole("link", { name: "Wordnik" })).toHaveAttribute("href", EN_CARD.sourceUrl);
    const logoLink = screen.getAllByRole("img", { name: "Powered by Wordnik" })[0].closest("a");
    expect(logoLink).toHaveAttribute("href", "https://www.wordnik.com");
  });

  it("leaves out the optional lines when they're missing", () => {
    render(
      <EnglishWordCard
        card={{ ...EN_CARD, partOfSpeech: undefined, definitionSource: undefined, note: undefined, example: undefined }}
      />,
    );
    expect(screen.queryByText("adjective")).not.toBeInTheDocument();
    expect(screen.getByText(EN_CARD.definition)).toHaveTextContent(/^Apt.*defects\.$/);
    expect(screen.queryByText(/capere/)).not.toBeInTheDocument();
    expect(screen.queryByText(/called captious/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Lord Kilgobbin/)).not.toBeInTheDocument();
  });

  it("shows a list word with its Finnish gloss and a note when the API failed", () => {
    render(<EnglishWordCard card={{ kind: "list", word: "house", gloss: "talo", levelLabel: "Easy" }} />);
    expect(screen.getByText("house")).toBeInTheDocument();
    expect(screen.getByText("talo")).toHaveAttribute("lang", "fi");
    expect(screen.getByText(/Easy/)).toBeInTheDocument();
    expect(screen.getByText(/Couldn't load today's word/)).toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });
});
