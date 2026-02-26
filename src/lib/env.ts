import { z } from "zod";

const rawEnvSchema = z.object({
  GEMINI_API_KEY: z.string().optional(),
  GEMINI_MODEL_DEFAULT: z.string().optional(),
  OPENAI_API_KEY: z.string().optional(),
  ANTHROPIC_API_KEY: z.string().optional(),
  OPENROUTER_API_KEY: z.string().optional(),
  OPENROUTER_BASE_URL: z.string().url().optional(),
  NEXT_PUBLIC_APP_NAME: z.string().optional()
});

export type ParsedEnv = {
  geminiApiKey: string;
  geminiDefaultModel: string;
  openaiApiKey: string;
  anthropicApiKey: string;
  openrouterApiKey: string;
  openrouterBaseUrl: string;
  appName: string;
};

export const parseEnv = (raw: NodeJS.ProcessEnv): ParsedEnv => {
  const parsed = rawEnvSchema.parse(raw);

  return {
    geminiApiKey: parsed.GEMINI_API_KEY ?? "",
    geminiDefaultModel: parsed.GEMINI_MODEL_DEFAULT ?? "gemini-2.0-flash",
    openaiApiKey: parsed.OPENAI_API_KEY ?? "",
    anthropicApiKey: parsed.ANTHROPIC_API_KEY ?? "",
    openrouterApiKey: parsed.OPENROUTER_API_KEY ?? "",
    openrouterBaseUrl: parsed.OPENROUTER_BASE_URL ?? "https://openrouter.ai/api/v1",
    appName: parsed.NEXT_PUBLIC_APP_NAME ?? "buddy.ai"
  };
};

export const env = parseEnv(process.env);
