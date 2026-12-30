import dbConnect from "@/lib/db";
import Order from "@/lib/models/Order";
import Sticker from "@/lib/models/Sticker";
import OrderReview from "@/lib/models/OrderReview";
import VerifyOrderButton from "./VerifyOrderButton";

// Admin only (see proxy.ts). Always read fresh data.
export const dynamic = "force-dynamic";
export const metadata = { title: "Orders — StickerKat Admin" };

const STATUS_STYLE = {
  COMPLETED: "text-green-400",
  PENDING: "text-yellow-400",
  FAILED: "text-brand-red",
  REVERSED: "text-orange-400",
};

export default async function AdminOrdersPage() {
  await dbConnect();
  const orders = await Order.find({}).sort({ created_at: -1 }).limit(200).lean();
  const [stickers, reviews] = await Promise.all([
    Sticker.find({
      _id: {
        $in: orders.flatMap((o) =>
          o.items.flatMap((i) => (i.sticker_id ? [i.sticker_id] : []))
        ),
      },
    }).lean(),
    OrderReview.find({
      order_id: { $in: orders.map((o) => o._id) },
    }).lean(),
  ]);
  const byId = new Map(stickers.map((s) => [String(s._id), s]));
  const reviewByOrderId = new Map(
    reviews.map((r) => [String(r.order_id), r])
  );

  return (
    <div className="min-h-screen bg-brand-black max-w-5xl mx-auto px-4 py-8 sm:py-12">
      <a href="/admin/stickers" className="text-white/50 hover:text-white text-xs uppercase tracking-widest">
        ← Stickers &amp; custom requests
      </a>
      <h1 className="font-bebas text-4xl sm:text-5xl text-white tracking-wider mt-2 mb-6 sm:mb-8">ORDERS</h1>
      {orders.length === 0 && <p className="text-white/40 text-sm">No orders yet</p>}
      <div className="space-y-4">
        {orders.map((o) => {
          const review = reviewByOrderId.get(String(o._id));
          return (
            <div key={String(o._id)} className="bg-neutral-900 border border-white/10 p-4">
              <div className="flex flex-col sm:flex-row sm:justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-white font-bold">{o.customer_name}</p>
                  <p className="text-white/50 text-sm">{o.customer_phone} · {o.customer_email}</p>
                  <p className="text-white/30 text-xs">
                    {new Date(o.created_at).toLocaleString("en-KE", { timeZone: "Africa/Nairobi" })}
                  </p>
                  {o.pesapal_merchant_reference && (
                    <p className="text-white/30 text-xs font-mono mt-1">
                      Ref: {o.pesapal_merchant_reference}
                    </p>
                  )}
                  {(o.payment_method || o.pesapal_confirmation_code) && (
                    <p className="text-white/50 text-xs mt-0.5">
                      {o.payment_method && <span>{o.payment_method}</span>}
                      {o.payment_method && o.pesapal_confirmation_code && <span> · </span>}
                      {o.pesapal_confirmation_code && (
                        <span className="text-green-400 font-mono">
                          Code: {o.pesapal_confirmation_code}
                        </span>
                      )}
                    </p>
                  )}
                </div>
                <div className="text-left sm:text-right">
                  <p className="font-bebas text-2xl text-white">KES {o.total_amount.toLocaleString()}</p>
                  <p className={`text-xs font-bold ${STATUS_STYLE[o.payment_status]}`}>{o.payment_status}</p>
                  {o.payment_status === "PENDING" && o.pesapal_merchant_reference && (
                    <VerifyOrderButton merchantReference={o.pesapal_merchant_reference} />
                  )}
                </div>
              </div>
              <ul className="mt-3 space-y-2">
                {o.items.map((item, index) => {
                  const sticker = byId.get(String(item.sticker_id));
                  const src = sticker?.image_url || item.custom_image_url;
                  return (
                    <li key={index} className="flex items-center gap-3 text-white/70 text-sm">
                      {src && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={src} alt="Ordered sticker" className="w-14 h-14 object-contain bg-neutral-800" />
                      )}
                      <span>
                        {item.quantity} × {sticker?.title || (sticker ? `${sticker.category} Sticker` : "Custom sticker")} · {item.finish} · KES {item.price}
                      </span>
                    </li>
                  );
                })}
              </ul>
              {review && (
                <div className="mt-3 pt-3 border-t border-white/10">
                  <div className="flex items-center gap-2">
                    <span className="text-white/40 text-xs uppercase tracking-widest">
                      Customer Review
                    </span>
                    <span className="text-yellow-400 text-sm">
                      {"★".repeat(review.rating)}
                      {"☆".repeat(Math.max(0, 5 - review.rating))}
                    </span>
                  </div>
                  <p className="text-white/80 text-sm mt-1 whitespace-pre-wrap">
                    {review.comment}
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
