import { describe, expect, it, vi } from "vitest";

const listModelsMock = vi.fn(async () => [
  { id: "gemini-3-flash-preview", label: "Gemini 3 Flash", provider: "gemini", supportsVision: true }
]);
const listProviderCatalogMock = vi.fn(async () => [
  { id: "gemini", label: "Google Gemini", enabled: true, models: [] }
]);
const getProviderRoutingConfigMock = vi.fn(async () => ({
  version: 1,
  capabilities: {
    main_chat: { provider: "gemini", model: "gemini-3-flash-preview" },
    buddy_chat: { provider: "gemini", model: "gemini-3-flash-preview" },
    search_research: { provider: "gemini", model: "gemini-3-pro-preview" },
    image_generation: { provider: "gemini", model: "gemini-2.5-flash-image" }
  }
}));

vi.mock("@/lib/llm/provider", () => ({
  provider: {
    listModels: listModelsMock,
    listProviderCatalog: listProviderCatalogMock
  }
}));

vi.mock("@/server/provider-routing", () => ({
  getProviderRoutingConfig: getProviderRoutingConfigMock
}));

describe("/api/models route", () => {
  it("returns capability-aware metadata", async () => {
    const { GET } = await import("@/app/api/models/route");

    const response = await GET();
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(Array.isArray(payload.models)).toBe(true);
    expect(Array.isArray(payload.providers)).toBe(true);
    expect(Array.isArray(payload.capabilities)).toBe(true);
    expect(payload.routing.capabilities.main_chat.model).toBe("gemini-3-flash-preview");
  });
});
