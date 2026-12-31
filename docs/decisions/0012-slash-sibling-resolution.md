# 0012 — Sibling-carrying skills ship an `auto` directory on every target and resolve siblings by skill dir or `skillset path`

**Status: accepted**

## Context

Declared siblings (`_helpers/`, `templates/`, reference files) are copied only
into a per-skill directory, which bridges write for `auto` mode (and Claude
Code's `always`). Slash prompts are single files in a shared `prompts` /
`commands` directory. Shipping `code-review` as `claude-code` `slash`-only
left its slash prompt instructing the model to run
`<skill dir>/_helpers/review-range.mjs` and read `templates/review.md` beside
`SKILL.md` — files that were never installed there. Hardcoding
`~/.claude/skills/...` in a shared body breaks portability and local-scope
installs.

## Decision

1. A skill whose body references sibling payloads through `<skill dir>` must
   declare an `auto` install on every harness it is declared on, pinned by a
   unit test.

2. Bodies resolve `<skill dir>` as the directory of the `SKILL.md` when
   loaded as an `auto` skill, and otherwise via `skillset path <skill>`
   (read-only lookup in `state.json` for an existing `auto` install
   `location`, preferring `projectPath === process.cwd()`, then
   `scope === "global"`, optionally filtered by `--agent`).

3. Bodies that use an external helper for convenience also state the minimal
   built-in fallback when neither resolution nor the helper file exists, and
   report that fallback ran rather than invoking a nonexistent path.

## Consequences

Slash invocations and subagent dispatches can find the exact helper and
template bytes anywhere a sibling-bearing `auto` install exists, including
local-only installs. Keeping an extra manual-only `auto` install beside a
`slash` prompt costs one more directory on disk and a hidden `description`
(where `disable-model-invocation` is honored), never a system-prompt body
injection. Bodies that genuinely cannot function without a helper (none
today) must also be listed in `requires` rather than relying on prose alone.
