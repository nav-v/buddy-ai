import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const isAuthRequired = process.env.AUTH_MODE === "required";

export function middleware(request: NextRequest) {
  if (!isAuthRequired) {
    return NextResponse.next();
  }

  const { pathname } = request.nextUrl;
  const isLoginRoute = pathname.startsWith("/login") || pathname.startsWith("/api/auth");
  const hasCookie = request.cookies.get("ai_tutor_auth")?.value === "1";

  if (hasCookie || isLoginRoute) {
    return NextResponse.next();
  }

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const loginUrl = request.nextUrl.clone();
  loginUrl.pathname = "/login";
  loginUrl.searchParams.set("next", pathname);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"]
};
