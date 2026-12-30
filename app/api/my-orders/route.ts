import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import Order from "@/lib/models/Order";
import Sticker from "@/lib/models/Sticker";
import OrderReview from "@/lib/models/OrderReview";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Please sign in to view your orders" },
        { status: 401 }
      );
    }

    await dbConnect();
    const orders = await Order.find({ user_id: user.id })
      .sort({ created_at: -1 })
      .limit(100)
      .lean();

    const stickerIds = orders.flatMap((o) =>
      o.items.flatMap((i) => (i.sticker_id ? [i.sticker_id] : []))
    );
    const orderIds = orders.map((o) => o._id);

    const [stickers, reviews] = await Promise.all([
      stickerIds.length
        ? Sticker.find({ _id: { $in: stickerIds } }).lean()
        : Promise.resolve([]),
      orderIds.length
        ? OrderReview.find({ order_id: { $in: orderIds } }).lean()
        : Promise.resolve([]),
    ]);

    const stickerById = new Map(stickers.map((s) => [String(s._id), s]));
    const reviewByOrderId = new Map(
      reviews.map((r) => [String(r.order_id), r])
    );

    const serialized = orders.map((o) => {
      const review = reviewByOrderId.get(String(o._id));
      return {
        id: String(o._id),
        total_amount: o.total_amount,
        payment_status: o.payment_status,
        payment_method: o.payment_method || "",
        pesapal_confirmation_code: o.pesapal_confirmation_code || "",
        pesapal_merchant_reference: o.pesapal_merchant_reference || "",
        created_at: new Date(o.created_at).toISOString(),
        items: o.items.map((item) => {
          const sticker = item.sticker_id
            ? stickerById.get(String(item.sticker_id))
            : undefined;
          return {
            title:
              sticker?.title ||
              (sticker ? `${sticker.category} Sticker` : "Sticker"),
            image_url: sticker?.image_url || item.custom_image_url || "",
            quantity: item.quantity,
            price: item.price,
          };
        }),
        review: review
          ? {
              id: String(review._id),
              rating: review.rating,
              comment: review.comment,
              createdAt: new Date(review.createdAt).toISOString(),
              updatedAt: new Date(review.updatedAt).toISOString(),
            }
          : null,
      };
    });

    return NextResponse.json(
      { orders: serialized },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Failed to fetch customer orders:", error);
    return NextResponse.json(
      { error: "Failed to load your orders" },
      { status: 500 }
    );
  }
}
