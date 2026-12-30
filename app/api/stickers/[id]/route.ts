import { NextRequest, NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import dbConnect from "@/lib/db";
import Sticker from "@/lib/models/Sticker";
import Image from "@/lib/models/Image";
import { CATEGORIES } from "@/lib/catalog";

const ALLOWED_PATCH_FIELDS = [
  "title",
  "description",
  "category",
  "price",
  "dimensions",
  "finish",
  "is_active",
] as const;

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    if (!isValidObjectId(id)) {
      return NextResponse.json({ error: "Sticker not found" }, { status: 404 });
    }
    await dbConnect();
    const sticker = await Sticker.findById(id).lean();
    if (!sticker) {
      return NextResponse.json({ error: "Sticker not found" }, { status: 404 });
    }
    return NextResponse.json({ sticker });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to fetch sticker" }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    if (!isValidObjectId(id)) {
      return NextResponse.json({ error: "Sticker not found" }, { status: 404 });
    }
    await dbConnect();
    const body = await request.json();

    const update: Record<string, unknown> = {};
    for (const field of ALLOWED_PATCH_FIELDS) {
      if (Object.hasOwn(body, field)) {
        update[field] = body[field];
      }
    }

    if (
      update.category !== undefined &&
      !(CATEGORIES as readonly string[]).includes(String(update.category))
    ) {
      return NextResponse.json({ error: "Invalid category" }, { status: 400 });
    }

    if (update.price !== undefined) {
      const parsedPrice = Number(update.price);
      if (!Number.isFinite(parsedPrice) || parsedPrice < 1) {
        return NextResponse.json({ error: "Price must be at least KES 1" }, { status: 400 });
      }
      update.price = Math.round(parsedPrice * 100) / 100;
    }

    const sticker = await Sticker.findByIdAndUpdate(id, update, {
      new: true,
      runValidators: true,
    }).lean();

    if (!sticker) {
      return NextResponse.json({ error: "Sticker not found" }, { status: 404 });
    }
    return NextResponse.json({ sticker });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to update sticker" }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    if (!isValidObjectId(id)) {
      return NextResponse.json({ error: "Sticker not found" }, { status: 404 });
    }
    await dbConnect();
    const hard = new URL(request.url).searchParams.get("hard") === "true";

    if (hard) {
      const sticker = await Sticker.findByIdAndDelete(id);
      if (!sticker) {
        return NextResponse.json({ error: "Sticker not found" }, { status: 404 });
      }
      const match = sticker.image_url?.match(/^\/api\/images\/([a-f0-9]{24})$/i);
      if (match && isValidObjectId(match[1])) {
        await Image.findByIdAndDelete(match[1]).catch(() => undefined);
      }
      return NextResponse.json({ message: "Sticker deleted permanently" });
    }

    // Soft delete — set is_active to false
    const updated = await Sticker.findByIdAndUpdate(id, { is_active: false });
    if (!updated) {
      return NextResponse.json({ error: "Sticker not found" }, { status: 404 });
    }
    return NextResponse.json({ message: "Sticker deactivated" });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to delete sticker" }, { status: 500 });
  }
}
