import { homedir } from "node:os";
import { isAbsolute, join } from "node:path";
import type { ArtifactPathOptions, SkillDirectoryOptions } from "../../core/bridge.js";
import type { Scope } from "../../core/types.js";
import type { Layout } from "../_shared/paths.js";
import { resolveArtifactPath, resolveSkillDirectory } from "../_shared/paths.js";

/** Every path this harness reads, in one place. CLoser resolves its config root
 * from `XDG_CONFIG_HOME` with `~/.config` as the fallback; a relative value is
 * ignored, as the XDG spec asks. */
function configHome(): string {
  const xdg = process.env.XDG_CONFIG_HOME?.trim();
  return xdg && isAbsolute(xdg) ? xdg : join(homedir(), ".config");
}

function base(scope: Scope, projectRoot: string): string {
  return scope === "global" ? join(configHome(), "closer") : join(projectRoot, ".closer");
}

export const layout: Layout = {
  slash(slug, scope, root) {
    return join(base(scope, root), "prompts", `${slug}.md`);
  },
  auto(name, scope, root) {
    return join(base(scope, root), "skills", name, "SKILL.md");
  },
  always(scope, root) {
    if (scope !== "global") {
      throw new Error(
        'closer supports mode "always" only at global scope (--scope global); the project channel is --mode context',
      );
    }
    return join(base(scope, root), "AGENTS.md");
  },
  context(scope, root) {
    if (scope !== "local") {
      throw new Error(
        'closer supports mode "context" only at local scope (--scope local); the global channel is --mode always',
      );
    }
    return join(root, "AGENTS.md");
  },
};

export const artifactPath = (opts: ArtifactPathOptions): string =>
  resolveArtifactPath(layout, opts);

export function skillDirectory(opts: SkillDirectoryOptions): string | null {
  return resolveSkillDirectory(layout, opts);
}
