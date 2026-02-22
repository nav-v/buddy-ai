import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import matter from "gray-matter";

export type LiteracyModuleParsed = {
  id: string;
  title: string;
  proficiency_range: string;
  learning_goals: string[];
  grading_signals: string[];
  resource_paths: string[];
  sourcePath: string;
  body: string;
};

const CONTENT_ROOT = path.join(process.cwd(), "content", "literacy");
const MODULE_DIR = path.join(CONTENT_ROOT, "modules");

const isMarkdown = (fileName: string) => fileName.endsWith(".md") || fileName.endsWith(".mdx");

export const parseLiteracyModuleContent = (
  fileContent: string,
  sourcePath: string
): LiteracyModuleParsed => {
  const parsed = matter(fileContent);

  const id = String(parsed.data.id ?? "").trim();
  const title = String(parsed.data.title ?? "").trim();
  const proficiencyRange = String(parsed.data.proficiency_range ?? "").trim();
  const learningGoals = Array.isArray(parsed.data.learning_goals)
    ? parsed.data.learning_goals.map(String)
    : [];
  const gradingSignals = Array.isArray(parsed.data.grading_signals)
    ? parsed.data.grading_signals.map(String)
    : [];
  const resourcePaths = Array.isArray(parsed.data.resource_paths)
    ? parsed.data.resource_paths.map(String)
    : [];

  if (!id || !title) {
    throw new Error(`Invalid module frontmatter in ${sourcePath}. Missing id/title.`);
  }

  return {
    id,
    title,
    proficiency_range: proficiencyRange,
    learning_goals: learningGoals,
    grading_signals: gradingSignals,
    resource_paths: resourcePaths,
    sourcePath,
    body: parsed.content.trim()
  };
};

const parseModuleFile = async (absolutePath: string, sourcePath: string): Promise<LiteracyModuleParsed> => {
  const file = await readFile(absolutePath, "utf8");
  return parseLiteracyModuleContent(file, sourcePath);
};

export const loadLiteracyModules = async (): Promise<LiteracyModuleParsed[]> => {
  const entries = await readdir(MODULE_DIR, { withFileTypes: true }).catch(() => []);

  const files = entries.filter((entry) => entry.isFile() && isMarkdown(entry.name));
  const modules = await Promise.all(
    files.map(async (file) => {
      const absolutePath = path.join(MODULE_DIR, file.name);
      const sourcePath = path.join("content", "literacy", "modules", file.name).replaceAll("\\", "/");
      return parseModuleFile(absolutePath, sourcePath);
    })
  );

  return modules;
};

export const syncLiteracyModulesToDb = async (modules: LiteracyModuleParsed[]) => {
  const { prisma } = await import("@/lib/prisma");

  for (const module of modules) {
    await prisma.literacyModule.upsert({
      where: { id: module.id },
      update: {
        title: module.title,
        proficiencyRange: module.proficiency_range,
        learningGoals: JSON.stringify(module.learning_goals),
        gradingSignals: JSON.stringify(module.grading_signals),
        resourcePaths: JSON.stringify(module.resource_paths),
        sourcePath: module.sourcePath
      },
      create: {
        id: module.id,
        title: module.title,
        proficiencyRange: module.proficiency_range,
        learningGoals: JSON.stringify(module.learning_goals),
        gradingSignals: JSON.stringify(module.grading_signals),
        resourcePaths: JSON.stringify(module.resource_paths),
        sourcePath: module.sourcePath
      }
    });

    for (const resourcePath of module.resource_paths) {
      await prisma.resourceLink.upsert({
        where: { path: resourcePath },
        update: {
          moduleId: module.id,
          title: resourcePath.split("/").at(-1) ?? resourcePath
        },
        create: {
          path: resourcePath,
          moduleId: module.id,
          title: resourcePath.split("/").at(-1) ?? resourcePath
        }
      });
    }
  }
};

export const summarizeModulesForPrompt = (modules: LiteracyModuleParsed[]) => {
  if (modules.length === 0) {
    return "No curriculum modules found.";
  }

  return modules
    .map((module) => {
      const goals = module.learning_goals.length > 0 ? module.learning_goals.join("; ") : "No goals listed";
      return `- ${module.id} (${module.proficiency_range}): ${goals}`;
    })
    .join("\n");
};
