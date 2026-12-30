import mongoose, { Schema, Document, Model } from "mongoose";

export interface IOrderReview extends Document {
  order_id: mongoose.Types.ObjectId;
  user_id: mongoose.Types.ObjectId;
  user_name: string;
  rating: number;
  comment: string;
  createdAt: Date;
  updatedAt: Date;
}

const OrderReviewSchema = new Schema<IOrderReview>(
  {
    order_id: {
      type: Schema.Types.ObjectId,
      ref: "Order",
      required: true,
      unique: true,
    },
    user_id: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    user_name: { type: String, required: true, trim: true, maxlength: 80 },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, required: true, trim: true, maxlength: 1000 },
  },
  { timestamps: true }
);

const OrderReview: Model<IOrderReview> =
  mongoose.models.OrderReview ||
  mongoose.model<IOrderReview>("OrderReview", OrderReviewSchema);

export default OrderReview;
