"use client";

import { useEffect, useState } from "react";

interface ReviewItem {
  id: string;
  user_name: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export default function CustomerReviews() {
  const [reviews, setReviews] = useState<ReviewItem[]>([]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await fetch("/api/reviews", { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled && Array.isArray(data.reviews)) {
          setReviews(data.reviews);
        }
      } catch {
        // Ignore review fetch failures on homepage
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  if (reviews.length === 0) return null;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-24">
      <div className="mb-8 sm:mb-12">
        <span className="text-brand-red font-bold text-xs uppercase tracking-[0.3em]">
          Verified Buyers
        </span>
        <h2 className="font-bebas text-4xl sm:text-6xl text-white mt-1 tracking-wider">
          WHAT CUSTOMERS SAY
        </h2>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {reviews.map((r) => (
          <div
            key={r.id}
            className="bg-neutral-900 border border-white/10 p-5 flex flex-col justify-between"
          >
            <div>
              <div className="text-yellow-400 text-lg tracking-wide">
                {"★".repeat(r.rating)}
                {"☆".repeat(Math.max(0, 5 - r.rating))}
              </div>
              <p className="text-white/80 text-sm mt-3 leading-relaxed whitespace-pre-wrap">
                {r.comment}
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-xs">
              <span className="text-white font-bold">{r.user_name}</span>
              <span className="text-white/30">
                {new Date(r.createdAt).toLocaleDateString("en-KE", {
                  timeZone: "Africa/Nairobi",
                })}
              </span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
