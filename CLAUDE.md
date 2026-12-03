# Sanavisa (wordquiz)

@AGENTS.md

Finnish–English multiple-choice word quiz. Next.js 16 App Router, React 19, TypeScript, Tailwind CSS 4, Vitest + Testing Library. Deployed on Vercel from `main`.

## Commands
- `npm run dev` – dev server (also rewrites AGENTS.md; commit that file if it changes)
- `npm test` – Vitest (jsdom)
- `npm run lint` – ESLint
- `npm run build` – production build; run it after routing/config changes, because some Next errors only show here

Run test + lint (+ build for routing/config changes) before calling work done.

## How the app fits together
- `/` (`app/page.tsx`) – front page: logo + Translations / Synonyms links + word-of-the-day teaser. Server component.
- `/translations` (`app/translations/page.tsx`) – the two direction links; `/synonyms` (`app/synonyms/page.tsx`) – the two language links. Both static and bilingual, with a `Breadcrumb` (`app/Breadcrumb.tsx`) home. The quiz start screens show `Home › Translations` / `Home › Synonyms` in the UI language.
- `/quiz/[direction]` (`app/quiz/[direction]/page.tsx`) – `fi-en` / `en-fi`, prerendered via `generateStaticParams`; unknown values → `notFound()`.
- `/synonyms/[lang]` (`app/synonyms/[lang]/page.tsx`) – `fi` / `en`, built like the quiz route. `app/SynonymQuiz.tsx` (client): start (difficulty) → quiz → result; UI language = quiz language. Logic in `lib/synonyms.ts`: `makeSynonymQuestion` takes the prompt and the answer from one group and one word from each of 3 other groups of the same `pos`; feedback and results show the group's other members (`others`) and `hint`. Synonym rounds are not saved or reviewed (the progress tables key on `en`+`fi`). My synonyms: signed-in users star whole groups (next to the answered prompt and on result rows), keyed by `lang` + `groupKey` (the group's first word, unique per language), through `app/useSavedSynonyms.ts` and `getSavedSynonyms`/`setSavedSynonym` (`app/actions/synonyms.ts`, max 500 groups, validated by `parseSavedSynonymInput`). The start screen shows "Omat synonyymit / My synonyms (N)" for that language, a round from `buildSavedSynonymRound` (wrong options from each group's own tier). Renaming a group's first word drops it from users' lists.
- `app/Quiz.tsx` – client component, a screen state machine: `start` (level choice) → `quiz` → `result`. Direction comes in as a prop.
- `lib/quiz.ts` – `DIRECTIONS`, `DIRECTION_LABELS`, `isDirection`, round/question generation.
- `lib/levels.ts` – `DIFFICULTIES`, `TOPICS`, `FIELDS` and their bilingual labels. A `Level` key is a difficulty (`"easy"`) or topic-difficulty (`"food-medium"`); `levelFor`/`parseLevel` convert. `LEVELS[level]` (label + words) is in `lib/wordLists.ts`, apart so the JSON reaches only the quiz page's bundle; client code that needs only labels imports `lib/levels.ts`. Likewise `lib/synonymLangs.ts` (no data) vs `lib/synonyms.ts`, and `lib/events.ts` (no imports; used by `AccountMenu` in the layout). The start screen picks a difficulty and an optional topic (None = general list).
- `lib/strings.ts` – all quiz UI text. UI language follows direction: `en-fi` → English, `fi-en` → Finnish (`uiLangFor`).
- `lib/schemes.ts` + `app/SchemePicker.tsx` – colour schemes (blue/green/purple), saved in localStorage under `sanavisa-scheme`, applied before paint by `SCHEME_INIT_SCRIPT` in `app/layout.tsx`. The picker is a custom dropdown of colour swatches (names only for screen readers/tooltips), built like `AccountMenu` and sharing its classes (`headerBtn`, `menuPanel`, `menuItem*` in `app/styles.ts`), so both header dropdowns look alike. `SCHEME_SWATCHES` must match the `--accent-800` values in `app/globals.css`.
- `app/styles.ts` – shared Tailwind class strings for buttons/links; `app/Bi.tsx` – bilingual "fi / en" label.
- `app/Logo.tsx` and `app/icon.svg` (favicon) – same artwork; keep them in sync.
- Accounts: Better Auth with Google only (`lib/auth.ts`, client `lib/auth-client.ts`, endpoints `app/api/auth/[...all]/route.ts`). `app/AccountMenu.tsx` in the layout header reads the session on the client (`useSession`), so pages stay static. Guests play without signing in. A signed-in user's finished round goes to the `saveRound` server action (`app/actions/progress.ts`), which re-reads the session, validates the input with `parseRoundInput` and computes the score itself. `lib/resume.ts` keeps an unfinished round in sessionStorage across the Google redirect. Review mode: `getReviewWords` returns the user's missed words for a direction; the start screen shows "Kertaa virheet / Review missed words (N)", and `buildReviewRound` asks them with wrong options from each word's own list. A review round is saved with level `"review"`; each word's level comes from `levelOfPair` (every word is in exactly one list). My words: signed-in users star words (`app/StarButton.tsx`, next to the answered word and on every result-screen word); `app/useSavedWords.ts` updates at once and reverts on failure, through `getSavedWords`/`setSavedWord` (`app/actions/words.ts`, sets the wanted state, max 500 words, level looked up server-side). The start screen shows "Omat sanat / My words (N)", a round built with `buildReviewRound` and saved with level `"my-words"`; the stats page lists the words with stars to remove them.
- `/stats` (`app/stats/page.tsx`) – bilingual stats page; the session is read inside `<Suspense>` (partial prerender). Signed out: sign-in prompt. Signed in: `StatsView` (per direction × level averages, last 10 rounds, most-missed words; labels/sorting in `lib/stats.ts`), "Omat listat / My lists" (collapsible `app/stats/Collapsible.tsx` sections: Translations = `MyWordsList` per topic, Synonyms = `MySynonymsList` per language; groups are resolved on the server so the synonym JSON stays out of the client bundle) and `DeleteMyData`, which calls the `deleteMyData` action (`app/actions/account.ts`: deletes the user, FKs cascade), then signs out and goes to `/stats?deleted=1`.
- `/privacy` (`app/privacy/page.tsx`) – static bilingual privacy policy (Finnish and English sections); linked from the stats page and used as the Google OAuth app's privacy policy URL. Update it when stored data changes.
- Word of the day: `/word-of-the-day` (`app/word-of-the-day/`) plus a front-page teaser (`app/WordOfTheDayTeaser.tsx`), both in `<Suspense>`. `getFinnishWordOfTheDay()` (`lib/wordOfTheDay/`) calls `connection()`, then fetches Suomi Sanakirja's `wod.php` (no key, 3 s timeout) inside `"use cache"` keyed by the Helsinki date, so it changes at Finnish midnight; failures aren't cached and fall back to a word from the general lists (`fallback.ts`). The response is validated in `parse.ts`. The data is CC BY 4.0: keep the "Lähde: Suomisanakirja.fi" link. The teaser must never break the front page. The English card (Wordnik) is planned, not built.
- Database: Neon Postgres via Drizzle (`lib/db/`, HTTP driver: no interactive transactions, use `db.batch()`). Words stay in `data/*.json`; the DB references them by `en`+`fi`. Tables: Better Auth's `user`/`session`/`account`/`verification`, `round` (one row per finished round), `missed_word` (review list per user and direction; a word leaves it after 2 right answers in a row; the writes are single atomic statements in `lib/db/missedWords.ts`) `saved_word` (My words, per user, shared by both directions) and `saved_synonym` (My synonyms, per user, `lang` + `group_key`). Schema changes: edit `lib/db/schema.ts`, `npm run db:generate`, commit `drizzle/`, `npm run db:migrate`.
- Env vars live in `.env.local` (`vercel env pull .env.local`): `DATABASE_URL(_UNPOOLED)`, `GOOGLE_CLIENT_ID/SECRET`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`. Never print their values.

## Conventions
- Accent colours: use `accent-200/300/800/900` classes, never `blue-*` etc. The values come from CSS variables in `app/globals.css` per `data-scheme`. Pair each with a `dark:` variant (800 light / 300 dark).
- New quiz UI text goes in `lib/strings.ts` for both languages, not inline. The front page and the scheme picker stay bilingual (no direction known), via `Bi` or "fi / en" strings.
- Tag text in the other language with `lang` (`lang="fi"` etc.) for screen readers.
- Keep accessibility patterns: real buttons/links, focus moves to the screen heading on screen change, `aria-live` feedback.
- Word data: `{ "en", "fi" }` pairs; verbs start with `to `. General lists in `data/{easy,medium,hard}.json`; topics in `data/topics/<topic>.json` as `{ easy, medium, hard }`. Specialist words carry `field` (wrong options come from the same field, see `makeQuestion`). Brackets for disambiguation go in `en` only. `data/data.test.ts` enforces counts (1000 per general level, 300 per topic tier, 500 per Specialist tier = 100 per field), ≥40 verbs and non-verbs per list, no duplicates and no cross-list repeats.
- Synonym data: `data/synonyms/{fi,en}.json` as `{ easy, medium, hard }` of groups `{ "pos": "verb"|"adj"|"noun"|"adv", "words": [2–4], "hint"? }`. Lowercase; English verbs as `to …`, Finnish verbs in the first infinitive. Every word must suit its tier (any member can be the prompt). Hints are in the group's own language, only for words with another common meaning. `data/synonyms.test.ts` enforces 150 groups per tier, ≥10 groups per used `pos`, and no word in two groups within a language.

## Next.js 16 gotchas (cacheComponents + partialPrefetching are on)
- Read the docs in `node_modules/next/dist/docs/` before using a Next API; much differs from older versions.
- `params` is a Promise. Read it inside a `<Suspense>`-wrapped child, or dev shows the "URL data … outside of <Suspense>" error.
- `export const dynamicParams` is not allowed; reject bad params with `notFound()`.
- Unknown `/quiz/xx` renders the 404 page but with HTTP 200 (streamed shell). Known, accepted.
- `next build` may print an "upgrade nudge" aimed at agents (`next upgrade --agent=…`). Don't run it; tell the user.

## Testing
- Component tests render `<Quiz direction="en-fi" />` (English UI) or `"fi-en"` (Finnish UI); `buildRound` is mocked for fixed questions.
- `next/link` works in tests without a router mock.
- Server action tests (`app/actions/*.test.ts`) mock `@/lib/db` with `test/fakeDb.ts`, which records every query (op, table, builder calls) and returns rows queued with `queueResult`. They also mock `@/lib/auth` and `next/headers`.

## Git
- Commit directly to `main`; use a feature branch only for major changes. Push only when asked.
- On Windows/PowerShell, write multi-line commit messages to a file and use `git commit -F <file>`.
