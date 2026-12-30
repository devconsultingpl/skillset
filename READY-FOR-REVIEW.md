# Plan 0040 — the closer bridge

Built, reviewed and measured. All ten acceptance criteria met; no blockers open.

## What was built

- **`src/bridges/closer/paths.ts`** (50 lines) — CLoser's layout: global root
  `${XDG_CONFIG_HOME:-~/.config}/closer` (a relative `XDG_CONFIG_HOME` is ignored, per the XDG spec), local root
  `<root>/.closer`; `auto` → `skills/<name>/SKILL.md`, `slash` → `prompts/<slug>.md`, `always` →
  `<global>/AGENTS.md` (global only), `context` → `<root>/AGENTS.md` (local only); the opposite scopes throw with the
  alternative named; `skillDirectory` resolves to the per-skill dir for `auto` and `null` elsewhere.
- **`src/bridges/closer/index.ts`** (119 lines) — the bridge: `renderSkillFile` (`name` + `description` only),
  `renderPromptFile` (`description` + `Arguments: $@` slot), install/uninstall/preview for the four modes (marker blocks
  for the two anchor modes, `copySiblings` on `auto`), and the frontmatter declaration — `expresses`
  `auto: [name, description]`, `slash: [description]`, `always/context: []`; `native` = `name, doctor, context, auth,
  trust`; `consequence` for `disable-model-invocation`. No `agents` capability. `scopeSupport` =
  `{ always: ["global"], context: ["local"] }`.
- **`src/core/bridge.ts`** (+22) — optional `Bridge.scopeSupport` plus `supportsScope()` and `modesByScope()`, so the
  refusal is data-driven and the core still names no harness.
- **`src/commands/install.ts` (+9) / `src/commands/set-mode.ts` (+9)** — the scope guard beside the `supportedModes`
  check: `skipping <skill> → closer: mode "always" not supported at local scope (local: slash, auto, context; global:
  slash, auto, always)` — the batch (`--agent all`) continues and the other harnesses install.
- **`src/bridges/index.ts`** — `closer` registered and exported, appended last.
- **`src/cli.ts`** — `--mode` help lists `context`.
- **Docs** — `docs/conventions.md` (closer column in the global table, context paragraph, scope-limited sentence),
  `README.md` (intro, mode table, sibling note, field-support row, built-in list, `--global` paths),
  `docs/goals.md` (five agents, four modes), `package.json` description/keywords.

## Acceptance criteria — verified

| # | Criterion | Evidence |
|---|---|---|
| 1 | Registered, skill-only | `BRIDGE_NAMES` = `claude-code, pi, opencode, copilot, closer`; `AGENT_BRIDGE_NAMES` = `["claude-code", "pi"]`; `closerBridge.agents` undefined (`closer.test.ts`) |
| 2 | Paths | `src/bridges/paths.test.ts` — closer block: four modes × two scopes, XDG set and unset, the two throws |
| 3 | Scope-limited refusal, batch survives | `test/cli.test.ts` — closer block: local `always` refusal with the exact line and no write, global `context` refusal, `--agent all --mode always --local` exit 0 with pi installed, `set-mode` refusal leaving the record at `context` |
| 4 | Rendered bytes | `closer.test.ts` — byte-exact `SKILL.md` and prompt; a skill with `targets.closer` renders identically to one without |
| 5 | Anchor modes | `closer.test.ts` — marker block, outside prose preserved, uninstall deletes an emptied anchor, `preview` compares the marker interior |
| 6 | Declared capability | `closer.test.ts` asserts `expresses`, `native`, `consequence` |
| 7 | Siblings | `closer.test.ts` (copied on `auto`, directory removed on uninstall), `paths.test.ts` (`skillDirectory` per mode), `test/cli.test.ts` ("none copied" note on `slash`) |
| 8 | Docs | `docs/conventions.md:75-99`, `README.md:3,119-123,223,270,288`, `docs/goals.md:5,13,25`, `src/cli.ts:44` |
| 9 | Green | `npx vitest run` → 38 files / 407 tests pass; `npm run lint` clean (88 files); `npm run typecheck` clean; `src/bridges/boundaries.test.ts` unedited and green |
| 10 | Queue cleared | `suggest --drop 1` → `queue empty` |

## Verification run at close

- `npm test` — 38 files, **407 tests** passed.
- `npm run lint` — clean, no fixes applied.
- `npm run typecheck` — clean.
- Live run in a scratch `HOME`: `install confidence --agent closer --mode auto --global` twice → same single state
  record, no drift; `install confidence --agent closer --mode always --local` → the `skipping` line, nothing written,
  state still one record.

## Budget

669 added lines excluding this plan (356 under `src/bridges/closer/`, 35 `src/core/bridge.test.ts`, 18 guards,
22 `src/core/bridge.ts`, 95 `test/cli.test.ts`, 89 `paths.test.ts`, 23 `index.ts`/`bridges.test.ts`, docs +
`package.json`). Range was 480–700 — inside. No new dependencies.

## Review

- Per-task / AC verification: all 10 met (table above).
- Independent adversarial review over the working tree: **PASS**, 0 blockers, minors addressed — `sync` on a
  declared refused pair throws (documented, matches the pre-existing `copilot`+`auto` shape); docs accuracy
  (`conventions.md` exception wording, `goals.md` counts, README XDG form); relative `XDG_CONFIG_HOME` ignored;
  redundant `slug` cast removed; `src/core/bridge.test.ts` added.

## Still with the developer

- **Commits** (suggested splits): scope guard + core field; closer bridge + tests; docs + queue drop.
- **`skillset.config.json`** — add `{ "agent": "closer", ... }` declarations if you want the bundled skills synced
  into CLoser; not part of this plan.
- **Sign-off** — move `docs/plans/0040-closer-bridge.md` to `docs/plans/completed/` once reviewed.
