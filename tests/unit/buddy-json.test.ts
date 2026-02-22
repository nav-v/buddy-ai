import { describe, expect, it } from "vitest";
import { parseBuddyJsonResponse } from "@/lib/llm/provider";

describe("Buddy JSON parsing", () => {
  it("parses valid JSON payload", () => {
    const payload = parseBuddyJsonResponse(
      JSON.stringify({
        advice: "Use a narrower prompt.",
        next_step_prompt: "State your objective in one sentence.",
        memory_update: { should_update: true, summary: "User shifted from broad to specific planning." },
        resource_paths: ["content/literacy/modules/module.template.md"],
        reason: "Specificity improved."
      })
    );

    expect(payload.advice).toBe("Use a narrower prompt.");
    expect(payload.memory_update.should_update).toBe(true);
  });

  it("falls back safely for invalid JSON", () => {
    const payload = parseBuddyJsonResponse("this is not json");

    expect(payload.advice).toBe("no advice");
    expect(payload.memory_update.should_update).toBe(false);
  });

  it("accepts explicit no-advice payload", () => {
    const payload = parseBuddyJsonResponse(
      JSON.stringify({
        advice: "no advice",
        next_step_prompt: "",
        memory_update: { should_update: false, summary: null },
        resource_paths: [],
        reason: "trivial message"
      })
    );

    expect(payload.advice).toBe("no advice");
  });
});
