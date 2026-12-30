import dbConnect from "@/lib/db";
import Order, { IOrder } from "@/lib/models/Order";
import Sticker from "@/lib/models/Sticker";
import { getTransactionStatus, mapPesapalStatus } from "@/lib/pesapal";

export interface SyncOrderOptions {
  merchantReference?: string | null;
  orderTrackingId?: string | null;
  force?: boolean;
}

export async function syncOrderPaymentStatus(
  opts: SyncOrderOptions
): Promise<IOrder | null> {
  const merchantReference = opts.merchantReference?.trim() || "";
  const suppliedTrackingId = opts.orderTrackingId?.trim() || "";

  if (!merchantReference && !suppliedTrackingId) {
    return null;
  }

  await dbConnect();

  let order: IOrder | null = null;
  if (merchantReference) {
    order = await Order.findOne({ pesapal_merchant_reference: merchantReference });
  }
  if (!order && suppliedTrackingId) {
    order = await Order.findOne({ pesapal_order_tracking_id: suppliedTrackingId });
  }
  if (!order) {
    return null;
  }

  if (!opts.force && order.payment_status === "COMPLETED") {
    return order;
  }

  const trackingId = suppliedTrackingId || order.pesapal_order_tracking_id;
  if (!trackingId) {
    return order;
  }

  const statusData = await getTransactionStatus(trackingId);

  if (
    statusData.merchant_reference &&
    order.pesapal_merchant_reference &&
    statusData.merchant_reference !== order.pesapal_merchant_reference
  ) {
    console.warn("Pesapal merchant reference mismatch", {
      expected: order.pesapal_merchant_reference,
      received: statusData.merchant_reference,
      trackingId,
    });
    return order;
  }

  let nextStatus = mapPesapalStatus(statusData);

  // Verify paid amount before marking COMPLETED
  if (nextStatus === "COMPLETED" && statusData.amount !== undefined) {
    const paidAmount = Number(statusData.amount);
    if (!Number.isFinite(paidAmount) || paidAmount < order.total_amount - 0.01) {
      console.warn("Pesapal paid amount less than order total", {
        orderId: String(order._id),
        expected: order.total_amount,
        paidAmount,
      });
      nextStatus = "PENDING";
    }
  }

  // Never downgrade an already COMPLETED order to PENDING or FAILED
  if (
    order.payment_status === "COMPLETED" &&
    (nextStatus === "PENDING" || nextStatus === "FAILED")
  ) {
    return order;
  }

  const wasCompleted = order.payment_status === "COMPLETED";
  order.payment_status = nextStatus;
  order.pesapal_order_tracking_id = trackingId;

  if (statusData.confirmation_code) {
    order.pesapal_confirmation_code = statusData.confirmation_code;
  }
  if (statusData.payment_method) {
    order.payment_method = statusData.payment_method;
  }
  if (statusData.payment_account) {
    order.payment_account = statusData.payment_account;
  }
  if (statusData.payment_status_description) {
    order.payment_status_description = statusData.payment_status_description;
  }
  if (nextStatus === "COMPLETED" && !wasCompleted && !order.paid_at) {
    order.paid_at = new Date();
  }

  await order.save();

  // Hide purchased stickers until an admin re-activates them.
  // Only runs on the transition into COMPLETED so re-activated stickers stay active.
  if (nextStatus === "COMPLETED" && !wasCompleted) {
    const stickerIds = order.items.flatMap((item) =>
      item.sticker_id ? [item.sticker_id] : []
    );
    if (stickerIds.length > 0) {
      await Sticker.updateMany(
        { _id: { $in: stickerIds } },
        { $set: { is_active: false } }
      );
    }
  }

  return order;
}
