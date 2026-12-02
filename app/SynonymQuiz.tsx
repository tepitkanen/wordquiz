"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { DIFFICULTIES, DIFFICULTY_LABELS, type Difficulty } from "@/lib/levels";
import { STRINGS } from "@/lib/strings";
import { buildSynonymRound, SYNONYM_LANG_LABELS, SYNONYMS, type SynonymLang, type SynonymQuestion } from "@/lib/synonyms";
import { Breadcrumb } from "./Breadcrumb";
import { primaryBtn, secondaryBtn, toggleBase, toggleOff, toggleOn } from "./styles";

const ROUND_LENGTH = 10;

type Screen = "start" | "quiz" | "result";

/**
 * Synonym quiz: prompt and options are in the same language, which is also the UI language.
 * Rounds aren't saved (the progress tables key on en+fi pairs), so there's no account logic here.
 */
export default function SynonymQuiz({ lang }: { lang: SynonymLang }) {
  const [screen, setScreen] = useState<Screen>("start");
  const [difficulty, setDifficulty] = useState<Difficulty>("easy");
  const [questions, setQuestions] = useState<SynonymQuestion[]>([]);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  // The option picked for each answered question, in order.
  const [choices, setChoices] = useState<string[]>([]);
  const nextRef = useRef<HTMLButtonElement>(null);
  // Receives focus when the screen or question changes, so keyboard users keep their place.
  const focusRef = useRef<HTMLHeadingElement>(null);
  const hasMounted = useRef(false);

  const t = STRINGS[lang];
  const question = questions[index];
  const score = choices.filter((c, i) => c === questions[i]?.correct).length;

  function start() {
    setQuestions(buildSynonymRound(SYNONYMS[lang][difficulty], ROUND_LENGTH));
    setIndex(0);
    setSelected(null);
    setChoices([]);
    setScreen("quiz");
  }

  function answer(option: string) {
    if (selected !== null || !question) return;
    setSelected(option);
    setChoices((c) => [...c, option]);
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
      <section lang={lang} className="flex flex-col gap-8">
        <Breadcrumb
          label={t.breadcrumb}
          items={[
            { href: "/", label: t.home },
            { href: "/synonyms", label: t.synonyms },
          ]}
        />
        <header className="text-center">
          <h1 ref={focusRef} tabIndex={-1} lang="fi" className="text-4xl font-bold tracking-tight outline-none">
            Sanavisa
          </h1>
          <p className="mt-2 text-slate-600 dark:text-slate-400">{t.synonymSubtitle}</p>
          <p className="mt-4 text-sm font-semibold">{SYNONYM_LANG_LABELS[lang]}</p>
        </header>

        <fieldset className="flex flex-col gap-3">
          <legend className="mb-3 font-semibold">{t.difficulty}</legend>
          <div className="flex gap-2">
            {DIFFICULTIES.map((d) => (
              <button
                key={d}
                type="button"
                aria-pressed={difficulty === d}
                onClick={() => setDifficulty(d)}
                className={`${toggleBase} ${difficulty === d ? toggleOn : toggleOff}`}
              >
                {DIFFICULTY_LABELS[d][lang]}
              </button>
            ))}
          </div>
        </fieldset>

        <button type="button" onClick={start} className={primaryBtn}>
          {t.start}
        </button>
      </section>
    );
  }

  if (screen === "result") {
    return (
      <section lang={lang} className="flex flex-col gap-8 text-center">
        <div>
          <h1 ref={focusRef} tabIndex={-1} className="text-slate-600 outline-none dark:text-slate-400">
            {t.score}
          </h1>
          <p className="text-6xl font-bold text-accent-800 dark:text-accent-300">
            {score} / {questions.length}
          </p>
        </div>

        {score === questions.length && (
          <p className="text-lg font-medium text-green-700 dark:text-green-400">✓ {t.allCorrect}</p>
        )}

        <div className="text-left">
          <h2 className="mb-3 font-semibold">{t.roundWords}</h2>
          <ul className="flex flex-col gap-2">
            {questions.map((q, i) => {
              const chosen = choices[i];
              return (
                <li
                  key={q.prompt}
                  className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-800"
                >
                  <span className="font-semibold">{q.prompt}</span>
                  {q.hint && <span className="text-sm text-slate-600 dark:text-slate-400"> ({q.hint})</span>}
                  {chosen !== q.correct && (
                    <span className="block text-sm text-red-700 dark:text-red-400">✗ {chosen}</span>
                  )}
                  <span className="block text-sm text-green-700 dark:text-green-400">✓ {q.correct}</span>
                  {q.others.length > 0 && (
                    <span className="block text-sm text-slate-600 dark:text-slate-400">
                      {t.alsoSynonyms}: {q.others.join(", ")}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
          <button type="button" onClick={start} className={primaryBtn}>
            {t.playAgain}
          </button>
          <button type="button" onClick={() => setScreen("start")} className={secondaryBtn}>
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
    <section lang={lang} className="flex flex-col gap-8">
      <div>
        <div className="mb-2 flex items-center justify-between gap-4 text-sm text-slate-600 dark:text-slate-400">
          <span>
            {index + 1} / {questions.length} · {DIFFICULTY_LABELS[difficulty][lang]}
          </span>
          <button type="button" onClick={() => setScreen("start")} className={secondaryBtn}>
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
          <div className="h-full bg-accent-800 transition-all dark:bg-accent-300" style={{ width: `${progress}%` }} />
        </div>
      </div>

      <div className="text-center">
        <p className="mb-2 text-sm font-medium tracking-wide text-slate-600 uppercase dark:text-slate-400">
          {t.pickSynonym}
        </p>
        <h1 ref={focusRef} tabIndex={-1} className="text-4xl font-bold break-words outline-none">
          {question.prompt}
          {/* Inside the heading so screen readers hear the meaning with the word. */}
          {question.hint && (
            <span className="mt-2 block text-base font-normal text-slate-600 dark:text-slate-400">
              ({question.hint})
            </span>
          )}
        </h1>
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
            style = "border-red-700 bg-red-50 text-red-800 dark:border-red-400 dark:bg-red-950 dark:text-red-300";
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
          {answered && (
            <>
              {wasCorrect ? (
                <span className="text-green-700 dark:text-green-400">✓ {t.correct}</span>
              ) : (
                <span className="text-red-700 dark:text-red-400">
                  ✗ {t.correctAnswer}: {question.correct}
                </span>
              )}
              {question.others.length > 0 && (
                <span className="block text-sm font-normal text-slate-600 dark:text-slate-400">
                  {t.alsoSynonyms}: {question.others.join(", ")}
                </span>
              )}
            </>
          )}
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
