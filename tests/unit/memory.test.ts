import { describe, expect, it } from "vitest";
import { estimateMemorySignificance, shouldPersistBuddyMemory } from "@/server/memory";

describe("Buddy memory gate", () => {
  it("rejects trivial updates", () => {
    const result = shouldPersistBuddyMemory({
      technique: "",
      advice: "no advice",
      next_step_prompt: "",
      skip_ai_flag: { flagged: false, trigger: null, reason: null },
      memory_update: {
        should_update: true,
        summary: "small"
      },
      resource_paths: [],
      highlight_controls: [],
      reason: "none"
    });

    expect(result).toBe(false);
  });

  it("accepts substantial updates", () => {
    const result = shouldPersistBuddyMemory({
      technique: "Structured Prompting",
      advice: "x",
      next_step_prompt: "y",
      skip_ai_flag: { flagged: false, trigger: null, reason: null },
      memory_update: {
        should_update: true,
        summary: "Learner now consistently verifies model outputs and requests confidence bounds."
      },
      resource_paths: [],
      highlight_controls: [],
      reason: "substantial"
    });

    expect(result).toBe(true);
    expect(estimateMemorySignificance("This is a long meaningful summary about new behavior.")).toBeGreaterThan(0.3);
  });
});
