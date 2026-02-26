import { env } from "@/lib/env";
import { stripProviderPrefix } from "@/lib/llm/adapters/registry";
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

const makeAnthropicRequest = async ({
  model,
  system,
  messages,
  maxTokens = 1200,
  tools
}: {
  model: string;
  system?: string;
  messages: Array<{ role: "user" | "assistant"; content: string }>;
  maxTokens?: number;
  tools?: Array<Record<string, unknown>>;
}) => {
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": env.anthropicApiKey,
      "anthropic-version": "2023-06-01"
    },
    body: JSON.stringify({
      model,
      max_tokens: maxTokens,
      system,
      messages: messages.map((m) => ({ role: m.role, content: m.content })),
      ...(tools ? { tools } : {})
    })
  });

  if (!response.ok) {
    throw new Error(`Anthropic request failed (${response.status}): ${await response.text()}`);
  }

  const payload = (await response.json()) as {
    content?: Array<{ type: string; text?: string }>;
    usage?: { input_tokens?: number; output_tokens?: number };
  };

  const text = (payload.content ?? [])
    .filter((part) => part.type === "text" && part.text)
    .map((part) => part.text ?? "")
    .join("\n")
    .trim();

  return {
    text,
    usage: {
      promptTokens: payload.usage?.input_tokens ?? 0,
      outputTokens: payload.usage?.output_tokens ?? 0
    }
  };
};

export const generateAnthropicMainChatResponse = async (
  input: MainChatInput,
  helpers: MainHelpers
): Promise<MainChatResult> => {
  if (input.imageGeneration) {
    throw new Error("Selected provider/model does not support image generation in this build.");
  }

  if (!env.anthropicApiKey) {
    return helpers.buildLocalMainFallback(input);
  }

  const combinedHistory = [
    ...input.history,
    { role: "user" as const, content: input.message }
  ];

  const result = await makeAnthropicRequest({
    model: stripProviderPrefix(input.model),
    system: helpers.buildMainSystemInstruction(input),
    messages: combinedHistory
  });

  return {
    assistantMessage: result.text || "I could not generate a response.",
    usage: result.usage
  };
};

export const generateAnthropicBuddyResponse = async (
  input: BuddyInput,
  helpers: BuddyHelpers
): Promise<BuddyResult> => {
  if (!env.anthropicApiKey) {
    return helpers.buildLocalBuddyFallback(input);
  }

  const historyPlusInput = [
    ...input.history,
    { role: "user" as const, content: `${input.userMessage}\n\nUse strict JSON.` }
  ];

  let result: Awaited<ReturnType<typeof makeAnthropicRequest>>;
  try {
    result = await makeAnthropicRequest({
      model: stripProviderPrefix(input.model),
      system: input.systemPrompt,
      messages: historyPlusInput,
      maxTokens: 1500,
      tools: [{ type: "web_search_20260209", name: "web_search", max_uses: 3 }]
    });
  } catch {
    try {
      result = await makeAnthropicRequest({
        model: stripProviderPrefix(input.model),
        system: input.systemPrompt,
        messages: historyPlusInput,
        maxTokens: 1500,
        tools: [{ type: "web_search_20250305", name: "web_search", max_uses: 3 }]
      });
    } catch {
      result = await makeAnthropicRequest({
        model: stripProviderPrefix(input.model),
        system: input.systemPrompt,
        messages: historyPlusInput,
        maxTokens: 1500
      });
    }
  }

  const parsed = helpers.parseBuddyJsonResponse(result.text);
  return {
    rawText: result.text,
    parsed,
    renderedMessage: helpers.buildRenderedBuddyMessage(parsed),
    highlightControls: parsed.highlight_controls
  };
};
