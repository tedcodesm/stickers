"use client";

import { useState } from "react";
import Image from "next/image";
import { useCart, CartItem } from "@/context/CartContext";
import { finishPrice } from "@/lib/catalog";

interface StickerCardProps {
  sticker: {
    _id: string;
    title: string;
    description?: string;
    category: string;
    image_url: string;
    dimensions: string;
    price: number;
    is_active: boolean;
  };
}

const FINISHES = ["Matte", "Glossy", "Holographic"] as const;

export default function StickerCard({ sticker }: StickerCardProps) {
  const { addItem } = useCart();
  const [finish, setFinish] = useState<"Matte" | "Glossy" | "Holographic">("Matte");
  const [added, setAdded] = useState(false);

  const finalPrice = finishPrice(sticker.price, finish);
  const name = sticker.title || `${sticker.category} Sticker`;

  function handleAddToCart() {
    const item: Omit<CartItem, "id"> = {
      type: "PRE_MADE",
      sticker_id: sticker._id,
      title: name,
      image_url: sticker.image_url,
      size: "10x10 cm",
      finish,
      quantity: 1,
      price: finalPrice,
    };
    addItem(item);
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  }

  return (
    <div className="group relative bg-neutral-900 border border-white/10 hover:border-brand-red transition-all duration-300 overflow-hidden">
      {/* Image */}
      <div className="relative aspect-square overflow-hidden bg-neutral-800">
        <Image
          src={sticker.image_url}
          alt={name}
          fill
          unoptimized
          className="object-cover group-hover:scale-105 transition-transform duration-500"
        />
        {/* Category badge */}
        <span className="absolute top-2 left-2 bg-brand-black/80 text-white text-[10px] font-bold uppercase tracking-widest px-2 py-1">
          {sticker.category}
        </span>
        {/* Size badge */}
        <span className="absolute top-2 right-2 bg-brand-red text-white text-[10px] font-bold uppercase tracking-widest px-2 py-1">
          {sticker.dimensions}
        </span>

        {/* Hover overlay */}
        <div className="absolute inset-0 bg-brand-black/70 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
          <button
            id={`add-to-cart-${sticker._id}`}
            onClick={handleAddToCart}
            className="bg-brand-red hover:bg-red-700 text-white font-bold uppercase tracking-wider text-sm px-6 py-3 transition-colors transform translate-y-4 group-hover:translate-y-0 duration-300"
          >
            {added ? "✓ Added!" : "Add to Cart"}
          </button>
        </div>
      </div>

      {/* Card body */}
      <div className="p-4">
        <h3 className="text-white font-bold text-sm uppercase tracking-wide truncate">
          {name}
        </h3>

        {/* Finish selector */}
        <div className="flex gap-1 mt-3">
          {FINISHES.map((f) => (
            <button
              key={f}
              id={`finish-${sticker._id}-${f}`}
              onClick={() => setFinish(f)}
              className={`flex-1 text-[10px] uppercase tracking-wider py-1 font-bold border transition-all ${
                finish === f
                  ? "bg-brand-red text-white border-brand-red"
                  : "bg-transparent text-white/50 border-white/20 hover:border-white/50"
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        {/* Price */}
        <div className="flex items-center justify-between mt-3">
          <span className="text-brand-red font-bebas text-2xl">
            KES {finalPrice.toLocaleString()}
          </span>
          <button
            onClick={handleAddToCart}
            className="md:hidden bg-brand-red hover:bg-red-700 text-white text-xs font-bold uppercase px-3 py-1.5 transition-colors"
          >
            {added ? "✓" : "+ Cart"}
          </button>
        </div>
      </div>
    </div>
  );
}
