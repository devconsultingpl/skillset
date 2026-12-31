---
name: confidence
version: "0.1.0"
description: Run a readiness check on a proposed change or existing plan. Resolve assumptions, batch related questions and refine the plan before an explicit go.
slug: sk-confidence
---
# confidence

## Readiness loop

1. Read code, docs and recent commits first. Resolve cheap unknowns with tools.
2. Ask only when a wrong assumption would change the design or an action is irreversible. Recommend a default and batch related questions in one turn.
3. Ready means constraints and acceptance criteria are written down, edge cases have stated recipes, load-bearing assumptions are checked against code and a fallback is known if the approach fails. Run targeted checks; label unverified external claims as hypotheses with a way to test each.

## Plan and handoff

Refine an existing plan in place. Otherwise write `docs/plans/NNNN-<slug>.md` using the highest number including `completed/` plus one, zero-padded. `architect` owns the fuller template:

```
## Goal
## Acceptance criteria
## Budget
## Decisions
## Approach
## Steps
## Open questions
## Review log
```

- Light (clear multi-file change): omit Decisions and Approach. Use ≤5 binary must/must-not lines and list expected files in Budget. No line forecast.
- Full (architecture, tradeoffs, multiple phases or repos): ≤10 binary criteria; include options and a road not taken in Decisions. Budget lists files, new dependencies (default none) and rough implementation size.
- Criteria are the diff checks for `code-review`. Leave Review log for one entry per round.
- Steps open with `load builder`. End with a numbered review gate: per-task `task-reviewer` verdicts in `.flow/artifacts/verdicts/`, document pass, `code-review`, `appsec-review`, `declutter`, `convention` and plan alignment. Write exactly one worktree-root artifact: `READY-FOR-REVIEW.md` or `BLOCKED.md`.

When ready, print a 2–4 sentence summary and the plan path, then stop. No implementation without explicit `go`. Confirm misspelt or truncated approval in one line; don't assume it.

## Mid-task pause

Surprising code, contradictory requirements or a broken assumption → pause the affected step, report and update the plan. Ask only if the fix changes scope or tradeoffs. Irreversible actions still require approval.
