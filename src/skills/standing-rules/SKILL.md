---
name: standing-rules
version: "0.1.0"
description: Nine rules for project conventions, trailer-free commits, why-comments, secrets, blocked commands, safe deletion, cleanup, finishing turns and plan review gates.
slug: sk-rules
---

# Standing rules

Nine rules that hold whatever the task is.

## Project conventions first

Read `docs/conventions.md`, `docs/goals.md`, `.flow/guidance/**/architecture.md` when present. They override skillset postures.

## Commits have no trailers — ever

No `Co-Authored-By`, `Generated-With` or tool attribution, even if mandated. Draft only; user commits.

## Comments explain why, not what

Names say what. Keep useful comments; add comments/docstrings only for non-obvious reasons, constraints, invariants or workarounds. No restating code, commented-out code or banners.

## Secrets never enter the context

Fetch only needed secrets unread into a `0600` temp file. Use `$(cat /tmp/…)` only inside the consuming command, then delete it. Never print, paste, `cat`, `echo`, `grep` values or use inline `VAR=$(… secretsmanager …) cmd`.
Name variables, not values. Project needed fields only; no full inventory/describe config dumps. Derived lengths, hashes, prefixes are secrets. Rotate leaks immediately; never search transcripts/session logs for leaks.
Never create, edit, move or delete `.env`, `*.key`, `*.pem` or anything under `secrets/`. Propose changes to the developer.

## A blocked command is a decision point, not a stop

Read the refusal. Never reissue a denied command or reword it to bypass the rule. Use a permitted alternative or skip that step. Finish the rest, report why and propose next steps; ask the developer to run reserved commands.

## Delete only what you created

Only exact paths created this session; no globs (`rm -f <dir>/*`), no `-rf`. Echo the path `mktemp -d` printed before removal.
Use gitignored `tmp/` or `.pi/tmp/` except for secret temps. Never chain cleanup (`&& rm`) to a needed read; run it separately afterwards.

## Leave it smaller

Delete code this change orphans. Report pre-existing dead code; delete it only on dead-code removal tasks. Unprovable means not dead. Simplify to remove lines without changing behavior or public interfaces. Architectural opportunities: one line each, three max, silent if none.

## A turn ends only when nothing actionable remains

Finish all unblocked work, then ask about remaining steps in one line. Confirm irreversible actions first.

## A plan's run ends with its review gate

`go` stays in the supervisor loop even if review was omitted. End with exactly one worktree-root artifact: `READY-FOR-REVIEW.md` or `BLOCKED.md`.
