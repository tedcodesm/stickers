import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import CustomRequest from "@/lib/models/CustomRequest";
import Image from "@/lib/models/Image";
import { saveImage, ImageError } from "@/lib/images";
import { normalizeKenyanPhone } from "@/lib/pesapal";

// Admin only (see proxy.ts)
export async function GET() {
  try {
    await dbConnect();
    const requests = await CustomRequest.find({}).sort({ createdAt: -1 }).lean();
    return NextResponse.json({ requests });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to fetch requests" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  let savedImageId: string | null = null;
  try {
    const form = await request.formData();
    const name = String(form.get("name") || "").trim();
    const rawPhone = String(form.get("phone") || "");
    const phone = normalizeKenyanPhone(rawPhone);

    if (!name || name.length > 80) {
      return NextResponse.json({ error: "Please enter your name" }, { status: 400 });
    }
    if (!phone) {
      return NextResponse.json(
        { error: "Enter a valid Kenyan phone number, e.g. 0712345678 or 254712345678" },
        { status: 400 }
      );
    }

    await dbConnect();
    const image = await saveImage(form.get("file"));
    savedImageId = String(image._id);

    await CustomRequest.create({ name, phone, image_id: image._id });
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (error) {
    if (savedImageId) {
      await Image.findByIdAndDelete(savedImageId).catch(() => undefined);
    }
    if (error instanceof ImageError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error(error);
    return NextResponse.json({ error: "Could not send your request" }, { status: 500 });
  }
}
