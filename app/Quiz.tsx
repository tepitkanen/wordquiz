"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { getReviewWords, saveRound } from "@/app/actions/progress";
import { authClient } from "@/lib/auth-client";
import {
  DIFFICULTIES,
  DIFFICULTY_LABELS,
  FIELD_LABELS,
  levelFor,
  parseLevel,
  TOPIC_LABELS,
  TOPICS,
  type Difficulty,
  type Topic,
} from "@/lib/levels";
import { BEFORE_SIGN_IN_EVENT } from "@/lib/events";
import { levelOfPair, MY_WORDS, REVIEW, toPair, type Answer, type ReviewPair } from "@/lib/progress";
import { buildReviewRound, buildRound, DIRECTION_LABELS, type Direction, type Question } from "@/lib/quiz";
import { stashRound, takeStashedRound, type Miss } from "@/lib/resume";
import { STRINGS, uiLangFor, type UiLang } from "@/lib/strings";
import { LEVELS } from "@/lib/wordLists";
import { Breadcrumb } from "./Breadcrumb";
import { StarButton } from "./StarButton";
import { primaryBtn, secondaryBtn, toggleBase, toggleOff, toggleOn } from "./styles";
import { useSavedWords, type SavedNotice as SavedNoticeKind } from "./useSavedWords";

const ROUND_LENGTH = 10;

type Screen = "start" | "quiz" | "result";
/** A round from the chosen word list, the review list or the user's starred words. */
type RoundKind = "level" | typeof REVIEW | typeof MY_WORDS;

export default function Quiz({ direction }: { direction: Direction }) {
  const [screen, setScreen] = useState<Screen>("start");
  const [difficulty, setDifficulty] = useState<Difficulty>("easy");
  // No topic = the general word list for the chosen difficulty.
  const [topic, setTopic] = useState<Topic | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [missed, setMissed] = useState<Miss[]>([]);
  const [answers, setAnswers] = useState<Answer[]>([]);
  // Review and My words rounds ask the user's own words instead of a word list.
  const [kind, setKind] = useState<RoundKind>("level");
  const [reviewPairs, setReviewPairs] = useState<ReviewPair[]>([]);
  // Whether this round's result has been sent to saveRound (once per round).
  const recorded = useRef(false);
  const { data: session } = authClient.useSession();
  const nextRef = useRef<HTMLButtonElement>(null);
  // Receives focus when the screen or question changes, so keyboard users keep their place.
  const focusRef = useRef<HTMLHeadingElement>(null);
  const hasMounted = useRef(false);

  const question = questions[index];
  const promptLang = direction === "en-fi" ? "en" : "fi";
  const answerLang = direction === "en-fi" ? "fi" : "en";
  const ui = uiLangFor(direction);
  const t = STRINGS[ui];
  const level = levelFor(difficulty, topic);
  const roundLevel = kind === "level" ? level : kind;
  const userId = session?.user.id;
  // Shown only to signed-in users; a guest's list stays empty.
  const reviewCount = userId ? reviewPairs.length : 0;
  const myWords = useSavedWords({ userId });
  const myWordsCount = userId ? myWords.words.length : 0;
  const toggleMyWord = (q: Question) => {
    const pair = toPair(q, direction);
    const wordLevel = levelOfPair(pair);
    if (wordLevel) myWords.toggle({ ...pair, level: wordLevel });
  };

  function start() {
    beginRound(buildRound(LEVELS[level].words, direction, ROUND_LENGTH), "level");
  }

  function startReview() {
    const round = buildReviewRound(reviewPairs, direction, ROUND_LENGTH, (l) => LEVELS[l].words);
    if (round.length === 0) return;
    beginRound(round, REVIEW);
  }

  function startMyWords() {
    const round = buildReviewRound(myWords.words, direction, ROUND_LENGTH, (l) => LEVELS[l].words);
    if (round.length === 0) return;
    beginRound(round, MY_WORDS);
  }

  function beginRound(round: Question[], roundKind: RoundKind) {
    setQuestions(round);
    setKind(roundKind);
    // The list changes with this round's answers; "Play again" waits for the
    // refreshed list (fetched after saving) instead of reusing the old one.
    if (roundKind === REVIEW) setReviewPairs([]);
    setIndex(0);
    setSelected(null);
    setScore(0);
    setMissed([]);
    setAnswers([]);
    recorded.current = false;
    setScreen("quiz");
  }

  function answer(option: string) {
    if (selected !== null || !question) return;
    setSelected(option);
    const correct = option === question.correct;
    setAnswers((a) => [...a, { ...toPair(question, direction), correct }]);
    if (correct) {
      setScore((s) => s + 1);
    } else {
      setMissed((m) => [
        ...m,
        { prompt: question.prompt, chosen: option, correct: question.correct },
      ]);
    }
  }

  function next() {
    if (index + 1 >= questions.length) {
      setScreen("result");
    } else {
      setIndex(index + 1);
      setSelected(null);
    }
  }

  // Keys 1–4 pick an option while a question is open.
  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (screen !== "quiz" || selected !== null || !question) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const n = Number(e.key);
    if (Number.isInteger(n) && n >= 1 && n <= question.options.length) {
      answer(question.options[n - 1]);
    }
  });
  useEffect(() => {
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Signing in leaves the page: save a round in progress (or its result) first.
  const onBeforeSignIn = useEffectEvent(() => {
    // Review and My words rounds need an account, so there's nothing to keep for a guest.
    if (screen === "start" || kind !== "level") return;
    stashRound({
      direction,
      screen,
      level,
      questions,
      index,
      selected,
      score,
      missed,
      answers,
      recorded: recorded.current,
    });
  });
  useEffect(() => {
    window.addEventListener(BEFORE_SIGN_IN_EVENT, onBeforeSignIn);
    return () => window.removeEventListener(BEFORE_SIGN_IN_EVENT, onBeforeSignIn);
  }, []);

  // Back from signing in: continue the saved round, once.
  useEffect(() => {
    const saved = takeStashedRound(direction);
    if (!saved) return;
    // sessionStorage exists only in the browser, so this can't happen during the
    // prerender or in a useState initializer (hydration would mismatch). Runs once.
    const restored = parseLevel(saved.level);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDifficulty(restored.difficulty);
    setTopic(restored.topic);
    setQuestions(saved.questions);
    setIndex(saved.index);
    setSelected(saved.selected);
    setScore(saved.score);
    setMissed(saved.missed);
    setAnswers(saved.answers);
    recorded.current = saved.recorded;
    setKind("level");
    setScreen(saved.screen);
  }, [direction]);

  // Load the signed-in user's review list on the start screen.
  useEffect(() => {
    if (!userId || screen !== "start") return;
    let cancelled = false;
    getReviewWords(direction)
      .then((pairs) => {
        if (!cancelled) setReviewPairs(pairs);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [userId, screen, direction]);

  // Save a finished round for a signed-in user, once. This also covers a guest who
  // finishes and then signs in from the result screen. Failures are ignored: the
  // quiz works the same without saved progress.
  useEffect(() => {
    if (screen !== "result" || !session || recorded.current || answers.length === 0) return;
    recorded.current = true;
    saveRound({ direction, level: roundLevel, answers })
      // Refresh the review list so "Play again" in review mode uses the new one.
      .then(() => getReviewWords(direction))
      .then(setReviewPairs)
      .catch(() => {});
  }, [screen, session, direction, roundLevel, answers]);

  // Move focus to the new screen's heading or word (not on first page load).
  useEffect(() => {
    if (!hasMounted.current) {
      hasMounted.current = true;
      return;
    }
    focusRef.current?.focus();
  }, [screen, index]);

  // Focus "Next" after answering so Enter continues.
  useEffect(() => {
    if (selected !== null) nextRef.current?.focus();
  }, [selected]);

  if (screen === "start") {
    return (
      <section lang={ui} className="flex flex-col gap-8">
        <Breadcrumb
          label={t.breadcrumb}
          items={[
            { href: "/", label: t.home },
            { href: "/translations", label: t.translations },
          ]}
        />
        <header className="text-center">
          <h1
            ref={focusRef}
            tabIndex={-1}
            lang="fi"
            className="text-4xl font-bold tracking-tight outline-none"
          >
            Sanavisa
          </h1>
          <p className="mt-2 text-slate-600 dark:text-slate-400">
            {t.subtitle}
          </p>
          <p className="mt-4 text-sm font-semibold">{DIRECTION_LABELS[direction]}</p>
        </header>

        <fieldset className="flex flex-col gap-3">
          <legend className="mb-3 font-semibold">
            {t.difficulty}
          </legend>
          <div className="flex gap-2">
            {DIFFICULTIES.map((d) => (
              <button
                key={d}
                type="button"
                aria-pressed={difficulty === d}
                onClick={() => setDifficulty(d)}
                className={`${toggleBase} ${difficulty === d ? toggleOn : toggleOff}`}
              >
                {DIFFICULTY_LABELS[d][ui]}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="flex flex-col gap-3">
          <legend className="mb-3 font-semibold">
            {t.topic}
          </legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {[null, ...TOPICS].map((tp) => (
              <button
                key={tp ?? "none"}
                type="button"
                aria-pressed={topic === tp}
                onClick={() => setTopic(tp)}
                className={`${toggleBase} ${topic === tp ? toggleOn : toggleOff}`}
              >
                {tp ? TOPIC_LABELS[tp][ui] : t.noTopic}
              </button>
            ))}
          </div>
        </fieldset>

        <div className="flex flex-col gap-3">
          <p className="text-center text-sm text-slate-600 dark:text-slate-400">
            {t.wordList}:{" "}
            <span className="font-semibold text-slate-900 dark:text-slate-100">
              {LEVELS[level].label[ui]}
            </span>
          </p>
          <button type="button" onClick={start} className={primaryBtn}>
            {t.start}
          </button>
          {reviewCount > 0 && (
            <button type="button" onClick={startReview} className={secondaryBtn}>
              {t.review} ({reviewCount})
            </button>
          )}
          {myWordsCount > 0 && (
            <button type="button" onClick={startMyWords} className={secondaryBtn}>
              {t.myWords} ({myWordsCount})
            </button>
          )}
        </div>
      </section>
    );
  }

  if (screen === "result") {
    return (
      <section lang={ui} className="flex flex-col gap-8 text-center">
        <div>
          <h1
            ref={focusRef}
            tabIndex={-1}
            className="text-slate-600 outline-none dark:text-slate-400"
          >
            {t.score}
          </h1>
          <p className="text-6xl font-bold text-accent-800 dark:text-accent-300">
            {score} / {questions.length}
          </p>
        </div>

        {missed.length === 0 && (
          <p className="text-lg font-medium text-green-700 dark:text-green-400">
            ✓ {t.allCorrect}
          </p>
        )}

        <div className="text-left">
          <h2 className="mb-3 font-semibold">
            {t.roundWords}
          </h2>
          <ul className="flex flex-col gap-2">
            {questions.map((q) => {
              const miss = missed.find((m) => m.prompt === q.prompt);
              return (
                <li
                  key={q.prompt}
                  className="flex items-start justify-between gap-2 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-800"
                >
                  <div>
                    <span className="font-semibold" lang={promptLang}>
                      {q.prompt}
                    </span>
                    {miss && (
                      <span
                        className="block text-sm text-red-700 dark:text-red-400"
                        lang={answerLang}
                      >
                        ✗ {miss.chosen}
                      </span>
                    )}
                    <span
                      className="block text-sm text-green-700 dark:text-green-400"
                      lang={answerLang}
                    >
                      ✓ {q.correct}
                    </span>
                  </div>
                  {userId && (
                    <StarButton
                      saved={myWords.isSaved(toPair(q, direction))}
                      onClick={() => toggleMyWord(q)}
                      label={t.addToMyWords}
                      word={q.prompt}
                      wordLang={promptLang}
                    />
                  )}
                </li>
              );
            })}
          </ul>
          {userId && <SavedNotice notice={myWords.notice} ui={ui} className="not-empty:pt-2" />}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
          {/* After a review or My words round, play again only while words are left. */}
          {(kind !== REVIEW || reviewCount > 0) && (kind !== MY_WORDS || myWordsCount > 0) && (
            <button
              type="button"
              onClick={kind === REVIEW ? startReview : kind === MY_WORDS ? startMyWords : start}
              className={primaryBtn}
            >
              {t.playAgain}
            </button>
          )}
          <button
            type="button"
            onClick={() => setScreen("start")}
            className={secondaryBtn}
          >
            {t.changeSettings}
          </button>
        </div>
      </section>
    );
  }

  const answered = selected !== null;
  const wasCorrect = selected === question.correct;
  const progress = ((index + (answered ? 1 : 0)) / questions.length) * 100;

  return (
    <section lang={ui} className="flex flex-col gap-8">
      <div>
        <div className="mb-2 flex items-center justify-between gap-4 text-sm text-slate-600 dark:text-slate-400">
          <span>
            {index + 1} / {questions.length} · {kind === REVIEW ? t.reviewRound : kind === MY_WORDS ? t.myWords : LEVELS[level].label[ui]}
          </span>
          <button
            type="button"
            onClick={() => setScreen("start")}
            className={secondaryBtn}
          >
            {t.quit}
          </button>
        </div>
        <div
          className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700"
          role="progressbar"
          aria-label={t.progress}
          aria-valuemin={0}
          aria-valuemax={questions.length}
          aria-valuenow={index + (answered ? 1 : 0)}
        >
          <div
            className="h-full bg-accent-800 transition-all dark:bg-accent-300"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <div>
        {/* Signed in, a star slot sits on each side so the word stays centred; the star shows once answered. */}
        <div className="flex items-start justify-center gap-2">
          {userId && <span aria-hidden="true" className="w-10 shrink-0" />}
          <h1
            ref={focusRef}
            tabIndex={-1}
            lang={promptLang}
            className="min-w-0 text-center text-4xl font-bold break-words outline-none"
          >
            {question.prompt}
            {/* Inside the heading so screen readers hear the field with the word. */}
            {question.field && (
              <span
                lang={ui}
                className="mt-2 block text-sm font-medium tracking-wide text-slate-600 uppercase dark:text-slate-400"
              >
                <span className="sr-only">{` ${t.field}: `}</span>
                {FIELD_LABELS[question.field][ui]}
              </span>
            )}
          </h1>
          {userId && (
            <span className="flex w-10 shrink-0 justify-center">
              {answered && (
                <StarButton
                  saved={myWords.isSaved(toPair(question, direction))}
                  onClick={() => toggleMyWord(question)}
                  label={t.addToMyWords}
                  word={question.prompt}
                  wordLang={promptLang}
                />
              )}
            </span>
          )}
        </div>
        {userId && <SavedNotice notice={myWords.notice} ui={ui} className="text-center" />}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {question.options.map((option, i) => {
          const isCorrect = option === question.correct;
          const isChosen = option === selected;
          let style = toggleOff;
          let mark = "";
          if (answered && isCorrect) {
            style =
              "border-green-700 bg-green-50 text-green-800 dark:border-green-400 dark:bg-green-950 dark:text-green-300";
            mark = "✓";
          } else if (answered && isChosen) {
            style =
              "border-red-700 bg-red-50 text-red-800 dark:border-red-400 dark:bg-red-950 dark:text-red-300";
            mark = "✗";
          } else if (answered) {
            style =
              "border-slate-200 bg-white text-slate-400 dark:border-slate-800 dark:bg-slate-800 dark:text-slate-500";
          }
          return (
            <button
              key={option}
              type="button"
              disabled={answered}
              onClick={() => answer(option)}
              lang={answerLang}
              className={`${toggleBase} flex items-center gap-3 text-left text-lg ${style}`}
            >
              <span className="text-sm text-slate-500 dark:text-slate-400" aria-hidden>
                {i + 1}
              </span>
              <span className="flex-1">{option}</span>
              {mark && <span aria-hidden>{mark}</span>}
            </button>
          );
        })}
      </div>

      <div className="flex min-h-12 items-center justify-between gap-4">
        <p aria-live="polite" className="font-medium">
          {answered &&
            (wasCorrect ? (
              <span className="text-green-700 dark:text-green-400">
                ✓ {t.correct}
              </span>
            ) : (
              <span className="text-red-700 dark:text-red-400">
                ✗ {t.correctAnswer}:{" "}
                <span lang={answerLang}>{question.correct}</span>
              </span>
            ))}
        </p>
        {answered && (
          <button ref={nextRef} type="button" onClick={next} className={primaryBtn}>
            {index + 1 >= questions.length ? t.results : t.next}
          </button>
        )}
      </div>
    </section>
  );
}

/** Says why a star didn't stick (list full or save failed). Kept mounted so screen readers hear it. */
// Empty, it takes no space (no margin or padding), but stays in the page for screen readers.
function SavedNotice({ notice, ui, className = "" }: { notice: SavedNoticeKind; ui: UiLang; className?: string }) {
  const t = STRINGS[ui];
  return (
    <p aria-live="polite" className={`text-sm text-red-700 dark:text-red-400 ${className}`}>
      {notice === "full" ? t.myWordsFull : notice === "failed" ? t.saveWordFailed : ""}
    </p>
  );
}
