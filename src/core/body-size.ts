export const ALWAYS_WARN_CHARS_DEFAULT = 3000;

export function alwaysWarnChars(): number {
  const raw = process.env.SKILLSET_ALWAYS_WARN_CHARS;
  if (!raw) return ALWAYS_WARN_CHARS_DEFAULT;
  const n = Number.parseInt(raw, 10);
  return Number.isFinite(n) && n > 0 ? n : ALWAYS_WARN_CHARS_DEFAULT;
}

export function bodyCharCount(body: string): number {
  return body.replace(/\s+$/, "").length;
}

export function anchorBodyWarning(skillName: string, body: string): string | null {
  const n = bodyCharCount(body);
  const limit = alwaysWarnChars();
  if (n <= limit) return null;
  return `warning: ${skillName} body is ${n} chars (>${limit}); anchor-mode artifacts (always, context) load every session. Trim the body or move detail to slash/auto.`;
}
