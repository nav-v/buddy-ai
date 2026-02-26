import { NextResponse } from "next/server";

export const runtime = "edge";

export async function GET(request: Request) {
  return NextResponse.redirect(new URL("/pwa-icon-192.png", request.url), 307);
}
