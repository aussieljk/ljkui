# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Build/Lint Commands

### Monorepo

- **Install**: `bun install`
- **Dev server**: `bun run dev` — regenerates the fixtures and starts Vite; the explorer is at `http://localhost:5173/uight` (it just delegates to `bun run --filter=ljkui dev`). **uight is the only site** — Storybook was removed on 2026-08-04 (see [History](#history)).
- **Build**: `bun run build --filter=<app>`; **the static explorer** is `bun run build:explorer` (→ `packages/ljkui/dist-uight`).
- **Lint**: `bun run lint --filter=<app>`
- **Typecheck**: `bun run typecheck` (turbo for the packages, then root `tsconfig.json` for `scripts/` + `ci/`; TypeScript 7)
- **Full check**: `bun run check` — everything CI runs (workflows in sync, format, lint, props coverage, typecheck, build, size-limit, explorer build, publint, attw)
- **Format**: `bun run format` / `bun run format:check` (oxfmt, JS/TS only — oxfmt would otherwise rewrite the generated workflow YAML and the markdown)
- **Regenerate the workflows**: `bun run workflows` (see [CI/CD](#cicd))
- **Scaffold a component**: `bun run new:component <kebab-name> [--namespace] [--no-docs]` (`--no-docs` skips the usage demo; generates the component files + a docs page in `packages/docs`)
- **Env problems**: `bun run doctor [--fix]` (stale nested node_modules, bun version)

### The library (`ljkui`, in `packages/ljkui`)

- **Build**: `bun run --filter="ljkui" build`
- **Lint**: `bun run --filter="ljkui" lint`

The library ships no site of its own — it's built (tsdown + postcss) and consumed by the docs app.

## Code Style Guidelines

- **TypeScript**: Strict typing, ES2020 modules, 120 char line width, 2-space indentation
- **React**: Functional components with hooks, JSX format
- **CSS**: Tailwind CSS v4, PostCSS with nesting/custom media/imports
- **Formatting**: Single quotes, semicolons required, trailing commas in multiline
- **Project**: Bun workspaces with Turborepo (`packages/*`), Vite everywhere (no Next.js, no tests)
- **Commits**: Semantic commit messages (feat, fix, docs, style, refactor, perf, test, chore)
- **Quality**: oxlint for linting (root `.oxlintrc.json`), oxfmt for formatting (`bun run format`; lefthook pre-commit runs both on staged files), Fumadocs (TanStack Start) for the docs site

## Publishing

The main package publishes to npm as `ljkui` (see `packages/ljkui`). Releases run automatically on every push to master that touches `packages/ljkui/` (the **Release** workflow — see [CI/CD](#cicd)). Actions → Release → Run workflow forces one regardless; `bun run prod` does the same thing from this laptop.

**The version stays on 0.0.1 forever.** Every release is a prerelease of it — `0.0.1-1`, `0.0.1-2`, … — so the patch number never reaches 0.0.2. To release, from `packages/ljkui`:

```sh
bun run release   # npm version prerelease --no-git-tag-version && npm publish --tag latest
```

The pipeline is two root scripts, shared by `bun run prod` and the Release workflow so there is only one implementation:

- `scripts/release.ts` — refuses a dirty tree, writes `~/.npmrc` from `NPM_TOKEN` when running in CI, runs the package's `release` (bump + publish), refreshes `bun.lock` (**it records the workspace version** — skip this and the next `bun install --frozen-lockfile` fails in CI), commits and pushes.
- `scripts/deploy.ts` — builds the **static explorer** (`uight build`) on the runner, wraps `dist-uight` in a Build Output API bundle (`.vercel/output/static` + `config.json`), then `vercel pull` / `deploy --prebuilt`. `--prebuilt` skips Vercel's own build entirely, so it serves the files regardless of the project's framework preset. Production with `--prod` or on a master push; otherwise a preview whose URL it comments on the PR.

`--tag latest` is required: npm refuses to publish a prerelease to the default tag, and without it `latest` would never move, so plain `bun add ljkui` would fail to resolve.

**`--no-workspaces-update` on the `npm version` is also required.** After bumping, npm otherwise reifies the whole workspace to sync `package-lock.json` — and dies on `packages/docs`' `"ljkui": "workspace:*"` with `EUNSUPPORTEDPROTOCOL: Unsupported URL Type "workspace:"`, since the `workspace:` protocol is a bun/pnpm thing npm never implemented. npm has no business touching the tree here anyway: bun owns the lockfile, and `release.ts` refreshes `bun.lock` itself afterwards. The failure is a half-finished release — the bump lands in `package.json` but nothing publishes, so revert that before retrying or the next run bumps twice.

`prepublishOnly` runs `scripts/check-version.ts` (hard-fails on any version that isn't `0.0.1-<n>`), then lint + build.

Never publish a plain `0.0.1`: it outranks every later `0.0.1-N`, and `^0.0.1` ranges don't match prereleases, so consumers would be stuck on that one release. Installing normally (`bun add ljkui`) resolves the `latest` dist-tag and records `^0.0.1-N`, which does pick up subsequent `0.0.1-N` releases.

## CI/CD

**The workflows are written in TypeScript, not YAML.** `ci/workflows.ts` is the source; `bun run workflows` renders it to `.github/workflows/*.yml`, and CI fails if the YAML on disk has drifted (`bun run workflows:check`, the first step of the check job). Never hand-edit a file under `.github/workflows` — it will be overwritten, and the generator deletes any `.yml` there that isn't in the `workflows` map.

- `ci/dsl.ts` — the typed subset of the Actions schema, the step builders, and the YAML renderer (`Bun.YAML.stringify`, no dependency).
- `ci/workflows.ts` — the two workflows.
- `ci/generate.ts` — `bun run workflows` / `bun run workflows:check`.

Keep every `run:` a single line: Bun's YAML writer emits multi-line strings as quoted scalars with `\n` escapes instead of `|` blocks. Anything longer belongs in a `scripts/*.ts`, which is the point — the workflows stay a list of named one-liners and the logic is typechecked TypeScript.

**Workflows** — split by *branch*, not by purpose. A master push runs Release only, so the ~20-minute check never runs twice for one commit and production is never deployed twice.

- **CI** — pull requests only. `check` job: workflows-in-sync, format, lint, props coverage, Intent skills, typecheck, build, size-limit, explorer build, package health (publint + attw). Then `deploy`: an explorer preview whose URL is commented on the PR.
- **Release** — **every push to master**, plus a manual `workflow_dispatch` with a `deploy` input. Runs the same `bun run check`, then `scripts/release.ts`, then `scripts/deploy.ts --prod`. So a merge to master publishes to npm *and* deploys the site, with no button to press.

Three things about that make it behave:

- **A push publishes only when it touched `packages/ljkui/`** (`release.ts --if-changed`, comparing the push's `before` SHA against `HEAD` from the event payload). A root-docs or `ci/`-only commit deploys the site and skips the version bump. `guides/` and `examples/` *do* count — they are compiled into the shipped `llms-full.txt`. When the diff base can't be resolved (first push, force-push, clone too shallow) it fails open and publishes. A manual dispatch always publishes.
- **The deploy step is `if: !cancelled()`**, not the default `success()`. The explorer is built from source and does not depend on the release landing, so an npm outage must not also hold back the site. The job still fails, so you still get told.
- **The release commit must not re-trigger the workflow.** `release.ts` pushes with `GITHUB_TOKEN`, whose pushes deliberately do not start further runs — load-bearing now, because that commit edits `packages/ljkui/package.json`, which `--if-changed` counts as a library change. A PAT there would release in a loop forever.

**All jobs run on GitHub-hosted `ubuntu-latest`.** This is also what npm's trusted publishing requires — it only accepts cloud-hosted runners, so an OIDC token minted on a self-hosted runner would be refused by the registry.

**npm auth is trusted publishing (OIDC) — there is no npm token anywhere.** The release job's `id-token: write` mints an OIDC token that npm trades for short-lived, scoped publish rights, and provenance is attached automatically (public repo + public package). It is configured on npmjs.com under the package's Settings → Trusted publisher: org `aussieljk`, repo `ljkui`, workflow `release.yml`, no environment. Consequences worth knowing:

- **Never set `NODE_AUTH_TOKEN` in the release job** — npm would quietly take the legacy token path and skip trusted publishing. `release.ts` hard-fails if it sees one.
- Needs npm ≥ 11.5.1 and node ≥ 22.14.0, hence `setup-node` with node 24 (which ships npm 11). `release.ts` re-checks and self-upgrades npm as a backstop.
- The workflow **filename** is part of the trust config. Renaming `release.yml` breaks publishing until npmjs.com is updated to match.
- `repository.url` in the package must match the GitHub repo exactly, or provenance fails.
- Local `bun run prod` is unaffected — it publishes with your `npm login` session.

**Secrets** (Settings → Secrets and variables → Actions):

| Secret | Where it comes from |
| --- | --- |
| `VERCEL_TOKEN` | <https://vercel.com/account/tokens> |
| `VERCEL_ORG_ID` | `orgId` in `.vercel/project.json` (gitignored, so it has to be a secret) |
| `VERCEL_PROJECT_ID` | `projectId` in `.vercel/project.json` |

A PR from a fork has no secrets, so `deploy.ts` skips with a warning instead of failing.

The release commit is pushed with `GITHUB_TOKEN`, whose pushes deliberately do not trigger further workflow runs — so a release does not kick off a second Release run (which, since it edits `packages/ljkui/package.json`, would publish again, forever).

## uight (`packages/ljkui/vite.config.ts` — the only site)

[uight](https://www.npmjs.com/package/uight) is a component explorer that runs **inside the package's own Vite dev server** — there is no second process and no second port. `bun run dev` starts Vite and the explorer is at `/uight`. It is deployed to Vercel as a static export (`uight build` → `dist-uight`). The library ships no other site.

uight is on `0.0.1-canary.N` and the pinned version is exact. Its surface can still move between canaries — treat an upgrade as a real change, not a bump.

The fixtures run against the library **source** (the `ljkui` → `src` alias in `vite.config.ts`), so they hot-reload; the deployed static build renders the same trees a consumer sees.

- **Fixtures are generated** from `examples/*.examples.tsx` by `scripts/gen-fixtures.ts` (`generate:fixtures`, wired into `dev` / `build:explorer`). It writes **one `*.fixture.tsx` per component** under `fixtures/` (**gitignored**, wiped-and-rewritten each run), so Vite code-splits per component. Each `*.examples.tsx` still does `export const examples = { … }` — the generator wraps that into the `export default { … }` object uight reads. Because the directory is no longer tracked, `generate:fixtures` runs as the first step of `bun run check` and of CI's check job, ahead of format and typecheck. A new file needs no wiring; its own `fileMeta.group` decides its directory, and **the directory is the tree section** (uight builds its tree from paths).

  **The two suffixes must stay distinct.** `*.fixture.tsx` is generated, `*.examples.tsx` is authored. They used to share the `examples` suffix, which forced `exclude: ['examples/**']` to stop every component being listed twice — and `exclude` is applied to the inventory/call-site scan as well, so that one line silently cost the harvest every usage written in an example. Splitting the suffixes let both globs be exact; the harvest went from 594 groups to 812.
- **Never edit `fixtures/`** — it is regenerated. Hand-authored support code lives in `fixture-support/`.
- **A component's canonical usage is its `Overview()` example**, written inline in `examples/<slug>.examples.tsx`. The 93 `examples/demos/*.demo.tsx` modules that used to hold them were each a whole module — `import React`, an `export default function XDemo()` wrapper — delivering one JSX expression that only its own examples module imported; they were inlined and deleted. `examples/demos/` still holds `icons.demo.tsx` and `layout.demo.tsx`, the two the guides address by name through `<Demo name="…" />`.
- **A component's section and canvas come from `fileMeta` in its own `examples/*.examples.tsx`** (`export const fileMeta = { group, layout }`), not from a map in the generator. `check:explorer` fails when one is missing or names an unknown section.
- **Section order is encoded in the directory names** (`1. Introduction`, `5. Controls`, …). uight sorts tree directories with an `Intl.Collator` (`numeric: true`) and `fileMeta.order` only sorts files *within* a directory, so the number is the only lever. The order itself lives in `SECTIONS` in `scripts/gen-fixtures-meta.ts`.
- **Playgrounds**: 35 components get a live `Playground` fixture that drives the real component from its `*.props.ts` definitions via `useFixtureInput` (`fixture-support/playground.tsx`). A component qualifies automatically — the barrel exports something renderable under its PascalCase name and it has at least one controllable prop — so there is no allowlist to drift. uight's own `docgen` / `InputOptions.from` would do this, but neither is implemented in `0.0.1-canary.0`.
- **Date codecs**: `fixture-support/codecs.tsx` teaches the serializer the `@internationalized/date` types, so `CalendarDate` props are editable and link-encodable instead of `opaque`. A JS `Date` needs nothing — uight ships `dateCodec`.
- **The two hand-written tools** (Color scales, Theme Playground) are components in `fixture-support/tools/`, each exporting a `fixtures` object that `gen-fixtures.ts` wraps into `fixtures/Tools/`. They were hand-authored `*.stories.tsx` before, i.e. the one part of the tree that is not derived from `examples/`.
- **Prop tables + the a11y reference** are a `Reference` fixture appended to every component that has either, rendered by `fixture-support/reference.tsx` from `src/generated/props.json` and `fixture-support/a11y.ts`. uight has no autodocs, so this replaces Storybook's Docs tab — the docs sit one click from the examples instead of behind a tab.
- **`props.json`** is produced by `scripts/gen-props.ts` (`generate:props`, which `generate:fixtures` runs first). That generator **imports each `*.props.ts` at runtime** (bun runs TS natively) — no TypeScript compiler API, sidestepping the TS7-native limitation. Descriptions come from a regex over the source (following one re-export hop).
- **Props coverage is gated**: `scripts/check-props.ts` (`check:props`, in CI) fails if a component directory has no `*.props.ts` and isn't listed in its `PRIMITIVES`/`BACKLOG` allowlists. Add props (or an allowlist entry) when adding a component.
- **Guides** are MDX in `packages/ljkui/guides/` (the single source of truth for prose) and are now **compiled as real MDX** by `@mdx-js/rollup`, not ported. `<Callout>`, `<Demo>` and `<PropsTable>` therefore work — see `fixture-support/mdx-components.tsx`, which maps markdown elements onto the library's typography and puts the barrel's component exports in scope. The list + numbering live in the `GUIDES` array in `gen-fixtures.ts`.
- **The theme decorator** is `fixtures/uight.decorator.tsx` (generated, re-exporting `fixture-support/theme-decorator.tsx`). It wraps every fixture in `<Theme>` and exposes appearance / accent as **fixture inputs** via `useFixtureInput` — the replacement for Storybook's toolbar globals. They now appear in the control panel and ride along in a shared link. A decorator must live **inside** the fixtures dir; uight applies every decorator at or above a fixture's path.
- **`fixturesDir` is `.` (the package root), not `fixtures/`.** The inventory and call-site scans glob from `fixturesDir`, so pointing it at the generated directory would leave them nothing to look at. From the root they find ~470 components and ~626 call-site groups in `src/` and `demos/` — real `<Button …>` usages with the props written at them, which is uight's zero-config half. `examples/**` is excluded, since those modules match the fixture glob too but export `examples` rather than a default.
- **Perf**: `optimizeDeps.include` gets the **generated** `fixture-support/prebundle.ts` list (`generate:prebundle`, gated by `check:prebundle`), so browsing never stalls on a lazy re-optimize + full reload. It is derived from the bare import specifiers in `src/`, minus type-only imports and the optional icon peers. The `ljkui` alias uses **regex `find`s** so subpaths aren't rewritten as a prefix.
- **The read-only dev API** (`/@uight/index.json`, `inventory.json`, `callsites.json`, `config.json`, `health`) is development-only and is what the MCP server reads. `.mcp.json` wires `uight-mcp` against `http://localhost:5173`, so an agent can query the running explorer instead of grepping `examples/`.
- **Synthesised prop enumerations.** `fixture-support/enumerate.tsx` renders one grid per enumerable prop (`size`, `variant`, `color`, `radius`, `weight`) straight from `props.json` — the same metadata `Playground` reads, with the axis fixed instead of interactive. `gen-fixtures.ts` adds a `Size` / `Variant` / `Color` fixture to any component with a renderable export **only when the module does not already export a fixture of that name**, so hand-authored always wins. A namespace component opts in with `fileMeta.enumerate` naming the export to drive (`Typography.Text`); this is deliberately not inferred from a `.Root` fallback, since most namespace roots render nothing meaningful without composed children.

## The coss kit (`packages/ljkui/src/coss` → `ljkui/coss`)

A second kit beside the original one: [coss ui](https://coss.com/ui) (Base UI + Tailwind 4) with the house customisations, plus shared blocks. Separate API, separate theme (`ljkui/coss.css`), and the root `ljkui` export does not know about it. Usage is in `guides/coss.mdx`.

- **What differs from upstream**, to re-apply when a component is refreshed from `https://coss.com/ui/r/<name>.json`: no focus glow on any field (the `ring-[3px]` classes are removed, and `coss.css` also zeroes the ring), no `ghost` button variant (close buttons and the sidebar trigger are `outline`), no search icon in `CommandInput`, tooltips open with no delay, 2px scrollbars, the transform-based `Skeleton`, and our own `Typography`. Default sizes and the grey selected state are upstream's; leave them.
- **JSX is the classic runtime**, so every file needs `import * as React from 'react'`, not upstream's `import type`.
- **No CSS escapes in class names.** `after:content-['\2060']` breaks the bundler, and the built JS doubles the backslash so Tailwind would miss it. Put such a rule in `coss.css`.
- `coss.css` is copied to the package root unprocessed: the consumer's Tailwind compiles it, and its `@source "./dist/coss"` is what makes Tailwind see the classes.
- It is **not in the explorer**: uight loads the original library's unlayered reset, which flattens Tailwind utilities.

## Docs for agents

The package ships everything an LLM needs to use ljkui, so an agent never has to grep the source.

- **`skills/*/SKILL.md`** — three [TanStack Intent](https://tanstack.com/intent/latest) skills (`getting-started`, `components`, `forms`), hand-written and committed. Intent-aware agents load them straight from `node_modules/ljkui/skills/`. `scripts/check-skills.ts` (`check:skills`, in `check` + CI) gates the frontmatter: `name` must match the directory, `metadata.library_version` must equal package.json's base version (`0.0.1` — every release is a prerelease of it), `requires` must name real skills, ≤500 lines. Bad frontmatter is never an error at read time; the skill is just silently ignored, hence the gate. Publishing also needs `files: ["skills"]` and the `tanstack-intent` keyword, which the check enforces too. `check:skills` then runs the official validator via `bun x @tanstack/intent@latest validate`, the same way `health` runs publint/attw. **Do not add `@tanstack/intent` to devDependencies** — its `intent` bin name collides with `@tanstack/devtools-event-client`'s, and bun links the wrong one, so the local binary dies with `ERR_PACKAGE_PATH_NOT_EXPORTED`. The `bunx` form resolves cleanly; the resulting "not in devDependencies" warning is expected.
- **`dist/llms.txt`** — a one-page cheatsheet: setup, the rules that fail quietly (the Tailwind layer order, `size="2"` not `size={2}`, …), then one line per component with the exact values each prop accepts.
- **`dist/llms-full.txt`** — the guides inlined, a real code example per component, and the full prop reference.
- Both are generated by `scripts/gen-llms-txt.ts` (`build:meta`) from `guides/*.mdx`, `examples/*.examples.tsx`, `src/generated/props.json` **and the built `dist/index.js`** — the export list is read out of the real barrel, and each example is the component's `Overview()` sliced out of its examples module verbatim, so neither can drift from the API. It runs after `build:js` for that reason.
- They are exported as `ljkui/llms.txt` / `ljkui/llms-full.txt` **and** copied to the site root by `scripts/deploy.ts`, so `https://ljkui.vercel.app/llms.txt` works for an agent that has not installed the package. `deploy.ts` runs the library build for this.

## Sharp Edges

Non-obvious constraints — breaking any of these fails silently or in confusing ways:

- **`scripts/fix-namespace-exports.ts` must run after every tsdown build** (wired into `build:js`). Rolldown lowers `export * as Tabs` into materialized getter objects, which break React Server Components (`<Tabs.Root>` renders undefined: "Element type is invalid … got: undefined").
- **The explorer resolves `ljkui` to `src/`** (the alias in `vite.config.ts`), so fixtures hot-reload against source — no rebuild needed while developing. The published npm package still ships `dist/`; only the local explorer reads `src`.
- **TypeScript 7 (native compiler) is the library default**, and it has no JS compiler API — anything needing it can't use the library's `tsc`. The docs prop generator works around this by importing the `*.props.ts` at *runtime* under bun rather than parsing them (see the Docs site section). The docs package pins its own classic TypeScript for `tsc --noEmit`.
- **`.stylelintrc.js` must stay `.js`** — stylelint's TS config loader calls classic-TS APIs that the TS7 native compiler doesn't export.
- **Buttons size their own icons, and the rule must stay zero-specificity.** `base-button.css` sets `--base-button-icon-size` per size step and applies it through `& :where(svg)`. Without it an SVG carrying only a `viewBox` — heroicons, or any hand-written `<svg>` a consumer passes as a child — falls back to the CSS default replaced-element size of **300×150**, because `reset.css` gives `svg { display: block }` but deliberately omits `svg` from its `max-width: 100%` rule. The `:where()` is the point: it outranks the `width`/`height` *presentation attributes* libraries like lucide hardcode (attributes lose to any author CSS), while still losing to a consumer's `className`, so `<Search className="size-5" />` wins. Promoting it to a real `svg` type selector would take that override away.
- **The gray scale is fixed and has no prop.** `--gray-*` is unconditionally `--neutral-*` (one `.ljkui` block in `palettes.css`, emitted by `grayMappingCss(GRAY)` in `scripts/generate-palettes.ts`). There is no `grayColor` prop, no `data-gray-color` attribute, no `auto` accent-matching, and no custom-gray path — `createGrayScaleStyle` / `darkPageBackgroundFromColor` / `matchingGrayFromColor` / `tailwindGrayScales` were all deleted. The dark page background in `theme.tsx` names `var(--neutral-10)` directly, because it lands on `<body>` where no theme scope reaches. The five neutral palettes still exist as *accents*, so don't delete their scales.
- **A scale step's name is not the Tailwind stop it is built from.** The 12 steps are semantic *roles* (`10`-`50` backgrounds, `100`-`300` fills, `400`-`600` borders, `700`-`800` solid, `900`-`950` text), fitted against the frosted-ui scales this library forked from — so `--accent-500` is a *border* and comes from around Tailwind's `300`. Six of the twelve steps are backgrounds/borders and therefore all live in the light half of the palette; reading Tailwind's `100`-`600` into them straight (which the generator used to do) puts near-black borders on white cards. The tables and the two solved steps live in `src/helpers/tailwind-palette.ts`; edit those, never `palettes.css`, then `bun run generate:palettes`. Bright scales (`amber`, `yellow`, `lime`, `sky`) are deliberately non-monotone at the solid step — their chip is *lighter* than the border before it, exactly as frosted-ui's is.
- **Demo previews are client-only** (`src/components/demo.tsx` gates on a mounted flag). Many ljkui components touch browser globals (`CSS.supports`, portals, `ResizeObserver`) that throw under SSR/prerender, so the page shell prerenders but the live preview waits for mount. Don't "optimize" this by rendering the demo during SSR — the prerender will start erroring again.
- **`app.css` must import `ljkui/styles.css` into `layer(ljkui)`**, with the layer order the library's own Tailwind guide specifies (`@layer theme, base, ljkui, components, utilities;`, declared before the `@import`s — an empty `@layer` statement is one of the few things allowed to precede them). styles.css carries a *global* reset (`list-style: none`, `border-width: 0`, `img { display: block }`, zeroed margins). Unlayered, it outranks every Tailwind utility — unlayered CSS beats all layers — so `list-disc`, `border` and friends silently do nothing. (The reset used to flatten `h1..h6` to `font-size: inherit` as well; that rule was removed, so headings now keep the host's type scale either way.) `theme.css` stays unlayered on purpose — it's custom-property definitions, and demoting it below Tailwind's `theme` layer would let Tailwind's `--color-*` defaults win.
- **The library ships no `font-family` and no `letter-spacing`.** `styles/tokens/typography.css` carries only the size / line-height / weight scale; text inherits type from the host page, and `<Code>`/`<Kbd>`/`<DateField>`/`<CreditCard>` use `var(--font-mono, monospace)` — Tailwind's mono stack when the host defines one, falling back to the generic keyword (which resolves to Courier, a serif, so never use it bare). There is no `--default-font-family`, no `--code-font-family`, no `--letter-spacing-*`/`--tracking-0..9`, and no `src/styles/fonts.css` — don't reintroduce them. Corollary: the library's CSS must never contain a remote `@import url(...)`, which is only legal at the very top of the *final* stylesheet and would land ~2900 lines into the docs' concatenated `app.css`, where every parser rejects it. A webfont belongs in the consumer's document head.
- **The vite alias (`ljkui` → `src`) must use regex `find`s, in the array form.** A bare string `ljkui: …/src` alias also rewrites every subpath as a prefix, so `ljkui/styles.css` resolves to `src/styles.css` — a path that does not exist — and the build dies with `UNLOADABLE_DEPENDENCY`. The three regex entries in `vite.config.ts` (`^ljkui# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Deliberately Not Doing (don't suggest these again)

These are conscious decisions, not oversights. Do **not** re-propose them in reviews, plans, or "DX improvement" passes — they've been considered and declined for now.

- **No separate docs site.** The uight explorer **is** the docs site, full stop (deployed to Vercel as a static export — see the uight section). Do not suggest Fumadocs, a Next.js/Astro docs app, a docs-only package, resurrecting the old `packages/docs`, or bringing Storybook back. Improvements go **into the explorer** — a new document is a fixture under `fixtures/`, generated by `gen-fixtures.ts`.
- **No change to the `0.0.1-<n>` prerelease versioning scheme.** Yes, `^`/`~` ranges don't match prereleases and consumers effectively pin an exact version — this is understood and accepted. The version stays `0.0.1` forever with per-release prerelease bumps (see the Publishing section). Do not suggest moving to normal semver / `0.1.0` / `0.x` minors.
- **No `shadcn`-style component-scaffolding / `ljkui init` / `ljkui add <component>` CLI, and no copy-paste-into-your-repo codegen.** ljkui ships as a normal npm package consumed from the barrel; components are not vendored into the consumer's source tree. (This is separate from the published `ljkui-lint-raw-colors` token codemod, which we *do* ship — see Publishing.)

## History

On 2026-08-13 the **whole icon-adapter layer was removed** and buttons started sizing their own icons. The two changes are one change: the adapters existed to normalise icons the library could not otherwise size, and the CSS rule does that job directly for *any* icon, including ones no adapter ever covered.

Deleted: `src/icons/adapters/` (5 files), `src/icons/registry.tsx` (the `Icons` proxy, `IconProvider`, `registerIconAdapter`, `useAdapterIcon`), `src/icons/types.ts` (`CANONICAL_ICON_NAMES`, 94 names), `scripts/icon-map.ts` + `scripts/generate-icon-adapters.ts`, the `IconBrowser` explorer tool, `guides/icons.mdx`, `examples/icons.examples.tsx`. Also gone: the five `./icons/*` subpath exports, the six optional icon peer deps, five `.size-limit.json` budgets, the adapter alias in `vite.config.ts`, and the `ljkui/icons/*` path in `tsconfig.json`. `sideEffects` is now `false` — the only reason it wasn't was the self-registering adapters.

`src/icons/internal-icons.tsx` **stays**: the library's own inline SVGs (`ThickCheckIcon`, `CalendarIcon`, …) are what components render internally. They lost only their adapter-override branch, so they are now plain functions.

Consumers import icons from whatever library they like and pass them as children. The `Icons` namespace is gone with no replacement; there is no `ljkui.add`-style shim.

The sizing bug this fixes: an icon SVG with a `viewBox` and no `width`/`height` rendered at **300×150** inside a button. See the sharp edge above for why, and why the rule is `:where()`.

On 2026-08-08 the **theme `grayColor` prop was removed entirely** and the gray scale fixed to Tailwind's `neutral`. Gone with it: the `auto` accent-matching, the custom-gray colour path (`--fui-cg-*`, `[data-gray-color='custom']`), the four `[data-gray-color='…']` mapping blocks, the gray swatch row in `ThemePanel`, the gray control in `ThemePlayground` and the explorer's `theme:gray` fixture input. `palettes.css` lost 90 lines. The five neutral palettes remain selectable as *accents*, so their scales stayed.

The same day, the **LLM-facing docs were rebuilt** (see [Docs for agents](#docs-for-agents)). `llms.txt` went from an index whose every link pointed at the bare domain to a real one-page cheatsheet; `llms-full.txt` gained a working code example per component, lifted from each `Overview()`; the export list is now read from the built barrel rather than from `props.json`, so the ~140 prop-less exports (`HStack`, `Spacer`, `Toaster`, …) are listed for the first time. Three TanStack Intent `SKILL.md` files were added under `packages/ljkui/skills/`, gated by `check:skills`, and both text files are now served from the deployed site as well as the npm package.

The repo used Storybook (docs site + stories) until 2026-07-23, then react-cosmos (a component workbench, no docs site) until 2026-07-24, when it moved to the current Fumadocs docs site and **removed react-cosmos entirely** — fixtures, cosmos config, the screenshot pipeline, and `scripts/dev.ts` all went with it. The archived Storybook MDX that used to sit under `packages/ljkui/docs/` was **deleted on 2026-08-04** — it described an API two tools out of date and dominated every repo-wide grep. Recover it from git history if it is ever wanted.

Later on 2026-07-24 the 93 deleted cosmos fixtures were **recovered from git and converted into `packages/ljkui/examples/*.examples.tsx`** (91 modules — `Icons` and `Layout` had only wrapped their demo, so there was nothing to restore), and every component page regained an `## Examples` gallery. Storybook's variant coverage is therefore back in the docs; `WHAT-WE-LOST-DROPPING-STORYBOOK.md` is out of date on that point.

On 2026-07-30 the **Fumadocs docs site (`packages/docs`) was removed entirely and Storybook became the only site**, deployed to Vercel as a static export. The guide MDX and the `gen-props.ts` prop-table extractor moved into `packages/ljkui` (`guides/`, `scripts/gen-props.ts`) so Storybook is self-contained. The same change added: bundle-size budgets (`.size-limit.json`, `size` script, CI gate), a props-coverage gate (`scripts/check-props.ts`), a per-component **Keyboard/Accessibility** reference in autodocs (`scripts/a11y-data.ts`), an **Installation & Layers** guide, an **Icon Browser** story, prop definitions for accordion/calendar/carousel/chart/drawer/form/navigation-menu, and Storybook load-perf tuning (the `PREBUNDLE` list).

On 2026-08-04 **Storybook was removed entirely and replaced by [uight](https://www.npmjs.com/package/uight)** (`0.0.1-canary.0`), a component explorer that runs inside the package's own Vite dev server. `.storybook/`, `stories/`, `scripts/generate-storybook.ts` and every `@storybook/*` dependency went with it; `packages/ljkui/vite.config.ts` (new) hosts the explorer at `/uight`, and `scripts/gen-fixtures.ts` replaces the story generator. What changed in kind rather than in name:

- **Autodocs had no equivalent**, so the prop table + keyboard map + ARIA notes became a `Reference` fixture on each component (`fixture-support/reference.tsx`), and the guides became fixtures rendering the MDX through `fixture-support/guide.tsx`.
- **The guides are now compiled as real MDX** (`@mdx-js/rollup`) instead of being text-ported, so `<Callout>`, `<Demo>` and `<PropsTable>` render properly for the first time. `<Callout>` is reimplemented locally on `Alert` — it was a Fumadocs component, never an ljkui export.
- **Toolbar globals became fixture inputs** (`useFixtureInput` in the theme decorator), so appearance/accent are shareable in a link. The Color scales tool relied on Storybook remounting it via a `key` when a global changed; it now watches the themed ancestor with a `MutationObserver` instead (`useSwatchValues`).
- **`scripts/generate-pdf.ts` was NOT ported and is broken.** It drives Storybook's `index.json` + `iframe.html?id=` contracts, which uight does not expose. Its capture/pagination half is still reusable — see the note at the top of the file.
- **The Chromatic job was removed** from CI: it only accepts a `--storybook-build-dir`, so it has no input any more. The `CHROMATIC_PROJECT_TOKEN` secret is left in place, unused.
- The deploy target moved from `storybook-static/` to `dist-uight/`; `bun run dev` now serves `http://localhost:5173/uight` rather than port 6006.

Later on 2026-08-04, ten follow-up improvements landed on top of the uight migration:

- **Live `Playground` fixtures** (35 components) driving real props from `*.props.ts` — Storybook's prop table was read-only by necessity, `useFixtureInput` is not.
- **Date codecs** for the `@internationalized/date` types, so the date components' props are editable and shareable rather than `opaque`.
- **`.mcp.json`** wiring `uight-mcp` at the repo root.
- **Ordered tree sections** via numeric directory prefixes, restoring the order Storybook's `storySort` used to give.
- **`fileMeta` colocated in each examples module**, deleting the `CATEGORIES` / `FULLSCREEN` / `PADDED` maps.
- **`check:explorer`** — the drift gate for hand-authored explorer code. It immediately found three guides (`forms.mdx`, `oscar.mdx`, `examples.mdx`) that had been orphaned since the Fumadocs era; the first two are now wired in, the third was deleted as obsolete. `<Examples name="…" />` was implemented to support them.
- **`check:prebundle`** — `fixture-support/prebundle.ts` is generated from the sources instead of maintained by grep.
- **A narrowed inventory** (`base-*` internals excluded). NB: `examples/` must stay in `inventory.include`, because the call-site harvest rides on that same glob.
- **`packages/ljkui/docs/` deleted** — 40+ MDX files describing an API two tools out of date.
- **`scripts/generate-pdf.ts` ported** onto `/@uight/index.json` + the new `capture.html`. (Both were deleted on 2026-08-04 — see below.)

A second follow-up pass on 2026-08-04 (ten more items):

- **Decorator inputs are namespaced `theme:*`.** They share one flat registry with the fixture's own inputs, so the un-prefixed `appearance` collided with `<Theme>`'s prop of the same name in its Playground — one control driving two things.
- **A breakpoint badge** replaces Storybook's viewport presets. uight's `VIEWPORT_PRESETS` is a private constant (Small/Mobile/Tablet/Laptop/Desktop; only 768 and 1280 coincide with this library's scale) and `useFixtureViewport()` is read-only, so the named-preset toolbar cannot be reproduced — but the thing that mattered, *which `@custom-media` query is live*, is now reported directly and `check:explorer` keeps `fixture-support/breakpoints.ts` in step with `breakpoints.css`.
- **`index: 'static'`** — every fixture name is statically decidable (measured: zero undecidable), so the warm pass was a browser round-trip per boot for nothing.
- **`fetch-depth: 100`** on the checkouts that build the explorer; `actions/checkout` defaults to a depth-1 clone, which made "Recently Changed" render an empty list on every deployed build.
- **A generated `Usages` report.** uight excludes the inventory and call sites from production builds unconditionally, so the deployed explorer had neither; `gen-fixtures.ts` now runs the same Node API (`buildFixtureIndex`) at generate time against the shared `fixture-support/uight-options.ts`.
- **`fileMeta.playground`** opts a namespace component into a Playground by naming the export to drive (`Table.Root`), with inner content from a sibling `playgroundChildren` export — not from an example, since every example is a *complete* component and would nest.
- **`Responsive<T>` and `string | number` controls.** Prop coverage was already 94%; this takes it to ~99%. (The original claim that responsive props were "a large fraction" was wrong — there are three.)
- **`check:shape` folded into `check:explorer`**, which now also verifies the breakpoint scale.
- **`demos/` folded into `examples/`** — see above.
- **Root hygiene** — `shot1.png`, `screenshots/`, the stale 2.7 MB PDF and a one-line duplicate `changelog.md` removed. `SHADCN-ALIGNMENT.md` was kept: 296 lines of durable naming rationale, unlike the deleted `docs/`.
- **This file was deduplicated**: it had accumulated four copies of its own body (569 lines → 179), of which only the first was current.

A codebase-reduction pass on 2026-08-04 removed ~3,900 lines:

- **`fixtures/` untracked** (132 files) — wholly generated, so tracking it only produced review noise. `generate:fixtures` now runs ahead of format/typecheck in `check` and in CI.
- **Prop enumerations synthesised** (54 examples, ~1,130 lines) — see the uight section. The generated `Color` grids show all 26 colours; the hand-written ones had drifted to four.
- **The 93 `examples/demos/*.demo.tsx` inlined** into their `Overview()` (~630 net lines, 91 files).
- **`src/helpers/emoji-colors.ts` packed by colour** (1,898 → 67 lines), verified to produce an identical mapping for all 1,864 emoji. Edit the emission in `scripts/emoji-colors/generate.ts`, never the output.
- **`scripts/generate-pdf.ts`, `capture.html`, `fixture-support/capture.tsx` deleted** (~900 lines) — the PDF output was already gitignored and the stale artefact had been removed in the previous hygiene pass; the pipeline had been rewritten twice to chase Storybook → uight contracts. Recover from git if it is ever wanted.
- **`scripts/a11y-data.ts` → `fixture-support/a11y.ts`** — app code should not reach into `scripts/`.
- **`scripts/emit.ts`** — the write-or-`--check` dance that `gen-prebundle` and `gen-token-snapshot` each had their own copy of.

Three of the ten candidates in that pass were **measured and declined**, and should not be re-proposed without new measurements:

- **Shared CSS "recipes" across `src/components/*/*.css`.** Estimated at 4–6k lines from a property-frequency census (`display` appears 196 times, `align-items` 116). That census measures *how CSS works*, not duplication. Byte-identical rule blocks across the 10,583 lines of component CSS total **62 lines** — less than the indirection an extraction would add.
- **Deriving the trivial `*.props.ts` re-exports.** There are 8 one-line files, ~9 lines total, and each creates a real public barrel export (`buttonPropDefs` is imported from `'ljkui'` in the examples). Inferring them would need a slug→base map as long as the files and would delete a public export.
- **Merging `fixture-support/tools/ThemePlayground.tsx` into `src/theme-panel.tsx`.** They overlap in concept only. `ThemePanel` is a shipped floating dock with open/close and a scroll area; `ThemePlayground` nests its own `<Theme>` and emits copyable JSX + data-attributes. The option lists are already imported from the barrel, so there is no duplicated data to remove.
