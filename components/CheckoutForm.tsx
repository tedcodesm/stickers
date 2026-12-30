"use client";

import { useState } from "react";
import Link from "next/link";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";

interface CheckoutFormProps {
  onSuccess?: () => void;
}

function normalizePhone(input: string): string | null {
  const cleaned = input.replace(/[\s\-()]/g, "");
  if (/^\+?254([17]\d{8})$/.test(cleaned)) {
    return `254${cleaned.replace(/^\+?254/, "")}`;
  }
  if (/^0([17]\d{8})$/.test(cleaned)) {
    return `254${cleaned.slice(1)}`;
  }
  return null;
}

export default function CheckoutForm({ onSuccess }: CheckoutFormProps) {
  const { items, totalAmount } = useCart();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [needsAuth, setNeedsAuth] = useState(false);
  const [form, setForm] = useState({
    customer_name: user?.name || "",
    customer_email: user?.email || "",
    customer_phone: user?.phone || "",
  });

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    const normalizedPhone = normalizePhone(form.customer_phone);
    if (!normalizedPhone) {
      setError("Enter a valid Kenyan phone number (e.g. 0712345678 or 254712345678)");
      return;
    }

    setLoading(true);
    try {
      const payload = {
        customer_name: form.customer_name.trim(),
        customer_email: form.customer_email.trim(),
        customer_phone: normalizedPhone,
        items: items.map((item) => ({
          type: item.type,
          sticker_id: item.sticker_id,
          custom_image_url: item.custom_image_url,
          size: item.size,
          finish: item.finish,
          quantity: item.quantity,
          price: item.price,
        })),
        total_amount: totalAmount,
      };

      const res = await fetch("/api/pesapal/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const raw = await res.text();
      let data: { error?: string; redirect_url?: string } = {};
      try {
        data = raw ? JSON.parse(raw) : {};
      } catch {
        throw new Error(
          res.ok
            ? "Unexpected response from server"
            : `Checkout failed (HTTP ${res.status})`
        );
      }

      if (res.status === 401) {
        setNeedsAuth(true);
        throw new Error(data.error || "Please sign in to make a payment");
      }

      if (!res.ok) {
        throw new Error(data.error || `Checkout failed (HTTP ${res.status})`);
      }

      if (!data.redirect_url) {
        throw new Error("Pesapal did not return a payment link. Please try again.");
      }

      onSuccess?.();
      // Keep the cart intact until payment is confirmed on /order-confirmation
      window.location.href = data.redirect_url;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <h3 className="text-white font-bebas text-xl tracking-widest">
        PAYMENT DETAILS
      </h3>

      <div>
        <label className="text-white/50 text-xs uppercase tracking-widest block mb-1">
          Full Name
        </label>
        <input
          id="checkout-name"
          type="text"
          name="customer_name"
          value={form.customer_name}
          onChange={handleChange}
          required
          placeholder="John Doe"
          className="w-full bg-neutral-800 border border-white/20 text-white px-4 py-3 text-base sm:text-sm focus:outline-none focus:border-brand-red transition-colors placeholder-white/20"
        />
      </div>

      <div>
        <label className="text-white/50 text-xs uppercase tracking-widest block mb-1">
          Email Address
        </label>
        <input
          id="checkout-email"
          type="email"
          name="customer_email"
          value={form.customer_email}
          onChange={handleChange}
          required
          placeholder="john@example.com"
          className="w-full bg-neutral-800 border border-white/20 text-white px-4 py-3 text-base sm:text-sm focus:outline-none focus:border-brand-red transition-colors placeholder-white/20"
        />
      </div>

      <div>
        <label className="text-white/50 text-xs uppercase tracking-widest block mb-1">
          M-PESA Phone
        </label>
        <input
          id="checkout-phone"
          type="tel"
          name="customer_phone"
          value={form.customer_phone}
          onChange={handleChange}
          required
          placeholder="0712345678"
          maxLength={16}
          className="w-full bg-neutral-800 border border-white/20 text-white px-4 py-3 text-base sm:text-sm focus:outline-none focus:border-brand-red transition-colors placeholder-white/20"
        />
        <p className="text-white/30 text-xs mt-1">
          Format: 0712345678 or 254712345678
        </p>
      </div>

      {error && (
        <p className="text-brand-red text-sm font-medium bg-brand-red/10 border border-brand-red/30 px-3 py-2">
          {error}{" "}
          {needsAuth && (
            <Link href="/login?next=/shop" className="underline text-white ml-1">
              Sign in
            </Link>
          )}
        </p>
      )}

      <div className="bg-neutral-900 border border-white/10 p-3">
        <div className="flex justify-between text-sm">
          <span className="text-white/50">Order Total</span>
          <span className="text-white font-bold">KES {totalAmount.toLocaleString()}</span>
        </div>
        <p className="text-white/30 text-xs mt-1">
          Secured by Pesapal · M-PESA · Visa · Mastercard
        </p>
      </div>

      <button
        id="pay-now-btn"
        type="submit"
        disabled={loading}
        className="w-full bg-brand-red hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bebas text-xl tracking-widest py-4 transition-colors"
      >
        {loading ? "REDIRECTING TO PESAPAL..." : "PAY NOW"}
      </button>
    </form>
  );
}
