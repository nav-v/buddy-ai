import { describe, expect, it, vi } from "vitest";

const processMainChatWithBuddyFirstMock = vi.fn(async () => ({
  mainResult: {
    assistantMessage: { id: "m2", content: "assistant" },
    usage: { promptTokens: 1, outputTokens: 1 }
  },
  buddyResult: {
    highlightControls: ["search"]
  }
}));
const getMainMessagesMock = vi.fn(async () => [{ id: "m1", role: "user", content: "hello" }]);
const getOrCreateBuddyThreadForMainThreadMock = vi.fn(async () => ({ id: "b-main-1" }));
const processBuddyChatMock = vi.fn(async () => ({
  assistantMessage: { id: "b2" },
  renderedMessage: "Use a specific prompt.",
  rawJson: { advice: "Use a specific prompt." },
  memoryUpdated: false,
  resourceRefs: [],
  highlightControls: ["search"]
}));
const getBuddyMessagesMock = vi.fn(async () => [{ id: "b1", role: "user", content: "help" }]);

vi.mock("@/server/chat", () => ({
  processMainChatWithBuddyFirst: processMainChatWithBuddyFirstMock,
  getMainMessages: getMainMessagesMock,
  getOrCreateBuddyThreadForMainThread: getOrCreateBuddyThreadForMainThreadMock,
  processBuddyChat: processBuddyChatMock,
  getBuddyMessages: getBuddyMessagesMock
}));

describe("API routes", () => {
  it("/api/chat/main returns composed payload", async () => {
    const { POST } = await import("@/app/api/chat/main/route");

    const request = new Request("http://localhost/api/chat/main", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        threadId: "t1",
        message: "hello",
        model: "gemini-2.0-flash",
        reasoning: false,
        reasoningLevel: "off",
        search: false,
        images: [],
        files: []
      })
    });

    const response = await POST(request as never);
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(payload.messageId).toBe("m2");
    expect(Array.isArray(payload.messages)).toBe(true);
  });

  it("/api/chat/main accepts image payloads", async () => {
    const { POST } = await import("@/app/api/chat/main/route");

    const request = new Request("http://localhost/api/chat/main", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        threadId: "t1",
        message: "describe this image",
        model: "gemini-2.0-flash",
        reasoning: true,
        reasoningLevel: "extended",
        search: false,
        images: [{ fileId: "img1", relativePath: "uploads/example.png", mimeType: "image/png" }],
        files: []
      })
    });

    const response = await POST(request as never);
    expect(response.status).toBe(200);
  });

  it("/api/chat/buddy returns parsed render payload", async () => {
    const { POST } = await import("@/app/api/chat/buddy/route");

    const request = new Request("http://localhost/api/chat/buddy", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        buddyThreadId: "b1",
        userMessage: "help",
        model: "gemini-2.0-flash",
        reasoning: true,
        reasoningLevel: "standard",
        search: true,
        deepResearch: false
      })
    });

    const response = await POST(request as never);
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(payload.renderedMessage).toContain("specific prompt");
  });

  it("/api/chat/buddy returns 400 on processing failure", async () => {
    processBuddyChatMock.mockImplementationOnce(async () => {
      throw new Error("invalid json");
    });

    const { POST } = await import("@/app/api/chat/buddy/route");

    const request = new Request("http://localhost/api/chat/buddy", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        buddyThreadId: "b1",
        userMessage: "trivial",
        model: "gemini-2.0-flash",
        reasoning: false,
        reasoningLevel: "off",
        search: false,
        deepResearch: false
      })
    });

    const response = await POST(request as never);
    expect(response.status).toBe(400);
  });
});
