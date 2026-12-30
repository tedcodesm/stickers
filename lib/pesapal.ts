/**
 * Pesapal v3 API helper module
 * Supports both sandbox (cybqa.pesapal.com) and production (pay.pesapal.com)
 */

import type { PaymentStatus } from "@/lib/models/Order";

function getPesapalEnv(): "production" | "sandbox" {
  const env = process.env.PESAPAL_ENVIRONMENT?.trim().toLowerCase();
  return env === "production" || env === "live" ? "production" : "sandbox";
}

export function getPesapalBaseUrl(): string {
  return getPesapalEnv() === "production"
    ? "https://pay.pesapal.com/v3"
    : "https://cybqa.pesapal.com/pesapalv3";
}

export function normalizeKenyanPhone(input: string): string | null {
  const cleaned = input.replace(/[\s\-()]/g, "");
  if (/^\+?254([17]\d{8})$/.test(cleaned)) {
    return `254${cleaned.replace(/^\+?254/, "")}`;
  }
  if (/^0([17]\d{8})$/.test(cleaned)) {
    return `254${cleaned.slice(1)}`;
  }
  return null;
}

interface TokenCache {
  token: string;
  expiry: number;
  env: "production" | "sandbox";
}

let cachedToken: TokenCache | null = null;
const cachedIpnIds = new Map<string, string>();

interface PesapalApiError {
  error_type?: string;
  code?: string;
  message?: string;
}

function formatPesapalError(fallback: string, error?: PesapalApiError | null, message?: string): string {
  const parts = [error?.code, error?.message || message].filter(Boolean);
  return parts.length > 0 ? `${fallback}: ${parts.join(" - ")}` : fallback;
}

export async function getAccessToken(): Promise<string> {
  const env = getPesapalEnv();
  if (
    cachedToken &&
    cachedToken.env === env &&
    Date.now() < cachedToken.expiry - 30_000
  ) {
    return cachedToken.token;
  }

  const consumerKey = process.env.PESAPAL_CONSUMER_KEY?.trim();
  const consumerSecret = process.env.PESAPAL_CONSUMER_SECRET?.trim();
  if (!consumerKey || !consumerSecret) {
    throw new Error("Missing PESAPAL_CONSUMER_KEY or PESAPAL_CONSUMER_SECRET in environment");
  }

  const res = await fetch(`${getPesapalBaseUrl()}/api/Auth/RequestToken`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      consumer_key: consumerKey,
      consumer_secret: consumerSecret,
    }),
    cache: "no-store",
  });

  const text = await res.text();
  let data: {
    token?: string;
    expiryDate?: string;
    status?: string | number;
    message?: string;
    error?: PesapalApiError | null;
  } = {};
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(`Pesapal auth returned invalid JSON (${res.status}): ${text}`);
  }

  if (
    !res.ok ||
    data.error ||
    !data.token ||
    (data.status !== undefined && String(data.status) !== "200")
  ) {
    throw new Error(
      formatPesapalError(`Pesapal auth failed (${res.status})`, data.error, data.message)
    );
  }

  const parsedExpiry = data.expiryDate ? Date.parse(data.expiryDate) : Number.NaN;
  const expiry = Number.isFinite(parsedExpiry) ? parsedExpiry : Date.now() + 4 * 60 * 1000;

  cachedToken = { token: data.token, expiry, env };
  return data.token;
}

export async function registerIPN(
  callbackUrl: string,
  notificationType: "GET" | "POST" = "GET"
): Promise<string> {
  const token = await getAccessToken();

  const res = await fetch(`${getPesapalBaseUrl()}/api/URLSetup/RegisterIPN`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      url: callbackUrl,
      ipn_notification_type: notificationType,
    }),
    cache: "no-store",
  });

  const text = await res.text();
  let data: {
    ipn_id?: string;
    status?: string | number;
    message?: string;
    error?: PesapalApiError | null;
  } = {};
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(`IPN registration returned invalid JSON (${res.status}): ${text}`);
  }

  if (!res.ok || data.error || !data.ipn_id) {
    throw new Error(
      formatPesapalError(`IPN registration failed (${res.status})`, data.error, data.message)
    );
  }

  cachedIpnIds.set(`${getPesapalEnv()}:${callbackUrl}`, data.ipn_id);
  return data.ipn_id;
}

export async function getOrRegisterIPN(ipnUrl: string): Promise<string> {
  const configuredIpnId = process.env.PESAPAL_IPN_ID?.trim();
  if (configuredIpnId) {
    return configuredIpnId;
  }

  const cacheKey = `${getPesapalEnv()}:${ipnUrl}`;
  const cached = cachedIpnIds.get(cacheKey);
  if (cached) {
    return cached;
  }

  return registerIPN(ipnUrl, "GET");
}

export interface PesapalOrderPayload {
  id: string; // merchant reference
  currency: string;
  amount: number;
  description: string;
  callback_url: string;
  notification_id: string;
  billing_address: {
    email_address: string;
    phone_number: string;
    country_code?: string;
    first_name: string;
    last_name: string;
  };
}

export interface PesapalSubmitOrderResponse {
  order_tracking_id: string;
  merchant_reference: string;
  redirect_url: string;
  error?: PesapalApiError | null;
  status?: string | number;
  message?: string;
}

export async function submitOrder(payload: PesapalOrderPayload): Promise<PesapalSubmitOrderResponse> {
  const token = await getAccessToken();

  const normalizedPayload: PesapalOrderPayload = {
    ...payload,
    description: payload.description.slice(0, 100),
    billing_address: {
      ...payload.billing_address,
      country_code: payload.billing_address.country_code || "KE",
    },
  };

  const res = await fetch(
    `${getPesapalBaseUrl()}/api/Transactions/SubmitOrderRequest`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(normalizedPayload),
      cache: "no-store",
    }
  );

  const text = await res.text();
  let data: Partial<PesapalSubmitOrderResponse> = {};
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(`Submit order returned invalid JSON (${res.status}): ${text}`);
  }

  if (!res.ok || data.error || !data.redirect_url || !data.order_tracking_id) {
    throw new Error(
      formatPesapalError(`Submit order failed (${res.status})`, data.error, data.message)
    );
  }

  return data as PesapalSubmitOrderResponse;
}

export interface PesapalTransactionStatus {
  payment_method?: string;
  amount?: number;
  created_date?: string;
  confirmation_code?: string;
  payment_status_description?: string;
  description?: string;
  message?: string;
  payment_account?: string;
  call_back_url?: string;
  status_code?: number;
  merchant_reference?: string;
  account_number?: string;
  payment_status_code?: string;
  currency?: string;
  error?: PesapalApiError | null;
  status?: string;
}

export async function getTransactionStatus(
  orderTrackingId: string
): Promise<PesapalTransactionStatus> {
  const token = await getAccessToken();

  const res = await fetch(
    `${getPesapalBaseUrl()}/api/Transactions/GetTransactionStatus?orderTrackingId=${encodeURIComponent(orderTrackingId)}`,
    {
      method: "GET",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    }
  );

  const text = await res.text();
  let data: PesapalTransactionStatus = {};
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(`Get transaction status returned invalid JSON (${res.status}): ${text}`);
  }

  if (!res.ok) {
    throw new Error(
      formatPesapalError(
        `Get transaction status failed (${res.status})`,
        data.error,
        data.message
      )
    );
  }

  return data;
}

export function mapPesapalStatus(statusData: PesapalTransactionStatus): PaymentStatus {
  const desc = statusData.payment_status_description?.trim().toLowerCase() || "";
  const code = statusData.status_code;

  if (code === 1 || desc === "completed") return "COMPLETED";
  if (code === 2 || desc === "failed") return "FAILED";
  if (code === 3 || desc === "reversed") return "REVERSED";
  return "PENDING";
}
