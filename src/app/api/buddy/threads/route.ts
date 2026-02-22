import { NextRequest, NextResponse } from "next/server";
import { createBuddyThread, getOrCreateBuddyThreadForMainThread, listBuddyThreads } from "@/server/chat";

export async function GET(request: NextRequest) {
  const mainThreadId = request.nextUrl.searchParams.get("mainThreadId");

  if (mainThreadId) {
    const buddyThread = await getOrCreateBuddyThreadForMainThread(mainThreadId);
    return NextResponse.json({ buddyThread });
  }

  const buddyThreads = await listBuddyThreads();
  return NextResponse.json({ buddyThreads });
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}));
  const thread = await createBuddyThread(body);
  return NextResponse.json({ thread }, { status: 201 });
}
