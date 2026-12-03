import { realpathSync } from "node:fs";
import { readFile, readdir } from "node:fs/promises";
import { basename, join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { type Sandbox, exists, makeSandbox, run } from "./helpers.js";

let sb: Sandbox;

beforeEach(async () => {
  sb = await makeSandbox("skillset-suggest");
});

afterEach(async () => {
  await sb.cleanup();
});

const queue = () => join(sb.home, ".skillset", "suggestions.jsonl");

const entries = async () =>
  (await readFile(queue(), "utf8"))
    .trim()
    .split("\n")
    .map((line) => JSON.parse(line));

describe("suggest", () => {
  it("creates the queue and records the message with the invoking project", async () => {
    const out = run(["suggest", "the review needs a fixture"], sb.projectRoot, sb.env);
    expect(out.status).toBe(0);

    const written = await entries();
    expect(written).toHaveLength(1);
    const [entry] = written;
    expect(entry.suggestion).toBe("the review needs a fixture");
    expect(entry.cwd).toBe(realpathSync(sb.projectRoot));
    expect(entry.at).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/);
    expect(entry).not.toHaveProperty("session");
  });

  it("appends rather than rewrites, and joins unquoted words", async () => {
    run(["suggest", "first"], sb.projectRoot, sb.env);
    expect(run(["suggest", "second", "one"], sb.projectRoot, sb.env).status).toBe(0);

    const written = await entries();
    expect(written.map((e) => e.suggestion)).toEqual(["first", "second one"]);
  });

  it("records the session key when the environment carries one", async () => {
    const out = run(["suggest", "with a session"], sb.projectRoot, {
      ...sb.env,
      CLAUDE_CODE_SESSION_ID: "sess-123",
    });
    expect(out.status).toBe(0);
    const [entry] = await entries();
    expect(entry.session).toBe("sess-123");
  });

  it("refuses a whitespace-only message and writes nothing", async () => {
    const out = run(["suggest", "   "], sb.projectRoot, sb.env);
    expect(out.status).toBe(1);
    expect(out.stderr).toMatch(/suggest: nothing to record/);
    expect(await exists(queue())).toBe(false);
  });

  it("names the ownership boundary on the write it confirms", async () => {
    const out = run(["suggest", "a bundled body"], sb.projectRoot, sb.env);
    expect(out.stdout).toMatch(/skillset-owned content only/);
  });

  it("lists the queue numbered, with the filing project", async () => {
    run(["suggest", "first"], sb.projectRoot, sb.env);
    run(["suggest", "second"], sb.projectRoot, sb.env);
    const out = run(["suggest", "--list"], sb.projectRoot, sb.env);
    expect(out.status).toBe(0);
    expect(out.stdout).toMatch(/^1\s+.*first$/m);
    expect(out.stdout).toMatch(/^2\s+.*second$/m);
    expect(out.stdout).toContain(basename(realpathSync(sb.projectRoot)));
  });

  it("lists nothing as empty rather than failing", async () => {
    const out = run(["suggest", "--list"], sb.projectRoot, sb.env);
    expect(out.status).toBe(0);
    expect(out.stdout).toMatch(/queue empty/);
  });

  it("--list --json emits the entries as one array", async () => {
    run(["suggest", "first"], sb.projectRoot, sb.env);
    run(["suggest", "second"], sb.projectRoot, sb.env);
    const out = run(["suggest", "--list", "--json"], sb.projectRoot, sb.env);
    expect(out.status).toBe(0);
    expect(JSON.parse(out.stdout).map((e: { suggestion: string }) => e.suggestion)).toEqual([
      "first",
      "second",
    ]);
  });

  it("--drop removes only the named entries, keeps the rest byte-for-byte, and backs the file up", async () => {
    run(["suggest", "first"], sb.projectRoot, sb.env);
    run(["suggest", "second"], sb.projectRoot, sb.env);
    run(["suggest", "third"], sb.projectRoot, sb.env);
    const before = (await readFile(queue(), "utf8")).split("\n");

    const out = run(["suggest", "--drop", "2"], sb.projectRoot, sb.env);
    expect(out.status).toBe(0);
    expect((await entries()).map((e) => e.suggestion)).toEqual(["first", "third"]);

    const after = (await readFile(queue(), "utf8")).split("\n");
    expect(after).toEqual([before[0], before[2], ""]);

    const backups = (await readdir(join(sb.home, ".skillset"))).filter((f) =>
      f.startsWith("suggestions.jsonl.bak-"),
    );
    expect(backups).toHaveLength(1);
    expect(await readFile(join(sb.home, ".skillset", backups[0]), "utf8")).toBe(before.join("\n"));
  });

  it("--drop of an absent entry refuses the whole operation", async () => {
    run(["suggest", "only"], sb.projectRoot, sb.env);
    const before = await readFile(queue(), "utf8");

    const out = run(["suggest", "--drop", "1,4"], sb.projectRoot, sb.env);
    expect(out.status).toBe(2);
    expect(out.stderr).toMatch(/no entry 4/);
    expect(await readFile(queue(), "utf8")).toBe(before);
    const leftovers = (await readdir(join(sb.home, ".skillset"))).filter((f) =>
      f.startsWith("suggestions.jsonl.bak-"),
    );
    expect(leftovers).toEqual([]);
  });

  it("--drop rejects a non-numeric selector", async () => {
    const out = run(["suggest", "--drop", "second"], sb.projectRoot, sb.env);
    expect(out.status).toBe(2);
    expect(out.stderr).toMatch(/1-based/);
  });
});
