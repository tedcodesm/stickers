"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import StickerCard from "@/components/StickerCard";
import { CATEGORIES } from "@/lib/catalog";

const FILTERS = ["All", ...CATEGORIES];

interface Sticker {
  _id: string;
  title: string;
  description: string;
  category: string;
  image_url: string;
  dimensions: string;
  price: number;
  is_active: boolean;
}

export default function ShopClient() {
  const searchParams = useSearchParams();
  const initialCat = searchParams.get("category") || "All";
  const [category, setCategory] = useState(initialCat);
  const [stickers, setStickers] = useState<Sticker[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const url =
          category === "All"
            ? "/api/stickers"
            : `/api/stickers?category=${encodeURIComponent(category)}`;
        const res = await fetch(url);
        const raw = await res.text();
        let data: { stickers?: Sticker[]; error?: string } = {};
        try {
          data = raw ? JSON.parse(raw) : {};
        } catch {
          throw new Error(`Could not load stickers (HTTP ${res.status})`);
        }
        if (!res.ok) {
          throw new Error(data.error || `Could not load stickers (HTTP ${res.status})`);
        }
        if (!cancelled) {
          setStickers(data.stickers || []);
        }
      } catch (err) {
        if (!cancelled) {
          setStickers([]);
          setError(
            err instanceof Error
              ? err.message
              : "Failed to load stickers. Please check that the database is running."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [category]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      {/* Category filter */}
      <div className="flex flex-wrap gap-2 mb-10">
        {FILTERS.map((cat) => (
          <button
            key={cat}
            id={`filter-${cat.toLowerCase()}`}
            onClick={() => setCategory(cat)}
            className={`px-5 py-2 text-sm font-bold uppercase tracking-wider border transition-all ${
              category === cat
                ? "bg-brand-red text-white border-brand-red"
                : "bg-transparent text-white/50 border-white/20 hover:border-white/50 hover:text-white"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Grid */}
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {Array(8).fill(null).map((_, i) => (
            <div key={i} className="bg-neutral-900 border border-white/10 animate-pulse">
              <div className="aspect-square bg-neutral-800" />
              <div className="p-4 space-y-2">
                <div className="h-3 bg-neutral-700 rounded w-3/4" />
                <div className="h-3 bg-neutral-700 rounded w-1/2" />
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="bg-brand-red/10 border border-brand-red/30 p-8 text-center">
          <p className="text-brand-red font-bold text-sm">{error}</p>
          <p className="text-white/40 text-xs mt-2">
            Make sure MongoDB is running and refresh the page.
          </p>
        </div>
      ) : stickers.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-32 text-center">
          <span className="text-6xl mb-4">🏷️</span>
          <h2 className="font-bebas text-3xl text-white/40 tracking-wider">
            NO STICKERS YET
          </h2>
          <p className="text-white/20 text-sm mt-2">
            {category !== "All"
              ? `No ${category} stickers found. Try another category.`
              : "The admin hasn't uploaded any stickers yet."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {stickers.map((sticker) => (
            <StickerCard key={sticker._id} sticker={sticker} />
          ))}
        </div>
      )}
    </div>
  );
}
