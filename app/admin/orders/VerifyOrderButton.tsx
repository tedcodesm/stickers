"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function VerifyOrderButton({
  merchantReference,
}: {
  merchantReference: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState("");

  async function handleVerify() {
    setLoading(true);
    setFeedback("");
    try {
      const res = await fetch(
        `/api/pesapal/status?ref=${encodeURIComponent(merchantReference)}`,
        { cache: "no-store" }
      );
      const raw = await res.text();
      let data: { payment_status?: string; error?: string } = {};
      try {
        data = raw ? JSON.parse(raw) : {};
      } catch {
        throw new Error(`HTTP ${res.status}`);
      }
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      setFeedback(data.payment_status || "Updated");
      router.refresh();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Check failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mt-2 flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={handleVerify}
        disabled={loading}
        className="border border-white/20 hover:border-brand-red disabled:opacity-50 text-white/70 hover:text-white text-[10px] uppercase tracking-wider px-2.5 py-1 transition-colors"
      >
        {loading ? "Checking..." : "Verify with Pesapal"}
      </button>
      {feedback && (
        <span className="text-[10px] text-white/40">{feedback}</span>
      )}
    </div>
  );
}
