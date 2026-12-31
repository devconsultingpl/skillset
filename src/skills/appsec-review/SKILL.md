---
name: appsec-review
version: "0.1.0"
description: Deep, read-only security review of branch changes or a named path. Report vulnerabilities only with a concrete exploit path, severity and OWASP/CWE category.
slug: sk-appsec-review
targets:
  pi:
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
              minimum: 0
---
# appsec-review

Deep security lens on *the changes*: is this delta exploitable? This is the dedicated deep pass — `code-review` flags *obvious* security issues in passing and defers depth here. Report-only: a wrong security fix is worse than none.

## Review scope
- Default: the branch diff vs the repo's default branch on `origin`. Find it with `git symbolic-ref refs/remotes/origin/HEAD` (fall back to `origin/main`, then `origin/master`); diff its merge-base with `HEAD` against the working tree.
- An argument redirects to a path for a standalone audit regardless of diff: `/sk-appsec-review src/auth`.
- **Read beyond the scope to judge exploitability** — follow a tainted input to its sink, check whether a guard exists elsewhere. You can't rate a path you haven't traced.

## What to hunt
- Injection (SQL / command / template), unsafe deserialization, path traversal.
- Missing or broken authn/authz checks; trust-boundary crossings.
- Hardcoded secrets, leaked credentials, secrets in logs.
- Insecure crypto (weak algorithms, static IVs/keys, predictable randomness).
- Unvalidated input, missing output encoding, SSRF, open redirects.
- Races in security-sensitive code (auth, payment, file access).
- Read `package.json` / manifests for context only — no CVE scanning (that's `npm audit`'s job, not yours).

## Calibrate — conservative
- Flag a Critical/High/Medium/Low finding **only with a concrete exploit path**: name the entry point, the flow, and how an attacker abuses it. No path, no flag.
- Hardening worth mentioning but not demonstrably exploitable → **Info**, kept sparse. Don't pad.
- No security theater, no restating safe code as a risk. A clean diff gets a clean bill.

## Report

When dispatched by a gate, also report `blockers_count` = Critical + High + Medium findings. Low and Info never increment it. Set `status: ready` iff `blockers_count === 0`, otherwise `in-review`.

- Group by severity: **Critical / High / Medium / Low / Info**. Each: `file:line`, OWASP/CWE category, the exploit path, the impact, a recommended fix.
- Read-only — write nothing into files, never auto-invoke another skill. End with a one-line verdict: no issues found / fix-before-merge / needs-deeper-look.
