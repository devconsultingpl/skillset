import { stat } from "node:fs/promises";
import { isAbsolute } from "node:path";
import { fileExists } from "../core/fs.js";
import { readState } from "../core/state.js";

export async function skillPath(name: string, opts: { agents?: string[] } = {}): Promise<number> {
  const { installs } = await readState();
  const candidates = installs.filter(
    (r) =>
      r.skill === name &&
      r.kind !== "agent" &&
      r.mode === "auto" &&
      (!opts.agents?.length || opts.agents.includes(r.agent)),
  );
  const cwd = process.cwd();
  const local = candidates.filter((r) => r.projectPath === cwd);
  const global = candidates.filter((r) => r.scope === "global" && r.projectPath === undefined);
  for (const { location } of [...local, ...global]) {
    if (!isAbsolute(location) || /[\r\n]/.test(location) || !(await fileExists(location))) continue;
    try {
      if (!(await stat(location)).isDirectory()) continue;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") continue;
      throw error;
    }
    console.log(location);
    return 0;
  }
  console.error(
    `No auto directory for ${name}. Try: skillset install ${name} --mode auto --agent <agents>`,
  );
  return 1;
}
