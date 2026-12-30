"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import CartDrawer from "./CartDrawer";

export default function Navbar() {
  const router = useRouter();
  const { totalItems, clearCart } = useCart();
  const { user, isAdmin, loading, logout } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const firstName = user?.name.trim().split(/\s+/)[0] || "";

  async function handleLogout() {
    await logout();
    clearCart();
    setMobileOpen(false);
    router.push("/");
  }

  return (
    <>
      <nav className="fixed top-0 left-0 right-0 z-50 bg-brand-black border-b border-white/10">
        {/* Top announcement bar */}
        <div className="bg-brand-red text-white text-center text-xs py-1.5 font-medium tracking-widest uppercase">
          Free shipping on order
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 group shrink-0">
            <span className="text-xl sm:text-2xl font-bebas text-white tracking-widest group-hover:text-brand-red transition-colors">
              STICKERKAT
            </span>
          </Link>

          {/* Desktop nav links */}
          <div className="hidden md:flex items-center gap-8">
            {[
              { href: "/", label: "Home" },
              { href: "/shop", label: "Shop" },
              { href: "/custom", label: "Custom" },
              ...(user ? [{ href: "/orders", label: "My Orders" }] : []),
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
          <div className="flex items-center gap-2.5 sm:gap-4">
            {/* Single Sign In button when logged out; Logout when logged in */}
            {!loading &&
              (user ? (
                <div className="hidden md:flex items-center gap-3">
                  <Link
                    href="/orders"
                    className="text-white/70 hover:text-white text-xs uppercase tracking-widest transition-colors"
                  >
                    Hi, {firstName}
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="text-white/40 hover:text-brand-red text-xs uppercase tracking-widest transition-colors"
                  >
                    Logout
                  </button>
                </div>
              ) : isAdmin ? (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="hidden md:block text-white/60 hover:text-brand-red text-xs uppercase tracking-widest transition-colors"
                >
                  Logout
                </button>
              ) : (
                <Link
                  href="/login"
                  className="hidden md:inline-block border border-white/25 hover:border-brand-red text-white text-xs font-bold uppercase tracking-widest px-3 py-1.5 transition-colors"
                >
                  Sign In
                </Link>
              ))}

            {/* Cart button */}
            <button
              id="cart-btn"
              onClick={() => setDrawerOpen(true)}
              aria-label={`Open cart, ${totalItems} item${totalItems === 1 ? "" : "s"}`}
              className="relative flex items-center gap-1.5 sm:gap-2 bg-brand-red hover:bg-red-700 text-white px-3 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-bold uppercase tracking-wider transition-colors"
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
              className="md:hidden text-white p-1.5 -mr-1.5"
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
          <div className="md:hidden bg-brand-black border-t border-white/10 px-4 py-4 flex flex-col gap-3 max-h-[calc(100dvh-88px)] overflow-y-auto">
            {[
              { href: "/", label: "Home" },
              { href: "/shop", label: "Shop" },
              { href: "/custom", label: "Custom Studio" },
              ...(user ? [{ href: "/orders", label: "My Orders" }] : []),
            ].map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="text-white/80 hover:text-brand-red text-sm font-bold uppercase tracking-wider py-1 transition-colors"
              >
                {link.label}
              </Link>
            ))}

            {!loading &&
              (user ? (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="text-left text-white/60 hover:text-brand-red text-sm font-bold uppercase tracking-wider py-1 transition-colors"
                >
                  Logout ({firstName})
                </button>
              ) : isAdmin ? (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="text-left text-white/60 hover:text-brand-red text-sm font-bold uppercase tracking-wider py-1 transition-colors"
                >
                  Logout
                </button>
              ) : (
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="text-white/80 hover:text-brand-red text-sm font-bold uppercase tracking-wider py-1 transition-colors"
                >
                  Sign In
                </Link>
              ))}
          </div>
        )}
      </nav>

      <CartDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />
    </>
  );
}
