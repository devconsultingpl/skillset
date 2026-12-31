import { readFile } from "node:fs/promises";
import { expect, it } from "vitest";
import {
  listBundledAgents,
  listBundledSkills,
  loadBundledAgent,
  loadBundledSkill,
} from "../src/core/bundle.js";
import { loadDeclarations } from "../src/core/declarations.js";

it("pairs sibling references with auto installs on every declared harness", async () => {
  const { declarations, siblings, problems } = await loadDeclarations();
  expect(problems).toEqual([]);
  for (const name of Object.keys(siblings)) {
    if (!(await loadBundledSkill(name)).body.includes("<skill dir>")) continue;
    const installs = declarations.filter((d) => d.skill === name && d.kind !== "agent");
    const agents = installs.map((d) => d.agent);
    const auto = installs.filter((d) => d.mode === "auto").map((d) => d.agent);
    expect(new Set(auto), name).toEqual(new Set(agents));
  }
});

it("backs every review contract with review instructions and blocker accounting", async () => {
  for (const name of await listBundledSkills()) {
    const { frontmatter, body } = await loadBundledSkill(name);
    const contract = frontmatter.targets?.pi?.contract as
      | { produces?: { meta?: { artifactKind?: string } } }
      | undefined;
    if (contract?.produces?.meta?.artifactKind !== "review") continue;
    expect.soft(body.includes("blockers_count"), name).toBe(true);
    expect.soft(/^##+ .*review/im.test(body), name).toBe(true);
  }
});

it("pins only the five retrieval agents to per-harness aliases", async () => {
  const retrieval = [
    "artifacts-locator",
    "codebase-locator",
    "codebase-pattern-finder",
    "integration-scanner",
    "web-search-researcher",
  ];
  const pins: Record<string, Record<string, unknown>> = {};
  for (const name of await listBundledAgents()) {
    const { frontmatter } = await loadBundledAgent(name);
    expect(frontmatter, name).not.toHaveProperty("model");
    for (const [agent, fields] of Object.entries(frontmatter.targets ?? {})) {
      if (!fields || !("model" in fields)) continue;
      pins[name] ??= {};
      pins[name][agent] = fields.model;
    }
  }
  const aliases = { pi: "deepseek-flash", "claude-code": "haiku" };
  expect(pins).toEqual(Object.fromEntries(retrieval.map((name) => [name, aliases])));
});

it("keeps skill descriptions short and free of stale mode claims", async () => {
  for (const name of [
    "ponytail",
    "caveman",
    "declutter",
    "architect",
    "code-review",
    "appsec-review",
    "convention",
    "discover",
    "frontend-design",
    "annotate-guidance",
    "annotate-inline",
  ]) {
    const { description } = (await loadBundledSkill(name)).frontmatter;
    expect.soft(description.length, name).toBeLessThanOrEqual(260);
    expect
      .soft(description, name)
      .not.toMatch(
        /suited for always mode|slash-only|auto-activates|at session start|auto-adapts/i,
      );
  }
});

it("keeps anchor bodies within their byte budgets and retains the safety rules", async () => {
  const limits = { "standing-rules": 2600, "instruction-ownership": 1000, "context-pointer": 500 };
  for (const [name, limit] of Object.entries(limits)) {
    const { body } = await loadBundledSkill(name);
    expect(Buffer.byteLength(body), name).toBeLessThanOrEqual(limit);
  }
  const { body } = await loadBundledSkill("standing-rules");
  expect(body.match(/^## /gm)).toHaveLength(9);
  for (const rule of [
    /Co-Authored-By/,
    /Generated-With/,
    /0600/,
    /never .*VAR=\$\(/i,
    /inventory\/describe/,
    /lengths.*, hashes.*, prefixes/,
    /rotate .*leak/i,
    /\.env/,
    /\*\.key/,
    /\*\.pem/,
    /secrets\//,
    /no globs/i,
    /no `-rf`/i,
    /never chain .*cleanup/i,
  ]) {
    expect(body).toMatch(rule);
  }
});

it("covers both behavior and trigger boundaries without running model evals", async () => {
  const url = new URL("./fixtures/skill-evals/cases.json", import.meta.url);
  const cases = JSON.parse(await readFile(url, "utf8"));
  const skills = await listBundledSkills();
  const scenarios = new Map<string, string>();
  const text = expect.stringMatching(/\S/);
  expect(Array.isArray(cases)).toBe(true);
  for (const { id, kind, prompt, skill, candidates, expected } of cases) {
    expect(id).toEqual(text);
    expect(scenarios.has(id), id).toBe(false);
    expect(prompt, id).toEqual(text);
    expect(expected, id).toEqual(expect.arrayContaining([text]));
    for (const assertion of expected) expect(assertion, id).toEqual(text);
    if (kind === "behavior") {
      expect(skills).toContain(skill);
      expect(candidates).toBeUndefined();
      scenarios.set(id, skill);
    } else {
      expect(kind).toBe("trigger");
      expect(skill).toBeUndefined();
      expect(Array.isArray(candidates)).toBe(true);
      expect(new Set(candidates).size).toBeGreaterThan(1);
      for (const name of candidates) expect(skills).toContain(name);
      scenarios.set(id, candidates.sort().join("/"));
    }
  }
  expect(Object.fromEntries(scenarios)).toMatchObject({
    "convention-violation": "convention",
    "convention-clean": "convention",
    "convention-docs": "convention",
    "code-review-slash": "code-review",
    "trigger-ponytail": "builder/ponytail",
    "trigger-builder": "builder/ponytail",
    "trigger-architect": "architect/confidence",
    "trigger-confidence": "architect/confidence",
    "remediate-test": "remediate",
    "remediate-layer": "remediate",
    "comments-why": "standing-rules",
    "comments-restatement": "standing-rules",
  });
});
