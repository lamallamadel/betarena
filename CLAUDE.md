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
npm run lint                # ESLint 9 flat config; ignores functions/**
npm run validate:env        # scripts/validate-env.js (--frontend / --functions variants exist)

# Cloud Functions (cd functions)
npm run build               # tsc → lib/
npm run serve               # build + functions emulator
npm run deploy              # validates functions env, then deploys --only functions
npm run lint                # ESLint 8 legacy config (.eslintrc.js, google style)
npm run logs
```

There is **no test suite** and no test runner configured. Verify changes with `npm run build` and `npm run lint`.

Env setup: copy `.env.example` → `.env` (`VITE_FIREBASE_*`) and `functions/.env.example` → `functions/.env` (`SPORTS_API_KEY` for API-Football, free tier 100 req/day; optional `REDIS_URL`/`REDIS_PASSWORD`/`REDIS_TLS_ENABLED`, caching is disabled when unset). `src/config/firebase.ts` throws at startup if a frontend var is missing.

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
- `config/feature_flags/environments/{dev|staging|prod}` and `config/feature_flags/logs`
- `admin/…` (api_health, sync_queue, API quota stats), `analytics/…`
- `leaderboard/{userId}` is a **top-level** collection, outside `artifacts/`.

**Path mismatch to watch for:** `onMatchFinished` (`functions/src/resolveMatch.ts`) triggers on top-level `matches/{matchId}`, but the frontend and the sync functions use `artifacts/botola-v1/public/data/matches/{id}`. Check which path is authoritative before touching match resolution. `onGameweekLive` already uses the `artifacts/…` path.

`firestore.rules` enforces owner and admin checks. Admin = `isAdmin == true` on the user's profile doc, and users cannot set it themselves (`grantAdminAccess`/`revokeAdminAccess` callables manage it). Adding a collection usually means adding a rule and possibly an index in `firestore.indexes.json`.

### Frontend structure
- **No router.** `App.tsx` holds a `currentView` string (`HOME`, `MATCH`, `SOCIAL`, `LEADERBOARD`, `PROFILE`, `SHOP`, `MARKETPLACE`, `INVENTORY`, `FANTASY`, `BLITZ`) and renders by conditional. A new view needs a branch there, plus a bottom-nav button if it should be reachable. Query-string modes: `?admin=true` (AdminApp, bypasses maintenance), `?standings=true`.
- Feature-module layout (in migration): betting and match live in `src/features/{betting,match}/` with `components/`, `hooks/`, `types.ts`, and a barrel `index.ts`. Other domains still use `src/components/{domain}/` and `src/hooks/use*.ts`. `useBetting` is at `src/features/betting/hooks/useBetting.ts`, not `src/hooks/`.
- Shared types are in `src/types/types.ts`. Feature-local types are in `src/features/*/types.ts`.
- `main.tsx` wraps only `<AuthProvider>`. Feature flags come from the `useFeatureFlags` hook (`src/hooks/useFeatureFlags.ts`, with Firestore `onSnapshot` and defaults); `useFeatureFlag` is a re-export. `FeatureFlagsContext`/`FeatureFlagsProvider` exists but is **not mounted**, so don't call `useFeatureFlagsContext`. The environment is picked from the hostname (localhost → dev).
- Auth is anonymous Firebase auth. Onboarding then creates the profile (500 coins, +200 with referral).
- The client calls functions through `httpsCallable` (e.g. `syncLiveMatch`, `getMarketplaceErrorStats`). Rule RG-C01: never call API-Football from the client; go through functions.
- Offline support: `useOfflineMode` + `useSyncQueue` (see `docs/OFFLINE_MODE.md`).

### Betting & resolution rules (enforce in both client and server)
- RG-A01: 1N2 locked once `status !== 'PRE_MATCH'`.
- RG-A02: exact score editable until `LIVE_2ND_HALF`/`FINISHED`.
- RG-A03: stakes debited in a Firestore `runTransaction`. Predictions are upserts keyed `{matchId}_{type}`, and changing a bet refunds the old stake in the same transaction.
- RG-A04: friends' picks hidden pre-match; global vote % public.
- RG-B01–B03: results include extra time and penalties. Payout mode is `ODDS_MULTIPLIER` | `FIXED` | `PARI_MUTUEL`. A penalty-miss bet wins if a penalty is missed and is void if none is taken.
- RG-B05: leaderboard ties break alphabetically by pseudo.
- RG-F01/F02: +10 coins per share, max 3 rewarded per day (server-side `rewardShare`).
- RG-G01: admin actions are logged immutably (`public/data/admin_logs`).

Match statuses: `PRE_MATCH | SCHEDULED | LIVE_1ST_HALF | HALF_TIME | LIVE_2ND_HALF | FINISHED | LIVE | CANCELLED | POSTPONED`.

## Conventions
- UI strings and most code comments are in **French**. Identifiers are in English.
- Components use named exports (only `App.tsx` is a default export). File names mix PascalCase and camelCase (`bettingForm.tsx`, `matchHeader.tsx`), so match the existing file when importing.
- Dark, mobile-first styling: `max-w-md` container, `bg-slate-950`, accents `emerald-500` / `yellow-500`.
- `any` is common in older code. Prefer the real types from `types.ts` in new code.

## Reference docs
Functional specs (French) are in `docs/sfd-module-*.md`, one per module (A predictions, B resolution, H matches, I rankings, J favorites, K search, L marketplace, M team management, N imaginary mode, chat, live match, gamification, sharing). Subsystem docs: `docs/FEATURE_FLAGS.md`, `docs/API_MONITORING.md`, `docs/ANALYTICS.md`, `docs/OFFLINE_MODE.md`, `docs/SECURITY_RULES.md`, `functions/REDIS_CACHE.md`, root `DEPLOYMENT.md`.
