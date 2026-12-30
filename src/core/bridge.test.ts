import { describe, expect, it } from "vitest";
import type { Bridge } from "./bridge.js";
import { modesByScope, supportsScope } from "./bridge.js";

const bridge = (scopeSupport?: Bridge["scopeSupport"]): Bridge =>
  ({
    name: "probe",
    supportedModes: ["slash", "auto", "always", "context"],
    scopeSupport,
  }) as Bridge;

describe("scope support", () => {
  it("accepts both scopes when a mode declares no restriction", () => {
    expect(supportsScope(bridge(), "always", "local")).toBe(true);
    expect(supportsScope(bridge(), "context", "global")).toBe(true);
  });

  it("refuses a scope a mode excludes", () => {
    const limited = bridge({ always: ["global"], context: ["local"] });
    expect(supportsScope(limited, "always", "local")).toBe(false);
    expect(supportsScope(limited, "always", "global")).toBe(true);
    expect(supportsScope(limited, "context", "global")).toBe(false);
    expect(supportsScope(limited, "slash", "local")).toBe(true);
  });

  it("lists the modes per scope, requested scope first", () => {
    const limited = bridge({ always: ["global"], context: ["local"] });
    expect(modesByScope(limited, "local")).toBe(
      "local: slash, auto, context; global: slash, auto, always",
    );
    expect(modesByScope(limited, "global")).toBe(
      "global: slash, auto, always; local: slash, auto, context",
    );
  });
});
