import { NextResponse } from "next/server";
import { deleteCurrentSession, clearSessionCookie } from "@/lib/auth";
import { clearAdminCookie } from "@/lib/admin-auth";

export async function POST() {
  await deleteCurrentSession();
  const res = NextResponse.json({ ok: true }, { status: 200 });
  clearSessionCookie(res);
  clearAdminCookie(res);
  return res;
}
