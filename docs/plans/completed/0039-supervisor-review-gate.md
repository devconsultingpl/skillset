# 0039 — the review gate survives the plan → build handoff

## Goal

A plan built from its own `Steps` cannot end at "built, awaiting review". Two supervised runs
(0003, 0004) finished with no per-task verdicts, no document pass, no lens panel and no
`READY-FOR-REVIEW.md` / `BLOCKED.md` — the supervisor body mandates the loop, but the session
was following the plan's `Steps` under `builder` by then, and neither carried it. The gate
moves into the three artifacts that cross the `go` boundary (the plan's `Steps`, the `builder`
body, a new standing rule in the always channel) and the `supervise` body states that `go` does
not exit its loop.

## Acceptance criteria

1. `src/skills/standing-rules/SKILL.md` carries a ninth rule headed
   `## A plan's run ends with its review gate`, and both its `description:` and its body say
   *Nine*.
2. `src/skills/supervise/SKILL.md` carries a section `## The loop survives \`go\`` stating that
   `go` does not switch the session to plain `builder` and that a run without its terminal
   artifact is a failed run.
3. `npx vitest run test/supervise-contract.test.ts` passes unchanged — the supervise body stays
   ≤ 1050 words, no budget raise, no test edit.
4. `src/skills/builder/SKILL.md` opens *Before changing* with a bullet saying builder never
   declares a plan done and a run without its terminal artifact is a failed run.
5. `src/skills/architect/SKILL.md` carries a bullet saying the plan's `Steps` end with the review
   gate, naming both terminal artifacts.
6. `git diff --name-only` lists exactly those four files — no README, no test, no config edit.
7. `npm test` green and `npm run lint` clean.
8. `skillset sync` reports every target in-sync, and a substring taken from `dist/` is present in
   `~/.pi/agent/APPEND_SYSTEM.md` under `grep -q`.

## Budget

| File | Change |
|---|---|
| `src/skills/standing-rules/SKILL.md` | +5 lines (section + blank), 2 lines reworded (*Eight* → *Nine*) |
| `src/skills/supervise/SKILL.md` | intro sentence rewritten; new 4-line section; ≤ 1050 words net |
| `src/skills/builder/SKILL.md` | +1 line |
| `src/skills/architect/SKILL.md` | +1 line |

New dependencies: none. Implementation-logic lines: 0 (markdown only). Expected physical-line
range: **+10 to +16 lines** across the four files. No README edit — its standing-rules bullet
names four of eight rules illustratively, not exhaustively (`README.md:63 → skipped: add when the
bullet claims to be exhaustive`).

## Decisions

- **The gate goes in `architect` + `builder` + `supervise` + `standing-rules`, not in one place.**
  Rejected: `standing-rules` alone (no always-channel cost, but the always rule cannot carry the
  method without bloating every session); rejected: `supervise` alone (that is the status quo
  that failed); rejected: three files without the standing rule (the failure mode *is* "the
  session stopped re-reading the supervisor body", so the one text that loads regardless of which
  body is active has to carry the tripwire).
- **The always rule is compressed to the tripwire** (~59 words, not 87): the method already lives
  in `supervise`, and the always channel is paid every request on every harness. It names the
  terminal artifact, `go`, and the "Steps didn't mention review" excuse — nothing else.
- **The supervise budget (1050) holds; the words come out of restatement.** Current body is
  **1049** words (measured) and the addition is ~53, so two redundant sentences go: the intro's
  step enumeration (restated verbatim by `## The loop`'s five numbered steps, −20 words) and the
  `--finalize` gloss "a handed conclusion is not a fold, and an artifact its author could not
  compute is a claim nobody checked" (an explanation, and the rule it explains — *A directory,
  never a verdict* — stays, −20 words). Measured result: **1045 words**. Raising the cap instead
  is the road not taken: the cap is the only thing keeping this body from growing every plan.
- **No ADR.** The change is text in four existing bodies; no interface, ownership boundary or
  install-shape decision moves.
- **The harness half is already built.** `deliver` (`pi-extensions/packages/flow/extensions/flow-core/built-in-workflows.ts:1563`,
  pi-extensions plan 0030, complete) already floors the task files, runs the four lenses, folds,
  and verifies the terminal artifact. Nothing to do there from this plan.
- Surfaced, not adopted: `packages/flow/skills/*/SKILL.md` — `/sk-supervise <plan>` (the skillset
  body, the front door both failing sessions used) bypasses `/wf deliver`, which is the only path
  on which the mechanical gate runs. Why now: the enforcement exists and is unreachable by the
  command the developer types. Rough size: one line in the flow package's index or a pi-specific
  pointer in a `targets.pi` field.

## Approach

Four source edits, then the standard propagation path (`npm run build` → `npm test` →
`skillset sync`), verified against the installed files with exact substrings from `dist/`, per
`docs/conventions.md` *Propagating skill edits*.

Exact text to land (word counts measured against the current bodies):

`standing-rules`, appended after *A turn ends only when nothing actionable remains*:

```markdown
## A plan's run ends with its review gate

`go` on a plan does not exit the supervisor loop, and "the plan's Steps didn't mention review" is
not a reason. A run ends with exactly one terminal artifact at the worktree root —
`READY-FOR-REVIEW.md` or `BLOCKED.md`; a run reported as "built, awaiting review" without it is a
failed run.
```

`supervise`, intro replaced and section added under it:

```markdown
Supervise a plan to a reviewable end. Method here; enforcement of what it leaves behind is the
harness's.

## The loop survives `go`

`go` on a plan starts the build inside this loop, never a switch to plain `builder`; a run
reported "built, awaiting review" without its terminal artifact is a failed run.
```

`builder`, first bullet of *Before changing*: **A plan's `Steps`** (a build under `supervise`) —
build and verify per step, then stop at the review gate; builder never declares a plan done. A
run reported without its terminal artifact (`READY-FOR-REVIEW.md` / `BLOCKED.md`) is a failed run.

`architect`, after *The handoff is executable*: **The plan's `Steps` end with the review gate** — a
numbered final step runs the per-task `task-reviewer` verdicts (`.flow/artifacts/verdicts/`), the
document pass, the lens panel (`code-review`, `appsec-review`, `declutter`, `convention` + plan
alignment) and writes exactly one terminal artifact at the worktree root — `READY-FOR-REVIEW.md` or
`BLOCKED.md`. A gate that lives only in the supervisor body does not survive the `go`.

## Steps

`load builder`

1. Edit `src/skills/standing-rules/SKILL.md`: ninth rule, `Eight` → `Nine` in description and body.
2. Edit `src/skills/supervise/SKILL.md`: rewrite the intro, add `## The loop survives \`go\``, apply
   the two trims from Decisions. Run `npx vitest run test/supervise-contract.test.ts` before
   moving on — the word budget is the only assertion at risk here.
3. Edit `src/skills/builder/SKILL.md` and `src/skills/architect/SKILL.md` with the bullets above.
4. `npm run build && npm test && npm run lint` — suite green, lint clean, `git diff --name-only`
   names exactly the four files.
5. `skillset sync --dry-run`, then `skillset sync`. Take a substring of the new rule out of
   `grep -o` on `dist/` and assert it with `grep -q` in `~/.pi/agent/APPEND_SYSTEM.md`, in
   `~/.pi/agent/skills/supervise/SKILL.md`, `builder/SKILL.md` and `architect/SKILL.md`. Re-run
   `skillset sync --dry-run` and confirm nothing is reported drifted or missing.
6. Report: four files, the word count, the sync report. Stop.

### Needs the developer

- The commit: draft the message, the developer runs it (standing rule — no trailers).
- Sign-off, then the plan moves to `docs/plans/completed/`.

## Verification

| Claim | Kind | Command |
|---|---|---|
| The patch as received breaks the suite | measured | body is 1049 words; `test/supervise-contract.test.ts:215` caps at 1050 (`node -e` word count) |
| The trimmed body fits | measured | 1049 − 20 − 20 + 53 = **1045** |
| No other test pins these bodies | measured | `grep -rn "toContain\|toMatch" test/supervise-contract.test.ts test/supervise-provenance.test.ts` — only the dispatch-prompt slots, fixtures and rendered artifacts |
| `standing-rules` stays under the always-size warn threshold | measured | 52 → 57 lines vs `ALWAYS_WARN_LINES_DEFAULT = 80` (`src/core/body-size.ts:3`) |
| The rule reaches the always channel on pi | measured now, asserted in step 5 | `standing-rules` is declared `always` for pi/claude-code/opencode/copilot (`skillset.config.json:467`) |
| The harness gate exists | measured | `deliver` at `packages/flow/extensions/flow-core/built-in-workflows.ts:1563`, `report: verifyTerminal` |

## Open questions

None blocking. The pi-extensions front door (`/sk-supervise` vs `/wf deliver`) is recorded under
*Surfaced, not adopted* and stays out of this diff.

## Confidence

98% — the four edits, the one at-risk assertion and the exact word arithmetic are measured
against source.

## Review log
