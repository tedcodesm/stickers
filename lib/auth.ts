import crypto from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import Session from "@/lib/models/Session";
import User from "@/lib/models/User";

const scryptAsync = promisify(crypto.scrypt);

export const SESSION_COOKIE = "stickerkat_session";
export const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  phone: string;
}

export function toPublicUser(user: {
  _id: unknown;
  name: string;
  email: string;
  phone?: string;
}): PublicUser {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    phone: user.phone || "",
  };
}

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${salt}:${derived.toString("hex")}`;
}

export async function verifyPassword(
  password: string,
  stored: string
): Promise<boolean> {
  const parts = stored.split(":");
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  try {
    const keyBuf = Buffer.from(keyHex, "hex");
    const derived = (await scryptAsync(password, salt, keyBuf.length)) as Buffer;
    if (derived.length !== keyBuf.length) return false;
    return crypto.timingSafeEqual(derived, keyBuf);
  } catch {
    return false;
  }
}

export function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export async function createSession(
  userId: string
): Promise<{ token: string; expiresAt: Date }> {
  await dbConnect();
  const token = crypto.randomBytes(32).toString("hex");
  const token_hash = hashToken(token);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  await Session.create({
    token_hash,
    user_id: userId,
    expires_at: expiresAt,
  });
  return { token, expiresAt };
}

export function setSessionCookie(
  res: NextResponse,
  token: string,
  expiresAt: Date
): void {
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

export function clearSessionCookie(res: NextResponse): void {
  res.cookies.set(SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function getCurrentUser(): Promise<PublicUser | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE)?.value;
    if (!token) return null;

    await dbConnect();
    const session = await Session.findOne({
      token_hash: hashToken(token),
      expires_at: { $gt: new Date() },
    }).lean();
    if (!session) return null;

    const user = await User.findById(session.user_id)
      .select("name email phone")
      .lean();
    if (!user) return null;

    return toPublicUser(user);
  } catch {
    return null;
  }
}

export async function deleteCurrentSession(): Promise<void> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE)?.value;
    if (!token) return;
    await dbConnect();
    await Session.deleteOne({ token_hash: hashToken(token) });
  } catch {
    // Ignore errors during logout cleanup
  }
}
