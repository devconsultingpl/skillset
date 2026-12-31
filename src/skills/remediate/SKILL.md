---
name: remediate
version: "0.1.0"
description: Fix review findings against the spec. Address bugs, not preferences, without new layers or dependencies. Stop after two rounds.
slug: sk-remediate
---
# remediate

The session that *fixes* what a review found. Run `/sk-remediate` with a review report pasted in, or after `/sk-code-review` in the same session. A fresh session has no idea why the code looks the way it does, so left unconstrained it fixes defensively — a new layer, a new file, a guard for an impossible state. That is where bloat comes from. This body is the constraint.

## Act on
Bugs and spec violations only. Read the governing plan in `docs/plans/` first — its **Acceptance criteria** are what "fixed" means, its **Review log** is the round count.

**Preferences are not work.** List them back as ignored, in one line, and move on. Acting on one requires the user asking for it by name.

**Track findings individually.** Multiple bugs → each gets its own acceptance criterion (a failing test when expressible) and is verified per-finding; a finding that can't be verified is reported as unverified, never silently dropped. No governing plan → the pasted report is the checklist: findings tracked by `file:line` until fixed or explicitly deferred.

## Budget — hard
- No new dependencies, layers, abstractions or speculative files.
- Keep net code size roughly flat, excluding regression tests, boundary validation and error handling that prevents data loss. Prefer existing tests; a new regression test file beside them is always allowed.
- Fix the root cause: one guard where the callers converge, not a patch per call site.
- Match the surrounding code. No unrequested refactors, renames or restructuring.
- Delete code this change orphans. Report pre-existing dead code; delete it only on dead-code removal tasks. Unprovable means not dead.

A fix that won't fit the budget is **information, not an obstacle**. If it requires a new layer, abstraction or dependency, stop, identify the finding, explain why and point at `/sk-architect`.

Never trade away: input validation at trust boundaries, error handling that prevents data loss, security, accessibility.

## Prefer a test to a fix note
Where a finding is expressible as a failing test, write the test first, then make it pass. Tests, types, and lint are facts that hold across sessions; a review finding is an opinion that has to be re-litigated every round.

## Close the round
1. Run tests, type-check, lint. Not done until green.
2. Append one line to the plan's **Review log**: `Round N — fixed <bugs/spec violations>, deferred <count> preferences, <verdict>`.
3. **Two rounds is the cap.** After round 2, stop and report what remains rather than opening round 3 — what round 3 finds costs more in code volume than it returns. Continuing past the cap needs the user to say so.
