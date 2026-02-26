import { NextRequest, NextResponse } from "next/server";
import { getBuddyMessages, getOrCreateBuddyThreadForMainThread } from "@/server/chat";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ threadId: string }> }
) {
  try {
    const { threadId } = await context.params;
    const buddyThread = await getOrCreateBuddyThreadForMainThread(threadId);
    const messages = await getBuddyMessages(buddyThread.id);

    return NextResponse.json({
      buddyThread,
      messages
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to load buddy thread.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
