"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import type { PaymentStatus } from "@/lib/models/Order";
import ScrollingLoader from "@/components/ScrollingLoader";

interface OrderReviewData {
  id: string;
  rating: number;
  comment: string;
  createdAt: string;
  updatedAt: string;
}

interface OrderItemData {
  title: string;
  image_url: string;
  quantity: number;
  price: number;
}

interface CustomerOrder {
  id: string;
  total_amount: number;
  payment_status: PaymentStatus;
  payment_method: string;
  pesapal_confirmation_code: string;
  pesapal_merchant_reference: string;
  created_at: string;
  items: OrderItemData[];
  review: OrderReviewData | null;
}

const STATUS_STYLE: Record<PaymentStatus, string> = {
  COMPLETED: "text-green-400 border-green-500/40 bg-green-950/30",
  PENDING: "text-yellow-400 border-yellow-500/40 bg-yellow-950/30",
  FAILED: "text-brand-red border-brand-red/40 bg-brand-red/10",
  REVERSED: "text-orange-400 border-orange-500/40 bg-orange-950/30",
};

function OrderReviewEditor({
  orderId,
  existing,
  onSaved,
  onDeleted,
}: {
  orderId: string;
  existing: OrderReviewData | null;
  onSaved: (review: OrderReviewData) => void;
  onDeleted: () => void;
}) {
  const [editing, setEditing] = useState(!existing);
  const [rating, setRating] = useState(existing?.rating ?? 5);
  const [comment, setComment] = useState(existing?.comment ?? "");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(
    null
  );

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    if (!comment.trim()) {
      setFeedback({ ok: false, text: "Please write a short comment." });
      return;
    }
    setBusy(true);
    try {
      const res = await fetch(`/api/my-orders/${orderId}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating, comment: comment.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save review");
      onSaved(data.review);
      setEditing(false);
      setFeedback({ ok: true, text: "Review saved!" });
    } catch (err) {
      setFeedback({
        ok: false,
        text: err instanceof Error ? err.message : "Could not save review",
      });
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/my-orders/${orderId}/review`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not delete review");
      onDeleted();
      setRating(5);
      setComment("");
      setEditing(true);
      setFeedback({ ok: true, text: "Review removed." });
    } catch (err) {
      setFeedback({
        ok: false,
        text: err instanceof Error ? err.message : "Could not delete review",
      });
    } finally {
      setBusy(false);
    }
  }

  if (existing && !editing) {
    return (
      <div className="mt-4 pt-4 border-t border-white/10">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-widest text-white/40 mb-1">
              Your Review
            </p>
            <div className="flex items-center gap-0.5 text-yellow-400 text-lg">
              {[1, 2, 3, 4, 5].map((star) => (
                <span key={star} aria-hidden="true">
                  {star <= existing.rating ? "★" : "☆"}
                </span>
              ))}
              <span className="sr-only">{existing.rating} out of 5 stars</span>
            </div>
            <p className="text-white/80 text-sm mt-2 whitespace-pre-wrap">
              {existing.comment}
            </p>
          </div>
          <div className="flex gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setRating(existing.rating);
                setComment(existing.comment);
                setFeedback(null);
                setEditing(true);
              }}
              className="border border-white/20 hover:border-brand-red text-white/70 hover:text-white text-xs uppercase tracking-wider px-3 py-1.5 transition-colors"
            >
              Edit
            </button>
            <button
              type="button"
              onClick={handleDelete}
              disabled={busy}
              className="border border-white/15 hover:border-brand-red text-white/40 hover:text-brand-red text-xs uppercase tracking-wider px-3 py-1.5 transition-colors disabled:opacity-50"
            >
              Delete
            </button>
          </div>
        </div>
        {feedback && (
          <p
            className={`text-xs mt-2 ${
              feedback.ok ? "text-green-400" : "text-brand-red"
            }`}
          >
            {feedback.text}
          </p>
        )}
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSave}
      className="mt-4 pt-4 border-t border-white/10 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs uppercase tracking-widest text-white/50">
          {existing ? "Edit Your Review" : "Rate & Comment on This Order"}
        </p>
        <div className="flex items-center gap-0.5" role="group" aria-label="Star rating">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              onClick={() => setRating(star)}
              aria-label={`${star} star${star === 1 ? "" : "s"}`}
              aria-pressed={star <= rating}
              className={`text-2xl p-1 leading-none transition-colors ${
                star <= rating
                  ? "text-yellow-400"
                  : "text-white/20 hover:text-yellow-400/60"
              }`}
            >
              ★
            </button>
          ))}
        </div>
      </div>

      <textarea
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        maxLength={1000}
        rows={3}
        placeholder="How did your stickers turn out? Leave a comment..."
        className="w-full bg-neutral-800 border border-white/20 text-white px-4 py-3 text-base sm:text-sm focus:outline-none focus:border-brand-red transition-colors placeholder-white/25 resize-none"
      />

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={busy}
          className="bg-brand-red hover:bg-red-700 disabled:opacity-50 text-white text-xs font-bold uppercase tracking-wider px-5 py-2.5 transition-colors"
        >
          {busy ? "Saving..." : existing ? "Update Review" : "Post Review"}
        </button>
        {existing && (
          <button
            type="button"
            onClick={() => {
              setEditing(false);
              setFeedback(null);
            }}
            className="text-white/50 hover:text-white text-xs uppercase tracking-wider px-3 py-2"
          >
            Cancel
          </button>
        )}
        {feedback && (
          <p
            className={`text-xs ${
              feedback.ok ? "text-green-400" : "text-brand-red"
            }`}
          >
            {feedback.text}
          </p>
        )}
      </div>
    </form>
  );
}

export default function OrdersClient({ userName }: { userName: string }) {
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [checkingRef, setCheckingRef] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    setError("");
    try {
      const res = await fetch("/api/my-orders", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not load your orders");
      setOrders(data.orders || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load orders");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function init() {
      try {
        const res = await fetch("/api/my-orders", { cache: "no-store" });
        const data = await res.json();
        if (cancelled) return;
        if (!res.ok) {
          setError(data.error || "Could not load your orders");
        } else {
          setOrders(data.orders || []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Could not load orders"
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void init();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleCheckStatus(merchantRef: string) {
    setCheckingRef(merchantRef);
    try {
      await fetch(`/api/pesapal/status?ref=${encodeURIComponent(merchantRef)}`, {
        cache: "no-store",
      });
      await loadOrders();
    } finally {
      setCheckingRef(null);
    }
  }

  return (
    <div className="min-h-screen bg-brand-black">
      <div className="border-b border-white/10 py-10 sm:py-14 bg-neutral-950">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <span className="text-brand-red font-bold text-xs uppercase tracking-[0.3em]">
            {userName}
          </span>
          <h1 className="font-bebas text-4xl sm:text-6xl text-white tracking-wider mt-1">
            MY ORDERS
          </h1>
          <p className="text-white/40 text-sm mt-2">
            View your order history, check payment status, and leave a review.
          </p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {loading ? (
          <div className="flex justify-center py-20">
            <ScrollingLoader />
          </div>
        ) : error ? (
          <div className="bg-brand-red/10 border border-brand-red/30 p-6 text-center">
            <p className="text-brand-red text-sm">{error}</p>
          </div>
        ) : orders.length === 0 ? (
          <div className="bg-neutral-900 border border-white/10 p-14 text-center">
            <p className="font-bebas text-3xl text-white/50 tracking-wider">
              NO ORDERS YET
            </p>
            <p className="text-white/30 text-sm mt-2">
              Once you order stickers, they will appear here so you can track
              and review them.
            </p>
            <Link
              href="/shop"
              className="inline-block mt-6 bg-brand-red hover:bg-red-700 text-white font-bebas text-xl tracking-widest px-8 py-3 transition-colors"
            >
              SHOP STICKERS
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {orders.map((order) => (
              <div
                key={order.id}
                className="bg-neutral-900 border border-white/10 p-4 sm:p-5"
              >
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                  <div>
                    <p className="text-white/40 text-xs">
                      {new Date(order.created_at).toLocaleString("en-KE", {
                        timeZone: "Africa/Nairobi",
                      })}
                    </p>
                    {order.pesapal_merchant_reference && (
                      <p className="text-white/30 text-xs font-mono mt-1 break-all">
                        Ref: {order.pesapal_merchant_reference}
                      </p>
                    )}
                    {(order.payment_method ||
                      order.pesapal_confirmation_code) && (
                      <p className="text-white/50 text-xs mt-1">
                        {order.payment_method && (
                          <span>{order.payment_method}</span>
                        )}
                        {order.payment_method &&
                          order.pesapal_confirmation_code && <span> · </span>}
                        {order.pesapal_confirmation_code && (
                          <span className="text-green-400 font-mono">
                            Code: {order.pesapal_confirmation_code}
                          </span>
                        )}
                      </p>
                    )}
                  </div>

                  <div className="text-left sm:text-right">
                    <p className="font-bebas text-2xl sm:text-3xl text-white">
                      KES {order.total_amount.toLocaleString()}
                    </p>
                    <span
                      className={`inline-block border text-[10px] font-bold uppercase tracking-widest px-2.5 py-0.5 mt-1 ${STATUS_STYLE[order.payment_status]}`}
                    >
                      {order.payment_status}
                    </span>
                    {order.payment_status === "PENDING" &&
                      order.pesapal_merchant_reference && (
                        <div className="mt-2">
                          <button
                            type="button"
                            disabled={
                              checkingRef === order.pesapal_merchant_reference
                            }
                            onClick={() =>
                              handleCheckStatus(
                                order.pesapal_merchant_reference
                              )
                            }
                            className="border border-white/20 hover:border-brand-red disabled:opacity-50 text-white/70 hover:text-white text-[10px] uppercase tracking-wider px-2.5 py-1 transition-colors"
                          >
                            {checkingRef === order.pesapal_merchant_reference
                              ? "Checking..."
                              : "Check Payment Status"}
                          </button>
                        </div>
                      )}
                  </div>
                </div>

                {/* Ordered items */}
                <ul className="mt-4 grid sm:grid-cols-2 gap-3">
                  {order.items.map((item, i) => (
                    <li
                      key={i}
                      className="flex items-center gap-3 bg-neutral-950/60 border border-white/5 p-2"
                    >
                      {item.image_url && (
                        <div className="relative w-14 h-14 bg-neutral-800 shrink-0">
                          <Image
                            src={item.image_url}
                            alt={item.title}
                            fill
                            unoptimized
                            className="object-cover"
                          />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-white text-sm font-bold">
                          KES {item.price.toLocaleString()} × {item.quantity}
                        </p>
                        <p className="text-white/40 text-xs truncate">
                          Subtotal: KES{" "}
                          {(item.price * item.quantity).toLocaleString()}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>

                {/* Review & comment */}
                <OrderReviewEditor
                  orderId={order.id}
                  existing={order.review}
                  onSaved={(review) =>
                    setOrders((prev) =>
                      prev.map((o) =>
                        o.id === order.id ? { ...o, review } : o
                      )
                    )
                  }
                  onDeleted={() =>
                    setOrders((prev) =>
                      prev.map((o) =>
                        o.id === order.id ? { ...o, review: null } : o
                      )
                    )
                  }
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
