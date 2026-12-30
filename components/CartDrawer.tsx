"use client";

import Image from "next/image";
import Link from "next/link";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import CheckoutForm from "./CheckoutForm";
import { useState } from "react";

export default function CartDrawer({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { items, removeItem, updateQuantity, totalItems, totalAmount, clearCart } = useCart();
  const { user, loading: authLoading } = useAuth();
  const [checkingOut, setCheckingOut] = useState(false);
  const showCheckout = checkingOut && items.length > 0 && Boolean(user);

  return (
    <>
      {/* Backdrop */}
      <div
        className={`fixed inset-0 z-40 bg-black/70 transition-opacity duration-300 ${
          open ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
        onClick={onClose}
      />

      {/* Drawer */}
      <div
        className={`fixed top-0 right-0 z-50 h-[100dvh] w-full max-w-md bg-neutral-950 border-l border-white/10 flex flex-col transition-transform duration-300 ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-4 sm:py-5 border-b border-white/10 shrink-0">
          <h2 className="text-white font-bebas text-2xl tracking-widest">
            {showCheckout ? "CHECKOUT" : `YOUR CART (${totalItems})`}
          </h2>
          <button
            onClick={onClose}
            className="text-white/50 hover:text-white p-1.5 -mr-1.5 transition-colors"
            aria-label="Close cart"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {showCheckout ? (
          /* Full-height scrollable checkout view so mobile keyboards don't clip the form */
          <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5">
            <button
              onClick={() => setCheckingOut(false)}
              className="text-white/40 hover:text-white text-xs uppercase tracking-wider mb-4 flex items-center gap-1 transition-colors"
            >
              ← Back to cart
            </button>
            <CheckoutForm onSuccess={onClose} />
          </div>
        ) : (
          <>
            {/* Items */}
            <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-3 sm:space-y-4">
              {items.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center">
                  <div className="text-6xl mb-4">🏷️</div>
                  <p className="text-white/40 font-bebas text-xl tracking-wider">
                    YOUR CART IS EMPTY
                  </p>
                  <p className="text-white/30 text-sm mt-2">
                    Add some stickers to get started
                  </p>
                  <button
                    onClick={onClose}
                    className="mt-6 bg-brand-red text-white font-bold uppercase tracking-wider text-sm px-6 py-3 hover:bg-red-700 transition-colors"
                  >
                    Shop Stickers
                  </button>
                </div>
              ) : (
                items.map((item) => (
                  <div
                    key={item.id}
                    className="flex gap-3 sm:gap-4 bg-neutral-900 border border-white/10 p-3"
                  >
                    {/* Image */}
                    <div className="relative w-16 h-16 sm:w-20 sm:h-20 flex-shrink-0 bg-neutral-800">
                      <Image
                        src={item.image_url}
                        alt={item.title}
                        fill
                        unoptimized
                        className="object-cover"
                      />
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <p className="text-white font-bold text-sm uppercase tracking-wide truncate">
                        {item.title}
                      </p>
                      <p className="text-white/40 text-xs mt-0.5">
                        {item.size} · {item.finish}
                      </p>
                      <div className="flex flex-wrap items-center justify-between gap-2 mt-2">
                        {/* Quantity */}
                        <div className="flex items-center gap-1 border border-white/20">
                          <button
                            onClick={() => updateQuantity(item.id, item.quantity - 1)}
                            aria-label="Decrease quantity"
                            className="w-8 h-8 flex items-center justify-center text-white/60 hover:text-white hover:bg-white/10 transition-colors"
                          >
                            −
                          </button>
                          <span className="text-white text-sm font-bold min-w-5 text-center">
                            {item.quantity}
                          </span>
                          <button
                            onClick={() => updateQuantity(item.id, item.quantity + 1)}
                            aria-label="Increase quantity"
                            className="w-8 h-8 flex items-center justify-center text-white/60 hover:text-white hover:bg-white/10 transition-colors"
                          >
                            +
                          </button>
                        </div>

                        <span className="text-brand-red font-bebas text-xl">
                          KES {(item.price * item.quantity).toLocaleString()}
                        </span>
                      </div>
                    </div>

                    {/* Remove */}
                    <button
                      onClick={() => removeItem(item.id)}
                      className="text-white/30 hover:text-brand-red p-1 transition-colors self-start"
                      aria-label="Remove item"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                ))
              )}
            </div>

            {/* Footer */}
            {items.length > 0 && (
              <div className="border-t border-white/10 px-4 sm:px-6 py-4 sm:py-5 space-y-3 sm:space-y-4 shrink-0">
                <div className="flex items-center justify-between">
                  <span className="text-white/60 text-sm uppercase tracking-wider">Total</span>
                  <span className="text-white font-bebas text-3xl">
                    KES {totalAmount.toLocaleString()}
                  </span>
                </div>
                {!authLoading && !user ? (
                  <div className="space-y-3">
                    <p className="text-white/60 text-xs text-center">
                      Sign in to complete your payment.
                    </p>
                    <Link
                      href="/login?next=/shop"
                      onClick={onClose}
                      className="block w-full text-center bg-brand-red hover:bg-red-700 text-white font-bebas text-xl tracking-widest py-4 transition-colors"
                    >
                      SIGN IN
                    </Link>
                  </div>
                ) : (
                  <button
                    id="proceed-checkout-btn"
                    onClick={() => setCheckingOut(true)}
                    className="w-full bg-brand-red hover:bg-red-700 text-white font-bebas text-xl tracking-widest py-4 transition-colors"
                  >
                    PROCEED TO CHECKOUT
                  </button>
                )}
                <button
                  onClick={clearCart}
                  className="w-full text-white/30 hover:text-white/60 text-xs uppercase tracking-widest py-1 transition-colors"
                >
                  Clear Cart
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}
