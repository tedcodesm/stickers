import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import User from "@/lib/models/User";
import {
  verifyPassword,
  createSession,
  setSessionCookie,
  clearSessionCookie,
  deleteCurrentSession,
  toPublicUser,
} from "@/lib/auth";
import {
  isAdminIdentifier,
  verifyAdminPassword,
  createAdminToken,
  setAdminCookie,
  clearAdminCookie,
} from "@/lib/admin-auth";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const identifier = String(body?.email || "").trim().toLowerCase();
    const password = String(body?.password || "");

    if (!identifier || !password) {
      return NextResponse.json(
        { error: "Please enter your email or username and password" },
        { status: 400 }
      );
    }

    // Admin login through the unified /login form
    if (isAdminIdentifier(identifier)) {
      if (verifyAdminPassword(password)) {
        await deleteCurrentSession();
        const { token, expiresAt } = createAdminToken();
        const res = NextResponse.json(
          { user: null, isAdmin: true, redirectTo: "/admin/stickers" },
          { status: 200 }
        );
        clearSessionCookie(res);
        setAdminCookie(res, token, expiresAt);
        return res;
      }
      if (!identifier.includes("@")) {
        return NextResponse.json(
          { error: "Invalid email or password" },
          { status: 401 }
        );
      }
    }

    await dbConnect();
    const user = await User.findOne({ email: identifier });
    if (!user || !(await verifyPassword(password, user.password_hash))) {
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }

    const { token, expiresAt } = await createSession(String(user._id));
    const res = NextResponse.json(
      { user: toPublicUser(user), isAdmin: false },
      { status: 200 }
    );
    clearAdminCookie(res);
    setSessionCookie(res, token, expiresAt);
    return res;
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json(
      { error: "Could not sign in. Please try again." },
      { status: 500 }
    );
  }
}
