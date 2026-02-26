import { describe, expect, it } from "vitest";
import { buildBuddyPrompt } from "@/server/prompt";

describe("buddy prompt builder", () => {
  it("appends runtime context to the editable prompt file", async () => {
    const built = await buildBuddyPrompt({
      pastInteractions: "user: help\nassistant: try specifying output format",
      uiContextSummary: '{"selectedModel":"gemini-3-flash-preview"}'
    });

    expect(built).toContain("You are Buddy");
    expect(built).toContain("## Runtime Context (Appended by System)");
    expect(built).toContain("user: help");
    expect(built).toContain("selectedModel");
  });
});
