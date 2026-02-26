import { NextRequest, NextResponse } from "next/server";
import { createThread, listThreads } from "@/server/chat";

export async function GET(_request: NextRequest) {
  try {
    const threads = await listThreads();
    return NextResponse.json({ threads });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to load threads.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const thread = await createThread(body);
    return NextResponse.json({ thread }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to create thread.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
