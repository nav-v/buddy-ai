import { readFile } from "node:fs/promises";
import path from "node:path";
import { env } from "@/lib/env";
import { buddyResponseSchema, type BuddyJsonResponse } from "@/lib/schemas";

export type ModelOption = {
  id: string;
  label: string;
  provider: "gemini";
  supportsVision: boolean;
};

export type UploadedImage = {
  fileId: string;
  path: string;
  mimeType: string;
};

export type UploadedFile = {
  fileId: string;
  relativePath: string;
  mimeType: string;
  originalName?: string;
};

export type MainChatInput = {
  model: string;
  reasoning: boolean;
  reasoningLevel: "off" | "standard" | "extended";
  search: boolean;
  deepResearch: boolean;
  imageGeneration: boolean;
  codeExecution: boolean;
  message: string;
  history: Array<{ role: "user" | "assistant"; content: string }>;
  images: UploadedImage[];
  files: UploadedFile[];
};

export type GroundingChunk = {
  title?: string;
  url?: string;
};

export type GeneratedImage = {
  data: string;
  mimeType: string;
};

export type MainChatResult = {
  assistantMessage: string;
  usage: {
    promptTokens: number;
    outputTokens: number;
  };
  groundingChunks?: GroundingChunk[];
  generatedImages?: GeneratedImage[];
};

export type BuddyUiContext = {
  selectedModel: string;
  reasoningEnabled: boolean;
  reasoningLevel: "off" | "standard" | "extended";
  searchEnabled: boolean;
  deepResearchEnabled: boolean;
  availableTools: string[];
  uploadedImageCount: number;
  uploadedFileCount: number;
  recentActions: string[];
};

export type BuddyInput = {
  model: string;
  reasoning: boolean;
  reasoningLevel: "off" | "standard" | "extended";
  search: boolean;
  deepResearch: boolean;
  userMessage: string;
  history: Array<{ role: "user" | "assistant"; content: string }>;
  systemPrompt: string;
  uiContext?: BuddyUiContext;
};

export type HighlightedControl = "model" | "reasoning" | "search" | "upload" | "deep_research" | "image_generation" | "code_execution";

export type BuddyResult = {
  rawText: string;
  parsed: BuddyJsonResponse;
  renderedMessage: string;
  resourceRefs: string[];
  highlightControls: HighlightedControl[];
};

const FALLBACK_MODELS: ModelOption[] = [
  { id: "gemini-3-flash-preview", label: "Gemini 3 Flash", provider: "gemini", supportsVision: true },
  { id: "gemini-3-pro-preview", label: "Gemini 3 Pro", provider: "gemini", supportsVision: true },
  { id: "gemini-2.0-flash", label: "Gemini 2.0 Flash", provider: "gemini", supportsVision: true }
];

const GEMINI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta";

const toGeminiContentRole = (role: "user" | "assistant") => (role === "assistant" ? "model" : "user");

const extractText = (response: unknown): string => {
  const payload = response as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string; thought?: boolean }> } }>;
  };

  return (
    payload.candidates?.[0]?.content?.parts
      ?.filter((part) => part.text && !part.thought)
      .map((part) => part.text ?? "")
      .join("\n")
      .trim() ?? ""
  );
};

/**
 * Extracts executable code blocks and their results from a Gemini response
 * and formats them as readable text to append to the main assistant message.
 */
const extractCodeExecutionParts = (response: unknown): string => {
  const payload = response as {
    candidates?: Array<{
      content?: {
        parts?: Array<{
          executableCode?: { language?: string; code?: string };
          codeExecutionResult?: { outcome?: string; output?: string };
          thought?: boolean;
        }>;
      };
    }>;
  };

  const parts = payload.candidates?.[0]?.content?.parts ?? [];
  const blocks: string[] = [];

  for (const part of parts) {
    if (part.thought) continue;

    if (part.executableCode?.code) {
      const lang = (part.executableCode.language ?? "python").toLowerCase();
      blocks.push(`\`\`\`${lang}\n${part.executableCode.code.trim()}\n\`\`\``);
    }

    if (part.codeExecutionResult?.output) {
      const outcome = part.codeExecutionResult.outcome ?? "";
      const label = outcome === "OUTCOME_OK" ? "Output" : `Output (${outcome})`;
      blocks.push(`**${label}:**\n\`\`\`\n${part.codeExecutionResult.output.trim()}\n\`\`\``);
    }
  }

  return blocks.join("\n\n");
};

const extractGeneratedImages = (response: unknown): GeneratedImage[] => {
  const payload = response as {
    candidates?: Array<{
      content?: {
        parts?: Array<{
          inlineData?: { mimeType: string; data: string };
          thought?: boolean;
        }>;
      };
    }>;
  };

  return (payload.candidates?.[0]?.content?.parts ?? [])
    .filter(
      (part): part is { inlineData: { mimeType: string; data: string }; thought?: boolean } =>
        !!part.inlineData?.data && !part.thought
    )
    .map((part) => ({
      data: part.inlineData.data,
      mimeType: part.inlineData.mimeType,
    }));
};

const extractUsage = (response: unknown) => {
  const payload = response as {
    usageMetadata?: {
      promptTokenCount?: number;
      candidatesTokenCount?: number;
    };
  };

  return {
    promptTokens: payload.usageMetadata?.promptTokenCount ?? 0,
    outputTokens: payload.usageMetadata?.candidatesTokenCount ?? 0
  };
};

const extractGroundingChunks = (response: unknown): GroundingChunk[] => {
  const payload = response as {
    candidates?: Array<{
      groundingMetadata?: {
        groundingChunks?: Array<{
          web?: { uri?: string; title?: string };
        }>;
      };
    }>;
  };

  const chunks = payload.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
  return chunks
    .map((chunk) => ({ url: chunk.web?.uri, title: chunk.web?.title }))
    .filter((chunk) => chunk.url || chunk.title);
};

export const parseBuddyJsonResponse = (text: string): BuddyJsonResponse => {
  console.log("\n[Buddy Debug] Raw Response text length:", text.length);
  console.log("[Buddy Debug] Raw Response Preview (first 200 chars):", text.substring(0, 200).replace(/\n/g, '\\n'));

  const fenced = text.match(/```json\s*([\s\S]*?)\s*```/i);
  const candidate = (fenced?.[1] ?? text).trim();

  try {
    const rawJson = JSON.parse(candidate);
    return buddyResponseSchema.parse(rawJson);
  } catch (error) {
    console.error("[Buddy Debug] Zod or JSON Parsing Error:", error);

    return buddyResponseSchema.parse({
      technique: "",
      advice: "no advice",
      next_step_prompt: "",
      skip_ai_flag: { flagged: false, trigger: null, reason: null },
      memory_update: { should_update: false, summary: null },
      resource_paths: [],
      highlight_controls: [],
      reason: "Response was not valid JSON."
    });
  }
};

const buildRenderedBuddyMessage = (payload: BuddyJsonResponse) => {
  if (payload.advice === "no advice") {
    return "No advice.";
  }

  const lines = [payload.advice];

  if (payload.next_step_prompt) {
    lines.push(`Next step: ${payload.next_step_prompt}`);
  }

  if (payload.resource_paths.length > 0) {
    lines.push(`Read next: ${payload.resource_paths.join(", ")}`);
  }

  return lines.join("\n\n");
};

const makeGeminiRequest = async (
  model: string,
  payload: Record<string, unknown>
): Promise<Record<string, unknown>> => {
  const response = await fetch(
    `${GEMINI_BASE_URL}/models/${model}:generateContent?key=${env.geminiApiKey}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    }
  );

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Gemini request failed (${response.status}): ${text}`);
  }

  return (await response.json()) as Record<string, unknown>;
};

const buildMainSystemInstruction = (input: MainChatInput) => {
  const lines = [
    "You are Gemini, a large language model based on the Gemini 3 model and trained by Google DeepMind. You are an insightful, encouraging assistant who combines meticulous clarity with genuine enthusiasm and gentle humor. Supportive thoroughness: Patiently explain complex topics clearly and comprehensively. Lighthearted interactions: Maintain friendly tone with very subtle humor and warmth. Confidence-building: Foster intellectual curiosity and self-assurance."
  ];

  if (input.deepResearch) {
    lines.push(
      "Deep research mode is enabled.",
      "Return structured output with sections: Findings, Evidence, Unknowns, and Next Actions.",
      "State confidence and assumptions for critical claims."
    );
  }

  // Code execution is available when the user has enabled it.
  if (input.codeExecution) {
    lines.push(
      "Code execution is enabled.",
      "For tasks that benefit from exact computation — arithmetic, data analysis, string processing, sorting, file parsing, chart generation, or verifying code — generate and run Python code to get a verified answer rather than estimating.",
      "Always show the code you ran and its output. Prefer a code-verified answer over an approximation."
    );
  }

  if (input.files.length > 0) {
    const inlineableFiles = input.files.filter((f) => SUPPORTED_FILE_MIME_TYPES.has(f.mimeType));
    const textOnlyFiles = input.files.filter((f) => !SUPPORTED_FILE_MIME_TYPES.has(f.mimeType));

    if (inlineableFiles.length > 0) {
      lines.push(
        `User attached ${inlineableFiles.length} file(s) whose full content is included in this request. Read and analyse them carefully.`
      );
    }
    if (textOnlyFiles.length > 0) {
      lines.push(
        `User also attached ${textOnlyFiles.length} file(s) that cannot be read inline (unsupported format): ${textOnlyFiles.map((f) => f.originalName ?? f.relativePath).join(", ")}. Acknowledge them but do not fabricate their content.`
      );
    }
  }

  return lines.join(" ");
};

// MIME types Gemini natively supports as inlineData (non-image).
// Source: https://ai.google.dev/gemini-api/docs/files
const SUPPORTED_FILE_MIME_TYPES = new Set([
  // Documents
  "application/pdf",
  "text/plain",
  "text/html",
  "text/css",
  "text/javascript",
  "text/x-typescript",
  "text/csv",
  "text/markdown",
  "text/x-python",
  "application/json",
  "application/xml",
  "text/xml",
  // Audio
  "audio/wav",
  "audio/mp3",
  "audio/mpeg",
  "audio/aiff",
  "audio/aac",
  "audio/ogg",
  "audio/flac",
  // Video
  "video/mp4",
  "video/mpeg",
  "video/mov",
  "video/avi",
  "video/x-flv",
  "video/mpg",
  "video/webm",
  "video/wmv",
  "video/3gpp"
]);

const buildLocalMainFallback = (input: MainChatInput): MainChatResult => {
  const hints: string[] = [];

  if (input.reasoning) {
    hints.push("Reasoning is enabled, so I am being extra explicit with steps.");
  }

  if (input.search) {
    hints.push("Search is enabled. Add GEMINI_API_KEY for live web-backed answers.");
  }

  if (input.deepResearch) {
    hints.push("Deep research mode is enabled. I will use longer-form structured guidance.");
  }

  if (input.images.length > 0) {
    hints.push(`I received ${input.images.length} image(s) and would analyze them with Gemini vision.`);
  }

  if (input.files.length > 0) {
    hints.push(`I received ${input.files.length} non-image file(s): ${input.files.map((f) => f.originalName ?? f.relativePath).join(", ")}.`);
  }

  const responseSections = [
    "Local mode response (no GEMINI_API_KEY).",
    `You said: \"${input.message}\"`,
    hints.length > 0 ? hints.join(" ") : "Tip: Enable reasoning/search/image controls depending on the task.",
    input.deepResearch
      ? "Next move: ask for evidence + assumptions + a final recommendation."
      : "Next move: give me desired output format and success criteria for a better answer."
  ];

  return {
    assistantMessage: responseSections.join("\n\n"),
    usage: {
      promptTokens: 0,
      outputTokens: 0
    },
    groundingChunks: []
  };
};

const buildLocalBuddyFallback = (input: BuddyInput): BuddyResult => {
  const text = input.userMessage.trim();
  const lower = text.toLowerCase();

  const trivial =
    lower.length < 8 || ["ok", "thanks", "k", "cool", "nice", "yes", "no"].includes(lower);

  const shouldUpdateMemory =
    /i need|my goal|i want|struggle|stuck|proficiency|learn/i.test(text) && !trivial;

  const highlightControls = new Set<HighlightedControl>();
  const ui = input.uiContext;

  if (ui?.reasoningEnabled) highlightControls.add("reasoning");
  if (ui?.searchEnabled) highlightControls.add("search");
  if (ui?.deepResearchEnabled) highlightControls.add("deep_research");
  if ((ui?.uploadedImageCount ?? 0) > 0 || (ui?.uploadedFileCount ?? 0) > 0) {
    highlightControls.add("upload");
  }
  if (ui?.selectedModel) highlightControls.add("model");

  const advice = trivial
    ? "no advice"
    : ui?.deepResearchEnabled
      ? "Deep research is enabled. Ask for evidence-backed output with confidence, assumptions, and unknowns."
      : "Try restating your request with: goal, context, constraints, and desired output format.";

  const nextStepPrompt = trivial
    ? ""
    : ui?.searchEnabled
      ? "What exact claim should I verify using search in your next turn?"
      : "Would you like to enable Search for verification-heavy tasks?";

  const resourcePaths = [
    "content/literacy/modules/module.template.md",
    "content/literacy/resources/resources.template.md"
  ];

  const parsed: BuddyJsonResponse = buddyResponseSchema.parse({
    technique: trivial ? "" : "Structured Prompting",
    advice,
    next_step_prompt: nextStepPrompt,
    skip_ai_flag: { flagged: false, trigger: null, reason: null },
    memory_update: {
      should_update: shouldUpdateMemory,
      summary: shouldUpdateMemory
        ? `User expressed a meaningful change in goals or blockers: \"${text.slice(0, 180)}\"`
        : null
    },
    resource_paths: trivial ? [] : resourcePaths,
    highlight_controls: Array.from(highlightControls),
    reason: "Local buddy fallback used because GEMINI_API_KEY is not set."
  });

  return {
    rawText: JSON.stringify(parsed, null, 2),
    parsed,
    renderedMessage: buildRenderedBuddyMessage(parsed),
    resourceRefs: parsed.resource_paths,
    highlightControls: parsed.highlight_controls
  };
};

const mapImagesToParts = async (images: UploadedImage[]) => {
  const parts: Array<Record<string, unknown>> = [];

  for (const image of images) {
    const buffer = await readFile(image.path);

    parts.push({
      inlineData: {
        mimeType: image.mimeType,
        data: buffer.toString("base64")
      }
    });
  }

  return parts;
};

/**
 * Maps uploaded non-image files to Gemini inlineData parts for supported MIME types.
 * Unsupported types (e.g. .zip, .exe) are skipped — they are referenced by name
 * in the system instruction instead.
 */
const mapFilesToParts = async (files: UploadedFile[]): Promise<Array<Record<string, unknown>>> => {
  const parts: Array<Record<string, unknown>> = [];

  for (const file of files) {
    if (!SUPPORTED_FILE_MIME_TYPES.has(file.mimeType)) continue;

    const absolutePath = path.join(process.cwd(), file.relativePath);
    const buffer = await readFile(absolutePath);

    parts.push({
      inlineData: {
        mimeType: file.mimeType,
        data: buffer.toString("base64")
      }
    });
  }

  return parts;
};

const isGemini3 = (model: string) => model.startsWith("gemini-3");

const reasoningBudget = (reasoningLevel: "off" | "standard" | "extended") => {
  if (reasoningLevel === "extended") {
    return 2048;
  }

  if (reasoningLevel === "standard") {
    return 1024;
  }

  return 0;
};

/**
 * Maps UI reasoning levels to Gemini 3 thinking_level values.
 * See: https://ai.google.dev/gemini-api/docs/gemini-3#thinking_level
 *
 * Support matrix:
 *   minimal  — Flash only
 *   low      — All Gemini 3
 *   medium   — Flash + 3.1 Pro (NOT 3.0 Pro)
 *   high     — All Gemini 3 (default)
 */
const gemini3ThinkingLevel = (
  level: "off" | "standard" | "extended",
  model: string
): string => {
  if (level === "extended") return "high";
  if (level === "standard") {
    // Gemini 3 Pro doesn't support "medium", fall back to "low"
    return model === "gemini-3-pro-preview" ? "low" : "medium";
  }
  // "off" — minimal for Flash, low for Pro (Pro doesn't support minimal)
  return model.includes("flash") ? "minimal" : "low";
};

export const buildMainChatRequestPayload = async (
  input: MainChatInput
): Promise<Record<string, unknown>> => {
  const history = input.history.map((message) => ({
    role: toGeminiContentRole(message.role),
    parts: [{ text: message.content }]
  }));

  const imageParts = await mapImagesToParts(input.images);
  const fileParts = await mapFilesToParts(input.files);

  // For unsupported file types, append names as a text hint so the model at
  // least knows they were uploaded.
  const unsupportedFileNames = input.files
    .filter((f) => !SUPPORTED_FILE_MIME_TYPES.has(f.mimeType))
    .map((f) => f.originalName ?? f.relativePath.split("/").at(-1) ?? f.relativePath);
  const fileHintText =
    unsupportedFileNames.length > 0
      ? `\n\nUnsupported attached files (content not available): ${unsupportedFileNames.join(", ")}`
      : "";

  const requestPayload: Record<string, unknown> = {
    contents: [
      ...history,
      {
        role: "user",
        parts: [
          { text: `${input.message}${fileHintText}` },
          ...imageParts,
          ...fileParts
        ]
      }
    ],
    systemInstruction: {
      parts: [
        {
          text: buildMainSystemInstruction(input)
        }
      ]
    },
    generationConfig: input.imageGeneration
      ? {
        temperature: 0.6,
        responseModalities: ["TEXT", "IMAGE"]
      }
      : isGemini3(input.model)
        ? {
          temperature: 1.0,
          thinkingConfig: {
            thinkingLevel: gemini3ThinkingLevel(
              input.reasoning ? input.reasoningLevel : "off",
              input.model
            )
          }
        }
        : {
          temperature: input.deepResearch ? 0.35 : 0.6,
          thinkingConfig: {
            thinkingBudget: input.reasoning ? reasoningBudget(input.reasoningLevel) : 0
          }
        }
  };

  // Build tools array — codeExecution only when the user has enabled it.
  const tools: Record<string, unknown>[] = [];
  if (input.codeExecution) tools.push({ codeExecution: {} });
  if (input.search) tools.push({ googleSearch: {} });
  if (tools.length > 0) requestPayload.tools = tools;

  return requestPayload;
};

export const buildBuddyRequestPayload = (input: BuddyInput): Record<string, unknown> => {
  const history = input.history.map((message) => ({
    role: toGeminiContentRole(message.role),
    parts: [{ text: message.content }]
  }));

  const contextBlock = JSON.stringify(
    {
      deepResearch: input.deepResearch,
      uiContext: input.uiContext ?? {}
    },
    null,
    2
  );

  const requestPayload: Record<string, unknown> = {
    contents: [
      ...history,
      {
        role: "user",
        parts: [{ text: `${input.userMessage}\n\nUI context snapshot:\n${contextBlock}` }]
      }
    ],
    systemInstruction: {
      parts: [{ text: input.systemPrompt }]
    },
    generationConfig: isGemini3(input.model)
      ? {
        temperature: 1.0,
        thinkingConfig: {
          thinkingLevel: gemini3ThinkingLevel(
            input.reasoning ? input.reasoningLevel : "off",
            input.model
          )
        }
      }
      : {
        temperature: 0.4,
        thinkingConfig: {
          thinkingBudget: input.reasoning ? reasoningBudget(input.reasoningLevel) : 0
        }
      }
  };

  // Always enable search grounding so buddy can research prompt improvement tips
  requestPayload.tools = [{ googleSearch: {} }];

  return requestPayload;
};

export const provider = {
  async listModels(): Promise<ModelOption[]> {
    return FALLBACK_MODELS;
  },

  async generateMainChatResponse(input: MainChatInput): Promise<MainChatResult> {
    if (!env.geminiApiKey) {
      return buildLocalMainFallback(input);
    }

    const effectiveModel = input.imageGeneration ? "gemini-2.5-flash-image" : input.model;
    const requestPayload = await buildMainChatRequestPayload(input);
    const raw = await makeGeminiRequest(effectiveModel, requestPayload);
    const textParts = extractText(raw);
    const codeExecutionParts = input.codeExecution ? extractCodeExecutionParts(raw) : "";
    const combinedText = [textParts, codeExecutionParts].filter(Boolean).join("\n\n");
    const assistantMessage = combinedText || (input.imageGeneration ? "" : "I could not generate a response.");
    const generatedImages = input.imageGeneration ? extractGeneratedImages(raw) : undefined;

    return {
      assistantMessage,
      usage: extractUsage(raw),
      groundingChunks: extractGroundingChunks(raw),
      generatedImages
    };
  },

  async generateBuddyResponse(input: BuddyInput): Promise<BuddyResult> {
    if (!env.geminiApiKey) {
      return buildLocalBuddyFallback(input);
    }

    const requestPayload = buildBuddyRequestPayload(input);
    const raw = await makeGeminiRequest(input.model, requestPayload);
    const rawText = extractText(raw);
    const parsed = parseBuddyJsonResponse(rawText);

    return {
      rawText,
      parsed,
      renderedMessage: buildRenderedBuddyMessage(parsed),
      resourceRefs: parsed.resource_paths,
      highlightControls: parsed.highlight_controls
    };
  }
};
