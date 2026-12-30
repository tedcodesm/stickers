import { isValidObjectId } from "mongoose";
import dbConnect from "@/lib/db";
import Image from "@/lib/models/Image";
import CustomRequest from "@/lib/models/CustomRequest";
import { toBuffer } from "@/lib/images";

// Public: sticker pictures only. Customer pictures are served by the admin route.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    if (!isValidObjectId(id)) return new Response("Not found", { status: 404 });
    await dbConnect();
    if (await CustomRequest.exists({ image_id: id })) return new Response("Not found", { status: 404 });
    const image = await Image.findById(id);
    if (!image) return new Response("Not found", { status: 404 });
    const buf = toBuffer(image.data);
    return new Response(new Uint8Array(buf), {
      headers: {
        "Content-Type": image.content_type,
        "Content-Length": String(buf.length),
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("Failed to serve image:", error);
    return new Response("Internal server error", { status: 500 });
  }
}
