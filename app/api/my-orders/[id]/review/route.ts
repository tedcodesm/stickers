import { NextRequest, NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import dbConnect from "@/lib/db";
import Order from "@/lib/models/Order";
import OrderReview from "@/lib/models/OrderReview";
import { getCurrentUser } from "@/lib/auth";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Please sign in to review an order" },
        { status: 401 }
      );
    }

    const { id } = await params;
    if (!isValidObjectId(id)) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const body = await request.json();
    const rating = Number(body?.rating);
    const comment = String(body?.comment || "").trim();

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return NextResponse.json(
        { error: "Please select a rating between 1 and 5 stars" },
        { status: 400 }
      );
    }

    if (!comment || comment.length > 1000) {
      return NextResponse.json(
        { error: "Please write a comment (1–1000 characters)" },
        { status: 400 }
      );
    }

    await dbConnect();
    const order = await Order.findById(id).select("user_id").lean();
    if (!order || String(order.user_id) !== user.id) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const review = await OrderReview.findOneAndUpdate(
      { order_id: order._id },
      {
        order_id: order._id,
        user_id: user.id,
        user_name: user.name,
        rating,
        comment,
      },
      { upsert: true, new: true, runValidators: true }
    ).lean();

    return NextResponse.json({
      review: {
        id: String(review._id),
        rating: review.rating,
        comment: review.comment,
        createdAt: new Date(review.createdAt).toISOString(),
        updatedAt: new Date(review.updatedAt).toISOString(),
      },
    });
  } catch (error) {
    console.error("Failed to save review:", error);
    return NextResponse.json(
      { error: "Could not save your review" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Please sign in to delete a review" },
        { status: 401 }
      );
    }

    const { id } = await params;
    if (!isValidObjectId(id)) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    await dbConnect();
    const order = await Order.findById(id).select("user_id").lean();
    if (!order || String(order.user_id) !== user.id) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    await OrderReview.deleteOne({ order_id: order._id, user_id: user.id });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Failed to delete review:", error);
    return NextResponse.json(
      { error: "Could not delete your review" },
      { status: 500 }
    );
  }
}
