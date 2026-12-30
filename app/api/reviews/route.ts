import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import OrderReview from "@/lib/models/OrderReview";

export async function GET() {
  try {
    await dbConnect();
    const reviews = await OrderReview.find({})
      .sort({ createdAt: -1 })
      .limit(12)
      .select("user_name rating comment createdAt")
      .lean();

    return NextResponse.json(
      {
        reviews: reviews.map((r) => ({
          id: String(r._id),
          user_name: r.user_name,
          rating: r.rating,
          comment: r.comment,
          createdAt: new Date(r.createdAt).toISOString(),
        })),
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Failed to fetch reviews:", error);
    return NextResponse.json({ reviews: [] }, { status: 200 });
  }
}
