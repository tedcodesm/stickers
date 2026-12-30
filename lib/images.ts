import Image from "@/lib/models/Image";

const MAX_BYTES = 10 * 1024 * 1024;

// Check the file's first bytes, because the browser-supplied type can be faked
export function detectType(b: Buffer): string | null {
  if (b.length < 12) return null;
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return "image/png";
  }
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) {
    return "image/jpeg";
  }
  if (b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP") {
    return "image/webp";
  }
  return null;
}

export function toBuffer(data: unknown): Buffer {
  if (Buffer.isBuffer(data)) return data;
  if (data instanceof Uint8Array) return Buffer.from(data);
  if (
    data &&
    typeof data === "object" &&
    "buffer" in data &&
    (data as { buffer: unknown }).buffer instanceof Uint8Array
  ) {
    return Buffer.from((data as { buffer: Uint8Array }).buffer);
  }
  throw new Error("Invalid image binary data");
}

export class ImageError extends Error {}

export async function saveImage(file: FormDataEntryValue | null) {
  if (!(file instanceof File) || file.size === 0) {
    throw new ImageError("Please choose a picture");
  }
  if (file.size > MAX_BYTES) {
    throw new ImageError("Picture too large. Maximum is 10MB.");
  }
  const data = Buffer.from(await file.arrayBuffer());
  const content_type = detectType(data);
  if (!content_type) {
    throw new ImageError("Only PNG, JPG or WEBP pictures are allowed");
  }
  const filename = file.name?.slice(0, 120) || undefined;
  return Image.create({ data, content_type, filename, size: data.length });
}
