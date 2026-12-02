import type { Direction } from "./quiz";

/** Language of the quiz interface. */
export type UiLang = "fi" | "en";

/** English → Suomi gets an English interface, Suomi → English a Finnish one. */
export function uiLangFor(direction: Direction): UiLang {
  return direction === "en-fi" ? "en" : "fi";
}

type Strings = {
  subtitle: string;
  home: string;
  translations: string;
  synonyms: string;
  breadcrumb: string;
  synonymSubtitle: string;
  pickSynonym: string;
  alsoSynonyms: string;
  mySynonyms: string;
  addToMySynonyms: string;
  mySynonymsFull: string;
  saveSynonymFailed: string;
  difficulty: string;
  topic: string;
  noTopic: string;
  wordList: string;
  field: string;
  review: string;
  reviewRound: string;
  myWords: string;
  addToMyWords: string;
  myWordsFull: string;
  saveWordFailed: string;
  start: string;
  quit: string;
  progress: string;
  correct: string;
  correctAnswer: string;
  next: string;
  results: string;
  score: string;
  roundWords: string;
  allCorrect: string;
  playAgain: string;
  changeSettings: string;
};

export const STRINGS: Record<UiLang, Strings> = {
  fi: {
    subtitle: "Suomi–englanti-sanavisa",
    home: "Etusivu",
    translations: "Käännökset",
    synonyms: "Synonyymit",
    breadcrumb: "Murupolku",
    synonymSubtitle: "Synonyymivisa",
    pickSynonym: "Valitse synonyymi",
    alsoSynonyms: "Myös",
    mySynonyms: "Omat synonyymit",
    addToMySynonyms: "Lisää omiin synonyymeihin",
    mySynonymsFull: "Omat synonyymit on täynnä (500 ryhmää).",
    saveSynonymFailed: "Synonyymien tallennus epäonnistui.",
    difficulty: "Vaikeustaso",
    topic: "Aihe",
    noTopic: "Yleinen",
    wordList: "Sanasto",
    field: "Ala",
    review: "Kertaa virheet",
    reviewRound: "Kertaus",
    myWords: "Omat sanat",
    addToMyWords: "Lisää omiin sanoihin",
    myWordsFull: "Omat sanat on täynnä (500 sanaa).",
    saveWordFailed: "Sanan tallennus epäonnistui.",
    start: "Aloita",
    quit: "Lopeta",
    progress: "Edistyminen",
    correct: "Oikein!",
    correctAnswer: "Oikea vastaus",
    next: "Seuraava",
    results: "Tulokset",
    score: "Tulos",
    roundWords: "Kierroksen sanat",
    allCorrect: "Kaikki oikein!",
    playAgain: "Pelaa uudelleen",
    changeSettings: "Vaihda asetuksia",
  },
  en: {
    subtitle: "Finnish–English word quiz",
    home: "Home",
    translations: "Translations",
    synonyms: "Synonyms",
    breadcrumb: "Breadcrumb",
    synonymSubtitle: "Synonym quiz",
    pickSynonym: "Pick a synonym",
    alsoSynonyms: "Also",
    mySynonyms: "My synonyms",
    addToMySynonyms: "Add to my synonyms",
    mySynonymsFull: "My synonyms is full (500 groups).",
    saveSynonymFailed: "Couldn't save the synonyms.",
    difficulty: "Difficulty",
    topic: "Topic",
    noTopic: "General",
    wordList: "Words",
    field: "Field",
    review: "Review missed words",
    reviewRound: "Review",
    myWords: "My words",
    addToMyWords: "Add to my words",
    myWordsFull: "My words is full (500 words).",
    saveWordFailed: "Couldn't save the word.",
    start: "Start",
    quit: "Quit",
    progress: "Progress",
    correct: "Correct!",
    correctAnswer: "Correct answer",
    next: "Next",
    results: "Results",
    score: "Score",
    roundWords: "Words in this round",
    allCorrect: "All correct!",
    playAgain: "Play again",
    changeSettings: "Change settings",
  },
};
