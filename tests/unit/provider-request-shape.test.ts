import { describe, expect, it } from "vitest";
import { buildBuddyRequestPayload } from "@/lib/llm/provider";

describe("provider request shaping", () => {
  it("maps reasoning and search flags to payload", () => {
    const payload = buildBuddyRequestPayload({
      model: "gemini-2.0-flash",
      reasoning: true,
      reasoningLevel: "standard",
      search: true,
      deepResearch: false,
      userMessage: "Help me use AI better",
      history: [],
      systemPrompt: "system"
    });

    const generationConfig = payload.generationConfig as { thinkingConfig?: { thinkingBudget?: number } };
    expect(generationConfig.thinkingConfig?.thinkingBudget).toBe(1024);
    expect(payload.tools).toBeDefined();
  });
});
