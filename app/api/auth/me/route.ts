import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { ADMIN_COOKIE, verifyAdminToken } from "@/lib/admin-auth";

export async function GET() {
  const [user, cookieStore] = await Promise.all([getCurrentUser(), cookies()]);
  const isAdmin = verifyAdminToken(cookieStore.get(ADMIN_COOKIE)?.value);
  return NextResponse.json(
    { user, isAdmin },
    { status: 200, headers: { "Cache-Control": "no-store" } }
  );
}
