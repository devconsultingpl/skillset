import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ALWAYS_WARN_CHARS_DEFAULT,
  alwaysWarnChars,
  anchorBodyWarning,
  bodyCharCount,
} from "./body-size.js";

describe("bodyCharCount", () => {
  it("counts characters including leading and internal whitespace, not UTF-8 bytes", () => {
    expect(bodyCharCount(" é\n\nx\t \n")).toBe(5);
  });

  it("returns zero for empty and whitespace-only bodies", () => {
    expect(bodyCharCount("")).toBe(0);
    expect(bodyCharCount("\n\n  \n")).toBe(0);
  });
});

describe("anchorBodyWarning", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it.each([undefined, "", "nope", "0", "-5", "9".repeat(400)])(
    "uses the default for absent or invalid limits (%#)",
    (value) => {
      vi.stubEnv("SKILLSET_ALWAYS_WARN_CHARS", value);
      expect(alwaysWarnChars()).toBe(ALWAYS_WARN_CHARS_DEFAULT);
      expect(ALWAYS_WARN_CHARS_DEFAULT).toBe(3000);
    },
  );

  it("warns for a single long line but not the exact limit", () => {
    vi.stubEnv("SKILLSET_ALWAYS_WARN_CHARS", undefined);
    expect(anchorBodyWarning("rules", "x".repeat(3000))).toBeNull();
    expect(anchorBodyWarning("rules", "x".repeat(3001))).toContain("3001 chars (>3000)");
  });

  it("honors the override and reports both measured length and limit", () => {
    vi.stubEnv("SKILLSET_ALWAYS_WARN_CHARS", "3");
    expect(anchorBodyWarning("rules", "abc \n")).toBeNull();
    expect(anchorBodyWarning("rules", "abcd \n")).toMatch(
      /^warning: rules body is 4 chars \(>3\);/,
    );
  });
});
