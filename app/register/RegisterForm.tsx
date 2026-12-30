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

export default function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = getSafeNext(searchParams.get("next"));
  const fromRedirect = searchParams.get("next");
  const { register } = useAuth();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (password.length < 6) {
      setError("Password must be at least 6 characters long");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    setLoading(true);
    try {
      await register({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        password,
      });
      router.push(nextUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create account");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-md mx-auto">
      <span className="text-brand-red font-bold text-xs uppercase tracking-[0.3em]">
        Join StickerKat
      </span>
      <h1 className="font-bebas text-4xl sm:text-6xl text-white tracking-wider mt-1">
        CREATE ACCOUNT
      </h1>
      <p className="text-white/40 text-sm mt-2 mb-8">
        Create your account to add stickers to cart, pay with M-PESA/card, view
        your orders, and leave reviews.
      </p>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="register-name" className={labelClass}>
            Full Name *
          </label>
          <input
            id="register-name"
            type="text"
            required
            minLength={2}
            maxLength={80}
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Jane Doe"
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="register-email" className={labelClass}>
            Email Address *
          </label>
          <input
            id="register-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="jane@example.com"
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="register-phone" className={labelClass}>
            Phone Number (Optional)
          </label>
          <input
            id="register-phone"
            type="tel"
            autoComplete="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="0712345678"
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="register-password" className={labelClass}>
            Password * (min 6 characters)
          </label>
          <PasswordInput
            id="register-password"
            required
            minLength={6}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Create a password"
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="register-confirm" className={labelClass}>
            Confirm Password *
          </label>
          <PasswordInput
            id="register-confirm"
            required
            minLength={6}
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Repeat your password"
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
          id="register-submit-btn"
          type="submit"
          disabled={loading}
          className="w-full bg-brand-red hover:bg-red-700 disabled:opacity-50 text-white font-bebas text-2xl tracking-widest py-4 transition-colors"
        >
          {loading ? "CREATING ACCOUNT..." : "CREATE ACCOUNT"}
        </button>
      </form>

      <p className="text-white/50 text-sm text-center mt-6">
        Already have an account?{" "}
        <Link
          href={`/login${fromRedirect ? `?next=${encodeURIComponent(nextUrl)}` : ""}`}
          className="text-brand-red hover:underline font-semibold"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}
