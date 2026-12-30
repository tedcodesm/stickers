import { isValidObjectId } from "mongoose";
import dbConnect from "@/lib/db";
import Image from "@/lib/models/Image";
import CustomRequest from "@/lib/models/CustomRequest";
import { toBuffer } from "@/lib/images";

// Admin only (see proxy.ts)
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    if (!isValidObjectId(id)) return new Response("Not found", { status: 404 });
    await dbConnect();
    const request = await CustomRequest.findById(id);
    const image = request && (await Image.findById(request.image_id));
    if (!image) return new Response("Not found", { status: 404 });
    const buf = toBuffer(image.data);
    return new Response(new Uint8Array(buf), {
      headers: {
        "Content-Type": image.content_type,
        "Content-Length": String(buf.length),
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("Failed to serve custom request image:", error);
    return new Response("Internal server error", { status: 500 });
  }
}
