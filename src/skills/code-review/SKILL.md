---
name: code-review
version: "1.0.0"
description: Review a diff, PR, branch, commit, pending edits or named files against the spec and nearby code. Verify findings against source and report blockers. Read-only except for a workflow-requested review document.
slug: sk-code-review
targets:
  pi:
    argument-hint: "[scope]"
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
              type: integer
              minimum: 0
      consumes:
        meta:
          world: working-tree
  claude-code:
    argument-hint: "[scope]"
    disable-model-invocation: true
---
# code-review

Review only the change for correctness, spec compliance and consistency. Never edit reviewed files, plan or log. Pre-existing bloat belongs to `declutter`; deep security to `appsec-review`; fixes to `remediate`.

## Dispatch contract

- **A direct invocation wins.** A typed command, “run it here” or “no subagent” means inline.
- Otherwise check availability. Default to subagents; map role names to jobs on this harness. Return findings and verdict, not the trail. Cover missing specialists inline or report them as not run. Without delegation, run one bounded single pass in order, applying surfaces and sink classes to highest-risk files. Name files not reached.
- **Isolate context** to prevent duplicate findings and inflated severity. Share only changed files, Discovery Map and patch path with lens passes, never raw orientation output, other findings or previous runs. Hand the quality predicates table verbatim to the interaction sweep. Reconcile results centrally.

## Step 1 — Resolve scope and assemble the diff

Determine the scope spec from the argument the user supplied. Empty → `auto`. Ambiguous (prose, mixed list, an unresolvable ref) → ask **one** clarifying question, offering exactly these four options, then continue with whichever the user picks:

- **(A)** the current branch against its default branch — `auto`
- **(B)** every tracked change against `HEAD`, staged and unstaged together — `modified`
- **(C)** unstaged changes only — `working`
- **(D)** restate the scope — free text, then re-invoke with what the user supplies

Never guess between them. A wrong scope is a thorough review of the wrong thing.

1. **Resolve `<skill dir>`** to the directory of the `SKILL.md` you read. For a slash prompt, subagent brief or pasted body, run `skillset path code-review` instead. Use its successful stdout as the directory. Only after resolving it and checking `test -f "<skill dir>/_helpers/review-range.mjs"`, run `node "<skill dir>/_helpers/review-range.mjs" "<scope-spec>"` with the actual path and one literal scope argument, never an unresolved placeholder.

   If lookup or helper fails, record `inline fallback` in `scope`. Use `git merge-base HEAD <default branch>` and `git diff <base>...HEAD` for branch scope, then the commit union below. For empty `auto` ranges include dirty and untracked files (`git diff HEAD`, `git ls-files --others --exclude-standard`). Use `git diff HEAD` for `modified`, `git diff --cached` for `staged`, `git diff` for `working`, `git show HEAD` for `commit`. For explicit refs use the selected range; for trees enumerate tracked and untracked paths and read whole files. Clarify unresolved inputs; never substitute a different scope.

   In fallback mode, collect `ChangedFiles` with `--name-only` on the same commands (union the commit list, include enumerated paths for trees and untracked files for dirty `auto`). Use an ignored scratch path for the patch. Resolve a single commit with `git show`, a linear list from the first commit's parent through the last, and the default branch via `git symbolic-ref --short refs/remotes/origin/HEAD` or a confirmed local default. Skip helper-specific instructions.

   On success trust the helper's labelled fields (`default_branch`, `strategy`, `oldest`, `newest`, `base`, `tip`, `range`, `fp_flag`, `patch_path`, tree `null_tree`) and file blocks. `strategy: unrecognised` → clarify the `note:` and retry. `fallback: working-tree` means empty `auto` range with dirty tree: use `git diff HEAD -U30` plus untracked files, not a `modified` rerun.

   | Argument shape | Pass to the helper |
   |---|---|
   | empty | `auto` |
   | literal `commit` / `staged` / `working` / `modified` | the word verbatim |
   | hex hash (4–40 chars) | the hash |
   | `A..B` | the range |
   | comma- or space-separated hashes | the list |
   | branch name (checked out at HEAD) | the branch name |
   | `--folder <path>` / `--file <paths>` (comma-separate multiple; an untracked path resolves as a new file) | verbatim, legacy `folder:` / `file:` aliases included |
   | anything else | clarify, then re-invoke |

2. **Strategy** — `first-parent` (`auto`, PR branch, commit list) uses `<range>` with `<fp_flag>`; `explicit-range` (hash, `A..B`) omits the flag. `--first-parent` limits ancestry; `--no-merges` excludes merge commits, not their side branches. `working-tree` uses the scope commands above. `tree` reviews complete files and skips precedents.

3. **Save the union once**, including reverted work: `git log "<range>" <fp_flag> --patch --reverse --no-merges -U30 > <patch_path>`. Use equivalent diff/show commands for working changes, a `<null_tree>` diff for small trees, direct reads for trees over ten files. Use `-U10` above ~1 MB, never `-U0`. For each `---untracked-files---` path synthesize `diff --git a/<f> b/<f>`, `new file mode 100644` and all lines as additions, even when nothing is tracked. If files exist but nothing is patchable outside direct-read mode, print `No patchable content in scope. Exiting.` and stop.

4. **Derive the review's working sets**:
   - `ChangedFiles` — the helper's `---changed-files---` block. A `(... N more files truncated ...)` footer means the change set exceeded the helper's size cap: tighten the scope, or recover the full surface from disk with the patch command below.
   - `InScopeFiles` — what the author actually wrote. For `first-parent` it is the union of each feature commit's own `--name-only` delta, which drops back-merge sidecars that `ChangedFiles` carries. For every other strategy it equals `ChangedFiles`. Invariant: `InScopeFiles ⊆ ChangedFiles`.
   - `ManifestChanged` — `ChangedFiles` touches a dependency manifest or lockfile, or a peer/optional/dev-dependency field.
   - `LockstepSelfReview` — the repository root carries a version-sync script (`scripts/sync-versions.js` or the repository's equivalent), every workspace manifest shares one `version:`, and the diff touches a manifest, a lockfile or a version field. True → the dependencies pass judges intra-monorepo drift rather than registry drift, and a wildcard peer pin is treated as intentional.
   - `HasGatingPredicate` — the diff adds or modifies a status/enum predicate, or introduces a value into an enum other predicates already gate. Not merely the presence of a guard.
   - `ReviewType` — one of `commit` / `pr` / `staged` / `working` / `tree`, derived from the strategy and the input that produced it.
   - `PeerPairs` — new files paired with an existing peer at HEAD. A pair qualifies when the peer exists at HEAD and a heuristic matches it: stem similarity ≥ 60% of the longer stem (`PhysicalProductSubscription` ↔ `Subscription`); an interface/impl shape (`I<Name>` ↔ `<Name>`, `<Name>` ↔ `<Name>.impl`, `<Name>{Abstract,Base,Protocol}` ↔ `<Name>`); or a shared role suffix (`Handler`, `Service`, `Repository`, `Reducer`, `Strategy`, `Policy`, …). Both files new, or no peer at HEAD → dropped. An empty list skips the peer-mirror pass. For a tree review with three or more files under one parent directory, pair intra-folder files the same way.
   - `TreeInputMode` — for `strategy: tree`: `direct-read` when `ChangedFiles` holds more than ten entries (no patch is generated), otherwise `patch`. The lens passes are told which one they are in.
   - Analysis order: `[boundary]` → `[persistence]` → `[hub]` → `[code]` → `[config]` → `[test]`. Classify separately by Step 2's first-match table.

5. Empty `ChangedFiles` → print `No changes in scope {scope}. Exiting.` and write nothing.

## Evidence contract

Binding on every pass, every finding, every justification:

```
file:line — `<verbatim line>` — <note>
```

The line is quoted literally from the file. **Omit any finding whose line you cannot quote verbatim.** Passes return evidence only: no severity, no recommendations, no prose outside their own format. Severity is assigned once, in reconciliation.

## Step 2 — Orientation passes (parallel)

Dispatch together; they consume only `ChangedFiles`, the manifest diff and `PeerPairs`, never each other's output.

- **Integration map** (`integration-scanner`) — group connections by auth-boundary crossing (middleware, guards, interceptors, decorators), inbound refs with consumer counts, outbound dependencies and config/DI/event wiring. Cite `file:line` per connection.
- **Precedents** (`precedent-locator`, skip trees) — per similar change: `hash | subject | blast radius | follow-ups within 30 days | takeaway`, then one composite-lessons line.
- **Dependencies** (`ManifestChanged`) — parse both manifest and lockfile versions for the ecosystem. Cite additions `name@version`, bumps `name: old -> new`, removals, peer/optional/dev scope and licence changes. Check manifest vs lock resolution unless `LockstepSelfReview`: then check only sibling pins against the shared version, allowing wildcard peers.
- **CVE / advisories** (`ManifestChanged`) — check changed versions against advisory databases: `package@version | severity | advisory link`. No invented fixes.
- **Peer mirror** (`peer-comparator`) — for each `PeerPairs` tuple, read both files and enumerate the peer's **public surface** as rows: public methods and exported functions; domain events and notifications fired (by concept — `fire*`, `emit*`, `publish*`, `dispatch*`, `raise*`, `notify*`, and their equivalents); state transitions with their precondition guard; constructor- or DI-supplied collaborators; persisted fields, columns and serialised properties; and registrations this file contributes to a switch, map, table, route or handler registry elsewhere. One row per peer invariant:

  `peer_site (file:line — \`<verbatim line>\`) | new_site (file:line — \`<verbatim line>\` or \`<absent>\`) | status | one-sentence delta`

  where status ∈ `Mirrored` / `Missing` / `Diverged` / `Intentionally-absent`. `Intentionally-absent` needs an explicit cite — a comment, a commit-message line, or a type constraint that makes it inapplicable; when in doubt, `Missing`. Output: one markdown table per pair under `### Peer pair: <new_file> ↔ <peer_file>`, no prose outside the tables, no severity, no recommendations.

Build the Discovery Map from Step 1 and orientation results. Pass it verbatim.

#### The Discovery Map

```
Review type: {ReviewType}
Scope: {scope argument}
Commit/range: {git ref}
Manifest changed: {yes|no}
Lockstep self-review: {yes|no}

Changed files ({N}):
  ## {cluster — longest shared directory prefix}
    path/file.ext (+A -B) {role-tag} — top 1–3 symbols touched
    ...

Auth-boundary crossings: {orientation pass, file:line}
Inbound refs (files with ≥3 consumers): {orientation pass}
Outbound deps: {orientation pass}
Wiring/config: {orientation pass}
Peer mirrors: {Missing/Diverged rows verbatim; Mirrored and Intentionally-absent as counts}
```

**Clustering** — group files by the longest shared directory prefix that yields clusters of two or more; a singleton forms its own cluster labelled with its file name.

**Role tag** — one tag per file, **first match wins**, in this order:

| # | tag | matches |
|---|---|---|
| 1 | `[boundary]` | named in the orientation pass's auth-boundary output |
| 2 | `[persistence]` | path contains `migration`, `schema`, `repository`, `dao` or `model`, or otherwise matches a migration/ORM convention visible in the repository |
| 3 | `[test]` | path contains `/test`, `/spec` or `__tests__`, or the filename ends in a test suffix (`.test.*`, `.spec.*`, `_test.*`, `Test.*`) |
| 4 | `[config]` | named in the pass's wiring/config output, or is a manifest, lockfile or settings file |
| 5 | `[hub]` | in the pass's inbound refs with three or more consumers |
| 6 | `[code]` | everything else — the default |

The order is the rule: an auth-guarded repository is `[boundary]`, and a test file that also looks like config is `[test]`.

**Symbols touched** — the top one to three top-level definitions on the diff's `+` lines, read with a convention appropriate to the file's language (class, function, def, func, interface, type). A hint for orientation, never an inventory.

Wait for the integration map and — when dispatched — the peer mirror before continuing: the next passes read both. Precedents must be in before reconciliation; dependencies and advisories merge there too.

## Step 3 — Lens passes (parallel)

Analyze whole files in role-tag order under `### path/file.ext`; hunks are evidence, not units. Read beyond `ChangedFiles` only for cross-file traces. In `direct-read` mode use the listed files instead of patch regions.

### Quality lens — the surfaces

Report every triggered surface, even for mild findings:

1. **Logic & flow** (always) — validation, error paths, off-by-one, null misses, branch ordering, `return`/`await`, unguarded mutation.
2. **Pattern coherence** (≥2 similar constructs in a file, or ≥2 files in a cluster) — cite the nearby line it breaks from.
3. **Blast radius** (the map lists inbound refs, or the file is a hub) — `consumer:line` and what changes for each.
4. **Test coverage gaps** (once, across the changeset) — each risk-bearing function added or changed: is there a corresponding test anywhere in the changeset?
5. **Predicate-set coherence** (`HasGatingPredicate`) — ≥2 conditionals on the same enum across the changeset. Tabulate `predicate file:line | accepted | rejected` under the review-scope heading `### Predicate-set coherence`; the interaction sweep consumes this table verbatim.
6. **Registration coverage** (the changeset adds a discriminator value, enum variant, handler key, route or event type) — every dispatch table, registry or switch that must enumerate it, and every gap.
7. **Query/write symmetry** (a setter, link, shape change or new persisted field) — trace creation *and* renewal paths; cite the writer and the reader.
8. **Cross-layer drift** (one entity, enum or key in ≥2 files across clusters — model ↔ DTO ↔ schema ↔ registry ↔ presentation) — tabulate presence per file, flag asymmetry. For a key fanned out across parallel tables, every table must carry an added key and none may retain a removed one.
9. **Peer-member consistency** (a new method, hook, case or handler in a set of peers) — tabulate the invariants peers share and flag what the new member omits.
10. **Durable-state hygiene** (migration, repository/DAO, file-backed config, cache, serialized artifact, or a new persisted field) — forward write **and** rollback; flag data-losing rollback, a new query field with no lookup affordance, iteration over an unbounded source without a stable cursor, and storage invariants the in-memory validator does not mirror.
11. **Shared-state acquisition** (async handler, listener, singleton init, queue consumer, lock region, global cache mutation) — acquire/release around every mutation; flag unguarded check-then-act across an `await` or IPC boundary, stale reads while another writer is in flight, non-commutative lock order, and replay paths without an idempotency key.
12. **Multi-step commitment** (≥2 writes that must all succeed or all be undone) — the commit boundary; flag missing compensation on partial failure and divergence between two stores with no coordinating primitive.
13. **Error handling & idempotency** (a new failure-response construct: retry loop, catch, error boundary, fallback, circuit breaker, timeout, resumable step) — the propagation path; flag swallowed errors, retry without an idempotency key, fallbacks that silently degrade observable behaviour, and unjustified timeouts.

### Security lens — the sink classes

Run standalone by default. Only skip when dispatch explicitly assigns security to a parallel `appsec-review`; report that coverage instead.

Report sinks on added, modified or adjacent rewritten lines. For an untouched sink report only changed data flow to it, citing both ends. Include the literal line, two context lines and `confidence: N/10` that user input reaches it; drop below 8. Match by concept:

- **Command execution** — shell/process spawn taking user input.
- **Dynamic code / unsafe deserialization** — `eval` and dynamic constructors; deserializers that can execute code.
- **Query injection** — user input concatenated or interpolated into a string an external engine interprets (SQL, NoSQL operators, LDAP, XPath, string-built GraphQL). Parameterized queries are safe.
- **Explicit-trust rendering** — user input into a channel that interprets it as code/markup: explicit-trust APIs, raw-HTML markdown, unescaped ANSI to a TTY, template-engine raw blocks.
- **Path traversal** — user-controlled path components without normalization or an allowlist.
- **SSRF** — outbound requests with a user-controlled host or protocol, not merely a path.
- **Secrets in the diff** — literal credentials, keys, PEM blocks, connection strings with embedded passwords.
- **Missing trust-boundary check** — a traced sink reached from a boundary crossing (HTTP handler, RPC endpoint, IPC message, CLI flag reaching a privileged operation, webhook) with no upstream authorization or validation.

Out of scope for this lens: denial of service and rate limiting, hardening with no traced sink, theoretical races with no reproducer, client-side-only authn/authz, findings sourced only from an env var, CLI flag or UUID, and dependency CVEs (the advisory pass covers those). **Prefer false negatives** — a 🔴 needs an explicit source→sink trace, and hardening that is missing without one is not a finding.

## Step 4 — Coverage passes

**Predicate trace** (only when `HasGatingPredicate` and the quality lens returned ≥2 rows on one enum) — per predicate: inputs, what the matching branch promises, the consumer and its filter, and whether the promise holds. Output one row per predicate: `predicate file:line | inputs | promise | consumer file:line | consumer filter | fulfils? | verdict`. Flag a **false promise** (the matching branch depends on a consumer that excludes this entity) and a **stranded state** (state X is reachable but every conditional elsewhere excludes it).

**Interaction sweep** (skip when the changeset is a single file or the quality lens returned fewer than four observations) — group the findings by shared entity, state machine, workflow, data-flow path, API boundary, background process, or producer/consumer contract. Per group, look for: contradictory assumptions across layers; unreachable or non-terminal states; retry mechanisms made inert by another behaviour; duplicate processing from missing originators or idempotency keys; a guard in one layer invalidating a transition in another; one finding masking, amplifying or permanently triggering another; a stranded state; a false-promise predicate; a co-tenant filter gap where a new or terminal value falls through every consumer's filter. Return only findings with ≥2 `file:line` facts from different files. Where ordering, races or concurrency are claimed, name the primitive that *would* prevent it and why that primitive does not apply here — a speculative argument against an existing primitive means drop the finding.

**Gap finder** (skip when the changeset is a single file) — coverage arithmetic, done here rather than by another agent: `{in-scope files} − {files with at least one finding}` = uncovered files. Filter to `[boundary]`, `[persistence]`, `[hub]` and `[code]` files with a delta of ≥5 lines; drop `[test]` and `[config]`. For each, cite one risk-bearing line — the first added non-comment line, or the declaration header of an added function — and name the risk class in three to six words: state mutation, I/O, error path, conditional on mutable state, concurrent access, public API change. Maximum **5** gap findings; for a tree review the same arithmetic runs against exported symbols with no test and no error path. Emit each one as `G<ordinal> — file:line — \`<verbatim line>\` — {role-tag} — <risk class in 3–6 words>`. Gap findings are uncertain by nature: never 🔴.

## Step 5 — Reconcile

Do not start until precedents have returned (a tree review has none — the barrier is satisfied).

**Resolution integrity.** When precedents claim a finding is already resolved, run `git merge-base --is-ancestor <precedent-hash> <tip>` before believing it. An ancestor → mark `resolved-by: <hash>` and demote to 💭. Not an ancestor → context only, and say so in the precedent row. No git available → `resolution: unverified`.

**Severity, per lens** (🔴 fix before merge · 🟡 fix soon · 🔵 nice to have · 💭 discuss):

- **Quality** — 🔴 traced flow contradiction (dropped error path, missing validation on a sink, null dereference); 🟡 blast-radius × complexity-delta; 🔵 divergence from a nearby pattern; 💭 architecture concern with no concrete defect.
- **Security** — 🔴 a concrete user-reachable source→sink trace, with the boundary it crosses stated; 🟡 a concrete crypto defect (weak hash in an integrity role, non-constant-time comparison, hardcoded key material); 🔵 divergence from a secure example in the same file; 💭 architectural question.
- **Dependencies** — 🔴 critical/high advisory in a touched dependency, or a lockstep-contract violation; 🟡 moderate advisory, outdated major with a migration path, license incompatibility; 🔵 minor drift.
- **Interaction sweep** — 🔴/🟡 only. **Promotion rule:** when ≥2 findings share an entity or flow and combine into an emergent failure, the aggregate is 🔴 even if each constituent was 🟡 — the interaction *is* the defect.
- **Gap finder** — 🟡 uncovered risk-bearing region; 🔵 low-impact gap. Never 🔴.
- **Peer mirror** — every `Missing`/`Diverged` row is a finding, 🔵 base. Bump to 🟡 when the invariant is an emitted event, a precondition guard on a state-mutating method, or a persisted-field invariant; to 🔴 when it intersects a dispatch site the diff touches — a missing mirror on a dispatched invariant strands state silently.
- **Precedents** — where ≥2 prior commits touching the same symbol had a follow-up fix within 30 days, bump one tier (cap 🔴) and annotate the finding's title line `[precedent-weighted]`.

**Cascade detection, before emitting severities.** Emit a 🔴 cross-finding bullet when any of these triples fires: *{entity reaches state X} + {no event on that transition} + {consumer filter excludes X}* (silent stranded state); *{check-then-act on a shared resource} + {no ordering primitive} + {retry path}* (duplicate processing); *{spec A accepts Y} + {spec B rejects Y} + {a workflow depending on both}* (contradictory-predicate deadlock). Also check prior reviews in `.flow/artifacts/reviews/` — if a named cascade's constituents appear again, cite it and assert reproduction. A missed cascade is the most expensive error this review can make; prefer a false positive.

**Adjudication** — if available, surface findings first, then call the adjudicator once outside all passes. Quote its response verbatim atop Recommendation; don't convert prose into findings. Otherwise check the set inline for data model, API surface, integration, scope, verification and performance, recording contradictions.

**Reconciled output** — one authoritative severity per finding, interaction findings carrying `I<n>` ids under the severity heading that matches their final tier, and each severity move recorded as a title-line annotation (`[precedent-weighted]`, `[cascade: <kind>]`, `[subsumed-by I<n>]`). Structural defects stay distinct findings even when related: a *stranded state* and a *false-promise predicate* in one subsystem are two defects unless narrative, fix and evidence are identical. A 🔴 disjunction must have checked whether the earlier one's mechanism is what makes the later possible; if so, emit one finding, not two.

## Step 6 — Verify every finding

Drop files outside `InScopeFiles`, noting the count. One verifier checks every remaining finding:

1. `grep -n` the verbatim quote in the cited file. Absent → **Falsified**. Present at a different line → rewrite the citation and continue.
2. Where the claim depends on code elsewhere (consumer filters, registrations, peer aggregates, upstream guards, downstream sinks), read those files — never reason from the patch alone.
3. A claim that a state is stranded, a predicate false-promise, or a precondition missing needs a concrete 2–3 line reproducer: who reaches the state, which guard rejects it, and which exit path the code does not provide. No reproducer → **Weakened**.
4. A finding marked resolved needs the resolving commit read on the reviewed branch to confirm the resolution is present at tip.

Tags: **Verified** (quote matches, claim reproduces, nothing contradicts) · **Weakened** (narrower than stated — demote one tier, rewrite the evidence line) · **Falsified** (quote does not match, or the code contradicts the claim — drop it; its id is retired, never reused).

One row per input finding, in this shape: `FINDING <id> | <tag> | <one-sentence justification citing a file:line>`.

Read every Weakened/Falsified justification, not just the tag: the justification is the evidence, and a tag that contradicts its own sentence is overridden by the sentence. Exactly one row per input finding — re-dispatch for any missing id. A cross-finding bullet whose constituents are now Falsified or Weakened is re-evaluated and dropped unless ≥2 Verified constituents from different files remain.

## Step 7 — Write the review document

`blockers_count` = remaining 🔴 + 🟡 findings. Set `status` to `ready` iff `blockers_count === 0`, else `in-review`. Record `verification` (verified / weakened / falsified) in frontmatter.

- Read `templates/review.md` from the same resolved `<skill dir>`. Override its example status with the computed value. If unresolved or unreadable, note template fallback in one line and use this inline order: frontmatter (`template_version: 2`, `date`, `author`, `repository`, `branch`, `commit`, `review_type`, `scope`, `scope_strategy`, `in_scope_files_count`, `status`, `severity`, `verification`, `blockers_count`, `tags`) then Top Blockers, Legend, then findings grouped by severity H2, each with **Where** (`file:line`), **Code** (the verbatim line), **Why** (mechanism, one or two sentences), **Fix** (one imperative sentence) and optional **Alt**.
- Order: 🔴 Critical, 🟡 Important, 🔵 Suggestions, 💭 Discussion, Pattern Analysis (peer pairs), Impact (inbound refs), Precedents (non-tree matches), Recommendation. Omit empty optional sections. Preserve severity marks and frontmatter keys verbatim. No verification prose, adjudication path/failures or `last_updated` in the document.
- Workflow only: write to `.flow/artifacts/reviews/`; otherwise report in conversation.
- Keep stable ordinals (`Q` quality, `S` security, `G` gap, `I` interaction), never reused. Title annotations: `[precedent-weighted]`, `[cascade: <kind>]` (`stranded-state`, `duplicate-processing`, `contradictory-predicate-deadlock`), `[subsumed-by <ID>]` for independently actionable evidence.
- Derive UTC date (`date -u +%Y-%m-%dT%H:%M:%SZ`), origin `owner/name` or directory name, branch (`git rev-parse --abbrev-ref HEAD`), commit (`git rev-parse --short HEAD`) and session author or `unknown`.
- Print the summary in this session:

  ```
  Review written to: .flow/artifacts/reviews/{filename}.md     (omit when nothing was written)
  Commit:       {short hash}
  Status:       {ready | in-review}
  Severity:     {C} critical · {I} important · {S} suggestions · {D} discussion
  Verification: {V} verified · {W} weakened · {F} falsified (dropped)
  Adjudication: {harness tool | inline sweep | none}
  Blockers:     {B} unresolved (🔴 + 🟡)
  Top items:
    1. {ID} — `file:line` — {headline}
  ```

  Read-only otherwise — write no log line; `remediate` owns that.

## Step 8 — Follow-ups

Answer from existing evidence. Offer new scope before further analysis; at most one targeted pass. Append only `## Follow-up {ISO 8601 timestamp}` with fresh ordinals. Changed commits, branch or scope require a new review. Suggest `remediate` or `declutter`; never invoke them.

## Hard rules

- **Read-only.** Never edit a reviewed file, a plan, or a log. The only write is the review document, and only when a workflow drives the run.
- **Evidence or nothing.** `file:line` plus the verbatim line; drop what you cannot quote.
- **No solution theatre.** Each finding carries one sentence of direction, which is what the next round acts on — not a patch, not a design, and never code written into the review.
- **Distinct defects stay distinct**; cascades are emitted once, as the aggregate.
- **Say what did not run.** A pass that was skipped, a specialist with no equivalent in this harness, a check that could not be executed — each is reported as not run, with the reason.
