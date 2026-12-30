import mongoose, { Schema, Model } from "mongoose";

export interface ICustomRequest {
  name: string;
  phone: string;
  image_id: mongoose.Types.ObjectId;
  createdAt: Date;
}

const CustomRequestSchema = new Schema<ICustomRequest>(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    phone: { type: String, required: true },
    image_id: { type: Schema.Types.ObjectId, ref: "Image", required: true },
  },
  { timestamps: true }
);

const CustomRequest: Model<ICustomRequest> =
  mongoose.models.CustomRequest ||
  mongoose.model<ICustomRequest>("CustomRequest", CustomRequestSchema);

export default CustomRequest;
