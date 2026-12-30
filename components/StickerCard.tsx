"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useCart, CartItem } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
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

export default function StickerCard({ sticker }: StickerCardProps) {
  const router = useRouter();
  const { user, loading } = useAuth();
  const { items, addItem } = useCart();

  const finish = "Matte" as const;
  const finalPrice = finishPrice(sticker.price, finish);
  const name = sticker.title || `${sticker.category} Sticker`;
  const inCart = items.some(
    (i) => i.type === "PRE_MADE" && i.sticker_id === sticker._id
  );

  function handleAddToCart() {
    if (loading || inCart) return;
    if (!user) {
      router.push("/login?next=/shop");
      return;
    }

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
      </div>

      {/* Price & Add to Cart */}
      <div className="p-2.5 sm:p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <span className="text-brand-red font-bebas text-xl sm:text-2xl leading-none">
          KES {finalPrice.toLocaleString()}
        </span>
        <button
          id={`add-to-cart-${sticker._id}`}
          onClick={handleAddToCart}
          disabled={inCart}
          className={`w-full sm:w-auto text-center text-xs font-bold uppercase tracking-wider px-3 sm:px-4 py-2 transition-colors whitespace-nowrap ${
            inCart
              ? "bg-neutral-800 text-green-400 border border-green-500/40 cursor-default"
              : "bg-brand-red hover:bg-red-700 text-white"
          }`}
        >
          {inCart ? "✓ In Cart" : "Add to Cart"}
        </button>
      </div>
    </div>
  );
}
