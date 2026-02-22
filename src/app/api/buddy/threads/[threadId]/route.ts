import { NextRequest, NextResponse } from "next/server";
import { deleteBuddyThread, renameBuddyThread } from "@/server/chat";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ threadId: string }> }
) {
  try {
    const { threadId } = await context.params;
    const payload = await request.json();
    const title = String(payload?.title ?? "").trim();

    if (!title) {
      return NextResponse.json({ error: "Title is required." }, { status: 400 });
    }

    const thread = await renameBuddyThread(threadId, title);
    return NextResponse.json({ thread });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to rename buddy thread.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ threadId: string }> }
) {
  try {
    const { threadId } = await context.params;
    await deleteBuddyThread(threadId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to delete buddy thread.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
