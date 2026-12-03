# 0036 — suggestion queue triage 5: write a file in load order, and an anchor is not a superset

## Goal

Clear `~/.skillset/suggestions.jsonl` — one entry, filed 2026-12-03 13:44 from
`devconsulting.pl` (that project's session, not one of its plans):

> builder: write a file's definitions before its registrations — a file that references a
> not-yet-written handler cannot be written in one pass and costs a rewrite (`routes-admin.lisp` grew
> two competing registration blocks before compiling; `nav-items.lisp` shipped an `(append … nil)`
> stub). Appending next to an existing form: anchor the file's last line, never re-include a block you
> are keeping — that duplicates it.

Two clauses on one existing body. No new skill, no new file, no new dependency, no code.

## Verdicts

| # | origin | verdict | lands on |
|---|---|---|---|
| 1 | devconsulting.pl | **adopt**, reframed to load-time resolution | `builder`, *While building* — new bullet after line 30 |
| 2 | devconsulting.pl | **adopt**, as a widening of the existing anchor bullet | `builder:29` |
| 2b | devconsulting.pl | **reject** — "anchor the file's last line" | covered by `builder:32` |

Rejected sub-claims, with their reason:

- **"anchor the file's last line" as the rule.** `builder:32` already mandates a heredoc append, never a
  restated anchor; a tail anchor is one instance of that, not the law. It is also false as written for a
  file whose last line is a closing form.
- **The Lisp identifiers as body text** (`routes-admin.lisp`, `nav-items.lisp`, `(append … nil)`).
  0033's precedent and ceiling: evidence for the entry, never instructions — `builder:25`'s
  `Lisp xref/macroexpand` parenthetical is the only language name the body carries.
- **A new section, bullet for 2b, or `/sk-verify`-style skill.** 0026's bar: one refactor does not earn
  a skill; and two bullet lines about anchors is one bullet line said twice.

Predecessor note: commits `39655f5` and `8bdf877` say "queue triaged (0034)" / "(0035)" and
`~/.skillset/suggestions.jsonl.bak-0034|0035` exist, but neither plan file is in `docs/plans/`
(measured: `find . -path ./node_modules -prune -o -name "003[45]*" -print` → nothing). Those two
entries are already landed and are not reconstructed here; this plan takes **0036** so the gap cannot
become a future collision. That gap is a process defect, recorded in Open questions.

## Acceptance criteria

1. `builder`'s *While building* carries a new bullet stating write order — definitions before the
   registrations, tables or routes that name them.
2. That bullet is conditioned on **load-time** reference resolution, so a language resolving later is
   not misinstructed.
3. `builder:29` states both anchor-shape failures — never a fragment, never a superset restating a
   block you keep — and names both consequences (mid-line graft, duplicate).
4. No other bullet is removed or reworded; `builder` gains no section, no second file, no new skill.
5. No harness name, project path, file name or language identifier is added — `routes-admin`,
   `nav-items`, `append … nil` and `.lisp` appear nowhere in the diff.
6. Net added words ≤60 (body 1007 → ≤1067, `wc -w`).
7. `npm run build` regenerates `dist/skills/builder/SKILL.md` carrying both clauses verbatim;
   `npm test`, `npm run lint`, `npm run typecheck` pass.
8. `skillset sync` writes builder's **5** installs and returns `in-sync 101`; `grep -c` of each clause
   on all five installed artifacts → `1`.
9. `git diff --stat` touches only `src/skills/builder/SKILL.md` under `src/`.
10. `~/.skillset/suggestions.jsonl` holds **0** lines, its entry preserved verbatim at
    `~/.skillset/suggestions.jsonl.bak-0036`.

## Budget

| File | Change |
|---|---|
| `src/skills/builder/SKILL.md` | +1 bullet, +1 clause on line 29 — net **+1 physical line**, ≈+57 words |
| `dist/skills/builder/SKILL.md` | build output, `dist/` is gitignored — not part of the diff |
| `docs/plans/0036-suggestion-queue-triage-5.md` | this plan, untracked until the work lands |
| `~/.skillset/suggestions.jsonl` (+ `.bak-0036`) | outside the repo; one line copied out, then truncated |

New dependencies: **none**. Implementation-logic lines: **0** — guidance only. Expected physical delta:
**+1 line** in one file; a second `src/` file in the diff is a spec violation.

## Decisions

- **Two clauses, two mechanisms.** Order-of-writing prevents the rewrite; anchor shape prevents the
  duplicate. Folding them into one bullet would blur two distinct failures.
- **Load-time is the qualifier, not a hedge.** Stated unconditionally, the rule is wrong for C#/Java,
  where declaration order does not bind — and a body that is wrong half the time gets discounted
  wholesale. Road not taken: the filer's unconditional phrasing.
- **2b folds into line 29 rather than earning a bullet** — line 29 is about anchor *shape*, and
  "superset" is shape's other failure exactly as "fragment" is its first. Road not taken: a third
  anchor bullet.
- **Portable body, not a harness note.** *One provider per name*: the fact holds in every target, so it
  lives in `builder`, not in a `pi` fork or an extension comment.
- **The queue is cleared by copying then truncating one exact path**, after the verdicts are written —
  the table above is the surviving record of what it said.
- No ADR: a posture clause changes no architecture, no convention and no interface.

## Verification (measured, 2026-12-03)

| claim | command | result |
|---|---|---|
| baseline is clean before the change | `skillset sync --dry-run` | `checked in-sync 101`; zero `drifted` / `missing` / `undeclared` / `foreign`; exit 0 |
| `builder` has exactly 5 installs | `skillset sync --dry-run \| grep builder` | 5 (cc auto, cc slash, opencode auto, pi auto, pi slash) — `task-builder` is a different artifact |
| nothing in the tree pins the wording under change | `grep -rn "never a fragment" test/ src/ --include=*.ts` | no hits — no test or fixture to update |
| the anchor I will match is unique | `grep -c "never a fragment" src/skills/builder/SKILL.md` | `1` |
| the new clause is not already carried elsewhere | `grep -rn "load order" src/ test/ docs/` | only unrelated hits (`src/agents/artifact-coverage-reviewer.md` fixture, plan 0012) |
| `builder` body has no ordering rule today | `grep -n -i "one pass\|regist\|define\|order" src/skills/builder/SKILL.md` | no bullet about write order; line 30 covers only rewrite size |
| build output is not tracked | `cat .gitignore` | `dist/` present |

**Hypothesis, not verifiable here:** that the clause changes authoring order next session. The
measurement is the next multi-form file written in a project that appends registrations — it is either
written once, or the sentence was too quiet. The filer's premise (a rewrite was actually paid) is their
testimony; the rule stands on its own regardless.

## Steps

1. One `edit` call on `src/skills/builder/SKILL.md` covering lines 29–30 — the widened anchor bullet
   and the new load-order bullet, written definitions-first. Target text:

   ```
   - `oldText` is a whole line or block — never a fragment, and never a superset that restates a block you keep: a truncated anchor grafts the replacement into the middle of the existing line, and a re-included block duplicates it.
   - Write a file in load order — definitions before the registrations, tables or routes that name them: where the language resolves references at load time, a handler registered ahead of its definition costs a whole-file rewrite, not a second pass.
   ```

   Both are single physical lines: this body does not wrap its bullets (`builder:25` is 939 chars).
2. `npm run build`; `grep` both clauses in `dist/skills/builder/SKILL.md`.
3. `skillset sync --dry-run` → `skillset sync`; confirm 5 builder installs written and `in-sync 101`.
4. `npm test`, `npm run lint`, `npm run typecheck`; `git diff --stat`.
5. Copy the queue to `~/.skillset/suggestions.jsonl.bak-0036`, truncate it, `wc -l` → `0`.
6. On sign-off, `mv` this plan to `docs/plans/completed/` (plain `mv` — it is untracked).

**Needs the developer, batched:** (a) the "go"; (b) the sign-off that moves this plan to
`completed/`; (c) the commit — standing rules leave running `git commit` to you.

## Open questions

- **Plans 0034 and 0035 are missing from `docs/plans/`** while their commits and queue backups exist.
  Is the plan file being deleted after sign-off instead of moved? If so, `completed/` is not the dev log
  this repo's own lifecycle rule describes, and the numbering needs a rule that does not depend on
  untracked files surviving. Not reconstructed here — one line, worth a decision.

## Confidence

98 — mechanism and coverage both measured, the wording's load-time qualifier is the only judgement
call and its road-not-taken is named, five installs and a known-clean 101 baseline are paste-measured,
and the change has no code, no test and no config to break.

## Review log

Empty until applied.

Applied 2026-12-03, on the developer's "go". Measured after the change:

| criterion | command | result |
|---|---|---|
| 1, 2 — load-order bullet, load-time qualified | `sed -n '29,31p' src/skills/builder/SKILL.md` | bullet present after the rewrite-size bullet, qualified "where the language resolves references at load time" |
| 3 — both anchor-shape failures named | same | "never a fragment, and never a superset that restates a block you keep" + both consequences |
| 4 — nothing else touched | `git diff --stat` | `1 file changed, 2 insertions(+), 1 deletion(-)` |
| 5 — no harness, path, or language identifier | `git diff -U0 … \| grep '^+' \| grep -Ec "lisp\|routes-admin\|nav-items\|append … nil\|pi \|claude\|opencode\|copilot\|/Users"` | `0` |
| 6 — ≤60 added words | `wc -w` | `1007` → **`1064`** (+57) |
| 7 — build, suite, lint, types | `npm run build`, `npm test`, `npm run lint`, `npm run typecheck` | build exit 0; **372 tests passed (36 files)**; biome 84 files clean; tsc clean |
| 8 — all five installs carry both clauses once | `grep -c` on each of the 5 artifacts | `load=1 superset=1` on each; `skillset sync` → `reconciled drifted 5 · in-sync 96 · 5 written`, then `--dry-run` → `checked in-sync 101` |
| 10 — queue emptied, entry preserved | `wc -l`, `cmp` | queue `0` lines; `.bak-0036` byte-identical, 1 line |

The build output `dist/skills/builder/SKILL.md` carries both clauses (`grep -c` → `1` each) and is
gitignored, so it is absent from the diff as budgeted.

Not done, reserved for the developer: the sign-off that moves this plan to `docs/plans/completed/`
(plain `mv`, still untracked) and the commit.
