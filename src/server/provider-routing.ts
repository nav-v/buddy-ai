import { prisma } from "@/lib/prisma";
import { provider } from "@/lib/llm/provider";
import {
  defaultProviderRoutingConfig,
  mergeProviderRoutingConfig,
  providerRoutingConfigSchema,
  providerRoutingPatchSchema,
  type ProviderRoutingConfig
} from "@/lib/provider-routing";

const SETTINGS_KEY = "provider_routing_v1";

const assertRoutingConfigIsSupported = async (config: ProviderRoutingConfig) => {
  const catalog = await provider.listProviderCatalog();
  const models = catalog.flatMap((entry) => entry.models);

  for (const [capability, target] of Object.entries(config.capabilities) as Array<
    [keyof ProviderRoutingConfig["capabilities"], ProviderRoutingConfig["capabilities"][keyof ProviderRoutingConfig["capabilities"]]]
  >) {
    const providerEntry = catalog.find((entry) => entry.id === target.provider);
    if (!providerEntry) {
      throw new Error(`Unknown provider for ${capability}: ${target.provider}`);
    }
    if (!providerEntry.enabled) {
      throw new Error(`Provider ${target.provider} is not enabled.`);
    }

    const model = models.find((item) => item.id === target.model && item.provider === target.provider);
    if (!model) {
      throw new Error(`Model ${target.model} is not available for provider ${target.provider}.`);
    }

    if (capability === "image_generation") {
      if (!model.supportsImageGeneration) {
        throw new Error(`Model ${target.model} does not support image generation.`);
      }
      continue;
    }

    if (model.supportsImageGeneration) {
      throw new Error(`Image-generation-only model ${target.model} cannot be assigned to ${capability}.`);
    }
  }
};

export const getProviderRoutingConfig = async (): Promise<ProviderRoutingConfig> => {
  const row = await prisma.appSetting.findUnique({
    where: { key: SETTINGS_KEY }
  });

  if (!row) {
    return defaultProviderRoutingConfig();
  }

  try {
    return providerRoutingConfigSchema.parse(JSON.parse(row.valueJson));
  } catch {
    return defaultProviderRoutingConfig();
  }
};

export const saveProviderRoutingConfig = async (input: unknown): Promise<ProviderRoutingConfig> => {
  const patch = providerRoutingPatchSchema.parse(input);
  const current = await getProviderRoutingConfig();
  const next = mergeProviderRoutingConfig(current, patch);
  await assertRoutingConfigIsSupported(next);

  await prisma.appSetting.upsert({
    where: { key: SETTINGS_KEY },
    update: { valueJson: JSON.stringify(next) },
    create: { key: SETTINGS_KEY, valueJson: JSON.stringify(next) }
  });

  return next;
};

export const getEffectiveRouteForCapability = async (
  capability: keyof ProviderRoutingConfig["capabilities"]
) => {
  const config = await getProviderRoutingConfig();
  return config.capabilities[capability];
};
