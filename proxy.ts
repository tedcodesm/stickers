import { NextRequest, NextResponse } from "next/server";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const method = request.method;

  // Things customers are allowed to do
  if (pathname.startsWith("/api/stickers") && (method === "GET" || method === "HEAD")) return NextResponse.next();
  if (pathname === "/api/custom-requests" && method === "POST") return NextResponse.next();

  const password = process.env.ADMIN_PASSWORD;
  const expected = password ? `Basic ${Buffer.from(`admin:${password}`).toString("base64")}` : null;
  if (expected && request.headers.get("authorization") === expected) return NextResponse.next();

  return new NextResponse(password ? "Login required" : "Set ADMIN_PASSWORD in .env.local", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="StickerKat Admin"' },
  });
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/api/stickers/:path*",
    "/api/orders/:path*",
    "/api/custom-requests/:path*",
    "/api/pesapal/register-ipn",
  ],
};
