import { NextRequest, NextResponse } from "next/server";
import { getBuddyMessages, processBuddyChat } from "@/server/chat";

export async function POST(request: NextRequest) {
  try {
    const payload = await request.json();
    const result = await processBuddyChat(payload);
    const messages = await getBuddyMessages(payload.buddyThreadId);

    return NextResponse.json({
      renderedMessage: result.renderedMessage,
      rawJson: result.rawJson,
      memoryUpdated: result.memoryUpdated,
      resourceRefs: result.resourceRefs,
      highlightControls: result.highlightControls,
      messageId: result.assistantMessage.id,
      messages
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
