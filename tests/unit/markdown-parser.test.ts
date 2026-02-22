import { describe, expect, it } from "vitest";
import { parseLiteracyModuleContent } from "@/server/markdown";

describe("markdown parser", () => {
  it("parses valid module frontmatter", () => {
    const parsed = parseLiteracyModuleContent(
      `---
id: "m-1"
title: "Test"
proficiency_range: "10-20"
learning_goals:
  - "goal"
grading_signals:
  - "signal"
resource_paths:
  - "content/literacy/resources/resources.template.md"
---

body`,
      "content/literacy/modules/test.md"
    );

    expect(parsed.id).toBe("m-1");
    expect(parsed.learning_goals).toEqual(["goal"]);
  });

  it("throws when id or title is missing", () => {
    expect(() =>
      parseLiteracyModuleContent(
        `---
proficiency_range: "10-20"
learning_goals: []
grading_signals: []
resource_paths: []
---
`,
        "content/literacy/modules/invalid.md"
      )
    ).toThrowError(/Missing id\/title/);
  });
});
