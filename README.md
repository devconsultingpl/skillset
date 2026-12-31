# skillset

Install agent skills across **Claude Code**, **pi**, **opencode**, **GitHub Copilot**, and **CLoser** from a single canonical source.

One file per skill. Skillset projects it into each agent's idiomatic format.

## Install

**From a local clone (no npm registry needed):**

```sh
git clone <this-repo>
cd skillset
npm install          # also builds via the prepare hook
npm install -g .     # installs `skillset` globally
```

After pulling new commits: `npm install -g .` again.

**Dev / live updates (symlinked):**

```sh
npm install && npm link
```

Cross-platform — Node ≥ 20 on macOS, Linux, Windows.

## Quick start

Install the bundled `confidence` skill into every supported agent, in slash-command mode, for the current project:

```sh
skillset install confidence --agent all --mode slash --local
```

Switch it to always-on for Claude Code only:

```sh
skillset set-mode confidence always --agent claude-code --local
```

Scaffold `docs/` for the `convention` skill (idempotent — won't overwrite):

```sh
skillset init convention
```

## Bundled skills (v0.1)

- **`confidence`** — checks readiness: written constraints and acceptance criteria, recipes for edge cases, assumptions tested against code and a known fallback. Batches related questions, pauses affected work on broken assumptions and waits for explicit *go* before building.
- **`architect`** — writes a light plan for clear multi-file work or a full plan for architectural decisions, tradeoffs and multiple phases. Runs the readiness loop inline; `/sk-confidence` can refine the same plan independently.
- **`convention`** — reads project guidance or scaffolds missing docs via `skillset init convention`. As a review lens it checks changed lines against written rules and reports one blocker per violation without scaffolding.
- **`builder`** — senior-engineer build posture for *writing* code: search before abstracting, minimal diffs, small functions, verify before done. Defers planning to `confidence`/`architect`. Lean toward `auto`/`slash` mode — the body loads cheaply on demand rather than every session.
- **`code-review`** — checks changes against the spec. Findings cite `file:line` and the literal line, explain the mechanism and give a one-sentence **Fix**, not a patch. 🔴 Critical and 🟡 Important count as blockers; 🔵 Suggestions and 💭 Discussion do not. Writes only a workflow-requested review document.
- **`remediate`** — fixes bugs and spec violations at their root, not preferences. No new layers, dependencies or speculative files. Keep size roughly flat, excluding regression tests (new test files allowed), boundary validation and data-loss prevention. Log each round; stop after **two rounds**.
- **`declutter`** — surveys a quiet tree for dead code, duplication and premature abstractions. Applies only approved fixes. `/sk-declutter [area]` ships as `slash` on Claude Code, pi and closer, also `auto` on pi and closer. Advisory at review gates.
- **`appsec-review`** — deep, read-only application-security audit of the changes (or a path you name): conservative — flags a vulnerability only with a concrete exploit path, ranked Critical→Info with an OWASP/CWE category. Distinct from Claude Code's built-in `/security-review` — this is the cross-agent, exploit-path-disciplined version. Reports; never edits. Lean toward `auto`/`slash`.
- **`commit-suggestion`** — suggests a ready-to-paste `git commit` command for the current changes, matching your repo's log style. Emits a concise one-liner and a heredoc multi-line form every run; flags multi-concern diffs and secret-file touches. Read-only — never runs git. `/sk-commit-suggest`. Lean toward `auto`/`slash`.
- **`caveman`** — telegraphic communication, not shorter deliverables. Toggle `/sk-caveman on` or `/sk-caveman off`. Declared `slash` on Claude Code, pi and closer, also `auto` on pi and closer.
- **`ponytail`** — reuse existing code, standard libraries, native features and installed dependencies before adding code. Bounds scope, never validation, safety, accessibility or `builder` verification. Toggle `/sk-ponytail on` or `/sk-ponytail off`; `always` is optional, not declared.
- **`retro`** — end-of-session retrospective: mines the session for friction (re-derivation, repeated searches, corrections, wasted tokens) and audits the standing context for what to save, update, create, or slim. **Harness-aware** — it first works out which harness it's in (Claude Code, opencode, pi, Copilot) and audits *that* harness's surfaces (memory store, instruction files, always-loaded docs, skills, conventions, tools), in both local and global scope. Turns each finding into a concrete edit — a new/updated memory, a convention, a skill stub, tool feedback, or relocating rarely-needed detail out of always-loaded files into on-demand `docs/`. Reports first, applies on approval. Deliberately *not* token-frugal: it runs at session end, so it reads back thoroughly rather than skimming. `/sk-retro` or `/sk-retro <focus>`. Slash-only — an explicit end-of-session moment.
- **`instruction-ownership`** — `always` on all five harnesses. Edit this repository's sources and propagate via `skillset sync`; use `skillset suggest "…"` from other projects. Never hand-edit installs.
- **`standing-rules`** — nine rules for every session. Comments explain why, not what. Delete code the change orphans; report pre-existing dead code unless removal is the task. Protect secrets, draft commits without trailers and finish plans at the review gate.
- **`context-pointer`** — the pointer block skillset renders into pi's **context file** (`AGENTS.md`) at global scope: where installed artifacts come from, and the two facts no doc carries. `context` mode, pi-only — the channel a session loads besides the system prompt.
- **`annotate-guidance`** — generates `architecture.md` guidance under `.flow/guidance/` for a brownfield project: maps the tree with locator subagents, infers the architecture from folder shape and manifests (no content analysis), analyses each target layer with an analyzer + pattern-finder pair, and batch-writes compact files mirroring the directory structure. Prefer it over `annotate-inline` where the project keeps a shadow tree. Hidden from model selection — invoke it by name (`/skill:annotate-guidance <target-dir>` in pi).
- **`annotate-inline`** — the same pipeline writing `CLAUDE.md` next to the code instead of into a shadow tree; prefer it when the guidance should live with the files it describes. Hidden from model selection — invoke it by name (`/skill:annotate-inline <target-dir>` in pi).
- **`changelog`** — regenerates the `[Unreleased]` section of every affected `CHANGELOG.md` in Keep a Changelog style: commits since the last release tag plus uncommitted and staged hunks, classified by Conventional Commit prefix, previewed, then written. Handles monorepos (one file per package) and is idempotent. It never picks a version number and never runs a release script. Hidden from model selection — invoke it by name (`/skill:changelog [--since <ref>]` in pi).
- **`frontend-design`** — injects tailored visual design guidance *before* frontend code is written: scans for an existing style system, asks one question per unsettled dimension (tone, colour, typography, motion, spatial composition, backgrounds, differentiation), and emits a brief into the conversation. `--headless` scans and injects without the interview. Carries an anti-slop list on every run — default fonts, clichéd palettes, cookie-cutter layout. Hidden from model selection — invoke it by name (`/skill:frontend-design [--headless]` in pi).
- **`discover`** — the pipeline's entry interview: one question at a time, intent before any codebase probe, a decision tree built one layer at a time, and a Feature Requirements Document written to `.flow/artifacts/discover/`. Its Decisions block is what the `research` stage grounds in code. Hidden from model selection — invoke it by name (`/skill:discover [feature description | artifact path]` in pi).
- **`create-handoff`** — compacts the current session — task, decisions, in-flight changes, open questions — into one file under `.flow/artifacts/handoffs/` so a fresh session can pick up where this one stopped. Hidden from model selection — invoke it by name (`/skill:create-handoff [description]` in pi).
- **`resume-handoff`** — the other half of the pair: reads a handoff, verifies the repo, branch and working state against it, presents the reconciled picture, turns the action items into a task list and continues. With no path it lists the recent handoffs first. Hidden from model selection — invoke it by name (`/skill:resume-handoff [path]` in pi).
- **`skillset-status`** — shows which **slash-installed** skills are currently active (toggled on) in this session. `/sk-status`. Installing it also wires per-agent tracking so `/<skill>` and `/<skill> off` flip a skill on and off (see **Active-skill status** below). Slash-only.
- **`queue-triage`** — settles the suggestion queue: reads every `skillset suggest` entry, rules it adopt / covered / not-ours, lands the adopted clauses in this repository's `src/`, and drops only those — with the queue backed up first. An entry naming another repository's skill becomes a `feedback.md` there, never a deletion. `/sk-queue-triage`. Slash-only.

## The review loop

Build → review → fix → review → fix → … doesn't terminate on its own, and every round grows the codebase. A reviewer with no acceptance criteria is being asked an open question, so it always has an answer; a fix session with no budget fixes defensively, adding a layer rather than changing a line. These skills are shaped to close that loop:

1. **Spec** — `/sk-architect` writes `docs/plans/NNNN-slug.md`. Light plans list expected files and ≤5 binary acceptance criteria, without a line budget. Full plans allow ≤10 criteria and add dependencies (default none), rough implementation size and design decisions. Skip trivial edits.
2. **Build** — `/sk-builder` (+ `ponytail`). Any criterion expressible as a failing test becomes a test — tests, types, and lint are facts that hold across sessions; review findings are opinions that get re-argued every round.
3. **Review** — `/sk-code-review` verifies findings against those criteria. When `supervise` assigns security to `appsec-review`, it asks `code-review` to skip that pass. Standalone reviews still run it; FLOW on pi (`/wf deliver`) retains its own overlapping checks.
4. **Fix** — `/sk-remediate` with the report pasted in. Hard budget, preferences ignored, round logged to the plan.
5. **Stop** — `ready` when `blockers_count` is zero, otherwise `in-review`. Stop after round 2 even if blockers remain.

Every few features, run `/sk-declutter` — the loop above has no step that makes the codebase smaller, so add one deliberately.

**Optional local profile for pi.** Include the sibling directory beside the slash install:

```sh
skillset install builder ponytail code-review --agent pi --mode auto --local
skillset install architect confidence code-review remediate declutter --agent pi --mode slash --local
```

## Active-skill status

Slash skills are treated as session-scoped, toggleable **modes**: invoking `/sk-builder` marks it active, `/sk-builder off` clears it, and `/sk-status` reports the set. (auto- and always-mode skills are never tracked — they have no on/off moment.) Install the feature with:

```sh
skillset install skillset-status --agent all --mode slash --local   # or --global
```

State lives in `~/.skillset/active/<session>.json`. How each agent records and shows it:

| agent | tracking (write) | status command | live indicator |
|---|---|---|---|
| **Claude Code** | `` !`skillset track` `` trailer in each slash command (session-scoped) | `/sk-status` (inline) | `statusLine` in `settings.json` |
| **opencode** | `.opencode/plugins/skillset.js` via `command.execute.before` (project-scoped) | `/sk-status` (inline) | — (no statusline API) |
| **pi** | `.pi/extensions/skillset.ts` via the `input` event (session-scoped) | `/sk-status` (model-driven) | footer via `ctx.ui.setStatus` |
| **Copilot CLI** | `~/.copilot/hooks/skillset.json` parses `/skill` in the prompt (on-only) | — (no custom commands) | `statusLine` in `~/.copilot/settings.json` |
| **VS Code Copilot** | — (no hooks) | `/sk-status` (model-driven) | — |

The Copilot CLI hook + statusline install on `--global` only (CLI config is user-global). A user's existing `statusLine` is never overwritten — skillset fills only an empty slot and removes only what it wrote.

**Reset on compact/clear.** Because a slash skill's body lives in the transcript only until the conversation is summarized or wiped, the active set is cleared automatically when that happens — so the status never claims a skill is on after its guidance is gone. Per agent: Claude Code a `SessionStart` `clear|compact` hook; Copilot CLI a `preCompact` hook; opencode the plugin's `session.compacted` event; pi the extension's `session_compact` (and `session_shutdown`). These are wired by the `skillset-status` install and removed on uninstall. Note this is *status* reset — Claude Code has no API to selectively remove text from a live transcript, so `/<skill> off` is a label, not a token refund; use `/compact` to actually shrink the conversation.

## Modes

| mode | what it does | claude-code | pi | opencode | copilot | closer |
|---|---|---|---|---|---|---|
| `slash` | invoke explicitly with `/<name>` | `.claude/commands/` | `.pi/prompts/` | `.opencode/commands/` | `.github/prompts/*.prompt.md` | `.closer/prompts/` |
| `auto` | model auto-loads by description match | `.claude/skills/` | `.pi/skills/` | `.opencode/skills/` | *(not supported)* | `.closer/skills/` |
| `always` | injected every session | SessionStart hook in `settings.json` | `APPEND_SYSTEM.md` | `AGENTS.md` | `copilot-instructions.md` | `${XDG_CONFIG_HOME:-~/.config}/closer/AGENTS.md`, global only |
| `context` | loaded as context, not as the system prompt | *(not supported)* | `AGENTS.md` — the project's, or `~/.pi/agent/AGENTS.md` | *(not supported)* | *(not supported)* | `AGENTS.md` — the project's, local only |

Copilot doesn't have an auto-trigger concept; `auto` is rejected with a clear message. Use `slash` or `always` instead.

`always` and `context` are **anchor modes**: they append a marker-wrapped block to a file you also
own, so your own text in that file is never touched. On pi the two are different files —
`APPEND_SYSTEM.md` for `always`, `AGENTS.md` for `context` — and a project's `AGENTS.md` is the
file claude-code reads too, when the project has no `CLAUDE.md` of its own.

Anchor artifacts cost tokens every session. `install`, `set-mode` and `sync` (including `--dry-run`)
warn on stderr above **3000 characters** after trimming trailing whitespace. Override with
`SKILLSET_ALWAYS_WARN_CHARS=<n>`. Sync warns once per skill; size alone never fails the command.

## Scopes

- `--local` (default) — installs under the current project (`.claude/…`, `.pi/…`, etc.). Travels with the repo.
- `--global` — installs under your home dir (`~/.claude/…`, `~/.pi/agent/…`, `~/.config/opencode/…`, `${XDG_CONFIG_HOME:-~/.config}/closer/…`).

## Commands

```
skillset install <skills...> --agent <agents> [--mode <mode>] [--global|--local] [--force]
skillset uninstall <skills...> [--agent ...] [--global|--local]
skillset set-mode <skill> <mode> [--agent ...] [--global|--local]
skillset sync [--dry-run|--prune]                # reconcile every declared install to sources
skillset update [--force|--dry-run|--skip-customized]   # re-sync every install from bundled sources
skillset list                         # what's available + what's installed
skillset path <skill> [--agent <agents>]  # existing auto directory for sibling lookup
skillset init <skill>                 # scaffold a skill's templates into cwd
skillset init project                 # scaffold this project's own declarations file
skillset emit <skill>                 # used by SessionStart hooks; prints JSON
skillset status [--session <id>]      # print the slash skills active in a session
skillset track <skill> [on|off]       # record a toggle (used by the write surfaces)
skillset reset [--session <id>]       # clear the active set (compact/clear hooks)
skillset scan-prompt                  # Copilot CLI hook: scan a prompt for /skill tokens
```

`--agent` accepts a comma-separated list (e.g. `claude-code,pi`) or `all`. `--mode` may be omitted:
the repository declaration decides, and a skill declaring two modes for the same agent asks for the
flag rather than guessing.

## Uninstall

A **bare** `skillset uninstall <skill>` removes *every* recorded install of that skill — across all agents and all scopes. Narrow it with filters:

```sh
skillset uninstall confidence                      # every install, all agents + scopes
skillset uninstall confidence --agent claude-code  # only this agent (comma-separated list OK)
skillset uninstall confidence --global             # only the global install
skillset uninstall confidence --local              # only this project's local install
```

> ⚠️ Bare uninstall and `--global` are **not** project-scoped: they fan out across every install in `~/.skillset/state.json`, including local installs recorded in *other* project directories. Only `--local` restricts to the current project. Run `skillset list` first to see what would be removed. Nothing to match exits 0 with a warning.

## Declarations and sync

Which skills belong in which harness directories is declared in `skillset.config.json`, keyed by
skill:

```json
{
  "version": 1,
  "installs": {
    "architect": [
      { "agent": "claude-code", "mode": "slash" },
      { "agent": "pi", "mode": "slash" },
      { "agent": "pi", "mode": "auto" }
    ]
  }
}
```

Nothing infers an install set from a skill's name, and a bundled skill that declares nothing is a
reported error, not a silent omission. `skillset sync` reconciles every declaration against both the
state file and the disk:

| status | meaning | sync does |
|---|---|---|
| `in-sync` | recorded, bytes match | nothing |
| `drifted` | recorded, bytes differ (you edited it) | rewrites from source, reporting the prior content |
| `missing` | declared, nothing there | installs it |
| `adoptable` | on disk unrecorded, bytes already ours | records it, rewriting nothing |
| `foreign` | on disk unrecorded and **not** ours | refuses to touch it, exits non-zero |
| `undeclared` | recorded, no longer declared | reports it; `--prune` removes it |

### Files that travel with a skill

A skill that ships a helper, a template or a reference declares it under `siblings` — one relative
path per file, never "whatever sits in the directory":

```json
{
  "version": 1,
  "siblings": { "code-review": ["_helpers/review-range.mjs"] },
  "installs": { "code-review": [{ "agent": "pi", "mode": "auto" }] }
}
```

Siblings are copied **verbatim** beside `SKILL.md` — never rendered, so a `config:` placeholder in
one is a mistake rather than a substitution — recorded per relative path, and removed by
`uninstall`. Only installs that write a per-skill directory carry them: `auto` mode on pi,
claude-code, opencode and closer, plus claude-code's `always`, which writes a skill file beside its settings
hook. Slash prompts and marker blocks cannot carry siblings. A body using `<skill dir>` must
pair each target with an `auto` install. Use the directory containing `SKILL.md` or, from a slash
prompt or subagent, run `skillset path code-review`. It prints one existing absolute directory,
current project before global, optionally filtered by `--agent`. No match: empty stdout, install
hint on stderr, exit 1. If lookup or a file fails, report the fallback and use Git and the inline
review format. Claude Code keeps `/sk-code-review` alongside the manual-only `/code-review` skill.

A declared path that is not a file in `src/skills/<skill>/` is a reported error (exit 2). Each
sibling is classified through the same six statuses as the skill file: edited → `drifted` (rewritten
from source, prior content reported), present, unrecorded and different → `foreign` (refused).

### A project's own declarations

A project can declare installs for itself in `<root>/.skillset/config.json` — created by
`skillset init project`, and read whenever skillset runs inside that project:

```json
{
  "version": 1,
  "installs": { "confidence": [{ "agent": "pi", "mode": "slash" }] }
}
```

This is the **local-override door**, and the one deliberate way to deviate from what the global
declarations say. Three rules keep it safe:

- **Local installs only.** `scope` may be omitted or `"local"`; a `"global"` entry is a declaration
error naming the file (exit 2), because a cloned repository must never be able to write into
somebody's home.
- **`projectPath` is derived**, not authored — the working directory skillset ran in — so one file
works in every checkout.
- **It is additive, and an override stays visible.** The global declarations are reconciled
alongside the project's, so a shadowed skill reports both installs in one run rather than silently
winning. The harness is what picks between them.

`skillset init project` never overwrites the file. `siblings`, `requires` and `agents` are repository
facts about the bundle and are refused in a project file rather than ignored.

## What each harness can carry

Every target declares, in one place, the frontmatter it can actually deliver — the renderer
forwards it *and* the harness reads it — plus the native commands an install must not shadow:

| target | frontmatter it can carry |
|---|---|
| pi | prompt template: `description`, `argument-hint`. Skill: `name`, `description`, `license`, `compatibility`, `metadata`, `allowed-tools`, `disable-model-invocation`, `contract` (the last read by FLOW's contract harvester from the installed file, not by pi) |
| claude-code | skill: Claude Code's full skill vocabulary — `name`, `description`, `when_to_use`, `argument-hint`, `arguments`, `disable-model-invocation`, `user-invocable`, `allowed-tools`, `disallowed-tools`, `model`, `effort`, `context`, `agent`, `background`, `hooks`, `paths`, `shell`, `metadata`, `license`, `compatibility`. Command: the same set minus `name` and `paths` |
| opencode | command: `description`, `agent`, `model`, `subtask`. Skill: `name`, `description`, `license`, `compatibility`, `metadata` — every other field, `disable-model-invocation` included, is ignored |
| copilot | VS Code prompt file: `description`, `name`, `argument-hint`, `agent`, `model`, `tools` (not `mode` — see the target's own note) |
| closer | skill: `name`, `description`. Prompt: `description` — every other field is ignored; CLoser reads no other skill frontmatter (tool permissions are a CLoser extension's job, not skill frontmatter) |

A harness field travels under `targets.<agent>`: every renderer composes a fixed shape
(`{name, description, …targets.<agent>}`), so a field written at the top level reaches no harness.
That silence is now a report, on `install` and on `sync`:

- **declared at the top level** → warned by name, with the place it belongs (`targets.<agent>`);
- **declared under `targets.<agent>` and ignored by that harness** → warned with the consequence
  (opencode ignores `disable-model-invocation`, so the skill stays model-invocable there);
- **listed in `requires` and unrenderable** → an **error**, and nothing is written. `requires`
  states a capability the skill needs per harness, never a preference:

```json
{ "requires": { "code-review": { "pi": ["contract"] } } }
```

The `sk-` slug rule is what keeps our commands clear of the harnesses' own: every bundled skill's
slug must start with `sk-`, and a test checks each shipped slug against each target's recorded
built-in list (Claude Code's bundled skills and the `/review` alias, opencode's `/init`, `/undo`,
`/redo`, `/share`, `/help`, the Copilot app's built-in skill ids, pi's slash commands, closer's
`name`/`doctor`/`context`/`auth`/`trust`).

One install can serve two harnesses: opencode also reads `.claude/skills/`. Declare such a skill for
one of them, not both.

## Agent definitions

`src/agents/<name>.md` holds a subagent definition: the body becomes the child's system prompt,
the frontmatter its configuration. Two harnesses take one today, each declared in
`skillset.config.json` under `agents`:

| target | where it lands | what its loader reads |
|---|---|---|
| pi | `~/.pi/agent/agents/<name>.md` | `display_name`, `description`, `tools`, `model`, `thinking`, `max_turns`, `prompt_mode`, `inherit_context`, `run_in_background`, `enabled`. The agent's name comes from the **filename** — frontmatter `name` is ignored |
| claude-code | `~/.claude/agents/<name>.md` | `name` and `description` (both required; `name` wins over the filename), `tools`, `disallowedTools`, `model`, `effort`, `permissionMode`, `mcpServers`, `hooks`, `maxTurns`, `skills`, `initialPrompt`, `memory`, `background`, `isolation`, `color` |

`tools` is not portable: pi names `read`, `grep`, `find`, `ls`, `bash` and its `ext:` selectors,
while Claude Code names `Read`, `Grep`, `Glob`, `Bash`, `WebSearch`, `WebFetch`. It is per-target
data, so it travels under `targets.<agent>.tools`, and both loaders ignore the other's names.

**A claude-code agent must declare `tools`, and the declaration is an error to omit.** Claude Code
reads an agent with no `tools:` line as *every* tool — a locating specialist would silently gain
`Bash`, `Edit` and `Write` — and an agent whose tool names it does not recognise as *no* tools at
all. Both are silent, and both are the wrong artifact, so a missing `tools` for claude-code refuses
the install (`install` writes nothing, `sync` exits 2 before its first write). pi has no such rule.

An agent has one delivery shape per harness, so it takes no `--mode`: passing one is refused rather
than guessed.

## Reinstall guard

A different mode is a different install: `--mode auto` beside an existing `slash` install records
both and keeps both artifacts, which is the deliberate dual setup (`architect`, `caveman`,
`ponytail`, `commit-suggestion` run as both under pi). Two flags remain meaningful:

- **`skillset set-mode <skill> <mode>`** — swaps a mode in place, for when you meant to replace it.
- **`skillset install ... --force`** — replaces a destination without asking, including one skillset
  never wrote (without `--force`, an unrecorded file at an owned destination is refused).

Same-mode reinstalls are idempotent and need neither flag.

## Updating without clobbering local edits

`skillset update` re-renders every recorded install from the current bundle. Installs that still match the bundle are rewritten silently. An install whose on-disk content has **drifted** from the bundle (you hand-edited it) is protected:

- **Interactive TTY** — prompts per diverged install: `[s]kip` (default) / `[o]verwrite` / `[d]iff` / `[a]bort`.
- **Non-interactive** (CI, hooks) — skips diverged installs with a warning, exits 0.
- **`--force`** — overwrite everything, no prompt.
- **`--skip-customized`** — non-interactively skip diverged installs; still rewrite untouched ones.
- **`--dry-run`** — report what each install would do; write nothing.

For marker-block installs (`always` mode), only the bytes inside the `skillset:begin/end` markers count — editing surrounding user content never triggers a prompt.

## How it stays safe

- Every artifact skillset writes into shared files is wrapped in begin/end markers (`<!-- skillset:begin <skill> -->`). Uninstall removes only the marked block.
- `settings.json` hook entries carry a `# skillset:<skill>` shell comment for safe identification on removal.
- A singular `statusLine` field is never clobbered: skillset fills only an empty slot (or refreshes its own) and on uninstall removes only the command it wrote.
- State file at `~/.skillset/state.json` records every install (skill, agent, scope, mode, paths, plus any executable `assets` and `statusLine`) so `update` and `uninstall` know exactly what to touch.
- `init` never overwrites existing files.

## Canonical skill format

```yaml
---
name: example
version: "0.1.0"
description: Short one-liner. Drives auto-trigger.
slug: sk-example       # slash command name; bundled skills use `sk-` to avoid built-in collisions
config:                   # optional — values substituted into body
  key: hello
targets:                  # optional — per-agent frontmatter overrides
  claude-code:
    allowed-tools: [Read, Grep]
---
# Body markdown
Use `{{key}}` to reference config values. They're substituted at install time.
```

## Develop

```sh
npm install
npm run dev -- list           # run CLI via tsx
npm run build                 # e2e tests execute dist/cli.js
npm test
```

## License

MIT.
