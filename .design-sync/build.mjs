// design-sync prebuild for BetArena (an app, not a published library):
// 1. emits .d.ts for .design-sync/entry.tsx into ds-types/ (the converter reads props from there)
// 2. compiles src/index.css with Tailwind v4 exactly as @tailwindcss/vite does,
// scanning src/ for class candidates. Output: .design-sync/.cache/tailwind.css
import { compile, optimize } from '@tailwindcss/node';
import { Scanner } from '@tailwindcss/oxide';
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { rmSync } from 'node:fs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
rmSync(resolve(root, 'ds-types'), { recursive: true, force: true });
try {
  execFileSync(resolve(root, 'node_modules/.bin/tsc'), ['--declaration', '--emitDeclarationOnly', '--jsx', 'react-jsx', '--skipLibCheck',
    '--moduleResolution', 'bundler', '--module', 'esnext', '--target', 'es2022', '--allowImportingTsExtensions', '--esModuleInterop',
    '--types', 'vite/client', '--outDir', 'ds-types', '--rootDir', '.', '.design-sync/entry.tsx'], { cwd: root, stdio: 'pipe' });
} catch (e) { // tsc exits non-zero on type errors but still emits declarations
  console.error(String(e.stdout || '').split('\n').slice(0, 5).join('\n'));
}
console.log('wrote ds-types/');
const entry = resolve(root, 'src/index.css');
const out = resolve(root, '.design-sync/.cache/tailwind.css');
const compiler = await compile(readFileSync(entry, 'utf8'), { base: dirname(entry), onDependency: () => {} });
const scanner = new Scanner({ sources: [{ base: resolve(root, 'src'), pattern: '**/*', negated: false }, 
  // L'administration et d'anciens écrans, qui ne sont plus affichés, gardent des couleurs génériques, absentes des écrans des joueurs.
  ...['components/admin/**/*', 'Maquette.tsx',
    'components/layout/Header.tsx', 'components/shop/Shop.tsx', 'components/social/leaderboard.tsx', 'components/ui/OfflineBanner.tsx', 'components/ui/ApiStatusIndicator.tsx',
    'features/betting/components/bettingForm.tsx', 'features/match/components/matchHeader.tsx', 'features/match/components/matchTimeline.tsx', 'features/match/components/MatchCard.tsx'].map((pattern) => ({ base: resolve(root, 'src'), pattern, negated: true })),
  { base: resolve(root, '.design-sync/proposals'), pattern: '**/*', negated: false }, ...compiler.sources] });
const css = optimize(compiler.build(scanner.scan()), { minify: false }).code;
mkdirSync(dirname(out), { recursive: true });
// 3. Les photos des grands en-têtes sont servies par l'app sous /images : on les intègre pour les pages qui n'ont pas ce dossier.
const photos = ['terrain-nuit', 'derby-tribunes'].map((name) =>
  `img[src="/images/${name}.webp"] { content: url("data:image/webp;base64,${readFileSync(resolve(root, `public/images/${name}.webp`)).toString('base64')}"); }`).join('\n');
// Cartes d'aperçu : le convertisseur les pose sur du blanc, illisible avec le thème sombre.
const cards = 'body:has(> .ds-grid), body:has(> .ds-single) { background: var(--app) !important; }\n.ds-cell, .ds-single { background: var(--surface) !important; color: var(--ink); border-color: var(--line) !important; border-radius: 0 !important; }';
writeFileSync(out, `${css}\n${cards}\n${photos}\n`);
// 4. Polices de src/fonts.ts, alphabets latin et arabe seulement.
const cacheDir = dirname(out);
const faces = [];
for (const [, sheet] of readFileSync(resolve(root, 'src/fonts.ts'), 'utf8').matchAll(/import '(@fontsource\/[^']+\.css)'/g)) {
  const path = resolve(root, 'node_modules', sheet);
  for (const [face] of readFileSync(path, 'utf8').matchAll(/@font-face\s*\{[^}]+\}/g)) {
    const [, file] = /url\(\.\/files\/([^)]+\.woff2)\)/.exec(face) ?? [];
    const wanted = /^(barlow|barlow-condensed)-latin-\d/.test(file) || /-arabic-\d/.test(file);
    if (!wanted) continue;
    mkdirSync(resolve(cacheDir, 'fonts'), { recursive: true });
    copyFileSync(resolve(dirname(path), 'files', file), resolve(cacheDir, 'fonts', file));
    faces.push(face.replace(/src:[^;]+;/, `src: url(./fonts/${file}) format('woff2');`));
  }
}
writeFileSync(resolve(cacheDir, 'fonts.css'), faces.join('\n'));
console.log(`wrote fonts.css (${faces.length} faces)`);
console.log(`wrote ${out} (${css.length} bytes)`);
