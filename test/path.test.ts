import { rename, writeFile } from "node:fs/promises";
import { isAbsolute, join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { readState } from "../src/core/state.js";
import { type Sandbox, exists, makeSandbox, run } from "./helpers.js";

let sb: Sandbox;

beforeEach(async () => {
  sb = await makeSandbox("skillset-path");
  sb.env.XDG_CONFIG_HOME = join(sb.home, ".config");
});

afterEach(async () => {
  await sb.cleanup();
});

function install(agent: string, scope = "--global") {
  const args = ["install", "code-review", "--agent", agent, "--mode", "auto", scope];
  const out = run(args, sb.projectRoot, sb.env);
  expect(out.status, out.stderr).toBe(0);
}

function lookup(args: string[] = [], cwd = sb.projectRoot) {
  return run(["path", "code-review", ...args], cwd, sb.env);
}

async function location(agent: string, scope = "global") {
  const { installs } = await readState(join(sb.home, ".skillset", "state.json"));
  const record = installs.find(
    (r) => r.skill === "code-review" && r.agent === agent && r.scope === scope && r.mode === "auto",
  );
  if (!record) throw new Error(`Missing ${agent} ${scope} install`);
  return record.location;
}

describe("path", () => {
  it.each(["install", "sync"])("finds the Claude sibling directory after %s", async (command) => {
    if (command === "install") install("claude-code");
    else expect(run(["sync"], sb.projectRoot, sb.env).status).toBe(0);

    const result = lookup(["--agent", "claude-code"]);
    expect(result.status, result.stderr).toBe(0);
    const dir = result.stdout.trim();
    expect(dir).toBe(await location("claude-code"));
    expect(isAbsolute(dir)).toBe(true);
    expect(await exists(join(dir, "_helpers", "review-range.mjs"))).toBe(true);
    expect(await exists(join(dir, "templates", "review.md"))).toBe(true);
  });

  it("preserves state order within a scope and honors the agent filter", async () => {
    install("claude-code");
    install("pi");
    expect(lookup().stdout.trim()).toBe(await location("claude-code"));
    expect(lookup(["--agent", "pi"]).stdout.trim()).toBe(await location("pi"));
  });

  it("prefers this project's install, never another project's", async () => {
    install("claude-code");
    install("pi", "--local");
    expect(lookup().stdout.trim()).toBe(await location("pi", "local"));
    expect(lookup([], sb.home).stdout.trim()).toBe(await location("claude-code"));
    expect(lookup(["--agent", "pi"], sb.home).status).toBe(1);
    const local = await location("pi", "local");
    await rename(local, `${local}.old`);
    expect(lookup().stdout.trim()).toBe(await location("claude-code"));
  });

  it("skips missing directories and paths replaced by regular files", async () => {
    install("pi");
    const dir = await location("pi");
    await rename(dir, `${dir}.old`);
    expect(lookup().status).toBe(1);
    await writeFile(dir, "not a directory");
    expect(lookup().status).toBe(1);
  });

  it("does not return an agent directory as an auto skill", () => {
    const args = ["install", "task-reviewer", "--agent", "pi", "--global"];
    expect(run(args, sb.projectRoot, sb.env).status).toBe(0);
    const out = run(["path", "task-reviewer"], sb.projectRoot, sb.env);
    expect(out.status).toBe(1);
    expect(out.stdout).toBe("");
  });

  it("keeps stdout empty and suggests an auto install for slash-only records", () => {
    const args = ["install", "confidence", "--agent", "pi", "--mode", "slash", "--global"];
    expect(run(args, sb.projectRoot, sb.env).status).toBe(0);
    const out = run(["path", "confidence"], sb.projectRoot, sb.env);
    expect(out.status).toBe(1);
    expect(out.stdout).toBe("");
    expect(out.stderr).toContain("skillset install confidence --mode auto");
  });
});
