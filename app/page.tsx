import Link from "next/link";
import Image from "next/image";
import CustomerReviews from "@/components/CustomerReviews";

const HERO_STATS = [
  { image: "/images/stats_printed.jpg", label: "Stickers Printed" },
  { image: "/images/stats_rating.jpg", label: "Customer Rating" },
  { image: "/images/stats_time.jpg", label: "Fast Turnaround" },
];

const CATEGORIES = [
  { name: "Tech", emoji: "", color: "from-blue-900/40 to-blue-950" },
  { name: "Anime", emoji: "", color: "from-purple-900/40 to-purple-950" },
  { name: "Cars", emoji: " ", color: "from-yellow-900/40 to-yellow-950" },
  { name: "Aesthetics", emoji: "", color: "from-pink-900/40 to-pink-950" },
];

export default function HomePage() {
  return (
    <div className="overflow-x-hidden">
      {/* ── HERO ── */}
      <section className="relative min-h-[calc(100svh-88px)] py-10 sm:py-16 lg:py-0 bg-brand-black flex items-center noise-bg overflow-hidden">
        {/* Background large text */}
        <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 font-bebas text-[18vw] text-white/[0.03] whitespace-nowrap select-none pointer-events-none">
          STICKERKAT
        </span>

        {/* Red accent bar */}
        <div className="absolute left-0 top-0 bottom-0 w-1 bg-brand-red" />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full grid lg:grid-cols-2 gap-12 items-center">
          {/* Left copy */}
          <div className="animate-slide-up">
            <span className="inline-block bg-brand-red text-white text-[11px] sm:text-xs font-bold uppercase tracking-[0.18em] sm:tracking-[0.3em] px-3 py-1.5 mb-5 sm:mb-6">
              Nairobi&apos;s #1 Sticker Print Shop
            </span>
            <h1 className="font-bebas text-6xl sm:text-[9vw] lg:text-[7vw] leading-none text-white">
              STICK IT.
              <br />
              <span className="text-brand-red">OWN IT.</span>
            </h1>
            <p className="text-white/60 text-base sm:text-lg mt-5 sm:mt-6 max-w-md leading-relaxed">
              Premium custom stickers in Matte, Glossy, or Holographic finishes.
              Upload your art or pick from our collection. Pay with M-PESA.
            </p>

            {/* CTAs */}
            <div className="grid grid-cols-1 sm:flex sm:flex-wrap gap-3 sm:gap-4 mt-7 sm:mt-8">
              <Link
                href="/shop"
                id="hero-shop-btn"
                className="text-center bg-brand-red hover:bg-red-700 text-white font-bebas text-xl tracking-widest px-6 sm:px-8 py-3.5 sm:py-4 transition-colors"
              >
                SHOP NOW
              </Link>
              <Link
                href="/custom"
                id="hero-custom-btn"
                className="text-center border-2 border-white text-white hover:bg-white hover:text-brand-black font-bebas text-xl tracking-widest px-6 sm:px-8 py-3.5 sm:py-4 transition-colors"
              >
                CUSTOM STUDIO
              </Link>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-3 sm:flex sm:gap-8 mt-8 sm:mt-12 border-t border-white/10 pt-6 sm:pt-8">
              {HERO_STATS.map((s) => (
                <div key={s.label} className="flex flex-col items-center">
                  <div className="relative w-12 h-12 sm:w-16 sm:h-16 mb-2 rounded-full overflow-hidden border-2 border-brand-red">
                    <Image src={s.image} alt={s.label} fill className="object-cover" />
                  </div>
                  <p className="text-white/40 text-[10px] uppercase tracking-wider sm:tracking-widest text-center">{s.label}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Right — sticker mockup stack */}
          <div className="hidden lg:flex items-center justify-center relative h-[500px]">
            {/* Decorative sticker squares */}
            {[
              { img: "/images/4.jpg", bg: "bg-brand-red", r: "rotate-6", t: "top-12 right-24", size: "w-40 h-40" },
              { img: "/images/hero_sticker_2.jpg", bg: "bg-white", r: "-rotate-3", t: "top-32 right-8", size: "w-52 h-52" },
              { img: "/images/3.jpg", bg: "bg-neutral-800", r: "rotate-12", t: "bottom-12 right-32", size: "w-36 h-36" },
            ].map((box, i) => (
              <div
                key={i}
                className={`absolute ${box.t} ${box.size} ${box.bg} ${box.r} animate-float border-4 border-white/10 overflow-hidden shadow-xl`}
                style={{ animationDelay: `${i * 0.7}s` }}
              >
                <Image src={box.img} alt={`Hero Sticker ${i + 1}`} fill className="object-cover" />
              </div>
            ))}

        
          </div>
        </div>

        {/* Scroll indicator */}
        <div className="hidden sm:flex absolute bottom-8 left-1/2 -translate-x-1/2 flex-col items-center gap-2 animate-bounce">
          <span className="text-white/20 text-xs uppercase tracking-widest">Scroll</span>
          <svg className="w-4 h-4 text-white/20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </section>

      {/* ── MARQUEE TICKER ── */}
      <div className="bg-brand-red overflow-hidden py-3 relative">
        <div className="flex w-max animate-marquee whitespace-nowrap">
          {[0, 1].map((group) => (
            <div key={group} className="flex shrink-0" aria-hidden={group === 1}>
              {Array(4)
                .fill("★ CUSTOM STICKERS ★ MATTE ★ GLOSSY ★ HOLOGRAPHIC ★ M-PESA ★ NAIROBI ★ FREE SHIPPING ")
                .map((t, i) => (
                  <span key={i} className="font-bebas text-white text-base sm:text-lg tracking-[0.2em] sm:tracking-[0.3em] mx-4 shrink-0">
                    {t}
                  </span>
                ))}
            </div>
          ))}
        </div>
      </div>

      {/* ── CATEGORIES ── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-24">
        <div className="flex items-end justify-between gap-4 mb-8 sm:mb-12">
          <div>
            <span className="text-brand-red font-bold text-xs uppercase tracking-[0.3em]">Browse</span>
            <h2 className="font-bebas text-4xl sm:text-6xl text-white mt-1 tracking-wider">
              COLLECTIONS
            </h2>
          </div>
          <Link
            href="/shop"
            className="flex items-center gap-1 sm:gap-2 text-white/50 hover:text-brand-red text-xs sm:text-sm uppercase tracking-wider transition-colors shrink-0"
          >
            View All
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </Link>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {CATEGORIES.map((cat) => (
            <Link
              key={cat.name}
              href={`/shop?category=${cat.name}`}
              id={`category-${cat.name.toLowerCase()}`}
              className={`group relative bg-gradient-to-br ${cat.color} border border-white/10 hover:border-brand-red aspect-[4/3] sm:aspect-square p-4 flex flex-col items-center justify-center card-hover transition-all duration-200`}
            >
              {cat.emoji.trim() && (
                <span className="text-4xl sm:text-5xl mb-3 sm:mb-4 group-hover:scale-110 transition-transform duration-200">
                  {cat.emoji}
                </span>
              )}
              <span className="font-bebas text-white text-xl sm:text-2xl tracking-widest">
                {cat.name}
              </span>
              <span className="text-white/30 text-[11px] sm:text-xs uppercase tracking-widest mt-1">
                Explore →
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* ── HOW IT WORKS ── */}
      <section className="bg-neutral-950 border-y border-white/10 py-14 sm:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10 sm:mb-16">
            <span className="text-brand-red font-bold text-xs uppercase tracking-[0.3em]">Simple Process</span>
            <h2 className="font-bebas text-4xl sm:text-5xl text-white mt-1 tracking-wider">HOW IT WORKS</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { step: "01", title: "Choose or Upload", desc: "Pick from our catalogue, or send us your own picture in PNG, JPG, or WEBP." },
              { step: "02", title: "Customise", desc: "Catalogue stickers come in Matte, Glossy, or Holographic. For custom ones, leave your name and phone number." },
              { step: "03", title: "Pay & Receive", desc: "Checkout with M-PESA, Visa, or Mastercard via Pesapal. Fast delivery to your door." },
            ].map((s) => (
              <div key={s.step} className="relative pl-6 border-l-2 border-brand-red">
                <span className="font-bebas text-6xl text-white/5 absolute -top-2 -left-2 select-none">
                  {s.step}
                </span>
                <span className="font-bebas text-brand-red text-xl tracking-widest">{s.step}</span>
                <h3 className="font-bebas text-white text-2xl tracking-wider mt-1">{s.title}</h3>
                <p className="text-white/40 text-sm mt-2 leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CUSTOMER REVIEWS ── */}
      <CustomerReviews />

      {/* ── CTA BANNER ── */}
      <section className="relative bg-brand-red overflow-hidden py-14 sm:py-20">
        <span className="absolute font-bebas text-[20vw] text-white/10 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap select-none">
          CUSTOM
        </span>
        <div className="relative z-10 text-center px-4">
          <h2 className="font-bebas text-4xl sm:text-7xl text-white tracking-wider">
            GOT YOUR OWN ART?
          </h2>
          <p className="text-white/70 text-base sm:text-lg mt-4 max-w-xl mx-auto">
            Upload your design and we&apos;ll turn it into a premium sticker in minutes.
          </p>
          <Link
            href="/custom"
            id="cta-custom-btn"
            className="inline-block mt-7 sm:mt-8 bg-white text-brand-red font-bebas text-xl sm:text-2xl tracking-widest px-7 sm:px-10 py-4 sm:py-5 hover:bg-neutral-100 transition-colors"
          >
            START DESIGNING
          </Link>
        </div>
      </section>
    </div>
  );
}
