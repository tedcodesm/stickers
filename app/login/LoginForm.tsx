"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import PasswordInput from "@/components/PasswordInput";

function getSafeNext(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return "/shop";
  return raw;
}

const inputClass =
  "w-full bg-neutral-900 border border-white/20 text-white px-4 py-3 text-base sm:text-sm focus:outline-none focus:border-brand-red transition-colors placeholder-white/20";
const labelClass = "text-white/50 text-xs uppercase tracking-widest block mb-1";

export default function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = getSafeNext(searchParams.get("next"));
  const { login } = useAuth();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const result = await login(identifier.trim(), password);
      if (result.isAdmin) {
        router.push(
          nextUrl.startsWith("/admin")
            ? nextUrl
            : result.redirectTo || "/admin/stickers"
        );
      } else {
        router.push(nextUrl.startsWith("/admin") ? "/shop" : nextUrl);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign in");
    } finally {
      setLoading(false);
    }
  }

  const fromRedirect = searchParams.get("next");

  return (
    <div className="w-full max-w-md mx-auto">
      <span className="text-brand-red font-bold text-xs uppercase tracking-[0.3em]">
        Account
      </span>
      <h1 className="font-bebas text-4xl sm:text-6xl text-white tracking-wider mt-1">
        SIGN IN
      </h1>
      <p className="text-white/40 text-sm mt-2 mb-8">
        {fromRedirect === "/orders"
          ? "Sign in to view your orders and leave reviews."
          : fromRedirect?.startsWith("/admin")
            ? "Sign in with your admin credentials to continue."
            : "Sign in to add stickers to your cart, pay with Pesapal, and track your orders."}
      </p>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label htmlFor="login-email" className={labelClass}>
            Email or Username
          </label>
          <input
            id="login-email"
            type="text"
            required
            autoComplete="username"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder="you@example.com"
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="login-password" className={labelClass}>
            Password
          </label>
          <PasswordInput
            id="login-password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Your password"
            className={inputClass}
          />
        </div>

        {error && (
          <p
            role="alert"
            className="text-brand-red text-sm border border-brand-red/30 bg-brand-red/10 px-4 py-3"
          >
            {error}
          </p>
        )}

        <button
          id="login-submit-btn"
          type="submit"
          disabled={loading}
          className="w-full bg-brand-red hover:bg-red-700 disabled:opacity-50 text-white font-bebas text-2xl tracking-widest py-4 transition-colors"
        >
          {loading ? "SIGNING IN..." : "SIGN IN"}
        </button>
      </form>

      <p className="text-white/50 text-sm text-center mt-6">
        Don&apos;t have an account?{" "}
        <Link
          href={`/register${fromRedirect && !fromRedirect.startsWith("/admin") ? `?next=${encodeURIComponent(nextUrl)}` : ""}`}
          className="text-brand-red hover:underline font-semibold"
        >
          Create account
        </Link>
      </p>
    </div>
  );
}
