import { appendFile, copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { basename, dirname } from "node:path";
import pc from "picocolors";
import { envSessionKey } from "../bridges/index.js";
import { suggestionsFilePath } from "../core/locations.js";

interface QueueEntry {
  at?: string;
  cwd?: string;
  session?: string;
  suggestion: string;
}

async function readQueue(): Promise<{ raw: string[]; entries: QueueEntry[] }> {
  const text = await readFile(suggestionsFilePath(), "utf8").catch(() => "");
  const raw = text.split("\n").filter((line) => line.trim().length > 0);
  const entries = raw.map((line) => {
    try {
      return JSON.parse(line) as QueueEntry;
    } catch {
      return { suggestion: line };
    }
  });
  return { raw, entries };
}

export async function suggest(message: string): Promise<number> {
  const suggestion = message.trim();
  if (suggestion.length === 0) {
    console.error(
      pc.red("error"),
      'suggest: nothing to record — pass "what should change, and why", or read the queue with --list',
    );
    return 1;
  }

  const session = envSessionKey();
  const entry = {
    at: new Date().toISOString(),
    cwd: process.cwd(),
    ...(session ? { session } : {}),
    suggestion,
  };
  const path = suggestionsFilePath();
  await mkdir(dirname(path), { recursive: true });
  await appendFile(path, `${JSON.stringify(entry)}\n`, "utf8");
  console.log(pc.green("suggested"), pc.dim(path));
  console.log(
    pc.dim(
      "  skillset-owned content only — a project's own `.pi/skills` or `.claude/skills` is edited there, never queued",
    ),
  );
  return 0;
}

export async function listQueue(opts: { json?: boolean } = {}): Promise<number> {
  const { entries } = await readQueue();
  if (opts.json) {
    console.log(JSON.stringify(entries, null, 2));
    return 0;
  }
  if (entries.length === 0) {
    console.log(pc.dim("queue empty"), pc.dim(suggestionsFilePath()));
    return 0;
  }
  const width = String(entries.length).length;
  entries.forEach((entry, index) => {
    const from = (entry.cwd ? basename(entry.cwd) : "?").padEnd(20);
    console.log(`${String(index + 1).padStart(width)}  ${pc.dim(from)}  ${entry.suggestion}`);
  });
  return 0;
}

export async function dropFromQueue(spec: string): Promise<number> {
  const indices = spec.split(",").map((part) => Number.parseInt(part.trim(), 10));
  if (indices.some((n) => !Number.isInteger(n) || n < 1)) {
    console.error(
      pc.red("error"),
      "suggest: --drop wants comma-separated entry numbers, 1-based as --list prints them",
    );
    return 2;
  }
  const drop = [...new Set(indices)].sort((a, b) => a - b);
  const { raw, entries } = await readQueue();
  const missing = drop.filter((n) => n > raw.length);
  if (missing.length > 0) {
    console.error(
      pc.red("error"),
      `suggest: no entr${missing.length === 1 ? "y" : "ies"} ${missing.join(", ")} — the queue holds ${raw.length}`,
    );
    return 2;
  }

  const path = suggestionsFilePath();
  const stamp = new Date()
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d+Z$/, "Z");
  const backup = `${path}.bak-${stamp}`;
  await copyFile(path, backup);

  const removed = new Set(drop.map((n) => n - 1));
  const kept = raw.filter((_, index) => !removed.has(index));
  await writeFile(path, kept.length > 0 ? `${kept.join("\n")}\n` : "", "utf8");

  for (const n of drop)
    console.log(pc.yellow("dropped"), pc.dim(`#${n}`), entries[n - 1]?.suggestion ?? "");
  console.log(
    pc.green("kept"),
    `${kept.length} entr${kept.length === 1 ? "y" : "ies"}`,
    pc.dim(backup),
  );
  return 0;
}
