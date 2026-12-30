import { NextRequest, NextResponse } from "next/server";
import { syncOrderPaymentStatus } from "@/lib/pesapal-sync";

interface IpnParams {
  orderTrackingId: string;
  orderMerchantReference: string;
  orderNotificationType: string;
}

function pickParam(source: Record<string, unknown>, keys: string[]): string {
  for (const key of keys) {
    const value = source[key];
    if (value !== undefined && value !== null && String(value).trim() !== "") {
      return String(value).trim();
    }
  }
  return "";
}

function extractFromSearchParams(searchParams: URLSearchParams): IpnParams {
  const map: Record<string, unknown> = {};
  searchParams.forEach((value, key) => {
    map[key.toLowerCase()] = value;
  });
  return {
    orderTrackingId: pickParam(map, ["ordertrackingid"]),
    orderMerchantReference: pickParam(map, ["ordermerchantreference"]),
    orderNotificationType: pickParam(map, ["ordernotificationtype"]),
  };
}

async function handleIpn(params: IpnParams) {
  const { orderTrackingId, orderMerchantReference, orderNotificationType } = params;

  if (!orderTrackingId && !orderMerchantReference) {
    return NextResponse.json(
      { error: "Missing required IPN parameters" },
      { status: 400 }
    );
  }

  try {
    await syncOrderPaymentStatus({
      merchantReference: orderMerchantReference,
      orderTrackingId,
      force: true,
    });

    return NextResponse.json({
      orderNotificationType: orderNotificationType || "IPNCHANGE",
      orderTrackingId,
      orderMerchantReference,
      status: 200,
    });
  } catch (error) {
    console.error("IPN error:", error);
    // Return HTTP 200 with status 500 in body so Pesapal knows to retry later
    return NextResponse.json({
      orderNotificationType: orderNotificationType || "IPNCHANGE",
      orderTrackingId,
      orderMerchantReference,
      status: 500,
    });
  }
}

/**
 * Pesapal IPN Webhook Listener (GET)
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  return handleIpn(extractFromSearchParams(searchParams));
}

/**
 * Pesapal IPN Webhook Listener (POST)
 */
export async function POST(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const queryParams = extractFromSearchParams(searchParams);

  let bodyMap: Record<string, unknown> = {};
  try {
    const raw = await request.json();
    if (raw && typeof raw === "object") {
      for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
        bodyMap[k.toLowerCase()] = v;
      }
    }
  } catch {
    bodyMap = {};
  }

  return handleIpn({
    orderTrackingId:
      pickParam(bodyMap, ["ordertrackingid"]) || queryParams.orderTrackingId,
    orderMerchantReference:
      pickParam(bodyMap, ["ordermerchantreference"]) ||
      queryParams.orderMerchantReference,
    orderNotificationType:
      pickParam(bodyMap, ["ordernotificationtype"]) ||
      queryParams.orderNotificationType,
  });
}
