import { describe, expect, it } from "vitest";
import {
  defaultProviderRoutingConfig,
  mergeProviderRoutingConfig,
  providerRoutingConfigSchema
} from "@/lib/provider-routing";

describe("provider routing config", () => {
  it("creates a valid default config", () => {
    const config = defaultProviderRoutingConfig();
    expect(providerRoutingConfigSchema.parse(config)).toEqual(config);
  });

  it("merges capability overrides", () => {
    const current = defaultProviderRoutingConfig();
    const next = mergeProviderRoutingConfig(current, {
      capabilities: {
        buddy_chat: {
          provider: "openrouter",
          model: "openrouter:openai/gpt-4.1-mini"
        }
      }
    });

    expect(next.capabilities.buddy_chat.provider).toBe("openrouter");
    expect(next.capabilities.main_chat.provider).toBe(current.capabilities.main_chat.provider);
  });
});
