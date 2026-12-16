#!/usr/bin/env bun
// Full production release, from a Mac signed in to npm and Vercel: publish ljkui to npm,
// then deploy the explorer to vercel. Sequential — a failing step aborts the
// rest.
//
// Usage: bun run prod

import { run } from './lib.ts';

run(['bun', 'scripts/release.ts']);
run(['bun', 'scripts/deploy.ts', '--prod']);
