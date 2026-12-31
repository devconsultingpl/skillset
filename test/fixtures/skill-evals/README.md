# On-demand skill comparisons

Run only on explicit request. `npm test` validates `cases.json` without invoking a model.
For a smoke run use `convention-violation`, `code-review-slash` and the four triggers.

## Setup

1. Record the revision, model, harness, tool permissions and token/time limits.
   Use identical settings in both arms. Check that the runner reports elapsed time and
   token usage per child; record missing metrics as unavailable, never as zero.
2. Use a gitignored scratch directory such as `tmp/skill-evals/iteration-N/`.
   Check with `git check-ignore` first; use an ignored alternative if needed. Never
   store outputs in `src/` or overwrite an earlier iteration.
3. For each case spawn two fresh subagents in the same batch, without inherited
   instructions or conversation. Disable automatic skill loading. If isolation is
   impossible, flag the run as contaminated rather than claiming a baseline.
   Send only `prompt` and the arm instructions below, never the ID or `expected`.

## Arms

- **Behavior:** baseline receives just the prompt. With-skill reads
  `src/skills/<skill>/SKILL.md` first and follows it for the same prompt. For the
  slash simulation supply the body as a command, not the source file's location.
  Treat fixtures as self-contained; no real writes or commands for simulated cases.
- **Trigger:** resolve each `candidates` name to its current bundled frontmatter.
  Baseline gets names only; with-skill gets those names and descriptions in the
  same order. Neither reads bodies. Ask both to return exactly one candidate or
  `none`, not to execute the request. This tests matching, not harness availability.

## Grade and record

Save responses and task notifications by case and arm. Grade each expected assertion
pass/fail with a short quote. A case passes only if all assertions pass. Track missing
or failed runs separately and rerun both arms together before comparing them.

For each arm report pass rate (passed / completed cases), duration and total tokens
(input plus output from task notifications), split by kind. Report paired changes,
including token delta (with-skill minus baseline), regressions and unmeasured cases.
Keep the scorecard and raw results in the iteration directory.
