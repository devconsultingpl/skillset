---
name: context-pointer
version: 1.0.0
slug: sk-context-pointer
description: Global pi context pointer to skillset ownership, extension and FLOW routing, and deliberate whole-plan runs.
---

# Global agent notes (all projects)

`~/source/priv/skillset` owns installed instructions. See its `docs/conventions.md` for `skillset sync` propagation.

- `~/.pi/agent/extensions/skillset.ts` ships from `skillset-status/assets/pi-extension.ts`.
- `flow` skills ship via its package's `pi.skills`, never copied into `~/.pi/agent/skills`.
- `/sk-supervise <plan path>` deliberately starts a whole-plan build and review; never infer it.
