import { NextRequest, NextResponse } from "next/server";
import { createBuddyThread, getOrCreateBuddyThreadForMainThread, listBuddyThreads } from "@/server/chat";

export async function GET(request: NextRequest) {
  try {
    const mainThreadId = request.nextUrl.searchParams.get("mainThreadId");

    if (mainThreadId) {
      const buddyThread = await getOrCreateBuddyThreadForMainThread(mainThreadId);
      return NextResponse.json({ buddyThread });
    }

    const buddyThreads = await listBuddyThreads();
    return NextResponse.json({ buddyThreads });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to load buddy threads.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => ({}))) as { mainThreadId?: string };
    const thread = await createBuddyThread(body);
    return NextResponse.json({ thread }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to create buddy thread.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
