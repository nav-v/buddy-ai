import { describe, expect, it, vi } from "vitest";

const getOrCreateBuddyThreadForMainThreadMock = vi.fn(async () => ({
  id: "b-thread-1",
  title: "Buddy thread",
  mainThreadId: "t1",
  createdAt: "",
  updatedAt: ""
}));
const getBuddyMessagesMock = vi.fn(async () => [{ id: "m1", role: "assistant", content: "hello" }]);

vi.mock("@/server/chat", () => ({
  getOrCreateBuddyThreadForMainThread: getOrCreateBuddyThreadForMainThreadMock,
  getBuddyMessages: getBuddyMessagesMock
}));

describe("/api/threads/[threadId]/buddy", () => {
  it("returns scoped buddy thread and messages", async () => {
    const { GET } = await import("@/app/api/threads/[threadId]/buddy/route");

    const response = await GET(new Request("http://localhost/api/threads/t1/buddy") as never, {
      params: Promise.resolve({ threadId: "t1" })
    });

    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(payload.buddyThread.id).toBe("b-thread-1");
    expect(Array.isArray(payload.messages)).toBe(true);
  });
});
