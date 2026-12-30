import { rm } from "node:fs/promises";
import { dirname, join, relative } from "node:path";
import type { Bridge, InstallContext } from "../../core/bridge.js";
import { compose } from "../../core/frontmatter.js";
import { copySiblings, readMaybe, writeAtomic } from "../../core/fs.js";
import { MD, extract, remove, upsert } from "../../core/markers.js";
import type { InstallRecord } from "../../core/types.js";
import { isAnchorMode } from "../../core/types.js";
import { artifactPath, layout, skillDirectory } from "./paths.js";

function renderSkillFile(ctx: InstallContext): string {
  const { name, description } = ctx.skill.frontmatter;
  return compose({ name, description }, ctx.skill.body);
}

function renderPromptFile(ctx: InstallContext): string {
  const { description } = ctx.skill.frontmatter;
  const body = `${ctx.skill.body.trimEnd()}\n\nArguments: $@\n`;
  return compose({ description }, body);
}

export const closerBridge: Bridge = {
  name: "closer",
  supportedModes: ["slash", "auto", "always", "context"],
  // CLoser reads `always` from its global AGENTS.md and `context` from the
  // project's AGENTS.md — one channel per scope, never the other way round.
  scopeSupport: { always: ["global"], context: ["local"] },

  frontmatter: {
    expresses: {
      slash: ["description"],
      auto: ["name", "description"],
      always: [],
      context: [],
    },
    consequence: {
      "disable-model-invocation": "closer ignores it, so the skill stays model-invocable there",
    },
    native: ["name", "doctor", "context", "auth", "trust"],
  },

  async install(ctx) {
    const { skill, scope, mode, projectRoot } = ctx;
    const name = skill.frontmatter.name;
    const slug = skill.frontmatter.slug ?? name;
    const files: string[] = [];
    const insertions: string[] = [];
    let installRoot: string;

    if (mode === "auto") {
      const path = layout.auto!(name, scope, projectRoot);
      installRoot = dirname(path);
      await writeAtomic(path, renderSkillFile(ctx));
      files.push(relative(installRoot, path));
      await copySiblings(ctx.siblings, installRoot, files);
    } else if (mode === "slash") {
      const path = layout.slash(slug, scope, projectRoot);
      installRoot = dirname(path);
      await writeAtomic(path, renderPromptFile(ctx));
      files.push(relative(installRoot, path));
    } else {
      const anchor = artifactPath({ mode, scope, slug, name, projectRoot });
      const existing = (await readMaybe(anchor)) ?? "";
      await writeAtomic(anchor, upsert(existing, name, skill.body, MD));
      installRoot = dirname(anchor);
      insertions.push(anchor);
    }

    return {
      skill: name,
      slug,
      version: skill.frontmatter.version,
      agent: "closer",
      scope,
      mode,
      location: installRoot,
      files,
      insertions: insertions.length > 0 ? insertions : undefined,
      projectPath: scope === "local" ? projectRoot : undefined,
      installedAt: new Date().toISOString(),
    } satisfies InstallRecord;
  },

  async uninstall(record) {
    for (const rel of record.files) {
      await rm(`${record.location}/${rel}`, { force: true });
    }
    if (record.mode === "auto") {
      await rm(record.location, { force: true, recursive: true });
    }
    if (isAnchorMode(record.mode) && record.insertions) {
      for (const anchor of record.insertions) {
        const existing = (await readMaybe(anchor)) ?? "";
        const next = remove(existing, record.skill, MD).trimEnd();
        if (next.length === 0) {
          await rm(anchor, { force: true });
        } else {
          await writeAtomic(anchor, `${next}\n`);
        }
      }
    }
  },

  async preview(ctx, record) {
    if (isAnchorMode(ctx.mode)) {
      const anchor = record.insertions?.[0];
      const existing = anchor ? await readMaybe(anchor) : null;
      const current = existing ? extract(existing, record.skill, MD) : null;
      return { current, next: ctx.skill.body.trim() };
    }
    const next = ctx.mode === "slash" ? renderPromptFile(ctx) : renderSkillFile(ctx);
    const filePath = record.files[0] ? join(record.location, record.files[0]) : null;
    const current = filePath ? await readMaybe(filePath) : null;
    return { current, next };
  },

  artifactPath,
  skillDirectory,
};
