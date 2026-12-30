# 0040 — the closer bridge (a fifth harness)

## Goal

CLoser (`~/source/priv/CLoser`, an SBCL harness) reads skillset-owned content from its own paths, and its ADR 0007
(`docs/decisions/0007-skillset-bridge.md` in that repo) fixes the contract. It reads only these:

| Mode | Global | Project (trust-gated) |
|---|---|---|
| `auto` | `$XDG_CONFIG_HOME/closer/skills/<name>/SKILL.md` | `<root>/.closer/skills/<name>/SKILL.md` |
| `slash` | `$XDG_CONFIG_HOME/closer/prompts/<slug>.md` | `<root>/.closer/prompts/<slug>.md` |
| `always` | `$XDG_CONFIG_HOME/closer/AGENTS.md` (marker blocks) | — |
| `context` | — | `<root>/AGENTS.md` (marker blocks) |

This repo has no `closer` bridge, so `--agent closer` is an unknown harness and nothing can be installed into CLoser.
The item was filed on the queue by CLoser plan 0005 (`skillset suggest`): *"add src/bridges/closer/ writing the five
path shapes of ADR 0007"*.

Two facts shape the work and were confirmed with the developer (questions 1 and 2 of the triage):

- **`always` is global-only, `context` is project-only.** A project `always` install and a global `context` install are
  refused with a message naming the alternative; neither writes anything. No `Bridge` per-scope refusal exists today,
  so the contract gains one small optional declaration (`scopeSupport`) instead of a throw, because `install --agent all`
  must skip and continue rather than abort the batch.
- **CLoser reads `name` + `description` only** (skill) and `description` (prompt); its built-in slash commands are
  `name, doctor, context, auth, trust`. No `targets.closer` override, no `allowed-tools`, no `disable-model-invocation`.

## Acceptance criteria

Binary, answerable yes/no from the tree.

1. **Registered, skill-only.** `BRIDGE_NAMES` contains `closer`; `AGENT_BRIDGE_NAMES` is still `["claude-code", "pi"]`
   (`closer` has no `agents` capability).
2. **Paths.** With `XDG_CONFIG_HOME` set, the global root is `$XDG_CONFIG_HOME/closer`, otherwise `~/.config/closer`:
   `auto` → `<root>/skills/<name>/SKILL.md`, `slash` → `<root>/prompts/<slug>.md`, `always` →
   `<root>/AGENTS.md`; at local scope `auto` and `slash` mirror under `<projectRoot>/.closer/`, `context` →
   `<projectRoot>/AGENTS.md`.
3. **Scope-limited modes refuse, and the batch survives.** `install <skill> --agent closer --mode always --local`
   and `--mode context --global` print a skip naming the supported scope and the alternative, write no file and leave
   `state.json` untouched; `install <skill> --agent all --mode always --local` still installs the other harnesses and
   exits 0; `set-mode` refuses the same two pairs.
4. **Rendered bytes.** `auto` frontmatter is exactly `name` + `description`; `slash` frontmatter is `description` only
   and the body ends `\n\nArguments: $@\n`; a skill carrying `targets.closer` installs byte-identically to one without.
5. **Anchor modes.** `always` and `context` write a marker block into their anchor file, uninstall removes only the
   block and deletes the file when empty, `preview` compares the marker interior, and prose outside blocks survives.
6. **Declared capability.** `expresses` = `auto: ["name","description"]`, `slash: ["description"]`, `always: []`,
   `context: []`; `native` is exactly `name, doctor, context, auth, trust`; `consequence` carries the
   `disable-model-invocation` sentence ("closer ignores it, so the skill stays model-invocable there").
7. **Siblings.** `skillDirectory` returns the skill directory for `auto` and `null` for `slash`/`always`/`context`;
   a declared sibling lands beside `SKILL.md` on `auto` and the existing "none copied" note fires on the other modes.
8. **Docs.** `docs/conventions.md`'s global table gains a `closer` column and a sentence for the two scope-limited
   modes; `README.md` lists closer in the harness intro, the mode table and the field-support table; `docs/goals.md`'s
   harness list names it; the CLI `--mode` help string lists `context` (`slash | auto | always | context`).
9. **Green.** `npm test`, `npm run lint`, `npm run typecheck` pass; `src/bridges/boundaries.test.ts` passes with no
   edit to its harness-name pattern (no `closer` string in `src/core/`).
10. **Queue cleared.** The one queue entry is dropped (`suggest --drop 1`) once the bridge is in and its tests pass.

## Budget

Measured anchors (this host, before the change): `BRIDGE_NAMES` = 4 (`claude-code, pi, opencode, copilot`);
`src/bridges/copilot/index.ts` 190 lines, `src/bridges/opencode/index.ts` 170, `src/bridges/copilot/paths.ts` 38,
`src/bridges/pi/paths.ts` 48, `src/bridges/bridges.test.ts` 283, `src/bridges/paths.test.ts` 131.

| File | Action | Est. physical lines |
|---|---|---:|
| `src/bridges/closer/paths.ts` | new: layout (XDG-aware base), artifactPath, skillDirectory, scope throws | +50 |
| `src/bridges/closer/index.ts` | new: bridge — install/uninstall/preview, renderers, frontmatter declaration | +170 |
| `src/bridges/closer/closer.test.ts` | new: paths, four modes' bytes, uninstall/preview, scope throws | +200 |
| `src/bridges/index.ts` | amend: import + registry entry + export | +4 |
| `src/core/bridge.ts` | amend: optional `scopeSupport` field + `supportsScope` helper | +14 |
| `src/commands/install.ts` | amend: scope guard before the write path | +10 |
| `src/commands/set-mode.ts` | amend: same guard | +8 |
| `src/bridges/paths.test.ts` | amend: closer rows + scope refusals | +40 |
| `src/bridges/bridges.test.ts` | amend: targets array; context-alone test expects `["pi", "closer"]` | +12 |
| `test/cli.test.ts` | amend: closer global `always` + local refusal + `--agent all` batch case | +45 |
| `docs/conventions.md` | amend: table column, local-mirror note, scope-limited sentence | +14 |
| `README.md` | amend: intro list, mode table column, field-support row, native sentence | +12 |
| `docs/goals.md` | amend: harness list | +1 |
| `src/cli.ts` | amend: `--mode` help string lists `context` | +1 |
| `docs/plans/0040-closer-bridge.md` | new (this plan) | 215 at close |

- Our lines: **~580**, range **480–700**. Measured at close: **669 added lines** excluding this plan
  (356 closer sources/tests, 95 `test/cli.test.ts`, 89 `paths.test.ts`, 35 `src/core/bridge.test.ts`,
  22 `src/core/bridge.ts`, 18 `install`/`set-mode` guards, 11 `index.ts`, 12 `bridges.test.ts`,
  doc edits + `package.json` `description`/`keywords` — `package.json` was not in the table, folded
  from the review's README-metadata note; total stays inside 700).
- New dependencies: **none**.
- Growth beyond 700 lines or outside the acceptance criteria is a spec violation: stop and report.

## Decisions

- **One optional field on `Bridge`: `scopeSupport?: Partial<Record<Mode, readonly Scope[]>>`, absent means both
  scopes.** Chosen over letting `artifactPath` throw alone: `install --agent all` iterates every harness, and a throw
  would abort the loop after writing some artifacts but before `state.json` is saved (unrecorded files). The guard
  mirrors `supportedModes`' existing `skipping …` line, and `set-mode` reuses it so a local `slash` record cannot be
  switched to `always`. `artifactPath` still throws for an unreachable direct call (coverage and tests read paths).
- **`XDG_CONFIG_HOME` is honored.** CLoser's `config-dir` is `(or $XDG_CONFIG_HOME ~/.config)/closer`
  (measured: `src/platform.lisp:52`); writing to `~/.config/closer` while CLoser reads elsewhere would break the
  contract on any machine that moves its config home. The other bridges ignore XDG because their harnesses do —
  this one follows its own harness.
- **No `targets.closer` override support.** CLoser reads no field but `name`/`description`, so the renderer composes
  exactly those; `targets.closer` would be ignored by the reader and is not offered.
- **No agents capability.** CLoser's `agents/` mode is deferred by its ADR 0007 ("`agent` definitions are out");
  `AGENT_BRIDGE_NAMES` stays as it is, and the existing agents tests (`["claude-code", "pi"]`) pass unchanged.
- **No ADR.** Adding a harness is registry data and a module — conventions already state the rule ("adding a harness
  means adding its module under `src/bridges/<name>/` and one line below"). The CLoser side owns the contract ADR
  (0007 there); nothing here outlives its plan beyond the two scope-limited modes, which the conventions table states.
- **No declarations added to `skillset.config.json`.** Which skills install into CLoser is the developer's config
  call, not part of the bridge; the bridge is exercised by tests and can be driven by `--agent closer`.
- **Skip, not error, for declarations that hit a refused (mode, scope).** Same behaviour as a declared unsupported
  mode today: `install` prints `skipping` and continues; declaration coverage stays as it is.
- **Harness order.** `closer` appended to `BRIDGES` last (developer decision), so the existing CLI listing order is
  unchanged for the four current harnesses.
- **The stale `--mode` help string is folded in** (developer decision): `src/cli.ts` lists `slash | auto | always |
  context`, touching nothing else in that file.

## Approach

`src/bridges/closer/paths.ts` — `base(scope, root)`: global = `join(process.env.XDG_CONFIG_HOME?.trim() ||
join(homedir(), ".config"), "closer")`, local = `join(root, ".closer")`. A `Layout` with `slash`, `auto`, `always`,
`context`; `always` throws on local and `context` throws on global with the guidance message. `resolveArtifactPath`
and `resolveSkillDirectory` from `../_shared/paths.js` are reused as every other bridge does — `skillDirectory` then
yields the directory only for `auto` (the shared default already does this).

`src/bridges/closer/index.ts` — modelled on `pi/index.ts` minus assets and agents:

- `renderSkillFile`: `compose({ name, description }, body)`.
- `renderPromptFile`: `compose({ description }, `${body.trimEnd()}\n\nArguments: $@\n`)`.
- `install`: `auto` writes `SKILL.md` and `copySiblings`; `slash` writes the prompt; `always`/`context` upsert a `MD`
  marker block into `artifactPath(...)`. Records carry `files`/`insertions` exactly as `pi` does.
- `uninstall`: same as `pi` (files, `auto` directory, marker removal, delete anchor when empty).
- `preview`: anchor interior via `extract`, otherwise file bytes vs renderer output.
- `frontmatter`: the declaration from AC-6, each list a literal, `native` and `consequence` as decided.

`src/core/bridge.ts` — field + `supportsScope(bridge, mode, scope)`. `src/commands/install.ts` and
`src/commands/set-mode.ts` — guard next to the `supportedModes` check. The skip line is built from the bridge's own
data, no harness name in the core:

```
skipping <skill> → closer: mode "always" not supported at local scope (local: slash, auto, context; global: slash, auto, always)
```

— the modes per scope come from `supportedModes` filtered by `scopeSupport`, so the alternative (`--mode context`) is
named without a hard-coded hint. `set-mode` prints the same line with its existing `skip` prefix.

README field-support row (exact text):

```
| closer | skill: `name`, `description`. Prompt: `description` — every other field is ignored; CLoser reads no other
skill frontmatter (tool permissions are a CLoser extension's job, not skill frontmatter) |
```

## Steps

Open with `load builder`; the session works from the builder body for the whole plan. The developer runs the
commits; draft each message at the end of its step (imperative title under 72 characters, no body, no trailers).

1. **Scope-support field and guards.** `src/core/bridge.ts` (`scopeSupport`, `supportsScope`), `src/commands/install.ts`
   and `src/commands/set-mode.ts` guards. Tests: a fake bridge with `scopeSupport` skips the refused pair and does not
   abort the loop; a pair without the field behaves as today.
2. **closer paths.** `src/bridges/closer/paths.ts` + `paths.test.ts` rows (four modes × two scopes, XDG set and
   unset, the two throws); update `bridges.test.ts`'s context-alone test to `["pi", "closer"]` and its targets array.
3. **closer bridge.** `src/bridges/closer/index.ts`: declaration, installers, uninstallers, previews. Tests in
   `src/bridges/closer/closer.test.ts` assert exact bytes (frontmatter sets, `Arguments: $@`, marker block,
   `targets.closer` ignored), sibling copy on `auto` and the note elsewhere, uninstall leaves outside prose.
4. **Registry and CLI cases.** `src/bridges/index.ts` entry; `test/cli.test.ts` for `--agent closer --mode always
   --global`, the local refusal line (nothing written, state untouched), and `--agent all --mode always --local`
   still installing the other harnesses.
5. **Docs.** `docs/conventions.md`, `README.md`, `docs/goals.md` as in AC-8, and the `--mode` help string in
   `src/cli.ts`.
6. **Queue and verification.** Run `npm test`, `npm run lint`, `npm run typecheck`; drop the queue entry
   (`npm run dev -- suggest --drop 1`) and confirm `--list` prints `queue empty`; run the live invariant:
   in a scratch `HOME`, `install <skill> --agent closer --mode auto --global` twice — the second run reports the same
   state (no drift, no foreign), and `--mode always --local` writes nothing.
7. **Review gate.** Per-task `task-reviewer` verdicts under `.flow/artifacts/verdicts/`; the document pass (the three
   doc edits); the lens panel (`code-review`, `appsec-review`, `declutter`, `convention` + plan alignment); fix every
   blocker; re-run `npm test`, `npm run lint`, `npm run typecheck`; write exactly one terminal artifact at the
   worktree root — `READY-FOR-REVIEW.md` or `BLOCKED.md` — and stop.

## Developer steps

Listed once; they batch before or during the run:

- **`go`** for this plan.
- **Commits** for the splits the run drafts (scope guard; closer bridge; docs + queue drop).
- **Sign-off** after review clean → move this plan to `docs/plans/completed/`.
- **`closer` installs in `skillset.config.json`** — if you want the bundled skills installed into CLoser by `sync`,
  that is a separate config edit you own, after the bridge lands.

## Open questions

None — both answered by the developer: the stale `--mode` help string is folded in, and `closer` is appended last to
`BRIDGES`.

## Confidence

**98%.** Measured before writing:

- CLoser's reader paths: `src/skills.lisp` — `project-kind-dir` = `<cwd>/.closer/<kind>`, `roots` = extension dirs +
   user `(config-dir)/<kind>` + trusted project; `always-file` = `(config-dir)/AGENTS.md`; `context-file` =
   `(cwd)/AGENTS.md`; `config-dir` = `(xdg-dir "XDG_CONFIG_HOME" ".config")/closer` (`src/platform.lisp:52`).
- CLoser frontmatter: `read-frontmatter` + the skill/prompt consumers read `name` and `description` only
  (`src/skills.lisp:164,193`); five built-in commands (`src/commands.lisp:170-174`).
- skillset side: `BRIDGE_NAMES` = 4, no `closer` anywhere; `Bridge` has `supportedModes` but no scope notion;
  `install.ts:270`, `set-mode.ts:55` are the two guard sites; `artifactPath` reaches `declarations.ts:750,891` through
   `primaryPath`, which is why it throws rather than returning a placeholder.
- Existing tests that will move: `bridges.test.ts:208-225` (context alone = pi), `paths.test.ts:14-19` (the `at` map).

Remaining ~2%: the exact wording of the `README.md` field-support row and the skip line, both pinned above and by the
 tests of steps 1–5.

## Review log

- 2026-12-30 — Plan drafted after two developer answers (refuse local `always` / global `context` and name the
  alternative; frontmatter list and the five native commands confirmed). Awaiting `go`.
- 2026-12-30 — Question closed: the stale `--mode` help string (`slash | auto | always`) is folded into AC-8, the
  budget (`src/cli.ts`, +1) and step 5, since `parseModeArg` already accepts `context`.
- 2026-12-30 — Question closed: `closer` appended last to `BRIDGES`. The skip-line format and the README field-support
  row are pinned in Approach; confidence raised to 98%. Awaiting `go`.
- 2026-12-30 — `go` given; built. Review gate: per-AC verification plus an independent adversarial review
  (all 10 ACs MET, verdict PASS, no blockers). Minors fixed: docs accuracy in `conventions.md` (`sync`
  throws on a refused declaration instead of skipping) and `docs/goals.md` counts, README `XDG_CONFIG_HOME`
  rows, `package.json` description/keywords, relative `XDG_CONFIG_HOME` ignored (XDG spec), redundant
  `slug` cast dropped, `src/core/bridge.test.ts` added for `supportsScope`/`modesByScope` (step 1's unit test
  landed during the review). Size at close: 356 lines under `src/bridges/closer/` (119 `index.ts`, 50 `paths.ts`,
  187 `closer.test.ts`) plus `src/core/bridge.ts` +22, `src/core/bridge.test.ts` 35, the two guards, and the
  test/doc edits. Verification: `npx vitest run` 38 files / 407 tests, `npm run lint`
  clean, `npm run typecheck` clean, live run in a scratch HOME (install twice idempotent, local `always`
  refused with no write), queue empty. `READY-FOR-REVIEW.md` written at the worktree root — awaiting the
  developer's review and commits.
