type OpenAICompatibleMessage = { role: "user" | "assistant"; content: string };

export const makeOpenAICompatibleRequest = async ({
  baseUrl,
  apiKey,
  model,
  system,
  messages,
  temperature,
  extraBody
}: {
  baseUrl: string;
  apiKey: string;
  model: string;
  system?: string;
  messages: OpenAICompatibleMessage[];
  temperature: number;
  extraBody?: Record<string, unknown>;
}) => {
  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model,
      temperature,
      messages: [
        ...(system ? [{ role: "system", content: system }] : []),
        ...messages
      ],
      ...(extraBody ?? {})
    })
  });

  if (!response.ok) {
    throw new Error(`Provider request failed (${response.status}): ${await response.text()}`);
  }

  const payload = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
    usage?: { prompt_tokens?: number; completion_tokens?: number };
  };

  return {
    text: payload.choices?.[0]?.message?.content?.trim() ?? "",
    usage: {
      promptTokens: payload.usage?.prompt_tokens ?? 0,
      outputTokens: payload.usage?.completion_tokens ?? 0
    }
  };
};
