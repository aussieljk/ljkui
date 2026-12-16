#!/usr/bin/env bun
/**
 * Deploy the uight static explorer to Vercel.
 *
 *   bun scripts/deploy.ts            preview deploy
 *   bun scripts/deploy.ts --prod     production deploy
 *
 * `uight build` emits a pure static site (`packages/ljkui/dist-uight`), so we wrap
 * it in a Build Output API bundle (`.vercel/output/static` + a `config.json`) and
 * upload it with `vercel deploy --prebuilt`: Vercel only serves the files.
 *
 * Uses your `vercel login` session and the .vercel link, which it makes when missing.
 */
import { existsSync, mkdirSync, copyFileSync, cpSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { PKG, fail, run, capture, step } from './lib.ts';

const STATIC = join(PKG, 'dist-uight');
const OUTPUT = join(PKG, '.vercel', 'output');
const production = process.argv.includes('--prod');

const vercel = (...args: string[]) => ['bun', 'x', 'vercel', ...args];

step(`${production ? 'Production' : 'Preview'} deploy`);

// Build the static explorer (packages/ljkui/dist-uight).
run(['bun', 'run', 'build:explorer']);

// The library build writes dist/llms.txt + llms-full.txt (see scripts/gen-llms-txt.ts). They
// ship in the npm package, but an agent that has not installed ljkui can only fetch them —
// so build the library too and serve both from the site root.
run(['bun', 'run', 'build']);

// Wrap it in a Build Output API bundle so `--prebuilt` serves it verbatim, no Vercel-side build.
rmSync(OUTPUT, { recursive: true, force: true });
mkdirSync(OUTPUT, { recursive: true });
cpSync(STATIC, join(OUTPUT, 'static'), { recursive: true });

for (const file of ['llms.txt', 'llms-full.txt']) {
  const from = join(PKG, 'dist', file);
  if (!existsSync(from)) fail(`${from} is missing — the library build should have written it`);
  copyFileSync(from, join(OUTPUT, 'static', file));
}
writeFileSync(join(OUTPUT, 'config.json'), JSON.stringify({ version: 3 }) + '\n');

// Vercel commands run from packages/ljkui so `--prebuilt` finds .vercel/output there.
if (!existsSync(join(PKG, '.vercel/project.json')))
  run(vercel('link', '--yes', '--project', 'ljkui', '--scope', 'team_AAMvn9zPtWfPx5uvIkOZ1RWL'), { cwd: PKG });

run(vercel('pull', '--yes', `--environment=${production ? 'production' : 'preview'}`), { cwd: PKG });

// `vercel deploy` prints the deployment URL on stdout and its progress on stderr.
const out = capture(vercel('deploy', '--prebuilt', ...(production ? ['--prod'] : [])), { cwd: PKG });
const url = out.split('\n').filter(Boolean).at(-1) ?? fail('vercel printed no deployment URL');

console.log(`\n✓ deployed to ${url}`);
