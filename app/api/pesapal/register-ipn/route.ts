import { NextRequest, NextResponse } from "next/server";
import { registerIPN } from "@/lib/pesapal";

export async function POST(request: NextRequest) {
  try {
    let body: { url?: unknown; ipn_notification_type?: unknown } = {};
    try {
      const parsed = await request.json();
      if (parsed && typeof parsed === "object") {
        body = parsed as { url?: unknown; ipn_notification_type?: unknown };
      }
    } catch {
      body = {};
    }

    const baseUrl = (process.env.NEXT_PUBLIC_BASE_URL || request.nextUrl.origin).replace(/\/+$/, "");
    const defaultUrl = (process.env.PESAPAL_IPN_URL || `${baseUrl}/api/pesapal/ipn`).replace(/\/+$/, "");
    const ipnUrl = typeof body.url === "string" && body.url.trim() ? body.url.trim() : defaultUrl;
    const rawType = typeof body.ipn_notification_type === "string" ? body.ipn_notification_type.trim().toUpperCase() : "GET";
    const notificationType: "GET" | "POST" = rawType === "POST" ? "POST" : "GET";

    const ipnId = await registerIPN(ipnUrl, notificationType);
    return NextResponse.json({
      ipn_id: ipnId,
      url: ipnUrl,
      ipn_notification_type: notificationType,
    });
  } catch (error) {
    console.error("IPN registration error:", error);
    const message = error instanceof Error ? error.message : "Failed to register IPN";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
