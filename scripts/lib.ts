/** Shared plumbing for the repo scripts: paths and child processes. */
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

export const ROOT = resolve(import.meta.dir, '..');
export const PKG = join(ROOT, 'packages/ljkui');

export function fail(message: string): never {
  console.error(`✗ ${message}`);
  process.exit(1);
}

export function step(message: string) {
  console.log(`\n\x1b[1m▸ ${message}\x1b[0m`);
}

/** Run a command, streaming its output. Any non-zero exit aborts the script. */
export function run(cmd: string[], opts: { cwd?: string; env?: Record<string, string> } = {}) {
  console.log(`$ ${cmd.join(' ')}`);
  const { exitCode } = Bun.spawnSync(cmd, {
    cwd: opts.cwd ?? ROOT,
    env: { ...process.env, ...opts.env },
    stdout: 'inherit',
    stderr: 'inherit',
  });
  if (exitCode !== 0) fail(`${cmd.join(' ')} failed (exit ${exitCode})`);
}

/** Same, but captures stdout instead of streaming it. */
export function capture(cmd: string[], opts: { cwd?: string; env?: Record<string, string> } = {}): string {
  console.log(`$ ${cmd.join(' ')}`);
  const { exitCode, stdout, stderr } = Bun.spawnSync(cmd, {
    cwd: opts.cwd ?? ROOT,
    env: { ...process.env, ...opts.env },
    stderr: 'pipe',
  });
  const out = stdout.toString();
  if (exitCode !== 0) fail(`${cmd.join(' ')} failed (exit ${exitCode})\n${out}${stderr.toString()}`);
  return out.trim();
}

/** Abort unless the working tree is clean (untracked files count). */
export function requireCleanTree() {
  const dirty = capture(['git', 'status', '--porcelain']);
  if (dirty) fail(`uncommitted changes — commit or stash first:\n${dirty}`);
}

/** The published version, read fresh (it changes mid-script during a release). */
export const version = (): string => JSON.parse(readFileSync(join(PKG, 'package.json'), 'utf8')).version;
