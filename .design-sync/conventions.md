## Building with BetArena

BetArena is a mobile-first, dark-only football predictions app (Botola Pro + European leagues). UI copy is **French** ("Pari validé", "Solde insuffisant", "Terminé"). Components are on `window.BetArena`; no provider or context is needed. Every component is plain React styled with Tailwind v4 utility classes.

### Setup
- **No provider.** Render components directly.
- **Supply the app shell yourself.** The app frame is a centered phone column. Without it, dark components sit on the page's `#0f172a` body and lose their contrast with each other:
  `<div className="bg-slate-950 text-slate-200 w-full max-w-md mx-auto min-h-screen">…</div>`
- `ToastNotification`, `OfflineBanner` and `Header` are `position: fixed`. Render them once, at the shell level. `NotificationsOverlay` is `absolute` (top-24), so its parent needs `relative`.
- Data props are loosely typed (`match: any` and so on). Read `components/<Name>/README.md` and `components/index.d.ts` for the fields each component reads. Statuses: `PRE_MATCH | SCHEDULED | LIVE_1ST_HALF | HALF_TIME | LIVE_2ND_HALF | FINISHED | LIVE`.
- `TeamLogo` takes an emoji string (mock data, e.g. `"🟢"`) or an `https://` logo URL.

### Styling idiom: Tailwind utilities, but only the compiled ones
`components/bundle.css` is a **precompiled** Tailwind build. It holds only the classes the app's own source uses, and arbitrary values you invent (`w-[372px]`) will not exist. Read `components/bundle.css` before you use a class you haven't seen here; for one-off sizes, use inline `style={{…}}`.

| Role | Classes |
|---|---|
| Surfaces | `bg-slate-950` (page), `bg-slate-900` (cards), `bg-slate-800` (raised / inputs) |
| Borders | `border border-slate-800`, `border-slate-700`; success `border-emerald-500` |
| Text | `text-white` (headings), `text-slate-200` / `text-slate-300` (body), `text-slate-400` / `text-slate-500` (muted) |
| Accents | emerald = success/win/primary (`bg-emerald-500`, `text-emerald-400`); yellow = coins/rewards (`text-yellow-400`, `bg-yellow-500`); indigo = brand/XP (`bg-indigo-600`, `text-indigo-400`); red = loss/live/error (`text-red-500`, `bg-red-500`); blue = info (`text-blue-500`) |
| Type | small, heavy and uppercase: `text-[10px] font-black uppercase tracking-widest` for labels, `text-xs` / `text-sm font-bold` for body, `text-2xl font-black tracking-tight` for scores |
| Shape | `rounded-2xl` (cards), `rounded-xl` (buttons, tiles), `rounded-full` (pills, avatars, badges), `rounded-[32px]` (sheets) |
| Spacing | `p-4`, `p-5`, `px-4 py-2`, `py-3`, `gap-2`, `gap-3`, `gap-4`, `space-y-3`, `space-y-4`, `mb-6` |
| Layout | `flex`, `flex-col`, `items-center`, `justify-between`, `grid grid-cols-2`, `w-full`, `max-w-md` |

`animate-pulse` works. `animate-slide-up`, `animate-slide-down` and `no-scrollbar` are defined inline by the app shell, not in `components/bundle.css`, so they do nothing here.

There is no web font: the font stack is `system-ui, Avenir, Helvetica, Arial, sans-serif`. Tokens (`tokens.css`, `tokens.json`) are the Tailwind v4 palette (`--color-slate-950`, `--color-emerald-500`, …) for `var(--…)` use.

### Example
```tsx
const { MatchCard, PredictionTrends, ProgressBar } = window.BetArena;

<div className="bg-slate-950 text-slate-200 w-full max-w-md mx-auto min-h-screen p-4">
  <div className="flex items-center justify-between mb-6">
    <h1 className="text-lg font-black text-white uppercase tracking-tight">Botola Pro</h1>
    <span className="text-yellow-400 font-bold text-sm">2 450 coins</span>
  </div>
  <MatchCard
    match={{ home: 'Raja CA', away: 'Wydad AC', homeLogo: '🟢', awayLogo: '🔴',
             status: 'LIVE_2ND_HALF', minute: 67, score: { h: 2, a: 1 } }}
    onClick={() => {}} />
  <PredictionTrends matchId={1} />
  <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
    <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-6">Niveau 4</div>
    <ProgressBar value={64} />
  </div>
</div>
```
