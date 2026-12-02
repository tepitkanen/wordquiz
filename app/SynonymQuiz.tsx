"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { DIFFICULTIES, DIFFICULTY_LABELS, type Difficulty } from "@/lib/levels";
import { authClient } from "@/lib/auth-client";
import { STRINGS } from "@/lib/strings";
import {
  buildSavedSynonymRound,
  buildSynonymRound,
  SYNONYM_LANG_LABELS,
  SYNONYMS,
  type SynonymLang,
  type SynonymQuestion,
} from "@/lib/synonyms";
import { Breadcrumb } from "./Breadcrumb";
import { StarButton } from "./StarButton";
import { primaryBtn, secondaryBtn, toggleBase, toggleOff, toggleOn } from "./styles";
import { useSavedSynonyms } from "./useSavedSynonyms";
import type { SavedNotice as SavedNoticeKind } from "./useSavedWords";

const ROUND_LENGTH = 10;

type Screen = "start" | "quiz" | "result";
/** A round from a difficulty's list, or from the user's starred groups. */
type RoundKind = "level" | "mine";

/**
 * Synonym quiz: prompt and options are in the same language, which is also the UI language.
 * Rounds aren't saved (the progress tables key on en+fi pairs). Signed-in users can star
 * whole groups into "My synonyms" and play a round of them.
 */
export default function SynonymQuiz({ lang }: { lang: SynonymLang }) {
  const [screen, setScreen] = useState<Screen>("start");
  const [difficulty, setDifficulty] = useState<Difficulty>("easy");
  const [questions, setQuestions] = useState<SynonymQuestion[]>([]);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  // The option picked for each answered question, in order.
  const [choices, setChoices] = useState<string[]>([]);
  const [kind, setKind] = useState<RoundKind>("level");
  const { data: session } = authClient.useSession();
  const nextRef = useRef<HTMLButtonElement>(null);
  // Receives focus when the screen or question changes, so keyboard users keep their place.
  const focusRef = useRef<HTMLHeadingElement>(null);
  const hasMounted = useRef(false);

  const t = STRINGS[lang];
  const question = questions[index];
  const score = choices.filter((c, i) => c === questions[i]?.correct).length;
  const userId = session?.user.id;
  const mine = useSavedSynonyms({ userId });
  // This language's starred groups; a guest's list stays empty.
  const mineKeys = userId ? mine.groups.filter((g) => g.lang === lang).map((g) => g.key) : [];
  const isStarred = (q: SynonymQuestion) => mine.isSaved({ lang, key: q.key });
  const toggleStar = (q: SynonymQuestion) => mine.toggle({ lang, key: q.key });

  function start() {
    beginRound(buildSynonymRound(SYNONYMS[lang][difficulty], ROUND_LENGTH), "level");
  }

  function startMine() {
    const round = buildSavedSynonymRound(lang, mineKeys, ROUND_LENGTH);
    if (round.length === 0) return;
    beginRound(round, "mine");
  }

  function beginRound(round: SynonymQuestion[], roundKind: RoundKind) {
    setQuestions(round);
    setKind(roundKind);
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

        <div className="flex flex-col gap-3">
          <button type="button" onClick={start} className={primaryBtn}>
            {t.start}
          </button>
          {mineKeys.length > 0 && (
            <button type="button" onClick={startMine} className={secondaryBtn}>
              {t.mySynonyms} ({mineKeys.length})
            </button>
          )}
        </div>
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
                  className="flex items-start justify-between gap-2 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-800"
                >
                  <div>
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
                  </div>
                  {userId && (
                    <StarButton
                      saved={isStarred(q)}
                      onClick={() => toggleStar(q)}
                      label={t.addToMySynonyms}
                      word={q.prompt}
                      wordLang={lang}
                    />
                  )}
                </li>
              );
            })}
          </ul>
          {userId && <SavedNotice notice={mine.notice} lang={lang} className="not-empty:pt-2" />}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
          {/* After a My synonyms round, play again only while starred groups are left. */}
          {(kind !== "mine" || mineKeys.length > 0) && (
            <button type="button" onClick={kind === "mine" ? startMine : start} className={primaryBtn}>
              {t.playAgain}
            </button>
          )}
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
            {index + 1} / {questions.length} · {kind === "mine" ? t.mySynonyms : DIFFICULTY_LABELS[difficulty][lang]}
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
        {/* Signed in, a star slot sits on each side so the word stays centred; the star shows once answered. */}
        <div className="flex items-start justify-center gap-2">
          {userId && <span aria-hidden="true" className="w-10 shrink-0" />}
          <h1 ref={focusRef} tabIndex={-1} className="min-w-0 text-4xl font-bold break-words outline-none">
            {question.prompt}
            {/* Inside the heading so screen readers hear the meaning with the word. */}
            {question.hint && (
              <span className="mt-2 block text-base font-normal text-slate-600 dark:text-slate-400">
                ({question.hint})
              </span>
            )}
          </h1>
          {userId && (
            <span className="flex w-10 shrink-0 justify-center">
              {answered && (
                <StarButton
                  saved={isStarred(question)}
                  onClick={() => toggleStar(question)}
                  label={t.addToMySynonyms}
                  word={question.prompt}
                  wordLang={lang}
                />
              )}
            </span>
          )}
        </div>
        {userId && <SavedNotice notice={mine.notice} lang={lang} />}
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

/** Says why a star didn't stick (list full or save failed). Kept mounted so screen readers hear it. */
function SavedNotice({ notice, lang, className = "" }: { notice: SavedNoticeKind; lang: SynonymLang; className?: string }) {
  const t = STRINGS[lang];
  return (
    <p aria-live="polite" className={`text-sm text-red-700 dark:text-red-400 ${className}`}>
      {notice === "full" ? t.mySynonymsFull : notice === "failed" ? t.saveSynonymFailed : ""}
    </p>
  );
}
