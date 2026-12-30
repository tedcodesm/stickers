import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import Sticker from "@/lib/models/Sticker";
import Image from "@/lib/models/Image";
import { CATEGORIES, DEFAULT_PRICE } from "@/lib/catalog";
import { saveImage, ImageError } from "@/lib/images";

export async function GET(request: NextRequest) {
  try {
    await dbConnect();
    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category");
    const includeInactive = searchParams.get("all") === "true";

    const query: Record<string, unknown> = {};
    if (!includeInactive) query.is_active = true;
    if (category && category !== "All") query.category = category;

    const stickers = await Sticker.find(query).sort({ createdAt: -1 }).lean();
    return NextResponse.json({ stickers }, { status: 200 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to fetch stickers" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  let savedImageId: string | null = null;
  try {
    const form = await request.formData();
    const category = String(form.get("category") || "");
    if (!(CATEGORIES as readonly string[]).includes(category)) {
      return NextResponse.json({ error: "Choose a category" }, { status: 400 });
    }

    const title = String(form.get("title") || "").trim().slice(0, 100);
    const description = String(form.get("description") || "").trim().slice(0, 500);
    const rawPrice = String(form.get("price") || "").trim();
    let price = DEFAULT_PRICE;
    if (rawPrice !== "") {
      const parsedPrice = Number(rawPrice);
      if (!Number.isFinite(parsedPrice) || parsedPrice < 1) {
        return NextResponse.json(
          { error: "Price must be a valid number of at least KES 1" },
          { status: 400 }
        );
      }
      price = Math.round(parsedPrice * 100) / 100;
    }

    await dbConnect();
    const image = await saveImage(form.get("file"));
    savedImageId = String(image._id);

    const sticker = await Sticker.create({
      title,
      description,
      category: category as (typeof CATEGORIES)[number],
      image_url: `/api/images/${image._id}`,
      price,
    });

    return NextResponse.json({ sticker }, { status: 201 });
  } catch (error) {
    if (savedImageId) {
      await Image.findByIdAndDelete(savedImageId).catch(() => undefined);
    }
    if (error instanceof ImageError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error(error);
    return NextResponse.json({ error: "Failed to create sticker" }, { status: 500 });
  }
}
