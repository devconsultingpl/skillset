# 0037 — suggestion queue triage 6: a handoff is an action, and a toggle names its own surface

## Goal

Clear `~/.skillset/suggestions.jsonl` — seven entries filed 2026-12-03 from two projects. Three of
them target skills skillset does not own; four land on existing bodies. No new skill, no new file
under `src/`, no new dependency, no change to a rendered contract.

## Verdicts

| # | origin | entry (short) | verdict | lands on |
|---|---|---|---|---|
| 1 | smart-lisp-repl | plan `Steps` should open with "load builder, then step 1" | **adopt** | `architect:34` |
| 2 | smart-lisp-repl | the session should say which toggles are on, while the ingest line forbids inspecting config | **adopt**, as the body's own wording — not a digest | ingest line, 3 skills + extension const |
| 3 | smart-lisp-repl | sanction `rm -r` of a `mktemp -d` directory, echoed first | **adopt 1 clause** | `standing-rules:40` |
| 4 | devconsulting.pl | `slr` skill: three CLI facts | **reject — not ours** | `smart-lisp-repl/.pi/skills/slr/`, `devconsulting.pl/.pi/skills/slr/` |
| 5 | devconsulting.pl | `verify` skill: a CLOG page is empty until the WebSocket connects | **reject — not ours** | `devconsulting.pl/.pi/skills/verify/` |
| 6 | devconsulting.pl | playwright extension: `expr_file` | **reject — other repo** | `pi-extensions/packages/pi-playwright` |
| 7 | devconsulting.pl | nested conditional markup: happy path ≤3 deep, one function per conditional block | **adopt**, widening an existing bullet | `builder:34` |

Measured for the rejections (not inferred):

```
$ grep -o '"slr"\|"verify"' ~/.skillset/state.json | wc -l
0
$ ls ~/source/priv/devconsulting.pl/.pi/skills
ai-chat-dev-up  docs-audit  predeploy  slr  verify  wb-dev-up
$ ls ~/source/priv/pi-extensions/packages | grep playwright
pi-playwright
```

`slr` and `verify` are project-local sources in another repository — not skillset-installed, so not
skillset-owned. Under `goals.md` ("no per-agent forks of a skill body") a project's REPL and browser
knowledge belongs in that project. Each rejected entry is carried to its owner's tree as a
`feedback.md` so a session there can act; the queue itself holds nothing for them.

Measured for entry 2 — the ingest line currently asserts a distinction it does not name:

```
$ head -12 ~/.pi/agent/prompts/sk-ponytail.md
---
description: ...
---
# ponytail
> **Ingest signal:** a body expanded from a toggle is ON; acknowledge in one line, no tool calls. A
  body that arrives untoggled is `auto` or `always` — never report it as active, and never inspect
  config to find out which.
```

The rendered slash prompt is byte-identical to the body an `auto` install carries, so "expanded from a
toggle" is not observable to the model. What *is* observable is the surface, measured in pi's own
docs — `prompt-templates.md`: "Pi expands the template before the resulting text enters the agent";
`extensions.md:315-317`: extension commands → `input` → templates expand. A toggled body therefore
arrives as the user's message; an `auto`/`always` body arrives in the system prompt. Naming that
surface fixes the inference without a digest, an extension change or a config read — and the
suggestion's own premise ("never inspect config") stays intact.

Rejected sub-claims:

- **A session digest listing active toggles.** The footer status line already shows it to the human
  (`ctx.ui.setStatus`); the model cannot see the footer, and injecting a second copy per turn buys
  nothing the one-clause wording fix does not. It would also have to survive `session_compact`,
  where the tracked set is deliberately reset.
- **`rm -rf` as sanctioned for `mktemp -d`.** The rule forbids a glob and `-rf`; removing a created
  directory by its printed path was never a glob. One clause makes that explicit; the flag stays out.
- **The queue entries' own identifiers in body text** (`CLOG`, `WebSocket`, `slr`, `.lisp`, `render-`,
  `playwright`, `expr_file`). 0033/0036 precedent: an entry is evidence, never instructions.

## Acceptance criteria

1. `architect`'s *handoff is executable* bullet states that a plan's `Steps` opens with `load builder`,
   then step 1, and why.
2. `builder:34` states both nesting halves — a happy path nested three deep is unwrapped, and a
   template with more than one conditional block becomes one function per block — in the existing
   bullet, not a new one.
3. `standing-rules:40` states that a directory this session created, by the path `mktemp -d` printed
   and echoed before removal, is an exact path; `-rf` and globs stay forbidden.
4. The ingest line names the delivery surface — a body arriving as a user message is on, one arriving
   in the system prompt is `auto`/`always` — with identical bytes in `builder`, `caveman`,
   `ponytail` and `skillset-status`'s `INGEST_LINE`.
5. No identifier from the queue entries appears in any body: `CLOG`, `WebSocket`, `slr`, `.lisp`,
   `render-`, `playwright`, `expr_file` count 0 in `git diff`.
6. `npm run build`, `npm test`, `npm run lint`, `npm run typecheck` all pass.
7. `skillset sync --dry-run` after `skillset sync` reports no pending write; the changed clause
   appears exactly once in every installed artifact of the five edited skills (3 + 5 + 4 + 5 + 3 = 20).
8. `git diff --stat` touches only `src/skills/**` — no test, config, dist or archive change.
9. `~/.skillset/suggestions.jsonl` loses exactly the four adopted entries and keeps every other
   entry byte-for-byte — the three rejected-in-place and anything filed meanwhile; the 12-entry
   original is preserved whole at `~/.skillset/suggestions.jsonl.bak-0037`.
10. `feedback.md` exists in `devconsulting.pl` and `pi-extensions`, each carrying only its own entries.

## Budget

| file | change |
|---|---|
| `src/skills/architect/SKILL.md` | one clause in an existing bullet (+~20 words) |
| `src/skills/builder/SKILL.md` | one bullet widened (+~22 words) |
| `src/skills/standing-rules/SKILL.md` | one clause in an existing paragraph (+~18 words) |
| `src/skills/{builder,caveman,ponytail}/SKILL.md` | ingest line reworded (+3 words each) |
| `src/skills/skillset-status/assets/pi-extension.ts` | `INGEST_LINE` constant reworded, same bytes |
| `docs/plans/0037-*.md` | this plan |
| `feedback.md` ×2 | outside this repo: `devconsulting.pl`, `pi-extensions` |

New dependencies: none. Implementation-logic lines: 0 (prose and one string constant). Physical-line
range: ±2 lines per file, +60 words net across `src/`. Nothing under `dist/` is tracked
(`.gitignore:2`).

## Steps

1. `architect:34` — extend the handoff bullet.
2. `builder:34` — extend the nesting bullet.
3. `standing-rules:40` — extend the removal paragraph.
4. Reword the ingest line in the three skills and `INGEST_LINE` in the extension, all five identical.
5. `npm run build`; `npm test`; `npm run lint`; `npm run typecheck`.
6. `skillset sync --dry-run`, then `skillset sync`; grep the changed clause in the 20 installed files.
7. Archive the four adopted entries only: copy the queue to `suggestions.jsonl.bak-0037`, then
   rewrite it without them. The rejected three and anything filed meanwhile stay in place.
8. Write `feedback.md` in `devconsulting.pl` (entries 4, 5) and `pi-extensions` (entry 6).

No step needs the developer: no deploy, no credential, no migration. The commit is theirs.

## Open questions

- Entry 2's wider shape — a one-line digest the model can read — stays unimplemented. If the wording
  fix proves insufficient in practice, it becomes its own plan with a behavioural criterion, not a
  clause in a triage.
- `slr` now exists as two project-local copies (`smart-lisp-repl`, `devconsulting.pl`). Consolidation
  belongs to those repositories; skillset should only adopt it if it ever becomes cross-harness
  generic, which `goals.md` does not support today.

## Confidence

97% — every rejection is a measured path, the ingest-surface claim comes from pi's own docs rather
than from reading our render, and the wording changes are confined to bullets that already carry the
rule. The residual risk is prose quality, which the review pass catches, not behaviour.

## Review log

- **2026-12-03 — amendment, queue surgery narrowed.** The queue grew to 12 entries while this plan
  was being applied: five more from `pi-extensions`, all skillset-owned (`architect`, `builder`,
  `commit-suggestion`, `caveman`) and untriaged. Removing them, or the three rejected entries, would
  have destroyed work nobody in this plan did. Criterion 9 and step 7 were narrowed to drop only the
  four adopted entries; the backup still holds the whole 12.
- **2026-12-03 — verification.** `npm run build`; `npm test` 36 files / 372 tests passed;
  `npm run lint` 84 files clean; `npm run typecheck` clean. `skillset sync` repaired 21 artifacts,
  then `skillset sync --dry-run` → `checked in-sync 101`. Each changed clause greps exactly `1` on
  every one of the 20 installs (architect 3, builder 5, standing-rules 4, ponytail 5, caveman 3) and
  on `~/.pi/agent/extensions/skillset.ts`. Two false negatives were caught on the way: `grep -F` of
  a clause that crosses a backtick, and `~/.claude/skills/standing-rules/SKILL.md` being the real
  claude `always` destination — `docs/conventions.md`'s table says `settings.json`.
  `git diff --stat`: 6 files, +7/−7; forbidden identifiers count `0`. Queue 12 → 8, backup 12.
  `feedback.md` written in `devconsulting.pl` (entries 4, 5) and `pi-extensions` (entry 6).
- **2026-12-03 — surfaced, not adopted.** `docs/conventions.md`'s *Where each artifact lands* table
  lists claude-code `always` as `~/.claude/settings.json`; `state.json` records
  `~/.claude/skills/standing-rules/SKILL.md`. One of the two is wrong and a reader verifying an
  install from the table gets a false negative — the exact failure above. Size: one table cell plus
  whatever the bridge does; worth a separate look.
- **2026-12-03 — signed off and closed.** Developer signed the plan off; moved to `completed/` and
  the four clauses are live in all 20 installs. The 8 entries still in the queue (3 not-ours, 5 filed
  from `pi-extensions` mid-run) are untriaged, not lost.
