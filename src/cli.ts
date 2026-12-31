#!/usr/bin/env node
import { Command } from "commander";
import pc from "picocolors";
import { BRIDGE_NAMES } from "./bridges/index.js";
import { emit } from "./commands/emit.js";
import { init } from "./commands/init.js";
import { install, parseAgentArg, parseModeArg } from "./commands/install.js";
import { list } from "./commands/list.js";
import { skillPath } from "./commands/path.js";
import { resetCmd } from "./commands/reset.js";
import { scanPromptCmd } from "./commands/scan-prompt.js";
import { setMode } from "./commands/set-mode.js";
import { statusCmd } from "./commands/status.js";
import { dropFromQueue, listQueue, suggest } from "./commands/suggest.js";
import { sync } from "./commands/sync.js";
import { trackCmd } from "./commands/track.js";
import { uninstall } from "./commands/uninstall.js";
import { update } from "./commands/update.js";
import type { Scope } from "./core/types.js";

const program = new Command();

function scopeOf(opts: { global?: boolean; local?: boolean }): Scope {
  if (opts.global && opts.local) {
    throw new Error("--global and --local are mutually exclusive");
  }
  return opts.global ? "global" : "local";
}

program
  .name("skillset")
  .description("Install skills, commands and agents into the harnesses this project bridges.")
  .version("0.1.0-dev");

program
  .command("install")
  .description("Install one or more skills into one or more agents.")
  .argument("<skills...>", "skill name(s)")
  .requiredOption(
    "--agent <agents>",
    `comma-separated harness list, or "all" (${BRIDGE_NAMES.join(", ")})`,
  )
  .option(
    "--mode <mode>",
    "invocation mode: slash | auto | always | context (defaults to the repository declaration)",
  )
  .option("--global", "install at the user-global level")
  .option("--local", "install into the current project (default)")
  .option(
    "--force",
    "replace any prior install for the same skill+agent+scope, even if its mode differs",
  )
  .action(async (skills: string[], opts) => {
    const failures = await install({
      skills,
      agents: parseAgentArg(opts.agent),
      mode: opts.mode ? parseModeArg(opts.mode) : undefined,
      scope: scopeOf(opts),
      force: Boolean(opts.force),
    });
    if (failures > 0) process.exitCode = 1;
  });

program
  .command("sync")
  .description(
    "Reconcile every declared install to the repository sources: report drift, adopt unrecorded artifacts, repair edits, refuse foreign files.",
  )
  .option("--dry-run", "report the classification and change nothing")
  .option("--prune", "also remove recorded installs the declarations no longer mention")
  .option("--no-diff", "omit each repair's prior-content diff; the summary still counts them")
  .action(async (opts) => {
    const code = await sync({
      dryRun: Boolean(opts.dryRun),
      prune: Boolean(opts.prune),
      diff: opts.diff !== false,
    });
    process.exitCode = code;
  });

program
  .command("uninstall")
  .description("Uninstall one or more skills.")
  .argument("<skills...>", "skill name(s)")
  .option("--agent <agents>", 'comma-separated agent list, or "all"')
  .option("--global", "match only global installs")
  .option("--local", "match only local installs in the current project")
  .action(async (skills: string[], opts) => {
    await uninstall({
      skills,
      agents: opts.agent ? parseAgentArg(opts.agent) : undefined,
      scope: opts.global ? "global" : opts.local ? "local" : undefined,
    });
  });

program
  .command("list")
  .description("List bundled and installed skills.")
  .action(async () => {
    await list();
  });

program
  .command("path")
  .description(
    "Print the directory of an installed auto skill (for sibling helpers and templates).",
  )
  .argument("<skill>", "skill name")
  .option("--agent <agents>", 'comma-separated harness list, or "all"')
  .action(async (skill: string, opts) => {
    process.exitCode = await skillPath(skill, {
      agents: opts.agent ? parseAgentArg(opts.agent) : undefined,
    });
  });

program
  .command("update")
  .description("Re-sync every installed skill from the current bundle.")
  .option("--force", "overwrite every install, including ones with local edits, without prompting")
  .option("--dry-run", "report what would happen per install; write nothing")
  .option("--skip-customized", "non-interactively skip installs with local edits")
  .action(async (opts) => {
    await update({
      force: Boolean(opts.force),
      dryRun: Boolean(opts.dryRun),
      skipCustomized: Boolean(opts.skipCustomized),
    });
  });

program
  .command("set-mode")
  .description("Switch an installed skill's invocation mode.")
  .argument("<skill>", "skill name")
  .argument("<mode>", "slash | auto | always")
  .option("--agent <agents>", 'comma-separated agent list, or "all"')
  .option("--global", "match only global installs")
  .option("--local", "match only local installs")
  .action(async (skill: string, mode: string, opts) => {
    await setMode({
      skill,
      mode: parseModeArg(mode),
      agents: opts.agent ? parseAgentArg(opts.agent) : undefined,
      scope: opts.global ? "global" : opts.local ? "local" : undefined,
    });
  });

program
  .command("init")
  .description(
    "Scaffold a skill's templates into the current project, or `project` for its own declarations (idempotent).",
  )
  .argument("<skill>", "skill name with bundled templates (e.g. convention), or `project`")
  .option("--no-apps", "skip per-app scaffolding in monorepos (root only)")
  .option("--yes", "never prompt — apply the default choice (every app + root)")
  .action(async (skill: string, opts: { apps?: boolean; yes?: boolean }) => {
    // commander maps --no-apps to `opts.apps === false` (attribute drops the prefix)
    await init({ skill, noApps: opts.apps === false, yes: Boolean(opts.yes) });
  });

program
  .command("emit")
  .description("Emit a bundled skill's body as a SessionStart-hook JSON payload.")
  .argument("<skill>", "skill name")
  // Tail args are accepted so the hook command can include a `# skillset:<name>`
  // marker without commander rejecting it.
  .allowUnknownOption()
  .allowExcessArguments()
  .action(async (skill: string) => {
    await emit(skill);
  });

program
  .command("track")
  .description("Record that a slash-mode skill toggled on/off for a session.")
  .argument("<skill>", "skill slug")
  .argument("[state]", "on (default) or off", "on")
  .option("--session <id>", "session key (defaults to a project-scoped key)")
  .option("--known-only", "no-op unless the skill is one skillset installed")
  // `$ARGUMENTS` may expand to extra tokens; tolerate them and take the first.
  .allowExcessArguments()
  .action(async (skill: string, state: string, opts) => {
    await trackCmd({ skill, state, session: opts.session, knownOnly: Boolean(opts.knownOnly) });
  });

program
  .command("scan-prompt")
  .description(
    "Copilot CLI hook: scan a userPromptSubmitted JSON payload (stdin) for /skill tokens.",
  )
  .action(async () => {
    await scanPromptCmd();
  });

program
  .command("status")
  .description("Print the slash-mode skills currently active in a session.")
  .option("--session <id>", "session key (defaults to a project-scoped key)")
  .option("--stdin-json", "read session_id from a JSON statusline payload on stdin")
  .action(async (opts) => {
    await statusCmd({ session: opts.session, stdinJson: Boolean(opts.stdinJson) });
  });

program
  .command("reset")
  .description("Clear the active slash-skill set for a session (compact/clear hooks).")
  .option("--session <id>", "session key (defaults to a project-scoped key)")
  .option("--stdin-json", "read session_id from a JSON hook payload on stdin")
  .action(async (opts) => {
    await resetCmd({ session: opts.session, stdinJson: Boolean(opts.stdinJson) });
  });

program
  .command("suggest")
  .description(
    "Record a suggestion for the repository that owns installed content, or read and prune the queue.",
  )
  .argument("[message...]", "what should change, and why")
  .option("--list", "print the queue, numbered, one entry per line")
  .option("--json", "with --list: emit the entries as a JSON array")
  .option(
    "--drop <indices>",
    "remove 1-based entry numbers (comma-separated); the queue is backed up first",
  )
  .action(async (message: string[], opts) => {
    const args = message ?? [];
    const code = opts.drop
      ? await dropFromQueue(opts.drop)
      : opts.list
        ? await listQueue({ json: Boolean(opts.json) })
        : await suggest(args.join(" "));
    if (code > 0) process.exitCode = code;
  });

program.parseAsync(process.argv).catch((err) => {
  console.error(pc.red("error:"), err instanceof Error ? err.message : err);
  process.exitCode = 1;
});
