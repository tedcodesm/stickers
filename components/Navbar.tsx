"use client";

import { useState } from "react";
import Link from "next/link";
import { useCart } from "@/context/CartContext";
import CartDrawer from "./CartDrawer";

export default function Navbar() {
  const { totalItems } = useCart();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <>
      <nav className="fixed top-0 left-0 right-0 z-50 bg-brand-black border-b border-white/10">
        {/* Top announcement bar */}
        <div className="bg-brand-red text-white text-center text-xs py-1.5 font-medium tracking-widest uppercase">
          Free shipping on order
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 group">
            <span className="text-2xl font-bebas text-white tracking-widest group-hover:text-brand-red transition-colors">
              STICKERKAT
            </span>
          </Link>

          {/* Desktop nav links */}
          <div className="hidden md:flex items-center gap-8">
            {[
              { href: "/", label: "Home" },
              { href: "/shop", label: "Shop" },
              { href: "/custom", label: "Custom" },
            ].map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="text-white/70 hover:text-white text-sm font-medium uppercase tracking-wider transition-colors relative group"
              >
                {link.label}
                <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-brand-red transition-all group-hover:w-full" />
              </Link>
            ))}
          </div>

          {/* Right actions */}
          <div className="flex items-center gap-4">
            {/* Admin link */}
            <a
              href="/admin/stickers"
              className="hidden md:block text-white/40 hover:text-white/70 text-xs uppercase tracking-widest transition-colors"
            >
              Admin
            </a>

            {/* Cart button */}
            <button
              id="cart-btn"
              onClick={() => setDrawerOpen(true)}
              aria-label={`Open cart, ${totalItems} item${totalItems === 1 ? "" : "s"}`}
              className="relative flex items-center gap-2 bg-brand-red hover:bg-red-700 text-white px-4 py-2 text-sm font-bold uppercase tracking-wider transition-colors"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"
                />
              </svg>
              Cart
              {totalItems > 0 && (
                <span className="absolute -top-2 -right-2 bg-white text-brand-black text-xs font-black leading-none min-w-5 h-5 px-1 rounded-full flex items-center justify-center shadow ring-2 ring-brand-black">
                  {totalItems}
                </span>
              )}
            </button>

            {/* Mobile hamburger */}
            <button
              className="md:hidden text-white"
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label="Toggle menu"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                {mobileOpen ? (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                )}
              </svg>
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {mobileOpen && (
          <div className="md:hidden bg-brand-black border-t border-white/10 px-4 py-4 flex flex-col gap-4">
            {[
              { href: "/", label: "Home" },
              { href: "/shop", label: "Shop" },
              { href: "/custom", label: "Custom Studio" },
            ].map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="text-white/80 hover:text-brand-red text-sm font-bold uppercase tracking-wider transition-colors"
              >
                {link.label}
              </Link>
            ))}
            <a
              href="/admin/stickers"
              onClick={() => setMobileOpen(false)}
              className="text-white/50 hover:text-brand-red text-sm font-bold uppercase tracking-wider transition-colors"
            >
              Admin
            </a>
          </div>
        )}
      </nav>

      <CartDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />
    </>
  );
}
