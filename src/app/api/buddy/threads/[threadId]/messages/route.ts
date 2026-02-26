import { NextRequest, NextResponse } from "next/server";
import { getBuddyMessages } from "@/server/chat";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ threadId: string }> }
) {
  const { threadId } = await context.params;

  try {
    const messages = await getBuddyMessages(threadId);
    return NextResponse.json({ messages });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to fetch buddy messages.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
