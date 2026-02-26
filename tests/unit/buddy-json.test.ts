import { describe, expect, it } from "vitest";
import { parseBuddyJsonResponse } from "@/lib/llm/provider";

describe("Buddy JSON parsing", () => {
  it("parses valid JSON payload", () => {
    const payload = parseBuddyJsonResponse(
      JSON.stringify({
        technique: "Specificity",
        advice: "Use a narrower prompt.",
        next_step_prompt: "State your objective in one sentence.",
        skip_ai_flag: { flagged: false, trigger: null, reason: null },
        highlight_controls: ["reasoning"],
        reason: "Specificity improved."
      })
    );

    expect(payload.advice).toBe("Use a narrower prompt.");
    expect(payload.highlight_controls).toEqual(["reasoning"]);
  });

  it("falls back safely for invalid JSON", () => {
    const payload = parseBuddyJsonResponse("this is not json");

    expect(payload.advice).toBe("no advice");
    expect(payload.highlight_controls).toEqual([]);
  });

  it("accepts explicit no-advice payload", () => {
    const payload = parseBuddyJsonResponse(
      JSON.stringify({
        technique: "",
        advice: "no advice",
        next_step_prompt: "",
        skip_ai_flag: { flagged: false, trigger: null, reason: null },
        highlight_controls: [],
        reason: "trivial message"
      })
    );

    expect(payload.advice).toBe("no advice");
  });
});
