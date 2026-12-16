#!/usr/bin/env bun
/**
 * Publish ljkui to npm and push the version bump: `bun scripts/release.ts`, from a Mac that
 * is signed in to npm (`npm login`). Nothing else releases: there is no hosted CI.
 *
 *   1. refuse to run with uncommitted changes, behind the remote, or signed out of npm
 *   2. run the full check
 *   3. bump 0.0.1-N → 0.0.1-N+1 and publish (the package's `release` script;
 *      prepublishOnly runs check-version + lint + build)
 *   4. refresh bun.lock, which records the workspace version
 *   5. commit package.json + bun.lock and push
 */
import { PKG, capture, fail, requireCleanTree, run, step, version } from './lib.ts';

step('Checking the working tree and the npm sign-in');
requireCleanTree();
const branch = capture(['git', 'rev-parse', '--abbrev-ref', 'HEAD']);
if (branch !== 'master') fail(`releases go from master, not ${branch}`);
run(['git', 'fetch', 'origin', branch]);
if (capture(['git', 'rev-list', '--count', `HEAD..origin/${branch}`]) !== '0') fail('behind origin: pull first');
capture(['npm', 'whoami']);

step('Full check');
run(['bun', 'run', 'check']);
requireCleanTree();

step(`Publishing (from ${version()})`);
run(['bun', 'run', 'release'], { cwd: PKG });
const released = version();

step(`Committing ${released}`);
run(['bun', 'install', '--lockfile-only']);
run(['git', 'commit', '-am', `chore: release ${released}`]);
run(['git', 'push', 'origin', `HEAD:${branch}`]);

console.log(`\n✓ published ljkui@${released}`);
