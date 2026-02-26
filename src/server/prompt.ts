import { readFile } from "node:fs/promises";
import path from "node:path";

type BuddyPromptContext = {
  pastInteractions: string;
  uiContextSummary: string;
};

const TEMPLATE_PATH = path.join(process.cwd(), "src", "server", "prompts", "buddy-system.prompt.md");

export const buildBuddyPrompt = async (context: BuddyPromptContext) => {
  const template = (await readFile(TEMPLATE_PATH, "utf8")).trim();

  const runtimeContext = [
    "## Runtime Context (Appended by System)",
    "### Past Buddy Interactions",
    context.pastInteractions,
    "",
    "### Current UI State Snapshot",
    context.uiContextSummary
  ].join("\n");

  return `${template}\n\n${runtimeContext}`;
};
