import { z } from "zod";

export const uiContextSchema = z.object({
  selectedModel: z.string().min(1),
  reasoningEnabled: z.boolean(),
  reasoningLevel: z.enum(["off", "standard", "extended"]),
  searchEnabled: z.boolean(),
  deepResearchEnabled: z.boolean(),
  availableTools: z.array(z.string()),
  uploadedImageCount: z.number().int().min(0),
  uploadedFileCount: z.number().int().min(0),
  recentActions: z.array(z.string()).default([])
});

export const mainChatRequestSchema = z.object({
  threadId: z.string().min(1),
  message: z.string().min(1),
  model: z.string().min(1),
  reasoning: z.boolean().default(false),
  reasoningLevel: z.enum(["off", "standard", "extended"]).default("off"),
  search: z.boolean().default(false),
  deepResearch: z.boolean().default(false),
  imageGeneration: z.boolean().default(false),
  codeExecution: z.boolean().default(false),
  images: z
    .array(
      z.object({
        fileId: z.string().min(1),
        relativePath: z.string().min(1),
        mimeType: z.string().min(1)
      })
    )
    .default([]),
  files: z
    .array(
      z.object({
        fileId: z.string().min(1),
        relativePath: z.string().min(1),
        mimeType: z.string().min(1),
        originalName: z.string().min(1).optional()
      })
    )
    .default([]),
  uiContext: uiContextSchema.optional()
});

export const highlightedControlSchema = z.enum([
  "model",
  "reasoning",
  "search",
  "upload",
  "deep_research",
  "image_generation",
  "code_execution"
]);

export const skipAiTriggerSchema = z.enum([
  "ethics",
  "known_failure_domain",
  "repeated_failures",
  "dependency_sycophancy",
  "dependency",
  "sycophancy"
]);

export const buddyResponseSchema = z.object({
  technique: z.string().default(""),
  advice: z.string(),
  next_step_prompt: z.string(),
  skip_ai_flag: z
    .object({
      flagged: z.boolean(),
      trigger: z.preprocess(
        (val) => (val === "null" ? null : val),
        skipAiTriggerSchema.nullable().optional()
      ),
      reason: z.string().nullable().optional()
    })
    .default({ flagged: false, trigger: null, reason: null }),
  memory_update: z.object({
    should_update: z.boolean(),
    summary: z.string().nullable()
  }),
  resource_paths: z.array(z.string()),
  highlight_controls: z.array(highlightedControlSchema).default([]),
  reason: z.string()
});

export type BuddyJsonResponse = z.infer<typeof buddyResponseSchema>;

export const buddyChatRequestSchema = z.object({
  buddyThreadId: z.string().min(1),
  userMessage: z.string().min(1),
  model: z.string().min(1),
  reasoning: z.boolean().default(false),
  reasoningLevel: z.enum(["off", "standard", "extended"]).default("off"),
  search: z.boolean().default(false),
  deepResearch: z.boolean().default(false),
  uiContext: uiContextSchema.optional()
});

export const createThreadSchema = z.object({
  title: z.string().trim().min(1).max(120).optional()
});
