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
  const createdImageIds: string[] = [];
  const createdStickerIds: string[] = [];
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

    const rawEntries = [...form.getAll("files"), ...form.getAll("file")];
    const files = rawEntries.filter(
      (entry): entry is File => entry instanceof File && entry.size > 0
    );

    if (files.length === 0) {
      return NextResponse.json(
        { error: "Please choose at least one picture" },
        { status: 400 }
      );
    }

    await dbConnect();

    const created = [];
    for (const file of files) {
      let imageId: string | null = null;
      try {
        const image = await saveImage(file);
        imageId = String(image._id);
        createdImageIds.push(imageId);

        const sticker = await Sticker.create({
          title,
          description,
          category: category as (typeof CATEGORIES)[number],
          image_url: `/api/images/${image._id}`,
          price,
        });
        createdStickerIds.push(String(sticker._id));
        created.push(sticker);
      } catch (err) {
        if (imageId && !createdStickerIds.length) {
          await Image.findByIdAndDelete(imageId).catch(() => undefined);
        }
        throw err;
      }
    }

    return NextResponse.json(
      { sticker: created[0], stickers: created, count: created.length },
      { status: 201 }
    );
  } catch (error) {
    // Clean up any partial records created during a failed batch request
    if (createdStickerIds.length > 0) {
      await Sticker.deleteMany({ _id: { $in: createdStickerIds } }).catch(() => undefined);
    }
    if (createdImageIds.length > 0) {
      await Image.deleteMany({ _id: { $in: createdImageIds } }).catch(() => undefined);
    }
    if (error instanceof ImageError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error(error);
    return NextResponse.json({ error: "Failed to create sticker" }, { status: 500 });
  }
}
