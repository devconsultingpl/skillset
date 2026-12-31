---
name: instruction-ownership
version: "0.1.0"
description: Who owns skills, prompts, agent definitions and the guidance that shapes work, and what to do instead of editing an installed copy.
slug: sk-ownership
---

# Instruction ownership

`~/source/priv/skillset` owns skills, prompts, agents and guidance. Installs are outputs.

## Never

- Hand-write or edit installs, including `~/.pi/agent/**`, `~/.claude/**`, `~/.config/{opencode,closer}/**`, `~/.skillset/copilot/**`, `.github/copilot-instructions.md` and project-local equivalents.
- Edit user settings by hand.
- Patch drift in place. Repair from source and report prior content.

## Instead

**In skillset:** edit `src/skills/<name>/SKILL.md` or `src/agents/<name>.md`, run `npm run build`, then `skillset sync --dry-run` before `skillset sync`. Paste the report.

**Elsewhere:** run only `skillset suggest "<what should change, and why>"` and stop. Never reach into the source from another project.

Before placing a new capability, read **One provider per name** in skillset's `docs/conventions.md`.
