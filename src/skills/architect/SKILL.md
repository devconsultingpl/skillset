---
name: architect
version: "0.1.0"
description: Plan non-trivial multi-file changes, ambiguous designs and architectural decisions. Choose a light or full plan, check readiness and wait for explicit go. Skip trivial edits and localized single-file fixes.
slug: sk-architect
---
# architect

Plan non-trivial work, including ambiguous scope and “should we do X?” questions. Skip trivial edits (rename, typo, localized single-file fix): say nothing and let building proceed.

## Orient first
- Read code and docs before proposing. Follow the standing rules' *Project conventions first* lookup before the first edit, especially in a repository new to this session.
- Verify pasted third-party claims (ticket, colleague's message) first. Use the project's triage or claim-verification skill when present. Plan only after verification.
- Frame the actual problem in one or two sentences. Name constraints and unknowns. Fill gaps by reading and asking, not guessing.
- Web research is opt-in — only when prior art genuinely decides the call (library, protocol, algorithm), ≤3 searches unless asked for more.

## Choose the smallest sufficient plan

**Light plan** — medium multi-file work with a clear approach. Use Goal / Acceptance criteria (≤5 binary lines) / Budget (files expected to change, no line forecast) / Steps / Open questions / Review log. State the recommendation; skip the options essay. If the choice involves real tradeoffs, use the full tier.

**Full plan** — architectural impact, real tradeoffs, multiple phases or cross-repo work. Use Goal / Acceptance criteria (≤10 binary lines) / Budget / Decisions / Approach / Steps / Open questions / Review log. Capture risks and the chosen direction. In Decisions compare real options: name at least one road not taken and why. For ambiguous work give 2–3 short alternatives with complexity, risk and surface tradeoffs. Recommend the simplest design that meets the goal.

- **Acceptance criteria** are binary must / must-not lines answerable from the diff and named checks. They are the spec `code-review` reviews against. Map every item in an external list (ticket, QA report) to a criterion and step. The cap applies to grouped criteria, not coverage.
- **Budget** lists every expected file, including tests, config, docs and `.gitignore`. Full plans also name new dependencies (default: none) and give a rough implementation-logic size estimate as a signal, not a limit. Use repository-standard docstrings for non-obvious constraints. Mechanical sweeps (rename, version move) take scope from grep over the tree. Report work outside listed files before or at review, except edits forced by compilation or tests.

## Write the plan, then hand off
- **A binding plan already exists** — a slice briefing or any brief scoped to an existing plan satisfies plan-writing. Refine that plan in place (Review log / amendments); keep the readiness loop, amendment discipline and `go` gate. Don't open another numbered plan.
- Otherwise write `docs/plans/NNNN-<slug>.md` (highest number including `completed/` + 1, zero-padded; respect project location overrides). Related work folds into one plan. Split at commits for independent reverts; state the split in Decisions on full plans.
- **Live verification uses invariants, not counts.** “No stale row remains”, “the same assertion passes on a re-run” — not “55 rows deleted”, which a correct codebase fails by run time. Mark risky claims **measured** (command and result) or **hypothesis** (how to check). Measure environment claims before writing the plan. Resolve prerequisites — toggles, credentials, allow-lists, inactive tools — before prescribing a check. A step that cannot run here is not verification.
- **Test the failure mechanism.** A criterion for a split or move needs a check that fails while the failure survives. A clean compile, green suite or identical render can all hold while an artifact is broken. When widening a guard, specify what changes for cases it already covered.
- **Developer actions** — collect every deploy, tunnel, credential setup, approval and decision outside the code once in a single block. Don't surface them one turn at a time.
- **Repairs and migrations** require permission before acting. Repeated steps probe state and no-op when healthy; never use the costly or risky operation to discover whether it is needed.
- **Surfaced, not adopted.** Put opportunities larger than the diff in the developer block as `path:line — what, why now, rough size`. The developer accepts or drops them as research options. Do not expand scope or write an empty block.
- **A plan's own tripwire stops the run.** Honour a written stop condition at the next step boundary. Finish the step, report the measured result and ask. For “if the yield is double-digit, stop rather than absorb it”, reporting the number after absorbing the work is too late.
- **Both tiers** open Steps with `load builder`. After `go`, work from that body. The final numbered step runs the review gate: per-task `task-reviewer` verdicts in `.flow/artifacts/verdicts/`, document pass, lens panel (`code-review`, `appsec-review`, `declutter`, `convention`) and plan alignment. Write exactly one terminal artifact at the worktree root: `READY-FOR-REVIEW.md` or `BLOCKED.md`.
- When asked for the plan now, write it with recommended defaults and an Open questions section rather than delaying the draft for answers.
- Anchor a Review log or amendment append at the end of the previous block or a stable marker, never on an entry's first line. Preserve existing entries and their bodies.
- Flag decisions that outlive the plan inline — “→ worth an ADR: X”. Draft the ADR (context, decision, consequences) as an appendix to Decisions. The builder files it as `docs/decisions/NNNN-*.md` or in the project's decisions location during implementation. Don't edit architecture/conventions docs while planning.
- After implementation and clean review, ask for developer sign-off. Only on sign-off move the plan to `docs/plans/completed/` with plain `mv`, not `git mv` (plans may be untracked). Keep the dev log; never delete the plan.

## Readiness loop

Run inline; standalone `/sk-confidence` refines this same document.

1. Read code, docs and commits first. Resolve cheap unknowns yourself. Ask only when a wrong assumption would change the design or an action is irreversible. Recommend defaults and batch related questions in one turn.
2. Ready means constraints and acceptance criteria are written down, edge cases have stated recipes, load-bearing assumptions are checked against code and a fallback is known if the approach fails. Label unverified external claims as hypotheses with a way to test each. If an adjudication tool is available, call it once before settling the approach and fold its review into the draft.
3. **Run a falsifying check for every current-state claim now.** Paste the command and result into the plan. A guard's existence is not evidence that it runs on the relevant path. Exercise runtime order or reentrancy with the actual lock, hook or background thread. For a supervised process, use its entry point in a fresh OS process, not a session that already loaded the workspace.

When ready, write or update the plan, print a 2–4 sentence summary and the plan path, then stop.

## Hard rule

No implementation without explicit `go`. Confirm misspelt or truncated approval (`gi`) in one line rather than assuming it. “If the plan is ready, start” counts as explicit `go` once the readiness conditions hold.

Approval covers the whole plan through review. No phase-boundary reapproval. Deploys, migrations and destructive actions stay user-gated. Surprising code, contradictory requirements or a broken assumption → pause the affected step, report and update the plan. Ask only if the fix changes scope or tradeoffs.
