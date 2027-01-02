# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

BetArena (npm package name `funkora`) is a gamified football predictions app: users stake virtual **Coins** (no real money) on match outcomes (1N2, exact score, penalty miss), plus chat, leaderboards, fantasy team, Blitz tournaments, a card marketplace, and social sharing. Primary league is Morocco's Botola Pro, plus major European leagues.

Stack: React 19 + TypeScript 5.9 + Vite (`rolldown-vite`, pinned via `overrides`), Tailwind CSS v4 (CSS-first, no `tailwind.config.js`), lucide-react, recharts. Backend is Firebase (anonymous Auth, Firestore, Cloud Functions v2 / firebase-functions v7). Firebase project: `crossteamz`.

## Commands

```bash
# Frontend (repo root)
npm run dev                 # Vite dev server
npm run build               # validate:env → tsc -b → vite build (fails if .env is incomplete)
npm run emulators           # local Auth + Firestore + Functions emulators (needs Java; build functions first)
npm run dev:emulators       # Vite against those emulators instead of the shared crossteamz project
npm run lint                # ESLint 9 flat config, functions/src included; old errors are listed in eslint-suppressions.json
npm test                    # pure rules (functions/test/unit), no emulator
npm run test:emulators      # builds functions, starts the emulators, runs functions/test/emulator (needs Java and firebase-tools)
npm run test:screens        # starts the emulators and opens every screen in a browser (Playwright, e2e/); first run: npx playwright install chromium
npm run validate:env        # scripts/validate-env.js (--frontend / --functions variants exist)

# Cloud Functions (cd functions)
npm run build               # tsc → lib/
npm run serve               # build + functions emulator
npm run deploy              # validates functions env, then deploys --only functions
npm run lint                # ESLint 8 legacy config (.eslintrc.js, google style)
npm run logs
```

Tests use Node's built-in runner through `tsx`. `.github/workflows/verification.yml` runs lint, build, both test suites and the screen tests on every pull request. New lint errors fail; after fixing old ones, run `npx eslint . --prune-suppressions`. A known defect is a `todo` test (see `predictions.test.ts`), reported without failing. There are no component tests. Screen tests (`e2e/ecrans.spec.ts`) open every route on phone and desktop, in French and Arabic, and fail on an empty screen, a console error or horizontal overflow; they run against the Vite dev server and the emulators, with data seeded by `e2e/preparation.ts` through the admin test buttons. A new route must be added to `SCREENS` there, and given a place in the new interface's menu (`placeOf` in `src/next/structure.ts`: five entries, Direct, Mon équipe, Classements, Mes amis, Moi; `src/next/NextShell.tsx` is its frame, `e2e/menu.spec.ts` checks every section opens in two taps).

Env setup: copy `.env.example` → `.env` (`VITE_FIREBASE_*`) . `SPORTS_API_KEY` (API-Football) is a Firebase secret, never in `functions/.env`: see `DEPLOYMENT.md`; emulators read `functions/.secret.local`. `functions/.env` is optional ( `REDIS_URL`/`REDIS_PASSWORD`/`REDIS_TLS_ENABLED`, no cache when unset). `src/config/firebase.ts` throws at startup if a frontend var is missing.

## Architecture

### Two codebases, one Firestore
- `src/`: the SPA. Exports `db`, `auth`, `functions`, `APP_ID` from `src/config/firebase.ts`.
- `functions/src/`: Cloud Functions, all re-exported from `functions/src/index.ts` (resolution engines, API-Football sync, Redis cache admin, marketplace, social rewards, admin management, feature-flag init). A new function must be exported there to deploy.
- `functions/` engine is Node 22. `genius/` and `functions/genius/` are experimental and unused.
- `dataconnect/` and `src/dataconnect-generated/` (Firebase DataConnect/GraphQL) exist but the app runs on Firestore.

### Firestore layout
`APP_ID = "botola-v1"` everywhere; each functions file declares its own `const APP_ID`. Most data sits under `artifacts/botola-v1/`:
- `users/{uid}/data/profile` (coins, xp, `isAdmin`), `users/{uid}/data/favorites`, `users/{uid}/predictions/{matchId}_{type}`, `users/{uid}/blitz_entries/…`, `users/{uid}/cards/…`
- `public/data/{matches,match_events,messages,presence,admin_logs,gameweeks}`: shared data
- `public/data/news/{slug}`: articles written in the admin panel (French required, Arabic optional; plain text with `##` subheadings, never HTML). `status` is `draft`, `published` or `test` (samples, only requested on localhost). Code in `src/features/news/`.
- Fantazia: `users/{uid}/fantasy_teams/{season|mock}` is the user's team, kept from one gameweek to the next and written only by `saveFantasyTeam` (`functions/src/fantasy.ts`), which checks 15 players (2-5-5-3), max 3 per club and a budget of 100 (not coins). Each player keeps the price paid, so admin price corrections never change an owner's budget. When a gameweek (`public/data/gameweeks/{id}`) goes `LIVE`, the server copies the team into `users/{uid}/lineups/{gameweekId}`; `FINISHED` scores and pays it from the `stats` subcollection (without stats nothing is paid) and writes `public/data/fantasy_scores/{playerId}` for the player page. Scoring is in `functions/src/fantasyScoring.ts` (shared with Blitz); `src/features/fantasy/team.ts` must keep the same formations, slots and limits. The unsaved team lives in localStorage (`draftStore.ts`).
- `public/data/fantasy/players` is the market in one document (one read instead of 500). Every write to a player's price or `retired` in `player_references` must also update it (`catalogueWrite` in `fantasyAdmin.ts`, `applyNextPrices` on the server). A price corrected while a gameweek is open waits in `public/data/fantasy_private/next_prices` (admin only), so nobody can buy before a rise.
- Transfers: at each lock the server stores on the team `transfers: { gameweek_id, free, base }` (squad at that lock). Transfers are the difference between `base` and the current squad, so undoing one before the deadline costs nothing; the points (`transfer_cost`, 4 per extra transfer) are fixed on the lineup at lock. No `transfers` = before the user's first gameweek, changes are unlimited. `refill` on a gameweek gives everyone 5 free transfers (winter break) without touching their reserve; replacing a `retired` player is always free. Rules live in `functions/src/fantasyTransfers.ts` and must match `src/features/fantasy/transfers.ts`.
- `public/data/fantasy_rankings/{season}_{uid}` is the Fantazia season ranking (season = year it starts, July to June; `mock` for test gameweeks), written by `settleGameweek` with the points of each gameweek, so settling again never counts twice. `functions/src/fantasyRanking.ts` and `src/features/fantasy/ranking.ts` must keep the same `seasonOf`. A private league's Fantazia ranking is not stored: the client sums each member's gameweeks locked after `joinedAt`. Fantazia results are opened from the ranking tab.
- `public/data/fantasy/packs` holds the starter packs (ready-made teams of 15 by playing style, unrelated to the card packs in `public/data/packs`). `src/features/fantasy/packs.ts` proposes and checks them; prices always come from the market, and a published pack that breaks a rule after a price change is hidden until the admin fixes it.
- Fantazia admin tab (`src/components/admin/fantasy/`, logic in `src/features/fantasy/fantasyAdmin.ts`): players (`public/data/player_references`, 500 max, `retired` keeps them out of new packs), packs (`public/data/packs`, optional guaranteed `position` per item, drawn by `functions/src/packDraw.ts`), real gameweeks (`gw_{number}`) and stats, prefilled from finished matches by `statsPrefill.ts`. A player's `club` must equal the match's `home`/`away` name.
- `public/data/blitz_tournaments/{id}` (admin) with real player stats in `stats`, and a `leaderboard` subcollection published by the server. Entries are `users/{uid}/blitz_entries/{tournamentId}`, written only by `functions/src/blitz.ts` (join and lineup close at `start_time`). Its page has three tabs (`GameTabs`): Blitz (open and live), Mes cartes (`/inventaire`, with the card market `/marche` under it) and Résultats (`/blitz?vue=resultats`). Setting the status to `COMPLETED` triggers `onBlitzCompleted` (`functions/src/resolveBlitz.ts`), which scores with the Fantazia scale and pays once; without stats nothing is paid.
- `private_leagues/{id}`: friends' leagues, one doc with the members map and their points (written only by `functions/src/leagues.ts` and match resolution), readable by members; its chat is the `messages` subcollection.
- `config/feature_flags/environments/{dev|staging|prod}` and `config/feature_flags/logs`
- `admin/…` (api_health, sync_queue, API quota stats), `analytics/…`
- `leaderboard/{userId}` is a **top-level** collection, outside `artifacts/`. It is the public copy of a profile (pseudo, avatar, level, coins), written only by the `onProfileWritten` trigger.
- `public/data/standings/league_{id}` holds team standings (written by `syncStandings`); `mock_{id}` are test ones, shown on localhost only.

Match sync: `functions/src/matchSync.ts` (API calls and mapping in `sportsapi.ts`, call budget in `syncPlan.ts`). The free API-Football plan refuses the current season, `ids=` and standings, but allows `fixtures?date=` for yesterday, today and tomorrow, 100 calls/day and 10/min. `scheduledFixtureSync` (04:00 and 16:00) loads fixtures and odds; `scheduledLiveSync` runs every minute. Free plan: scores every 5 min at best, paced to last the day. Paid plan (limit above 100, read from the API headers): every minute with `fixtures?ids=` (20 matches with events and lineups per call), plus a week of fixtures and the standings. `admin/match_sync.next_check_at` avoids reading all matches when nothing is live; `details_key` on a match avoids rewriting unchanged events. A new function that calls the API must declare `secrets: [SPORTS_API_KEY]`. Sync callables are admin only. Botola Pro is league **200**. Statuses lag by minutes, so `placeBet` and `status.ts` also close bets by kickoff time.

Match resolution: `onMatchFinished` (`functions/src/resolveMatch.ts`) triggers on `artifacts/botola-v1/public/data/matches/{id}`. The `resolveMatch` HTTP endpoint is public, so it only takes a `matchId` and reads the score from Firestore.

`firestore.rules` enforces owner and admin checks. Admin = `isAdmin == true` on the user's profile doc, and users cannot set it themselves (`grantAdminAccess`/`revokeAdminAccess` callables manage it). Adding a collection usually means adding a rule and possibly an index in `firestore.indexes.json`.

### Frontend structure
- **Routing:** `react-router` (declarative mode, `BrowserRouter` in `main.tsx`). `App.tsx` holds auth/maintenance gates and `<Routes>`; paths live in `src/routes/paths.ts` (never hard-code them). A new page needs a path, a `<Route>`, and an entry in `AppShell` navigation if it should be reachable. Query-string mode: `?admin=true` (AdminApp, bypasses maintenance). The interface being rebuilt lives in `src/next/` beside the current one: `/?interface=nouvelle` switches this device to it (`NextApp`), `/?interface=ancienne` switches back (`src/next/interfaceChoice.ts`, read once in `main.tsx`). Players keep the current interface until the switch-over. Rebuilt screens live in `src/next/<screen>/` (`src/next/direct/DirectPage.tsx`, picked in `App.tsx`; `src/next/match/MatchScreen.tsx`, picked in `routes/MatchPage.tsx`; `src/next/team/TeamHub.tsx`, picked in `routes/FantasyPage.tsx` for the team being composed or locked; all by `usesNextInterface()`); `src/next/friends/FriendsScreen.tsx`, used by `LeaguesPage` (first league) and `LeaguePage`, whose chat bubbles share `useChatRoom` with `ChatPanel`; during a match `src/next/match/impact.ts` says what the score changes (bet, locked squad, league rank): team and rank are projections from the player's own data (friends' predictions are not readable), always labelled provisional; `src/next/me/MeScreen.tsx`, picked in `ProfilePage`, whose bonus and logout are `useDailyBonus` and `useLogout`; they reuse the hooks and rules of `src/features/` and leave the current screen untouched. Logic shared by both screens moves to `src/features/` (`match/dayFeed.ts`, `multiplierOf` in `match/status.ts`, stake and gain rules in `match/bet.ts`, the prediction form in `match/hooks/useBetForm.ts`). The gain shown must be the one `placeBet` stores: `functions/test/unit/matchBet.test.ts` and `e2e/match.spec.ts` check it. Existing screens that are not rebuilt yet take the new look through `src/next/ui/Screen.tsx` (a card on the app background; unchanged markup in the current interface): use it instead of a `bg-surface` wrapper. In the new interface `FantasyTabs` and `GameTabs` render no tabs (the section menu of `NextShell` is the only sub-level); Fantazia sub-pages get a « Mon équipe » back link instead. Composition behaviour shared by `TeamEditor` and `TeamHub` lives in `fantasy/hooks/useTeamEditor.ts`. The hub never shows points the server has not counted: the lead figure is `score_total` of the last `FINISHED` lineup (`src/next/team/hub.ts`, `functions/test/unit/teamHub.test.ts`, `e2e/equipe.spec.ts`).
- **Shell:** `src/components/layout/AppShell.tsx` (top bar, mobile bottom bar, footer). The page itself scrolls; use `--bar-top` / `--bar-bottom` for sticky or fixed-height blocks. Only the admin panel keeps the old `slate-*` look (dark, LTR, French).
- **Theme and language:** semantic colours in `src/index.css` (`bg-app`, `bg-surface`, `text-ink`, `text-muted`, `border-line`, `bg-accent`…), dark by default, `data-theme="light"` optional (`useTheme`). The new interface (trial address `/?interface=nouvelle`, `src/next/`) has three themes, `jeu` (default), `jour`, `nuit`: each sets colours, fonts (loaded on demand, `src/next/themeFonts.ts`) and radii; `data-chrome` marks header and footer, `data-tone="card"` the inside of a card, `data-tone="featured"` the one highlighted card of a screen (use `src/next/ui/Card.tsx`), `bg-button` main buttons (dark and yellow on a card in `jeu`, red in `jour`), `bg-strong` the confirm button of a bet and the chosen day, stake or filter; classes `segments` (2 to 4 equal tabs), `label-caps` and `coins-pill` are in `src/index.css`; `functions/test/unit/themeContrast.test.ts` checks every text/background pair. Never hard-code a colour: a screen must read in all five themes. Strings in `src/locales/{fr,ar}.json` via `react-i18next`; Arabic is RTL, so use logical classes (`ms-`, `pe-`, `start-`, `text-start`). Dialogs use `src/components/ui/Dialog.tsx`.
- Feature-module layout (in migration): betting and match live in `src/features/{betting,match}/` with `components/`, `hooks/`, `types.ts`, and a barrel `index.ts`. Other domains still use `src/components/{domain}/` and `src/hooks/use*.ts`. `useBetting` is at `src/features/betting/hooks/useBetting.ts`, not `src/hooks/`. Competitions, standings, fixtures and team lookup live in `src/features/competition/` (`COMPETITIONS` must match `SUPPORTED_LEAGUES` in `functions/src/sportsapi.ts`; the client reads `useStandings`, `useFixtures`, `useTeamDirectory`). Status rules for the UI (live, 1N2 open, exact score open, vote %) live in `src/features/match/status.ts`; use them instead of comparing `match.status` by hand.
- Cards, packs and sales are in `src/features/market/`, Blitz in `src/features/blitz/`, shop and daily bonus in `src/features/shop/`, profile in `src/features/profile/`. Keep `SHOP_ITEMS` (`src/features/shop/shop.ts`) in step with `functions/src/economy.ts`, and `src/utils/levels.ts` with `functions/src/levels.ts` (a level is always computed from XP, never stored on the profile).
- Shared types are in `src/types/types.ts`. Feature-local types are in `src/features/*/types.ts`.
- `main.tsx` wraps `<BrowserRouter>`, `<AuthProvider>` and `<FeatureFlagsProvider>`. Feature flags (`docs/FEATURE_FLAGS.md`): `useModule(module)` in the app, `requireOpen(uid, module)` in every player callable. `src/utils/flagRules.ts` and `functions/src/flagRules.ts` must stay identical. Pausing a module never stops scoring, payouts or refunds. Emulators read `dev`; everything else, including the server, reads `prod` (`staging` only changes the staging site's display).
- Auth is anonymous Firebase auth. Onboarding then creates the profile (500 coins, +200 with referral).
- The client calls functions through `httpsCallable` (e.g. `syncLiveMatch`, `getMarketplaceErrorStats`). Rule RG-C01: never call API-Football from the client; go through functions.
- Offline support: `useOfflineMode` + `useSyncQueue` (see `docs/OFFLINE_MODE.md`).

### Betting & resolution rules (enforce in both client and server)
- RG-A01: 1N2 locked once `status !== 'PRE_MATCH'` or the kickoff time has passed.
- RG-A02: exact score editable until `LIVE_2ND_HALF`/`FINISHED`, and at most 60 minutes after kickoff.
- RG-A03: stakes debited in a Firestore `runTransaction`. Predictions are upserts keyed `{matchId}_{type}`, and changing a bet refunds the old stake in the same transaction.
- RG-A04: friends' picks hidden pre-match; global vote % public. Votes are counters on the match doc (`votes.{h,n,a}`), written only by the `placeBet` function.
- RG-B01–B03: results include extra time and penalties. Payout mode is `ODDS_MULTIPLIER` | `FIXED` | `PARI_MUTUEL`. A penalty-miss bet wins if a penalty is missed and is void if none is taken.
- RG-B05: leaderboard ties break alphabetically by pseudo.
- RG-F01/F02: +10 coins per share, max 3 rewarded per day (server-side `rewardShare`).
- RG-G01: admin actions are logged immutably (`public/data/admin_logs`).

Match statuses: `PRE_MATCH | SCHEDULED | LIVE_1ST_HALF | HALF_TIME | LIVE_2ND_HALF | FINISHED | LIVE | CANCELLED | POSTPONED`.

## Conventions
- UI strings and most code comments are in **French**. Identifiers are in English.
- Components use named exports (only `App.tsx` is a default export). File names mix PascalCase and camelCase (`bettingForm.tsx`, `matchHeader.tsx`), so match the existing file when importing.
- Current interface: green (`accent`) is for actions and the player's own choice only. New interface: main buttons use `bg-button text-on-button`, like the mockups (same colour as `accent` in the current one), `accent` stays for gains and the player's own choice. In both, tabs, days and filters use a neutral `ink` underline. Winner picks show team names, never 1 / N / 2 (`ChoiceLinks`). On mobile the main button of a form stays visible above the bottom bar (see `BetPanel`).
- Fantazia is always in the navigation; on mobile the standings are reached from the home page. Photos are in `src/components/ui/photos.ts`; the derby ones are CC BY 2.0, so keep `PhotoCredits` in the footer and on `/a-propos` (the new interface has no footer on phones; the page opens from Moi). Standings of past seasons are never shown (`isCurrentSeason`).
- New UI: flush full-width sections separated by 1px lines, not floating rounded cards; semantic colours, no `slate-*`.
- `any` is common in older code. Prefer the real types from `types.ts` in new code.

## Reference docs
Functional specs (French) are in `docs/sfd-module-*.md`, one per module (A predictions, B resolution, H matches, I rankings, J favorites, K search, L marketplace, M team management, N imaginary mode, chat, live match, gamification, sharing). Subsystem docs: `docs/FEATURE_FLAGS.md`, `docs/API_MONITORING.md`, `docs/ANALYTICS.md`, `docs/OFFLINE_MODE.md`, `docs/SECURITY_RULES.md`, `functions/REDIS_CACHE.md`, root `DEPLOYMENT.md`.
