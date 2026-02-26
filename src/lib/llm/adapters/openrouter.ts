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

export const generateOpenRouterMainChatResponse = async (
  input: MainChatInput,
  helpers: MainHelpers
): Promise<MainChatResult> => {
  if (input.imageGeneration) {
    throw new Error("Selected provider/model does not support image generation in this build.");
  }

  if (!env.openrouterApiKey) {
    return helpers.buildLocalMainFallback(input);
  }

  const combinedHistory = [
    ...input.history,
    { role: "user" as const, content: input.message }
  ];

  const result = await makeOpenAICompatibleRequest({
    baseUrl: env.openrouterBaseUrl,
    apiKey: env.openrouterApiKey,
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

export const generateOpenRouterBuddyResponse = async (
  input: BuddyInput,
  helpers: BuddyHelpers
): Promise<BuddyResult> => {
  if (!env.openrouterApiKey) {
    return helpers.buildLocalBuddyFallback(input);
  }

  const historyPlusInput = [
    ...input.history,
    { role: "user" as const, content: `${input.userMessage}\n\nUse strict JSON.` }
  ];

  const result = await makeOpenAICompatibleRequest({
    baseUrl: env.openrouterBaseUrl,
    apiKey: env.openrouterApiKey,
    model: stripProviderPrefix(input.model),
    system: input.systemPrompt,
    messages: historyPlusInput,
    temperature: 0.4,
    extraBody: {
      plugins: [{ id: "web" }]
    }
  }).catch(async () =>
    makeOpenAICompatibleRequest({
      baseUrl: env.openrouterBaseUrl,
      apiKey: env.openrouterApiKey,
      model: stripProviderPrefix(input.model),
      system: input.systemPrompt,
      messages: historyPlusInput,
      temperature: 0.4
    })
  );

  const parsed = helpers.parseBuddyJsonResponse(result.text);
  return {
    rawText: result.text,
    parsed,
    renderedMessage: helpers.buildRenderedBuddyMessage(parsed),
    highlightControls: parsed.highlight_controls
  };
};
