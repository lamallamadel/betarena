# design-sync notes: BetArena

## Mise à jour du 24/12/2026 (à lire en premier)
- L'entrée est `.design-sync/entry.tsx` : passer `--entry ./.design-sync/entry.tsx` au convertisseur.
- `docs/<Nom>.md` : texte de chaque fiche et son groupe (`category`), branchés par `docsMap`. L'état (« dans l'app » ou « proposé ») est à revoir quand l'app change.
- `proposals/index.tsx` : composants absents de l'app. Décision du 24/12/2026 : l'app garde `ChoiceLinks`, `LeagueStrip`, `TabStrip` et sa barre « Valider » ; `TeamChoice`, `UnderlineTabs`, `StickyAction` et la copie de `LeagueStrip` sont retirés, `MatchPick` et `ScorePicker` restent pour la version entreprise. `withRouter.tsx` donne un routeur aux composants qui contiennent des liens.
- Le nouveau Fantazia est dans l'app : `BudgetBar`, `MarketRow`, `PackRow`, `PositionFilter` et `TransferPair` viennent de `src/features/fantasy/components/` ; leurs aperçus utilisent les props réelles.
- `build.mjs` prépare aussi les polices (`.cache/fonts.css`, latin et arabe) et intègre au CSS les photos des grands en-têtes (`terrain-nuit`, `derby-tribunes`) : le chemin `/images/…` n'existe pas hors de l'app.
- `build.mjs` écarte aussi l'administration et les anciens écrans du CSS (sinon des dizaines de couleurs génériques reviennent), et donne aux cartes d'aperçu le fond du thème.
- **`tokens/tokens.json` et `tokens/tokens.css` font foi** (notes d'usage, styles de texte nommés, polices ; faits avec Cowork). L'outil ne sait pas les produire et envoie une version pauvre : après chaque synchronisation, renvoyer ces deux fichiers à la main dans `project/`, avec l'accord de l'utilisateur. Si une couleur change dans `src/index.css`, la changer ici aussi. Ils ont besoin des 11 polices de `project/fonts/` : ne jamais les supprimer.
- Le 24/12/2026, la synchronisation a remplacé la version faite avec Cowork (73 fichiers) et ajouté `_ds_sync.json` : la suivante ne revérifie que ce qui a changé. Restent de Cowork, hors du build : `components/Cover/preview.html` et 11 polices dans `fonts/` (les polices utilisées sont dans `bundle.css`).
- Les notes ci-dessous datent de la première synchronisation ; en cas de contradiction, cette section l'emporte.

Target: the Design System artifact in `.design-sync/artifact.json` (first synced 2026-12-10).

## How this repo is synced (it is an app, not a component library)
- **Package shape, curated entry.** There is no `dist/` and no published package. `.design-sync/entry.ts` re-exports the 18 presentational components. The converter's synthesized entry (`export *` from all of `src/`) must NOT be used: it pulls in `src/config/firebase.ts`, which throws without `VITE_FIREBASE_*` env vars.
- **Prebuild = `node .design-sync/build.mjs`** (`buildCmd`). It does two things:
  1. `tsc --emitDeclarationOnly` on the entry into `ds-types/` (gitignored, at the repo root). The converter reads `.d.ts` files from the package root; without them every `<Name>Props` comes out as `[key: string]: unknown`. `ds-types/` has to be a non-dot folder because the converter's glob skips dot-dirs.
  2. Compiles `src/index.css` with `@tailwindcss/node` + `@tailwindcss/oxide`, scanning `src/` (the same way `@tailwindcss/vite` does) into `.design-sync/.cache/tailwind.css` (`cssEntry`).
- Build command: `node .ds-sync/package-build.mjs --config .design-sync/config.json --node-modules ./node_modules --entry ./.design-sync/entry.ts --out ./ds-bundle` (or `resync.mjs` with the same flags).
- Scope = presentational only (user decision, 2026-12-10). Excluded: anything using Firebase hooks or AuthContext (MatchCenterView, BettingForm, ChatRoom, FavoriteButton, ApiStatusIndicator, the views). To add a component, re-export it in `entry.ts` and add it to `componentSrcMap`.
- `guidelinesGlob: []`: `docs/*.md` holds backend, security and spec docs, not UI guidance, so it is deliberately left out of the artifact.
- Playwright 1.58.x matches the cached Chromium build 1208 (`~/.cache/ms-playwright/chromium-1208`). Install it in `.ds-sync/` with `npm i playwright@1.58`.

## Preview authoring rules (learned in the first sync)
- **Only Tailwind classes that already appear in `src/` exist** in the compiled CSS. Preview wrappers use inline `style={{…}}` for sizes; an arbitrary class like `w-[360px]` written only in a preview silently does nothing.
- Fixed-position components (ToastNotification, OfflineBanner, Header) render inside a frame with `transform: translateZ(0)`, which becomes their containing block.
- StandingsTable is `min-w-[500px]` inside an `overflow-x-auto` scroller, so its preview frame is 540px to show the form column.
- Header avatars use an inline data-URI SVG: previews can't load the dicebear URL.
- TimelineEvent shows `event.text || event.type`, so previews pass French `text` labels. MatchTimeline always prints the raw `type` (e.g. `CARD_YELLOW`) for non-goals; that is the component's own behavior.

## Repo fix made during the sync
- `src/index.css` had Vite starter-template base styles (button/link/h1 rules, body flex-centering, a light-mode switch). They are unlayered, so they overrode Tailwind utilities on every `<button>` (white-on-white active tabs). Removed on 2026-12-10 with the user's OK.

## Known render warns
- `[FONT_MISSING] Avenir`: the app uses the system stack `system-ui, Avenir, …` with no web font. Suppressed via `runtimeFontPrefixes: ["Avenir"]`; designs render exactly as the app does.
- `[CSS_URL_MISSING] /textures/cubes.png` (ShareModal) and `[CSS_URL_REMOTE] images.unsplash.com` (MatchCenterView): background-image classes compiled from components outside the sync scope. No synced component uses them.
- TeamLogo `⚫` (AS FAR) renders as a small glyph in headless Linux emoji fonts.

## Re-sync risks
- `.design-sync/.cache/tailwind.css` and `ds-types/` are generated: **always run `buildCmd` before the converter**, or the CSS/props are stale.
- The compiled CSS is whatever `src/` uses at sync time; classes added to the app later appear only after a re-sync.
- `animate-slide-up/down` and `no-scrollbar` are defined inline in `App.tsx`, not in the stylesheet, so they are inert in the design system (documented in conventions.md).
- Many props are `any` upstream (MatchCard `match`, MatchTimeline `events`), so the `.d.ts` contracts are weak until the app types them.
- `src/components/match/` still holds old duplicates of the match components; `entry.ts` points at `src/features/match/`.
- `PredictionTrends` and `NotificationsOverlay` read `src/data/mockData.ts`; if that mock data changes, their previews change.
