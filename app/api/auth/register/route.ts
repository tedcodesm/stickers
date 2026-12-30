import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import User from "@/lib/models/User";
import {
  hashPassword,
  createSession,
  setSessionCookie,
  toPublicUser,
} from "@/lib/auth";
import { normalizeKenyanPhone } from "@/lib/pesapal";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const name = String(body?.name || "").trim();
    const email = String(body?.email || "").trim().toLowerCase();
    const rawPhone = String(body?.phone || "").trim();
    const password = String(body?.password || "");

    if (name.length < 2 || name.length > 80) {
      return NextResponse.json(
        { error: "Please enter your full name (2–80 characters)" },
        { status: 400 }
      );
    }

    if (!EMAIL_REGEX.test(email) || email.length > 160) {
      return NextResponse.json(
        { error: "Please enter a valid email address" },
        { status: 400 }
      );
    }

    let phone = "";
    if (rawPhone) {
      const normalized = normalizeKenyanPhone(rawPhone);
      if (!normalized) {
        return NextResponse.json(
          { error: "Enter a valid Kenyan phone number (e.g. 0712345678 or 254712345678)" },
          { status: 400 }
        );
      }
      phone = normalized;
    }

    if (password.length < 6 || password.length > 128) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters long" },
        { status: 400 }
      );
    }

    await dbConnect();

    const existing = await User.findOne({ email }).select("_id").lean();
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists" },
        { status: 409 }
      );
    }

    const password_hash = await hashPassword(password);
    let user;
    try {
      user = await User.create({ name, email, phone, password_hash });
    } catch (err) {
      const e = err as { code?: number };
      if (e?.code === 11000) {
        return NextResponse.json(
          { error: "An account with this email already exists" },
          { status: 409 }
        );
      }
      throw err;
    }

    const { token, expiresAt } = await createSession(String(user._id));
    const res = NextResponse.json({ user: toPublicUser(user) }, { status: 201 });
    setSessionCookie(res, token, expiresAt);
    return res;
  } catch (error) {
    console.error("Register error:", error);
    return NextResponse.json(
      { error: "Could not create account. Please try again." },
      { status: 500 }
    );
  }
}
