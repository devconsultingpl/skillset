---
name: convention
version: "0.1.0"
description: Read project guidance or scaffold missing docs. When asked for a review verdict, check the diff against written project conventions, goals and decisions.
slug: sk-convention
targets:
  pi:
    disable-model-invocation: true
    contract:
      produces:
        kind: produces
        meta:
          artifactKind: review
        data:
          type: object
          required: [blockers_count]
          properties:
            status:
              enum: [in-progress, in-review, ready]
            blockers_count:
              minimum: 0
---
# convention

## Reviewing a diff (lens mode)

Use this mode when dispatched as a review lens (including `supervise` step 4)
or given a diff or scope and asked for a review verdict or blockers.

1. Read `docs/conventions.md`, `docs/goals.md` and relevant `docs/decisions/*.md`
   first. Report missing sources as coverage gaps; never scaffold in this mode.
2. Check changed lines only. Flag violations of a written project rule, goal
   or contract, not preferences or unwritten best practices.
3. For each violation give `file:line`, quote the literal changed line and cite
   the convention or contract by path, line number and exact wording.
4. Count each distinct violation once toward `blockers_count`. Set `status: ready`
   iff `blockers_count === 0`, otherwise `in-review`. Report both even on a clean diff.

Never edit reviewed files or project docs. Return findings in conversation unless
workflow-driven: write only the requested review to
`.flow/artifacts/reviews/convention__<timestamp>.md` as directed by the caller.

## Project docs and scaffolding

For ordinary `/sk-convention` requests, read project docs without producing a
review. Never edit files except through the scaffolding command below.

### Project guidance

- `docs/goals.md` — what we're building and why.
- `docs/conventions.md` — code style, naming, testing, commits.
- `.flow/guidance/**/architecture.md` — flow-generated guidance shadow tree (pi-extensions flow), when the project uses it.

Root `AGENTS.md` / `CLAUDE.md` are already injected by the harness — don't reload them.

### On demand, when relevant

- `docs/architecture.md` — high-level components and data flow.
- `docs/glossary.md` — domain terms.
- `docs/plans/NNNN-*.md` — designs for in-flight work.
- `docs/decisions/NNNN-*.md` — recorded decisions (ADRs).

### Ensure conventions exist

If conventions are missing or you're asked to make sure they're in place, run
`skillset init convention` (idempotent — creates only what's missing, never
overwrites):

```sh
skillset init convention            # default: monorepo = every app + root
skillset init convention --no-apps  # monorepo: root only, no per-app docs
skillset init convention --yes      # never prompt — agent/CI-safe
```

It never creates or edits `.flow/`, `AGENTS.md`, or `CLAUDE.md`. Never invent
conventions — run the command or read what's already there.

### Numbering

Files under `docs/plans/` and `docs/decisions/` are zero-padded `NNNN-slug.md`. Next number = highest existing + 1.

### When in doubt

Read the relevant file rather than guessing. If a doc is missing or stale, flag it before acting — don't silently work around it.
