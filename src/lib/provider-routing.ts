import { z } from "zod";

export const llmProviderSchema = z.enum(["gemini", "openai", "openrouter", "anthropic"]);
export type LlmProviderId = z.infer<typeof llmProviderSchema>;

export const routingCapabilitySchema = z.enum([
  "main_chat",
  "buddy_chat",
  "search_research",
  "image_generation"
]);
export type RoutingCapability = z.infer<typeof routingCapabilitySchema>;

export const providerRouteTargetSchema = z.object({
  provider: llmProviderSchema,
  model: z.string().min(1)
});
export type ProviderRouteTarget = z.infer<typeof providerRouteTargetSchema>;

export const providerRoutingConfigSchema = z.object({
  version: z.literal(1).default(1),
  capabilities: z.object({
    main_chat: providerRouteTargetSchema,
    buddy_chat: providerRouteTargetSchema,
    search_research: providerRouteTargetSchema,
    image_generation: providerRouteTargetSchema
  })
});
export type ProviderRoutingConfig = z.infer<typeof providerRoutingConfigSchema>;

export const providerRoutingPatchSchema = z.object({
  capabilities: z
    .object({
      main_chat: providerRouteTargetSchema.optional(),
      buddy_chat: providerRouteTargetSchema.optional(),
      search_research: providerRouteTargetSchema.optional(),
      image_generation: providerRouteTargetSchema.optional()
    })
    .default({})
});

export const defaultProviderRoutingConfig = (): ProviderRoutingConfig => ({
  version: 1,
  capabilities: {
    main_chat: { provider: "gemini", model: "gemini-2.5-flash" },
    buddy_chat: { provider: "gemini", model: "gemini-2.5-flash" },
    search_research: { provider: "gemini", model: "gemini-2.5-pro" },
    image_generation: { provider: "gemini", model: "gemini-2.5-flash-image" }
  }
});

export const mergeProviderRoutingConfig = (
  current: ProviderRoutingConfig,
  patch: z.infer<typeof providerRoutingPatchSchema>
): ProviderRoutingConfig =>
  providerRoutingConfigSchema.parse({
    version: 1,
    capabilities: {
      ...current.capabilities,
      ...patch.capabilities
    }
  });
