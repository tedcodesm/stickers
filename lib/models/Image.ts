import mongoose, { Schema, Model } from "mongoose";

export interface IImage {
  data: Buffer;
  content_type: string;
  filename?: string;
  size?: number;
}

const ImageSchema = new Schema<IImage>(
  {
    data: { type: Buffer, required: true },
    content_type: { type: String, required: true },
    filename: { type: String },
    size: { type: Number },
  },
  { timestamps: true }
);

const Image: Model<IImage> =
  mongoose.models.Image || mongoose.model<IImage>("Image", ImageSchema);

export default Image;
