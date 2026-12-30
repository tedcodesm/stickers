import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_COOKIE,
  verifyAdminToken,
  hasValidAdminBasicAuth,
} from "@/lib/admin-auth";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const method = request.method;

  // Things customers are allowed to do
  if (pathname.startsWith("/api/stickers") && (method === "GET" || method === "HEAD")) {
    return NextResponse.next();
  }
  if (pathname === "/api/custom-requests" && method === "POST") {
    return NextResponse.next();
  }

  const hasCookie = verifyAdminToken(request.cookies.get(ADMIN_COOKIE)?.value);
  const hasBasic = hasValidAdminBasicAuth(request.headers.get("authorization"));
  if (hasCookie || hasBasic) {
    return NextResponse.next();
  }

  // Page requests redirect to the unified /login screen instead of Basic Auth popup
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.json(
    { error: "Admin login required" },
    { status: 401 }
  );
}

export const config = {
  matcher: [
    "/admin",
    "/admin/:path*",
    "/api/stickers/:path*",
    "/api/orders/:path*",
    "/api/custom-requests/:path*",
    "/api/pesapal/register-ipn",
  ],
};
