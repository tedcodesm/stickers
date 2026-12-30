import crypto from "node:crypto";
import type { NextResponse } from "next/server";

export const ADMIN_COOKIE = "stickerkat_admin";
export const ADMIN_SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function sha256(value: string): Buffer {
  return crypto.createHash("sha256").update(value).digest();
}

function getSigningSecret(): string | null {
  const password = process.env.ADMIN_PASSWORD;
  if (!password) return null;
  return `stickerkat-admin:${password}`;
}

export function isAdminIdentifier(input: string): boolean {
  const normalized = input.trim().toLowerCase();
  if (!normalized) return false;
  const configuredEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  return (
    normalized === "admin" ||
    normalized === "admin@stickerkat.com" ||
    Boolean(configuredEmail && normalized === configuredEmail)
  );
}

export function verifyAdminPassword(password: string): boolean {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected || !password) return false;
  return crypto.timingSafeEqual(sha256(password), sha256(expected));
}

export function createAdminToken(): { token: string; expiresAt: Date } {
  const secret = getSigningSecret();
  if (!secret) {
    throw new Error("ADMIN_PASSWORD is not configured");
  }
  const expiresAt = new Date(Date.now() + ADMIN_SESSION_TTL_MS);
  const payload = Buffer.from(
    JSON.stringify({ role: "admin", exp: expiresAt.getTime() })
  ).toString("base64url");
  const signature = crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("base64url");
  return { token: `${payload}.${signature}`, expiresAt };
}

export function verifyAdminToken(token?: string | null): boolean {
  if (!token) return false;
  const secret = getSigningSecret();
  if (!secret) return false;

  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [payload, signature] = parts;
  if (!payload || !signature) return false;

  const expectedSig = crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("base64url");

  if (
    !crypto.timingSafeEqual(sha256(signature), sha256(expectedSig))
  ) {
    return false;
  }

  try {
    const data = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    ) as { role?: string; exp?: number };
    return (
      data.role === "admin" &&
      typeof data.exp === "number" &&
      data.exp > Date.now()
    );
  } catch {
    return false;
  }
}

export function hasValidAdminBasicAuth(authHeader?: string | null): boolean {
  const password = process.env.ADMIN_PASSWORD;
  if (!password || !authHeader) return false;
  const expected = `Basic ${Buffer.from(`admin:${password}`).toString("base64")}`;
  return crypto.timingSafeEqual(sha256(authHeader), sha256(expected));
}

export function setAdminCookie(
  res: NextResponse,
  token: string,
  expiresAt: Date
): void {
  res.cookies.set(ADMIN_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

export function clearAdminCookie(res: NextResponse): void {
  res.cookies.set(ADMIN_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}
