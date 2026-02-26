import { env } from "@/lib/env";
import type {
  BuddyInput,
  BuddyResult,
  GeneratedImage,
  GroundingChunk,
  MainChatInput,
  MainChatResult
} from "@/lib/llm/provider";

const GEMINI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta";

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
      mimeType: part.inlineData.mimeType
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

type GeminiMainHelpers = {
  buildLocalMainFallback: (input: MainChatInput) => MainChatResult;
  buildMainChatRequestPayload: (input: MainChatInput) => Promise<Record<string, unknown>>;
};

type GeminiBuddyHelpers = {
  buildLocalBuddyFallback: (input: BuddyInput) => BuddyResult;
  buildBuddyRequestPayload: (input: BuddyInput) => Record<string, unknown>;
  parseBuddyJsonResponse: (text: string) => BuddyResult["parsed"];
  buildRenderedBuddyMessage: (payload: BuddyResult["parsed"]) => string;
};

export const generateGeminiMainChatResponse = async (
  input: MainChatInput,
  helpers: GeminiMainHelpers
): Promise<MainChatResult> => {
  if (!env.geminiApiKey) {
    return helpers.buildLocalMainFallback(input);
  }

  const effectiveModel = input.imageGeneration
    ? input.model.includes("image")
      ? input.model
      : "gemini-2.5-flash-image"
    : input.model;
  const requestPayload = await helpers.buildMainChatRequestPayload(input);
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
};

export const generateGeminiBuddyResponse = async (
  input: BuddyInput,
  helpers: GeminiBuddyHelpers
): Promise<BuddyResult> => {
  if (!env.geminiApiKey) {
    return helpers.buildLocalBuddyFallback(input);
  }

  const requestPayload = helpers.buildBuddyRequestPayload(input);
  const raw = await makeGeminiRequest(input.model, requestPayload);
  const rawText = extractText(raw);
  const parsed = helpers.parseBuddyJsonResponse(rawText);

  return {
    rawText,
    parsed,
    renderedMessage: helpers.buildRenderedBuddyMessage(parsed),
    highlightControls: parsed.highlight_controls
  };
};
