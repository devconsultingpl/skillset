# goals

## What

A CLI that installs **skills** — reusable agent instructions — across Claude Code, pi, opencode, GitHub Copilot and CLoser from a single canonical `SKILL.md` per skill. Skillset projects that one source into each agent's native format and file location, in any of four invocation modes (`slash`, `auto`, `always`, `context`) at `local` or `global` scope.

## For whom

Developers who use more than one AI coding agent and want one source of truth for their prompts/skills instead of hand-maintaining a copy per agent.

## Done means

- One `SKILL.md` installs correctly into all five agents, in every supported mode at each scope that mode supports on that harness (closer: `always` global-only, `context` local-only).
- `install` / `uninstall` / `update` / `set-mode` / `list` / `init` / `emit` — plus the active-skill verbs `track` / `status` / `scan-prompt` — all work and are covered by unit + end-to-end tests.
- The `skillset-status` feature reports which slash skills are toggled on, per agent's best native surface (ADRs 0002 / 0003).
- Edits into shared files are marker-wrapped, so `uninstall`/`update` never disturb surrounding user content.
- `update` re-syncs from the bundle without clobbering files the user hand-edited.
- Cross-platform: Node ≥ 20 on macOS, Linux, Windows.

## Non-goals

- Not published to npm — distribution is local-clone / `npm link` only, for now.
- No per-agent forks of a skill body except for the narrow harness tool-API case in `conventions.md`. Project per-agent overrides from frontmatter.
- No remote skill registry or marketplace.
- Not a general prompt manager — scoped to these five agents' skill mechanisms.
