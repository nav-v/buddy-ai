import { env } from "@/lib/env";
import type { LlmProviderId } from "@/lib/provider-routing";

export type AdapterModelOption = {
  id: string;
  label: string;
  provider: LlmProviderId;
  supportsVision: boolean;
  supportsImageGeneration?: boolean;
  supportsSearch?: boolean;
  supportsBuddy?: boolean;
};

export const GEMINI_MODELS: AdapterModelOption[] = [
  {
    id: "gemini-3.1-pro-preview",
    label: "Gemini 3.1 Pro (Preview)",
    provider: "gemini",
    supportsVision: true,
    supportsSearch: true,
    supportsBuddy: true
  },
  {
    id: "gemini-3-flash-preview",
    label: "Gemini 3 Flash (Preview)",
    provider: "gemini",
    supportsVision: true,
    supportsSearch: true,
    supportsBuddy: true
  },
  {
    id: "gemini-3-pro-preview",
    label: "Gemini 3 Pro (Preview)",
    provider: "gemini",
    supportsVision: true,
    supportsSearch: true,
    supportsBuddy: true
  },
  {
    id: "gemini-2.5-pro",
    label: "Gemini 2.5 Pro",
    provider: "gemini",
    supportsVision: true,
    supportsSearch: true,
    supportsBuddy: true
  },
  {
    id: "gemini-2.5-flash",
    label: "Gemini 2.5 Flash",
    provider: "gemini",
    supportsVision: true,
    supportsSearch: true,
    supportsBuddy: true
  },
  {
    id: "gemini-2.5-flash-lite",
    label: "Gemini 2.5 Flash-Lite",
    provider: "gemini",
    supportsVision: true,
    supportsSearch: true,
    supportsBuddy: true
  },
  {
    id: "gemini-2.0-flash",
    label: "Gemini 2.0 Flash",
    provider: "gemini",
    supportsVision: true,
    supportsSearch: true,
    supportsBuddy: true
  },
  {
    id: "gemini-2.5-flash-image",
    label: "Gemini 2.5 Flash Image",
    provider: "gemini",
    supportsVision: true,
    supportsImageGeneration: true,
    supportsSearch: false,
    supportsBuddy: false
  },
  {
    id: "gemini-3-pro-image-preview",
    label: "Gemini 3 Pro Image (Preview)",
    provider: "gemini",
    supportsVision: true,
    supportsImageGeneration: true,
    supportsSearch: false,
    supportsBuddy: false
  }
];

export const OPENAI_MODELS: AdapterModelOption[] = [
  {
    id: "openai:gpt-5.2",
    label: "OpenAI GPT-5.2",
    provider: "openai",
    supportsVision: true,
    supportsBuddy: true
  },
  {
    id: "openai:gpt-5",
    label: "OpenAI GPT-5",
    provider: "openai",
    supportsVision: true,
    supportsBuddy: true
  },
  {
    id: "openai:gpt-5-mini",
    label: "OpenAI GPT-5 mini",
    provider: "openai",
    supportsVision: true,
    supportsBuddy: true
  },
  {
    id: "openai:gpt-5-nano",
    label: "OpenAI GPT-5 nano",
    provider: "openai",
    supportsVision: true,
    supportsBuddy: true
  },
  {
    id: "openai:gpt-4.1-mini",
    label: "OpenAI GPT-4.1 mini",
    provider: "openai",
    supportsVision: true,
    supportsBuddy: true
  },
  {
    id: "openai:gpt-4.1",
    label: "OpenAI GPT-4.1",
    provider: "openai",
    supportsVision: true,
    supportsBuddy: true
  },
  {
    id: "openai:gpt-4.1-nano",
    label: "OpenAI GPT-4.1 nano",
    provider: "openai",
    supportsVision: true,
    supportsBuddy: true
  },
  {
    id: "openai:gpt-4o",
    label: "OpenAI GPT-4o",
    provider: "openai",
    supportsVision: true,
    supportsBuddy: true
  },
  {
    id: "openai:gpt-4o-mini",
    label: "OpenAI GPT-4o mini",
    provider: "openai",
    supportsVision: true,
    supportsBuddy: true
  },
  {
    id: "openai:gpt-image-1",
    label: "OpenAI GPT Image 1",
    provider: "openai",
    supportsVision: false,
    supportsImageGeneration: true,
    supportsBuddy: false
  }
];

export const OPENROUTER_MODELS: AdapterModelOption[] = [
  {
    id: "openrouter:openrouter/auto",
    label: "OpenRouter Auto",
    provider: "openrouter",
    supportsVision: true,
    supportsBuddy: true
  },
  {
    id: "openrouter:anthropic/claude-opus-4.6",
    label: "OpenRouter · Claude Opus 4.6",
    provider: "openrouter",
    supportsVision: true,
    supportsBuddy: true
  },
  {
    id: "openrouter:anthropic/claude-sonnet-4.6",
    label: "OpenRouter · Claude Sonnet 4.6",
    provider: "openrouter",
    supportsVision: true,
    supportsBuddy: true
  },
  {
    id: "openrouter:anthropic/claude-haiku-4.5",
    label: "OpenRouter · Claude Haiku 4.5",
    provider: "openrouter",
    supportsVision: true,
    supportsBuddy: true
  },
  {
    id: "openrouter:anthropic/claude-sonnet-4.5",
    label: "OpenRouter · Claude Sonnet 4.5",
    provider: "openrouter",
    supportsVision: true,
    supportsBuddy: true
  },
  {
    id: "openrouter:openai/gpt-4.1",
    label: "OpenRouter · GPT-4.1",
    provider: "openrouter",
    supportsVision: true,
    supportsBuddy: true
  },
  {
    id: "openrouter:openai/gpt-4.1-mini",
    label: "OpenRouter · GPT-4.1 mini",
    provider: "openrouter",
    supportsVision: true,
    supportsBuddy: true
  },
  {
    id: "openrouter:openai/gpt-4o",
    label: "OpenRouter · GPT-4o",
    provider: "openrouter",
    supportsVision: true,
    supportsBuddy: true
  },
  {
    id: "openrouter:openai/gpt-4o-mini",
    label: "OpenRouter · GPT-4o mini",
    provider: "openrouter",
    supportsVision: true,
    supportsBuddy: true
  },
  {
    id: "openrouter:google/gemini-3.1-pro-preview",
    label: "OpenRouter · Gemini 3.1 Pro (Preview)",
    provider: "openrouter",
    supportsVision: true,
    supportsBuddy: true
  },
  {
    id: "openrouter:google/gemini-3-pro-preview",
    label: "OpenRouter · Gemini 3 Pro (Preview)",
    provider: "openrouter",
    supportsVision: true,
    supportsBuddy: true
  },
  {
    id: "openrouter:google/gemini-3-flash-preview",
    label: "OpenRouter · Gemini 3 Flash (Preview)",
    provider: "openrouter",
    supportsVision: true,
    supportsBuddy: true
  },
  {
    id: "openrouter:google/gemini-2.5-pro",
    label: "OpenRouter · Gemini 2.5 Pro",
    provider: "openrouter",
    supportsVision: true,
    supportsBuddy: true
  },
  {
    id: "openrouter:google/gemini-2.5-flash",
    label: "OpenRouter · Gemini 2.5 Flash",
    provider: "openrouter",
    supportsVision: true,
    supportsBuddy: true
  },
  {
    id: "openrouter:google/gemini-2.5-flash-lite",
    label: "OpenRouter · Gemini 2.5 Flash-Lite",
    provider: "openrouter",
    supportsVision: true,
    supportsBuddy: true
  },
  {
    id: "openrouter:openai/gpt-oss-120b",
    label: "OpenRouter · GPT-OSS 120B",
    provider: "openrouter",
    supportsVision: false,
    supportsBuddy: true
  },
  {
    id: "openrouter:openai/gpt-oss-20b",
    label: "OpenRouter · GPT-OSS 20B",
    provider: "openrouter",
    supportsVision: false,
    supportsBuddy: true
  }
];

export const ANTHROPIC_MODELS: AdapterModelOption[] = [
  {
    id: "anthropic:claude-opus-4-6",
    label: "Anthropic Claude Opus 4.6 (Latest Alias)",
    provider: "anthropic",
    supportsVision: true,
    supportsBuddy: true
  },
  {
    id: "anthropic:claude-sonnet-4-6",
    label: "Anthropic Claude Sonnet 4.6 (Latest Alias)",
    provider: "anthropic",
    supportsVision: true,
    supportsBuddy: true
  },
  {
    id: "anthropic:claude-haiku-4-5",
    label: "Anthropic Claude Haiku 4.5 (Latest Alias)",
    provider: "anthropic",
    supportsVision: true,
    supportsBuddy: true
  },
  {
    id: "anthropic:claude-opus-4-6-20260218",
    label: "Anthropic Claude Opus 4.6 (2026-02-18 Snapshot)",
    provider: "anthropic",
    supportsVision: true,
    supportsBuddy: true
  },
  {
    id: "anthropic:claude-sonnet-4-6-20260119",
    label: "Anthropic Claude Sonnet 4.6 (2026-01-19 Snapshot)",
    provider: "anthropic",
    supportsVision: true,
    supportsBuddy: true
  },
  {
    id: "anthropic:claude-haiku-4-5-20251001",
    label: "Anthropic Claude Haiku 4.5 (2025-10-01 Snapshot)",
    provider: "anthropic",
    supportsVision: true,
    supportsBuddy: true
  }
];

export const ALL_MODELS: AdapterModelOption[] = [
  ...GEMINI_MODELS,
  ...OPENAI_MODELS,
  ...OPENROUTER_MODELS,
  ...ANTHROPIC_MODELS
];

export const PROVIDER_LABELS: Record<LlmProviderId, string> = {
  gemini: "Google Gemini",
  openai: "OpenAI",
  openrouter: "OpenRouter",
  anthropic: "Anthropic"
};

export const inferProviderFromModel = (model: string): LlmProviderId => {
  if (model.startsWith("openai:")) return "openai";
  if (model.startsWith("openrouter:")) return "openrouter";
  if (model.startsWith("anthropic:")) return "anthropic";
  return "gemini";
};

export const stripProviderPrefix = (model: string) => {
  const idx = model.indexOf(":");
  return idx === -1 ? model : model.slice(idx + 1);
};

export const isProviderEnabled = (providerId: LlmProviderId) => {
  switch (providerId) {
    case "gemini":
      return true;
    case "openai":
      return Boolean(env.openaiApiKey);
    case "openrouter":
      return Boolean(env.openrouterApiKey);
    case "anthropic":
      return Boolean(env.anthropicApiKey);
    default:
      return false;
  }
};

const isChatSelectableModel = (model: AdapterModelOption) => !model.supportsImageGeneration;

export const enabledOssModels = () =>
  ALL_MODELS.filter((model) => isProviderEnabled(model.provider)).filter(isChatSelectableModel);
