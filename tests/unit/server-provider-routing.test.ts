import { beforeEach, describe, expect, it, vi } from "vitest";

const findUniqueMock = vi.fn();
const upsertMock = vi.fn();
const listProviderCatalogMock = vi.fn();

vi.mock("@/lib/prisma", () => ({
  prisma: {
    appSetting: {
      findUnique: findUniqueMock,
      upsert: upsertMock
    }
  }
}));

vi.mock("@/lib/llm/provider", () => ({
  provider: {
    listProviderCatalog: listProviderCatalogMock
  }
}));

describe("server provider routing validation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    findUniqueMock.mockResolvedValue(null);
    listProviderCatalogMock.mockResolvedValue([
      {
        id: "gemini",
        enabled: true,
        models: [
          {
            id: "gemini-2.5-flash",
            provider: "gemini",
            label: "Gemini 2.5 Flash",
            supportsVision: true
          },
          {
            id: "gemini-2.5-pro",
            provider: "gemini",
            label: "Gemini 2.5 Pro",
            supportsVision: true
          },
          {
            id: "gemini-3-flash-preview",
            provider: "gemini",
            label: "Gemini 3 Flash",
            supportsVision: true
          },
          {
            id: "gemini-3-pro-preview",
            provider: "gemini",
            label: "Gemini 3 Pro",
            supportsVision: true
          },
          {
            id: "gemini-2.5-flash-image",
            provider: "gemini",
            label: "Gemini Image",
            supportsVision: true,
            supportsImageGeneration: true
          }
        ]
      }
    ]);
  });

  it("rejects image-only model for non-image capability", async () => {
    const { saveProviderRoutingConfig } = await import("@/server/provider-routing");

    await expect(
      saveProviderRoutingConfig({
        capabilities: {
          main_chat: { provider: "gemini", model: "gemini-2.5-flash-image" }
        }
      })
    ).rejects.toThrow(/Image-generation-only model/);
  });

  it("saves valid routing config", async () => {
    upsertMock.mockResolvedValueOnce({});
    const { saveProviderRoutingConfig } = await import("@/server/provider-routing");

    const result = await saveProviderRoutingConfig({
      capabilities: {
        image_generation: { provider: "gemini", model: "gemini-2.5-flash-image" }
      }
    });

    expect(result.capabilities.image_generation.model).toBe("gemini-2.5-flash-image");
    expect(upsertMock).toHaveBeenCalled();
  });
});
