import { NextResponse } from "next/server";

export async function POST() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set("ai_tutor_auth", "", {
    maxAge: 0,
    path: "/"
  });
  return response;
}
