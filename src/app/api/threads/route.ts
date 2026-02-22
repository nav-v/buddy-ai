import { NextRequest, NextResponse } from "next/server";
import { createThread, listThreads } from "@/server/chat";

export async function GET() {
  const threads = await listThreads();
  return NextResponse.json({ threads });
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}));
  const thread = await createThread(body);
  return NextResponse.json({ thread }, { status: 201 });
}
