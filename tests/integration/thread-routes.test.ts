import { describe, expect, it, vi } from "vitest";

const renameThreadMock = vi.fn(async () => ({ id: "t1", title: "Renamed", createdAt: "", updatedAt: "" }));
const deleteThreadMock = vi.fn(async () => ({ id: "t1" }));
const renameBuddyThreadMock = vi.fn(async () => ({
  id: "b1",
  title: "Buddy Renamed",
  createdAt: "",
  updatedAt: ""
}));
const deleteBuddyThreadMock = vi.fn(async () => ({ id: "b1" }));

vi.mock("@/server/chat", () => ({
  renameThread: renameThreadMock,
  deleteThread: deleteThreadMock,
  renameBuddyThread: renameBuddyThreadMock,
  deleteBuddyThread: deleteBuddyThreadMock
}));

describe("Thread management routes", () => {
  it("PATCH /api/threads/[threadId] renames thread", async () => {
    const { PATCH } = await import("@/app/api/threads/[threadId]/route");

    const request = new Request("http://localhost/api/threads/t1", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Renamed" })
    });

    const response = await PATCH(request as never, {
      params: Promise.resolve({ threadId: "t1" })
    });

    const payload = await response.json();
    expect(response.status).toBe(200);
    expect(payload.thread.title).toBe("Renamed");
  });

  it("DELETE /api/threads/[threadId] deletes thread", async () => {
    const { DELETE } = await import("@/app/api/threads/[threadId]/route");

    const request = new Request("http://localhost/api/threads/t1", {
      method: "DELETE"
    });

    const response = await DELETE(request as never, {
      params: Promise.resolve({ threadId: "t1" })
    });

    expect(response.status).toBe(200);
  });

  it("PATCH /api/buddy/threads/[threadId] renames buddy thread", async () => {
    const { PATCH } = await import("@/app/api/buddy/threads/[threadId]/route");

    const request = new Request("http://localhost/api/buddy/threads/b1", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Buddy Renamed" })
    });

    const response = await PATCH(request as never, {
      params: Promise.resolve({ threadId: "b1" })
    });

    const payload = await response.json();
    expect(response.status).toBe(200);
    expect(payload.thread.title).toBe("Buddy Renamed");
  });

  it("DELETE /api/buddy/threads/[threadId] deletes buddy thread", async () => {
    const { DELETE } = await import("@/app/api/buddy/threads/[threadId]/route");

    const request = new Request("http://localhost/api/buddy/threads/b1", {
      method: "DELETE"
    });

    const response = await DELETE(request as never, {
      params: Promise.resolve({ threadId: "b1" })
    });

    expect(response.status).toBe(200);
  });
});
