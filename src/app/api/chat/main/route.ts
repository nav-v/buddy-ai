import { NextRequest, NextResponse } from "next/server";
import { getBuddyMessages, getOrCreateBuddyThreadForMainThread, getMainMessages, processMainChatWithBuddyFirst } from "@/server/chat";

export async function POST(request: NextRequest) {
  try {
    const payload = await request.json();
    const result = await processMainChatWithBuddyFirst(payload);
    const messages = await getMainMessages(payload.threadId);
    const buddyThread = await getOrCreateBuddyThreadForMainThread(payload.threadId);
    const buddyMessages = await getBuddyMessages(buddyThread.id);

    return NextResponse.json({
      assistantMessage: result.mainResult.assistantMessage,
      usage: result.mainResult.usage,
      messageId: result.mainResult.assistantMessage.id,
      messages,
      buddyThreadId: buddyThread.id,
      buddyMessages,
      buddyHighlightControls: result.buddyResult.highlightControls
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
