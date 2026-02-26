import { env } from "@/lib/env";
import { stripProviderPrefix } from "@/lib/llm/adapters/registry";
import { makeOpenAICompatibleRequest } from "@/lib/llm/adapters/openai-compatible";
import type { BuddyInput, BuddyResult, MainChatInput, MainChatResult } from "@/lib/llm/provider";

type MainHelpers = {
  buildLocalMainFallback: (input: MainChatInput) => MainChatResult;
  buildMainSystemInstruction: (input: MainChatInput) => string;
};

type BuddyHelpers = {
  buildLocalBuddyFallback: (input: BuddyInput) => BuddyResult;
  parseBuddyJsonResponse: (text: string) => BuddyResult["parsed"];
  buildRenderedBuddyMessage: (payload: BuddyResult["parsed"]) => string;
};

const supportsOpenAIWebSearch = (model: string) => {
  const bare = stripProviderPrefix(model);
  if (bare.startsWith("gpt-image-")) return false;
  // gpt-4.1-nano currently has narrower tool support than other listed models.
  if (bare.startsWith("gpt-4.1-nano")) return false;
  return true;
};

const extractResponsesApiText = (payload: unknown) => {
  const response = payload as {
    output_text?: string;
    output?: Array<{
      content?: Array<{ type?: string; text?: string }>;
    }>;
  };

  if (typeof response.output_text === "string" && response.output_text.trim()) {
    return response.output_text.trim();
  }

  return (response.output ?? [])
    .flatMap((item) => item.content ?? [])
    .filter((part) => part.type === "output_text" && part.text)
    .map((part) => part.text ?? "")
    .join("\n")
    .trim();
};

const makeOpenAIResponsesWebSearchRequest = async ({
  model,
  system,
  messages
}: {
  model: string;
  system?: string;
  messages: Array<{ role: "user" | "assistant"; content: string }>;
}) => {
  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${env.openaiApiKey}`
    },
    body: JSON.stringify({
      model,
      instructions: system,
      input: messages.map((m) => ({ role: m.role, content: m.content })),
      tools: [{ type: "web_search" }],
      tool_choice: "auto"
    })
  });

  if (!response.ok) {
    throw new Error(`OpenAI Responses API web search failed (${response.status}): ${await response.text()}`);
  }

  const payload = await response.json();
  return {
    text: extractResponsesApiText(payload)
  };
};

const generateOpenAIImage = async (model: string, prompt: string, helpers: MainHelpers): Promise<MainChatResult> => {
  if (!env.openaiApiKey) {
    return helpers.buildLocalMainFallback({
      model,
      reasoning: false,
      reasoningLevel: "off",
      search: false,
      deepResearch: false,
      imageGeneration: true,
      codeExecution: false,
      message: prompt,
      history: [],
      images: [],
      files: []
    });
  }

  const response = await fetch("https://api.openai.com/v1/images/generations", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${env.openaiApiKey}`
    },
    body: JSON.stringify({
      model: stripProviderPrefix(model),
      prompt,
      size: "1024x1024"
    })
  });

  if (!response.ok) {
    throw new Error(`OpenAI image generation failed (${response.status}): ${await response.text()}`);
  }

  const payload = (await response.json()) as {
    data?: Array<{ b64_json?: string }>;
  };

  const images = (payload.data ?? [])
    .filter((item) => item.b64_json)
    .map((item) => ({
      data: item.b64_json ?? "",
      mimeType: "image/png"
    }));

  return {
    assistantMessage: images.length > 0 ? "" : "I could not generate an image.",
    usage: { promptTokens: 0, outputTokens: 0 },
    generatedImages: images
  };
};

export const generateOpenAIMainChatResponse = async (
  input: MainChatInput,
  helpers: MainHelpers
): Promise<MainChatResult> => {
  if (input.imageGeneration && stripProviderPrefix(input.model) === "gpt-image-1") {
    return generateOpenAIImage(input.model, input.message, helpers);
  }

  if (input.imageGeneration) {
    throw new Error("Selected provider/model does not support image generation in this build.");
  }

  if (!env.openaiApiKey) {
    return helpers.buildLocalMainFallback(input);
  }

  const combinedHistory = [
    ...input.history,
    { role: "user" as const, content: input.message }
  ];

  const result = await makeOpenAICompatibleRequest({
    baseUrl: "https://api.openai.com/v1",
    apiKey: env.openaiApiKey,
    model: stripProviderPrefix(input.model),
    system: helpers.buildMainSystemInstruction(input),
    messages: combinedHistory,
    temperature: input.deepResearch ? 0.35 : 0.6
  });

  return {
    assistantMessage: result.text || "I could not generate a response.",
    usage: result.usage
  };
};

export const generateOpenAIBuddyResponse = async (
  input: BuddyInput,
  helpers: BuddyHelpers
): Promise<BuddyResult> => {
  if (!env.openaiApiKey) {
    return helpers.buildLocalBuddyFallback(input);
  }

  const historyPlusInput = [
    ...input.history,
    { role: "user" as const, content: `${input.userMessage}\n\nUse strict JSON.` }
  ];

  let text = "";

  // Buddy search grounding is intended to be always-on; retry without search if unsupported.
  if (supportsOpenAIWebSearch(input.model)) {
    try {
      const searchResult = await makeOpenAIResponsesWebSearchRequest({
        model: stripProviderPrefix(input.model),
        system: input.systemPrompt,
        messages: historyPlusInput
      });
      text = searchResult.text;
    } catch {
      // Some models/accounts reject web_search on Responses API; fall through.
    }
  }

  if (!text) {
    const result = await makeOpenAICompatibleRequest({
      baseUrl: "https://api.openai.com/v1",
      apiKey: env.openaiApiKey,
      model: stripProviderPrefix(input.model),
      system: input.systemPrompt,
      messages: historyPlusInput,
      temperature: 0.4
    });
    text = result.text;
  }

  const parsed = helpers.parseBuddyJsonResponse(text);
  return {
    rawText: text,
    parsed,
    renderedMessage: helpers.buildRenderedBuddyMessage(parsed),
    highlightControls: parsed.highlight_controls
  };
};
