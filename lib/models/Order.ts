import mongoose, { Schema, Document, Model } from "mongoose";

export type PaymentStatus = "PENDING" | "COMPLETED" | "FAILED" | "REVERSED";

export interface IOrderItem {
  type: "PRE_MADE" | "CUSTOM";
  sticker_id?: mongoose.Types.ObjectId;
  custom_image_url?: string;
  size: "10x10 cm" | "A4";
  finish: "Matte" | "Glossy" | "Holographic";
  quantity: number;
  price: number;
}

export interface IOrder extends Document {
  user_id?: mongoose.Types.ObjectId;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  items: IOrderItem[];
  total_amount: number;
  pesapal_order_tracking_id: string;
  pesapal_merchant_reference: string;
  pesapal_confirmation_code?: string;
  payment_method?: string;
  payment_account?: string;
  payment_status_description?: string;
  payment_status: PaymentStatus;
  paid_at?: Date;
  created_at: Date;
}

const OrderItemSchema: Schema<IOrderItem> = new Schema({
  type: { type: String, enum: ["PRE_MADE", "CUSTOM"], required: true },
  sticker_id: { type: Schema.Types.ObjectId, ref: "Sticker" },
  custom_image_url: { type: String },
  size: { type: String, enum: ["10x10 cm", "A4"], required: true },
  finish: {
    type: String,
    enum: ["Matte", "Glossy", "Holographic"],
    required: true,
  },
  quantity: { type: Number, required: true, min: 1 },
  price: { type: Number, required: true, min: 0 },
});

const OrderSchema: Schema<IOrder> = new Schema({
  user_id: { type: Schema.Types.ObjectId, ref: "User", index: true },
  customer_name: { type: String, required: true },
  customer_email: { type: String, required: true },
  customer_phone: { type: String, required: true },
  items: { type: [OrderItemSchema], required: true },
  total_amount: { type: Number, required: true },
  pesapal_order_tracking_id: { type: String, default: "", index: true },
  pesapal_merchant_reference: { type: String, default: "", index: true },
  pesapal_confirmation_code: { type: String, default: "" },
  payment_method: { type: String, default: "" },
  payment_account: { type: String, default: "" },
  payment_status_description: { type: String, default: "" },
  payment_status: {
    type: String,
    enum: ["PENDING", "COMPLETED", "FAILED", "REVERSED"],
    default: "PENDING",
  },
  paid_at: { type: Date },
  created_at: { type: Date, default: Date.now },
});

const Order: Model<IOrder> =
  mongoose.models.Order || mongoose.model<IOrder>("Order", OrderSchema);

export default Order;
