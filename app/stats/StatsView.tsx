import { DIRECTION_LABELS, type Direction } from "@/lib/quiz";
import type { ReviewPair } from "@/lib/progress";
import { formatPlayedAt, roundLevelLabel, type LevelStats } from "@/lib/stats";
import { Bi } from "../Bi";
import { Collapsible } from "./Collapsible";
import { DeleteMyData } from "./DeleteMyData";
import { MySynonymsList, type SavedSynonymRow } from "./MySynonymsList";
import { MyWordsList } from "./MyWordsList";

export type RecentRound = { direction: Direction; level: string; score: number; total: number; playedAt: Date };
export type MostMissed = { direction: Direction; en: string; fi: string; missCount: number };

export type StatsData = {
  levels: LevelStats[];
  recent: RecentRound[];
  missed: MostMissed[];
  saved: ReviewPair[];
  savedSynonyms: SavedSynonymRow[];
};

const card = "rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800";
const th = "px-2 py-2 font-semibold";
const td = "px-2 py-2";
const muted = "text-slate-600 dark:text-slate-400";

/** The signed-in stats page body. Bilingual: no quiz direction is known here. */
export function StatsView({ levels, recent, missed, saved, savedSynonyms }: StatsData) {
  return (
    <div className="flex flex-col gap-10">
      <section aria-labelledby="stats-levels" className="flex flex-col gap-3">
        <h2 id="stats-levels" className="text-xl font-semibold">
          <Bi fi="Tasoittain" en="By level" />
        </h2>
        {levels.length === 0 ? (
          <p className={muted}>
            <Bi fi="Et ole vielä pelannut yhtään kierrosta." en="You haven't played any rounds yet." />
          </p>
        ) : (
          <div className={`${card} overflow-x-auto p-0`}>
            <table className="w-full text-left">
              <thead className="border-b border-slate-200 dark:border-slate-700">
                <tr>
                  <th scope="col" className={th}>
                    <Bi fi="Suunta" en="Direction" />
                  </th>
                  <th scope="col" className={th}>
                    <Bi fi="Taso" en="Level" />
                  </th>
                  <th scope="col" className={`${th} text-right`}>
                    <Bi fi="Kierroksia" en="Rounds" />
                  </th>
                  <th scope="col" className={`${th} text-right`}>
                    <Bi fi="Keskiarvo" en="Average" />
                  </th>
                </tr>
              </thead>
              <tbody>
                {levels.map((l) => (
                  <tr
                    key={`${l.direction}-${l.label.en}`}
                    className="border-b border-slate-100 last:border-0 dark:border-slate-700"
                  >
                    <td className={td}>{DIRECTION_LABELS[l.direction]}</td>
                    <td className={td}>
                      <Bi fi={l.label.fi} en={l.label.en} />
                    </td>
                    <td className={`${td} text-right tabular-nums`}>{l.rounds}</td>
                    <td className={`${td} text-right tabular-nums`}>{l.percent} %</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {recent.length > 0 && (
        <section aria-labelledby="stats-recent" className="flex flex-col gap-3">
          <h2 id="stats-recent" className="text-xl font-semibold">
            <Bi fi="Viimeisimmät kierrokset" en="Recent rounds" />
          </h2>
          <ul className="flex flex-col gap-2">
            {recent.map((r, i) => {
              const label = roundLevelLabel(r.level);
              return (
                <li key={i} className={`${card} flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1`}>
                  <span>
                    {DIRECTION_LABELS[r.direction]} · <Bi fi={label.fi} en={label.en} />
                  </span>
                  <span className="flex items-baseline gap-4">
                    <time
                      dateTime={r.playedAt.toISOString()}
                      className={`text-sm tabular-nums ${muted}`}
                    >
                      {formatPlayedAt(r.playedAt)}
                    </time>
                    <span className="font-semibold tabular-nums text-accent-800 dark:text-accent-300">
                      {r.score} / {r.total}
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section aria-labelledby="stats-missed" className="flex flex-col gap-3">
        <h2 id="stats-missed" className="text-xl font-semibold">
          <Bi fi="Eniten virheitä" en="Most missed words" />
        </h2>
        {missed.length === 0 ? (
          <p className={muted}>
            <Bi fi="Kertauslistasi on tyhjä." en="Your review list is empty." />
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {missed.map((m) => (
              <li
                key={`${m.direction}-${m.en}-${m.fi}`}
                className={`${card} flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1`}
              >
                <span>
                  <span className="font-semibold" lang={m.direction === "fi-en" ? "fi" : "en"}>
                    {m.direction === "fi-en" ? m.fi : m.en}
                  </span>{" "}
                  →{" "}
                  <span lang={m.direction === "fi-en" ? "en" : "fi"}>
                    {m.direction === "fi-en" ? m.en : m.fi}
                  </span>
                </span>
                <span className={`text-sm ${muted}`}>
                  <Bi fi={`${m.missCount} × väärin`} en={`${m.missCount} × wrong`} />
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="stats-my-lists" className="flex flex-col gap-3">
        <h2 id="stats-my-lists" className="text-xl font-semibold">
          <Bi fi="Omat listat" en="My lists" /> ({saved.length + savedSynonyms.length})
        </h2>
        {saved.length + savedSynonyms.length === 0 ? (
          <p className={muted}>
            <Bi
              fi="Et ole vielä lisännyt listoihisi mitään. Lisää sanoja tai synonyymejä painamalla sanan vieressä olevaa tähteä visan aikana."
              en="You haven't added anything to your lists yet. Add words or synonyms by clicking the star next to the words during a quiz."
            />
          </p>
        ) : (
          <div className="flex flex-col gap-2">
            {saved.length > 0 && (
              <Collapsible label={<Bi fi="Käännökset" en="Translations" />} count={saved.length}>
                <MyWordsList initial={saved} />
              </Collapsible>
            )}
            {savedSynonyms.length > 0 && (
              <Collapsible label={<Bi fi="Synonyymit" en="Synonyms" />} count={savedSynonyms.length}>
                <MySynonymsList initial={savedSynonyms} />
              </Collapsible>
            )}
          </div>
        )}
      </section>

      <section aria-labelledby="stats-delete" className="flex flex-col items-start gap-3">
        <h2 id="stats-delete" className="text-xl font-semibold">
          <Bi fi="Tietosi" en="Your data" />
        </h2>
        <DeleteMyData />
      </section>
    </div>
  );
}
