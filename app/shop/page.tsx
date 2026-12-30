import { Suspense } from "react";
import ShopClient from "./ShopClient";
import ScrollingLoader from "@/components/ScrollingLoader";

export const metadata = {
  title: "Shop — StickerKat | Premium Stickers Kenya",
  description:
    "Browse our catalogue of premium pre-designed stickers. Cars, Tech, Anime, and Aesthetics. Choose your finish and size.",
};

export default function ShopPage() {
  return (
    <div className="min-h-screen bg-brand-black">
      {/* Page header */}
      <div className="relative border-b border-white/10 py-10 sm:py-16 overflow-hidden">
        <span className="absolute font-bebas text-[15vw] text-white/[0.03] top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap select-none">
          SHOP
        </span>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <span className="text-brand-red font-bold text-xs uppercase tracking-[0.3em]">Catalogue</span>
          <h1 className="font-bebas text-5xl sm:text-8xl text-white tracking-wider mt-1">
            ALL STICKERS
          </h1>
          <p className="text-white/40 text-sm mt-2 max-w-lg">
            10×10 cm · Fixed size · Matte, Glossy, or Holographic finish · Pay with M-PESA
          </p>
        </div>
      </div>

      <Suspense fallback={
        <div className="flex items-center justify-center py-24 px-4">
          <ScrollingLoader />
        </div>
      }>
        <ShopClient />
      </Suspense>
    </div>
  );
}
