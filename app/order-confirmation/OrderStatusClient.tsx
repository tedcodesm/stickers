"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import Link from "next/link";
import { useCart } from "@/context/CartContext";
import type { PaymentStatus } from "@/lib/models/Order";

export interface OrderSummary {
  payment_status: PaymentStatus;
  merchant_reference: string;
  total_amount: number;
  payment_method: string;
  confirmation_code: string;
  item_count: number;
}

const MESSAGES: Record<
  PaymentStatus,
  { title: string; text: string; badgeClass: string }
> = {
  COMPLETED: {
    title: "PAYMENT RECEIVED!",
    text: "Thank you. Your order is confirmed and queued for printing.",
    badgeClass: "text-green-400 border-green-500/40 bg-green-950/30",
  },
  PENDING: {
    title: "PAYMENT PENDING",
    text: "We are waiting for confirmation from Pesapal. This page updates automatically.",
    badgeClass: "text-yellow-400 border-yellow-500/40 bg-yellow-950/30",
  },
  FAILED: {
    title: "PAYMENT FAILED",
    text: "Your payment did not go through. Your cart is still available so you can try again.",
    badgeClass: "text-brand-red border-brand-red/40 bg-brand-red/10",
  },
  REVERSED: {
    title: "PAYMENT REVERSED",
    text: "This payment was reversed or refunded. Contact us if you have any questions.",
    badgeClass: "text-orange-400 border-orange-500/40 bg-orange-950/30",
  },
};

export default function OrderStatusClient({
  initialOrder,
  merchantReference,
  orderTrackingId,
}: {
  initialOrder: OrderSummary | null;
  merchantReference: string;
  orderTrackingId: string;
}) {
  const { clearCart } = useCart();
  const [order, setOrder] = useState<OrderSummary | null>(initialOrder);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState("");
  const clearedRef = useRef(false);
  const attemptsRef = useRef(0);

  const status: PaymentStatus = order?.payment_status ?? "PENDING";
  const hasLookup = Boolean(merchantReference || orderTrackingId);

  useEffect(() => {
    if (status === "COMPLETED" && !clearedRef.current) {
      clearedRef.current = true;
      clearCart();
    }
  }, [status, clearCart]);

  const checkStatus = useCallback(async () => {
    if (!hasLookup) return;
    setChecking(true);
    setError("");
    try {
      const qs = new URLSearchParams();
      if (merchantReference) qs.set("ref", merchantReference);
      if (orderTrackingId) qs.set("OrderTrackingId", orderTrackingId);
      const res = await fetch(`/api/pesapal/status?${qs.toString()}`, {
        cache: "no-store",
      });
      const raw = await res.text();
      let data: Partial<OrderSummary> & { error?: string } = {};
      try {
        data = raw ? JSON.parse(raw) : {};
      } catch {
        throw new Error("Could not read payment status response");
      }
      if (!res.ok) {
        throw new Error(data.error || "Could not check payment status");
      }
      setOrder({
        payment_status: data.payment_status as PaymentStatus,
        merchant_reference: data.merchant_reference || merchantReference,
        total_amount: Number(data.total_amount || 0),
        payment_method: data.payment_method || "",
        confirmation_code: data.confirmation_code || "",
        item_count: Number(data.item_count || 0),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Status check failed");
    } finally {
      setChecking(false);
    }
  }, [hasLookup, merchantReference, orderTrackingId]);

  useEffect(() => {
    if (!hasLookup || status !== "PENDING") return;
    const timer = window.setInterval(() => {
      if (attemptsRef.current >= 15) {
        window.clearInterval(timer);
        return;
      }
      attemptsRef.current += 1;
      void checkStatus();
    }, 4000);
    return () => window.clearInterval(timer);
  }, [hasLookup, status, checkStatus]);

  const copy = MESSAGES[status];

  return (
    <div className="min-h-screen bg-brand-black flex items-center justify-center px-4 py-16">
      <div className="w-full max-w-lg text-center">
        <span
          className={`inline-block border text-xs font-bold uppercase tracking-[0.25em] px-4 py-1.5 mb-6 ${copy.badgeClass}`}
        >
          {status}
        </span>
        <h1 className="font-bebas text-4xl sm:text-6xl text-white tracking-widest">
          {copy.title}
        </h1>
        <p className="text-white/50 mt-4 text-base sm:text-lg leading-relaxed">{copy.text}</p>

        {!hasLookup && (
          <p className="text-white/40 text-sm mt-4">
            No order reference was found in this link.
          </p>
        )}

        {order && (
          <div className="mt-8 bg-neutral-900 border border-white/10 p-5 text-left space-y-2 text-sm">
            <div className="flex justify-between gap-4">
              <span className="text-white/40">Amount</span>
              <span className="text-white font-bold">
                KES {order.total_amount.toLocaleString()}
              </span>
            </div>
            {order.item_count > 0 && (
              <div className="flex justify-between gap-4">
                <span className="text-white/40">Items</span>
                <span className="text-white">{order.item_count}</span>
              </div>
            )}
            {order.payment_method && (
              <div className="flex justify-between gap-4">
                <span className="text-white/40">Method</span>
                <span className="text-white">{order.payment_method}</span>
              </div>
            )}
            {order.confirmation_code && (
              <div className="flex justify-between gap-4">
                <span className="text-white/40">Confirmation Code</span>
                <span className="text-green-400 font-mono">
                  {order.confirmation_code}
                </span>
              </div>
            )}
            <div className="flex justify-between gap-4 pt-2 border-t border-white/10">
              <span className="text-white/40">Reference</span>
              <span className="text-white/70 font-mono text-xs break-all text-right">
                {order.merchant_reference}
              </span>
            </div>
          </div>
        )}

        {error && (
          <p className="mt-4 text-brand-red text-sm border border-brand-red/30 bg-brand-red/10 px-4 py-2">
            {error}
          </p>
        )}

        <div className="mt-8 sm:mt-10 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 sm:gap-4">
          {hasLookup && status === "PENDING" && (
            <button
              type="button"
              onClick={checkStatus}
              disabled={checking}
              className="w-full sm:w-auto border border-white/30 hover:border-brand-red disabled:opacity-50 text-white font-bebas text-xl tracking-widest px-8 py-4 transition-colors"
            >
              {checking ? "CHECKING..." : "CHECK PAYMENT STATUS"}
            </button>
          )}
          <Link
            href="/orders"
            className="w-full sm:w-auto inline-block border border-white/30 hover:border-brand-red text-white font-bebas text-xl tracking-widest px-8 py-4 transition-colors"
          >
            MY ORDERS &amp; REVIEWS
          </Link>
          <Link
            href="/shop"
            className="w-full sm:w-auto inline-block bg-brand-red hover:bg-red-700 text-white font-bebas text-xl tracking-widest px-8 py-4 transition-colors"
          >
            BACK TO SHOP
          </Link>
        </div>
      </div>
    </div>
  );
}
