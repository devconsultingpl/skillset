import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { piBridge } from "../bridges/pi/index.js";
import { applyConfig, applyConfigToSkill } from "./template.js";
import type { ParsedSkill } from "./types.js";

it("previews the substituted install bytes, not the raw placeholders", async ({
  onTestFinished,
}) => {
  const projectRoot = await mkdtemp(join(tmpdir(), "skillset-template-"));
  onTestFinished(() => rm(projectRoot, { recursive: true, force: true }));
  const raw: ParsedSkill = {
    frontmatter: {
      name: "example",
      version: "1",
      description: "Say {{token}}",
      config: { token: "hello" },
    },
    body: "Greeting: {{token}}",
    source: "",
  };
  const ctx = { projectRoot, scope: "local", mode: "auto" } as const;
  const record = await piBridge.install({ ...ctx, skill: applyConfigToSkill(raw) });
  const { current, next } = await piBridge.preview(
    { ...ctx, skill: applyConfigToSkill(raw) },
    record,
  );
  expect(current).toContain("Greeting: hello");
  expect(current).toContain("Say hello");
  expect(next).toBe(current);
  expect((await piBridge.preview({ ...ctx, skill: raw }, record)).next).not.toBe(current);
});

describe("applyConfig", () => {
  it("substitutes known keys", () => {
    expect(applyConfig("a={{a}} b={{b}}", { a: 1, b: "x" })).toBe("a=1 b=x");
  });
  it("leaves unknown placeholders intact", () => {
    expect(applyConfig("{{x}} {{y}}", { x: 1 })).toBe("1 {{y}}");
  });
  it("noop without config", () => {
    expect(applyConfig("{{x}}")).toBe("{{x}}");
  });
});
