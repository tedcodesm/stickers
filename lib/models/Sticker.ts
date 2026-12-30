import mongoose, { Schema, Document, Model } from "mongoose";
import { CATEGORIES, DEFAULT_PRICE } from "@/lib/catalog";

export interface ISticker extends Document {
  title: string;
  description: string;
  category: (typeof CATEGORIES)[number];
  image_url: string;
  dimensions: string;
  price: number;
  finish: string;
  is_active: boolean;
  createdAt: Date;
}

const StickerSchema: Schema<ISticker> = new Schema(
  {
    title: { type: String, default: "", trim: true },
    description: { type: String, default: "" },
    category: {
      type: String,
      enum: CATEGORIES,
      required: true,
    },
    image_url: { type: String, required: true },
    dimensions: { type: String, default: "10x10 cm" },
    price: { type: Number, required: true, min: 0, default: DEFAULT_PRICE },
    finish: { type: String, default: "White" },
    is_active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const Sticker: Model<ISticker> =
  mongoose.models.Sticker || mongoose.model<ISticker>("Sticker", StickerSchema);

export default Sticker;
