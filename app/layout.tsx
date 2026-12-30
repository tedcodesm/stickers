import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { CartProvider } from "@/context/CartContext";
import Navbar from "@/components/Navbar";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  title: "StickerKat — Premium Custom Stickers Kenya",
  description:
    "Design and order premium custom stickers in Kenya. Pre-made designs and custom artwork in Matte, Glossy, or Holographic finishes. Fast delivery, M-PESA payments.",
  keywords: "custom stickers Kenya, sticker printing Nairobi, M-PESA stickers",
  openGraph: {
    title: "StickerKat — Premium Custom Stickers Kenya",
    description: "Design and order premium custom stickers. M-PESA, Visa & Mastercard accepted.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-brand-black min-h-screen overflow-x-hidden">
        <AuthProvider>
          <CartProvider>
          <Navbar />
          <main className="pt-[88px]">{children}</main>
          <footer className="bg-neutral-950 border-t border-white/10 mt-14 sm:mt-24">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-8 sm:gap-10">
              {/* Brand */}
              <div className="sm:col-span-2 md:col-span-1">
                <span className="font-bebas text-3xl text-white tracking-widest">STICKERKAT</span>
                <p className="text-white/40 text-sm mt-3 leading-relaxed">
                  Premium custom stickers printed in Nairobi. Matte, Glossy & Holographic finishes.
                </p>
                <div className="flex gap-3 mt-4">
                  {["IG", "TW", "FB"].map((s) => (
                    <span key={s} className="w-8 h-8 flex items-center justify-center border border-white/20 text-white/40 text-xs font-bold hover:border-brand-red hover:text-brand-red transition-colors cursor-pointer">
                      {s}
                    </span>
                  ))}
                </div>
              </div>

              {/* Links */}
              {[
                {
                  title: "Shop",
                  links: ["All Stickers", "Cars", "Tech", "Anime", "Aesthetics"],
                },
                {
                  title: "Services",
                  links: ["Custom Studio", "Bulk Orders", "Wholesale", "Affiliates"],
                },
                {
                  title: "Help",
                  links: ["FAQ", "Shipping", "Returns", "Contact Us"],
                },
              ].map((col) => (
                <div key={col.title}>
                  <h4 className="font-bebas text-white text-lg tracking-widest mb-4">
                    {col.title}
                  </h4>
                  <ul className="space-y-2">
                    {col.links.map((l) => (
                      <li key={l}>
                        <a href="#" className="text-white/40 hover:text-white text-sm transition-colors">
                          {l}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            <div className="border-t border-white/10 px-4 py-4 flex flex-col sm:flex-row items-center justify-between max-w-7xl mx-auto text-center sm:text-left">
              <p className="text-white/30 text-xs">
                © {new Date().getFullYear()} StickerKat. All rights reserved.
              </p>
              <p className="text-white/20 text-xs mt-2 sm:mt-0">
                Payments secured by Pesapal · M-PESA · Visa · Mastercard
              </p>
            </div>
          </footer>
          </CartProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
