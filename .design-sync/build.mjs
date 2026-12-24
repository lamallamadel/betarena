// design-sync prebuild for BetArena (an app, not a published library):
// 1. emits .d.ts for .design-sync/entry.tsx into ds-types/ (the converter reads props from there)
// 2. compiles src/index.css with Tailwind v4 exactly as @tailwindcss/vite does,
// scanning src/ for class candidates. Output: .design-sync/.cache/tailwind.css
import { compile, optimize } from '@tailwindcss/node';
import { Scanner } from '@tailwindcss/oxide';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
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
const scanner = new Scanner({ sources: [{ base: resolve(root, 'src'), pattern: '**/*', negated: false }, { base: resolve(root, '.design-sync/proposals'), pattern: '**/*', negated: false }, ...compiler.sources] });
const css = optimize(compiler.build(scanner.scan()), { minify: false }).code;
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, css);
console.log(`wrote ${out} (${css.length} bytes)`);
