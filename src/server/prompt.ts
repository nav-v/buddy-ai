import { readFile } from "node:fs/promises";
import path from "node:path";

type BuddyPromptContext = {
  profile: string;
  proficiencyScore: number | null;
  curriculumSummary: string;
  pastInteractions: string;
  uiContextSummary: string;
};

const TEMPLATE_PATH = path.join(process.cwd(), "src", "server", "prompts", "buddy-system.prompt.md");

export const buildBuddyPrompt = async (context: BuddyPromptContext) => {
  const template = await readFile(TEMPLATE_PATH, "utf8");

  return template
    .replace("{{USER_PROFILE}}", context.profile)
    .replace("{{PROFICIENCY_SCORE}}", context.proficiencyScore === null ? "unknown" : String(context.proficiencyScore))
    .replace("{{CURRICULUM_SUMMARY}}", context.curriculumSummary)
    .replace("{{PAST_INTERACTIONS}}", context.pastInteractions)
    .replace("{{UI_CONTEXT_SUMMARY}}", context.uiContextSummary);
};
