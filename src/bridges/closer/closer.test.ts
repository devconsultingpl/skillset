import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { fileExists } from "../../core/fs.js";
import { parseSkill } from "../../core/parse.js";
import type { SiblingFile } from "../../core/types.js";
import { closerBridge } from "./index.js";

const SKILL_SRC = `---
name: confidence
version: "0.1.0"
description: planning loop
slug: sk-confidence
---
Body text.
`;

const OVERRIDE_SRC = `---
name: confidence
version: "0.1.0"
description: planning loop
slug: sk-confidence
targets:
  closer:
    allowed-tools: Read
---
Body text.
`;

let projectRoot: string;
let xdg: string;
const priorXdg = process.env.XDG_CONFIG_HOME;

beforeEach(async () => {
  projectRoot = await mkdtemp(join(tmpdir(), "skillset-closer-"));
  xdg = await mkdtemp(join(tmpdir(), "skillset-closer-xdg-"));
  process.env.XDG_CONFIG_HOME = xdg;
});

afterEach(async () => {
  if (priorXdg === undefined) Reflect.deleteProperty(process.env, "XDG_CONFIG_HOME");
  else process.env.XDG_CONFIG_HOME = priorXdg;
  await rm(projectRoot, { recursive: true, force: true });
  await rm(xdg, { recursive: true, force: true });
});

describe("closer declaration", () => {
  it("declares the field sets and the five native commands", () => {
    expect(closerBridge.frontmatter.expresses).toEqual({
      slash: ["description"],
      auto: ["name", "description"],
      always: [],
      context: [],
    });
    expect(closerBridge.frontmatter.native).toEqual(["name", "doctor", "context", "auth", "trust"]);
    expect(closerBridge.frontmatter.consequence?.["disable-model-invocation"]).toContain(
      "stays model-invocable",
    );
  });

  it("declares the two scope-limited modes and no agents capability", () => {
    expect(closerBridge.scopeSupport).toEqual({ always: ["global"], context: ["local"] });
    expect(closerBridge.agents).toBeUndefined();
  });
});

describe("closer install", () => {
  it("auto writes SKILL.md with name + description only, ignoring targets.closer", async () => {
    const rec = await closerBridge.install({
      skill: parseSkill(OVERRIDE_SRC),
      scope: "local",
      mode: "auto",
      projectRoot,
    });
    const p = join(projectRoot, ".closer", "skills", "confidence", "SKILL.md");
    expect(rec.location).toBe(join(projectRoot, ".closer", "skills", "confidence"));
    expect(rec.files).toEqual(["SKILL.md"]);
    expect(await readFile(p, "utf8")).toBe(
      "---\nname: confidence\ndescription: planning loop\n---\n\nBody text.\n",
    );
    const plain = await closerBridge.install({
      skill: parseSkill(SKILL_SRC),
      scope: "global",
      mode: "auto",
      projectRoot,
    });
    expect(await readFile(join(plain.location, "SKILL.md"), "utf8")).toBe(
      await readFile(p, "utf8"),
    );
  });

  it("auto copies declared siblings beside SKILL.md and removes the directory on uninstall", async () => {
    const source = join(projectRoot, "helper.mjs");
    await writeFile(source, "export const x = 1;\n");
    const siblings: SiblingFile[] = [{ rel: "_helpers/helper.mjs", source }];
    const rec = await closerBridge.install({
      skill: parseSkill(SKILL_SRC),
      scope: "local",
      mode: "auto",
      projectRoot,
      siblings,
    });
    const helper = join(rec.location, "_helpers", "helper.mjs");
    expect(await readFile(helper, "utf8")).toBe("export const x = 1;\n");
    expect(rec.files).toEqual(["SKILL.md", "_helpers/helper.mjs"]);
    await closerBridge.uninstall(rec);
    expect(await fileExists(rec.location)).toBe(false);
  });

  it("slash writes the prompt with description only and the Arguments: $@ slot", async () => {
    const rec = await closerBridge.install({
      skill: parseSkill(SKILL_SRC),
      scope: "global",
      mode: "slash",
      projectRoot,
    });
    const p = join(xdg, "closer", "prompts", "sk-confidence.md");
    expect(rec.location).toBe(join(xdg, "closer", "prompts"));
    expect(await readFile(p, "utf8")).toBe(
      "---\ndescription: planning loop\n---\n\nBody text.\n\nArguments: $@\n",
    );
    await closerBridge.uninstall(rec);
    expect(await fileExists(p)).toBe(false);
  });

  it("always writes a marker block into the global AGENTS.md, preserving outside prose", async () => {
    const anchor = join(xdg, "closer", "AGENTS.md");
    await mkdir(join(xdg, "closer"), { recursive: true });
    await writeFile(anchor, "my own rules\n");
    const rec = await closerBridge.install({
      skill: parseSkill(SKILL_SRC),
      scope: "global",
      mode: "always",
      projectRoot,
    });
    expect(rec.insertions).toEqual([anchor]);
    const after = await readFile(anchor, "utf8");
    expect(after).toContain("my own rules");
    expect(after).toContain("skillset:begin confidence");
    expect(after).toContain("Body text.");
    await closerBridge.uninstall(rec);
    expect(await readFile(anchor, "utf8")).toBe("my own rules\n");
  });

  it("context writes a marker block into the project AGENTS.md and deletes it when left empty", async () => {
    const rec = await closerBridge.install({
      skill: parseSkill(SKILL_SRC),
      scope: "local",
      mode: "context",
      projectRoot,
    });
    const anchor = join(projectRoot, "AGENTS.md");
    expect(rec.insertions).toEqual([anchor]);
    expect(rec.projectPath).toBe(projectRoot);
    expect(await readFile(anchor, "utf8")).toContain("skillset:begin confidence");
    await closerBridge.uninstall(rec);
    expect(await fileExists(anchor)).toBe(false);
  });

  it("preview compares the marker interior for anchor modes and the file bytes otherwise", async () => {
    const anchorRec = await closerBridge.install({
      skill: parseSkill(SKILL_SRC),
      scope: "local",
      mode: "context",
      projectRoot,
    });
    const previewAnchor = await closerBridge.preview(
      { skill: parseSkill(SKILL_SRC), scope: "local", mode: "context", projectRoot },
      anchorRec,
    );
    expect(previewAnchor.current).toBe("Body text.");
    expect(previewAnchor.next).toBe("Body text.");

    const autoRec = await closerBridge.install({
      skill: parseSkill(SKILL_SRC),
      scope: "local",
      mode: "auto",
      projectRoot,
    });
    const previewAuto = await closerBridge.preview(
      { skill: parseSkill(SKILL_SRC), scope: "local", mode: "auto", projectRoot },
      autoRec,
    );
    expect(previewAuto.current).toBe(previewAuto.next);
  });
});
