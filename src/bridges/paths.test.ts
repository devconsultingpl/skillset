import { mkdtemp, rm } from "node:fs/promises";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import * as claudeCode from "./claude-code/paths.js";
import * as closer from "./closer/paths.js";
import * as copilot from "./copilot/paths.js";
import * as opencode from "./opencode/paths.js";
import * as pi from "./pi/paths.js";

/**
 * Path assertions live beside the bridge that owns them (slice 2e): a harness's
 * locations are its business, and the core has no opinion to test.
 */
const at = {
  "claude-code": claudeCode,
  pi,
  opencode,
  copilot,
} as const;

describe("each bridge's slash path", () => {
  it("claude-code global → ~/.claude/commands/<slug>.md", () => {
    expect(at["claude-code"].layout.slash("confidence", "global", "/p")).toBe(
      join(homedir(), ".claude", "commands", "confidence.md"),
    );
  });
  it("pi global → ~/.pi/agent/prompts/<slug>.md", () => {
    expect(at.pi.layout.slash("confidence", "global", "/p")).toBe(
      join(homedir(), ".pi", "agent", "prompts", "confidence.md"),
    );
  });
  it("opencode global → ~/.config/opencode/commands/<slug>.md", () => {
    expect(at.opencode.layout.slash("confidence", "global", "/p")).toBe(
      join(homedir(), ".config", "opencode", "commands", "confidence.md"),
    );
  });
  it("copilot local → .github/prompts/<slug>.prompt.md", () => {
    expect(at.copilot.layout.slash("confidence", "local", "/p")).toBe(
      join("/p", ".github", "prompts", "confidence.prompt.md"),
    );
  });
});

describe("each bridge's auto path", () => {
  it("claude-code → skills/<name>/SKILL.md", () => {
    expect(at["claude-code"].layout.auto?.("confidence", "local", "/p")).toBe(
      join("/p", ".claude", "skills", "confidence", "SKILL.md"),
    );
  });
  it("pi global → ~/.pi/agent/skills/<name>/SKILL.md", () => {
    expect(at.pi.layout.auto?.("confidence", "global", "/p")).toBe(
      join(homedir(), ".pi", "agent", "skills", "confidence", "SKILL.md"),
    );
  });
  it("opencode local → .opencode/skills/<name>/SKILL.md", () => {
    expect(at.opencode.layout.auto?.("confidence", "local", "/p")).toBe(
      join("/p", ".opencode", "skills", "confidence", "SKILL.md"),
    );
  });
  it("copilot has no auto", () => {
    expect(at.copilot.layout.auto).toBeUndefined();
  });
});

describe("each bridge's always anchor", () => {
  it("claude-code local → .claude/settings.json", () => {
    expect(at["claude-code"].layout.always("local", "/p")).toBe(
      join("/p", ".claude", "settings.json"),
    );
  });
  it("pi local → .pi/APPEND_SYSTEM.md", () => {
    expect(at.pi.layout.always("local", "/p")).toBe(join("/p", ".pi", "APPEND_SYSTEM.md"));
  });
  it("opencode local → AGENTS.md at project root", () => {
    expect(at.opencode.layout.always("local", "/p")).toBe(join("/p", "AGENTS.md"));
  });
  it("copilot local → .github/copilot-instructions.md", () => {
    expect(at.copilot.layout.always("local", "/p")).toBe(
      join("/p", ".github", "copilot-instructions.md"),
    );
  });
});

describe("artifactPath", () => {
  it("rejects auto for a bridge that has none", () => {
    expect(() =>
      copilot.artifactPath({
        mode: "auto",
        scope: "local",
        slug: "c",
        name: "c",
        projectRoot: "/p",
      }),
    ).toThrow(/auto/);
  });
});

describe("skillDirectory — where declared siblings can go", () => {
  const at2 = (bridge: string, mode: "slash" | "auto" | "always") =>
    at[bridge as keyof typeof at].skillDirectory({
      mode,
      name: "x",
      scope: "local",
      projectRoot: "/p",
    });

  it("auto writes a per-skill directory in every bridge that has one", () => {
    expect(at2("pi", "auto")).toBe(join("/p", ".pi", "skills", "x"));
    expect(at2("claude-code", "auto")).toBe(join("/p", ".claude", "skills", "x"));
    expect(at2("opencode", "auto")).toBe(join("/p", ".opencode", "skills", "x"));
  });

  it("claude-code always writes one too — that is this harness's own behaviour", () => {
    // Formerly a `agent === "claude-code"` test inside the core installer; it
    // belongs here because it is derived from what this harness does (it writes
    // a skill file beside the settings hook), not from a rule the core holds.
    expect(at2("claude-code", "always")).toBe(join("/p", ".claude", "skills", "x"));
  });

  it("slash and always have nowhere to put a sibling elsewhere", () => {
    expect(at2("pi", "slash")).toBeNull();
    expect(at2("pi", "always")).toBeNull();
    expect(at2("opencode", "slash")).toBeNull();
    expect(at2("opencode", "always")).toBeNull();
    expect(at2("claude-code", "slash")).toBeNull();
  });

  it("a bridge with no auto mode never has one", () => {
    expect(at2("copilot", "slash")).toBeNull();
    expect(at2("copilot", "always")).toBeNull();
  });
});

describe("closer's paths", () => {
  const prior = process.env.XDG_CONFIG_HOME;
  let xdg: string;
  let root: string;

  beforeEach(async () => {
    xdg = await mkdtemp(join(tmpdir(), "skillset-paths-xdg-"));
    root = await mkdtemp(join(tmpdir(), "skillset-paths-root-"));
    process.env.XDG_CONFIG_HOME = xdg;
  });

  afterEach(async () => {
    if (prior === undefined) Reflect.deleteProperty(process.env, "XDG_CONFIG_HOME");
    else process.env.XDG_CONFIG_HOME = prior;
    await rm(xdg, { recursive: true, force: true });
    await rm(root, { recursive: true, force: true });
  });

  it("auto global and local, XDG_CONFIG_HOME honored", () => {
    const opts = { mode: "auto" as const, slug: "s", name: "x", projectRoot: root };
    expect(closer.artifactPath({ ...opts, scope: "global" })).toBe(
      join(xdg, "closer", "skills", "x", "SKILL.md"),
    );
    expect(closer.artifactPath({ ...opts, scope: "local" })).toBe(
      join(root, ".closer", "skills", "x", "SKILL.md"),
    );
  });

  it("falls back to ~/.config when XDG_CONFIG_HOME is unset", () => {
    Reflect.deleteProperty(process.env, "XDG_CONFIG_HOME");
    expect(closer.layout.slash("sk-x", "global", root)).toBe(
      join(homedir(), ".config", "closer", "prompts", "sk-x.md"),
    );
  });

  it("slash mirrors under prompts/ at both scopes", () => {
    expect(closer.layout.slash("sk-x", "global", root)).toBe(
      join(xdg, "closer", "prompts", "sk-x.md"),
    );
    expect(closer.layout.slash("sk-x", "local", root)).toBe(
      join(root, ".closer", "prompts", "sk-x.md"),
    );
  });

  it("always is global-only and context is local-only", () => {
    expect(closer.layout.always("global", root)).toBe(join(xdg, "closer", "AGENTS.md"));
    expect(() => closer.layout.always("local", root)).toThrow(/only at global scope/);
    expect(closer.layout.context?.("local", root)).toBe(join(root, "AGENTS.md"));
    expect(() => closer.layout.context?.("global", root)).toThrow(/only at local scope/);
    expect(() =>
      closer.artifactPath({
        mode: "always",
        scope: "local",
        slug: "s",
        name: "x",
        projectRoot: root,
      }),
    ).toThrow(/--mode context/);
    expect(() =>
      closer.artifactPath({
        mode: "context",
        scope: "global",
        slug: "s",
        name: "x",
        projectRoot: root,
      }),
    ).toThrow(/--mode always/);
  });

  it("siblings land in a directory only for auto", () => {
    const opts = { name: "x", projectRoot: root };
    expect(closer.skillDirectory({ ...opts, mode: "auto", scope: "global" })).toBe(
      join(xdg, "closer", "skills", "x"),
    );
    expect(closer.skillDirectory({ ...opts, mode: "auto", scope: "local" })).toBe(
      join(root, ".closer", "skills", "x"),
    );
    expect(closer.skillDirectory({ ...opts, mode: "slash", scope: "global" })).toBeNull();
    expect(closer.skillDirectory({ ...opts, mode: "always", scope: "global" })).toBeNull();
    expect(closer.skillDirectory({ ...opts, mode: "context", scope: "local" })).toBeNull();
  });
});
