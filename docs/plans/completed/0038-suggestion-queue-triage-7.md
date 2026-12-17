# 0038 — suggestion-queue triage 7: `auto` falls back, untracked files enter scope

## Goal

Land the two `code-review` defects reported from devconsulting.pl (a never-commits working tree) and the three queued rule entries, in one change, and drop only what landed from the queue.

The reported failure, reproduced before any edit: on the default branch with the whole change uncommitted, `review-range.mjs auto` returns `strategy: first-parent`, `range: <head>..<head>` and an **empty** changed-file list — Step 5 then exits with "No changes in scope". A new file cannot enter a review at all: `--file` answers `strategy: unrecognised`, and `--folder` enumerates `ls-files --cached`, which has no index entry for it either.

## Verdicts

| # | entry | verdict | evidence |
|---|---|---|---|
| 1 | `auto` empty against a dirty tree | **adopt** | measured: `range: 830524d..830524d`, changed-files empty, `modified` lists `tracked.txt` |
| 2 | `--file` rejects untracked paths | **adopt** | measured: `note: file scope contains untracked path(s)`; pinned by two tests that asserted the old contract |
| 3 | `wb-dev-up` reconstruct a missing `.slr/` | **not ours** | `src/skills/wb-dev-up` absent, `~/.skillset/state.json` has 0 hits, no `.slr` reference in the tree; the skill lives at `devconsulting.pl/.claude/skills/wb-dev-up`, where `git ls-files .slr` shows the six files tracked — the entry is already filed in that repository's `skillset-feedback.md` |
| 4 | budget measured after the formatter | **adopt** | `architect` carried "physical-line range including docstrings and section banners", never *measured after* |
| 5 | a plan's tripwire stops the run | **adopt** | no `tripwire` in any of `architect` / `builder` / `standing-rules` |
| 6 | cleanup appended to a measured command | **adopt** | `standing-rules` had *Delete only what you created* and *A blocked command is a decision point*, neither separating the read from the destructive step — demonstrated live this session, when `rm -rf` in a `&&` chain discarded a listing |

## Decisions

- **Untracked files travel in their own block.** `---untracked-files---` closes the changed-file list, so a reader that only wants the file set keeps working and a reader that needs the patch knows which entries have no index entry. A marker suffix inside `---changed-files---` was rejected: it would break every existing consumer for no gain.
- **`modified` keeps its documented semantics.** It stays `git diff HEAD` (tracked, staged + unstaged). Widening it would silently change what an existing scope means; the fallback covers the never-commits case with a scope that says what it did (`strategy: working-tree` + `fallback:`).
- **The synthetic patch instruction generalises.** SKILL.md previously asked for a synthetic patch only for a tree review whose `<null_tree>` diff came out empty. It now applies to every path in the untracked block, whatever the strategy — otherwise listing a file without patching it is the silent narrowing the old rejection existed to prevent.
- **`wb-dev-up` is not landed here.** Its principle — probe before resetting — is already `builder`'s "a repair, migration or cleanup step probes state before acting". The concrete fix belongs to that project's own skill; the entry stays in its `skillset-feedback.md`.
- One commit, as requested; the plan file itself stays untracked until sign-off.

## Acceptance criteria

1. `auto` on a default-branch checkout with a dirty tree prints `strategy: working-tree` and `fallback: working-tree`, with a non-empty changed-file list.
2. `auto` where the branch carries its own commits keeps `first-parent` and prints **no** `fallback:` line.
3. `--file a.ts,new.ts` with `new.ts` untracked prints `strategy: tree`, lists both files, and the untracked block names only `new.ts`.
4. `--file` naming a path that is neither tracked nor on disk still prints `strategy: unrecognised` with `file scope path(s) not found: …`.
5. `--folder` includes untracked files beneath it and excludes a `.gitignore`d one.
6. `grep -q 'synthetic'` finds the untracked-patch instruction in `src/skills/code-review/SKILL.md`.
7. No text from the `wb-dev-up` entry lands in `src/` — `grep -r 'wb-dev-up\|\.slr' src/` is empty.
8. lint · typecheck · test · build green; the helper suite holds 19 tests.
9. `skillset suggest --list` no longer carries entries 1–3; nothing else entered or left the queue during the run.
10. `skillset sync` reports no refusal, and the installed `code-review` skill carries the new clause, greped out of `dist/`.

## Budget

| file | expected |
|---|---|
| `src/skills/code-review/_helpers/review-range.mjs` | +40 / −12 |
| `src/skills/code-review/_helpers/review-range.test.ts` | +95 / −25 |
| `src/skills/code-review/SKILL.md` | +5 / −5 |
| `src/skills/architect/SKILL.md` | +2 clauses (0 / 0 net lines) |
| `src/skills/standing-rules/SKILL.md` | +2 |
| `docs/plans/0038-suggestion-queue-triage-7.md` | this file, untracked |

Dependencies: none. Implementation logic: ~75 lines of helper plus ~90 of test.

## Steps

1. `load builder`.
2. Helper: untracked enumeration, the untracked block, `--file`/`--folder` acceptance, the `auto` fallback.
3. Tests: rewrite the two that pinned the old contract, add fallback and gitignore cases.
4. SKILL.md: the block, the fallback line, the generalised synthetic patch, the bail-out sentence.
5. Clause 4 → `architect` budget bullet; clause 5 → `architect` new bullet; clause 6 → `standing-rules`.
6. `npm run build` · `npm test` · `npm run lint` · `npm run typecheck` · `skillset sync --dry-run` · `skillset sync`.
7. Measure the original scenario again in a scratch repo, then `skillset suggest --drop 1 2 3`.

## Open questions

None — the developer chose "all in this session, one commit".

## Confidence

99 — both code defects reproduced before the edit and re-measured after; the three clauses are one-liners whose absence was greped; the one out-of-repo entry was routed by measurement rather than assumption.
