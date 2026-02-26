import { describe, expect, it } from "vitest";
import { parseEnv } from "@/lib/env";

describe("env parsing", () => {
  it("defaults to local values with buddy.ai app name", () => {
    const parsed = parseEnv({} as unknown as NodeJS.ProcessEnv);

    expect(parsed.appName).toBe("buddy.ai");
    expect(parsed.geminiDefaultModel).toBe("gemini-2.0-flash");
    expect(parsed.openrouterBaseUrl).toBe("https://openrouter.ai/api/v1");
  });

  it("validates OPENROUTER_BASE_URL when provided", () => {
    const parsed = parseEnv({
      OPENROUTER_BASE_URL: "https://openrouter.ai/api/v1"
    } as unknown as NodeJS.ProcessEnv);

    expect(parsed.openrouterBaseUrl).toBe("https://openrouter.ai/api/v1");
  });
});
