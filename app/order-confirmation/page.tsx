import { syncOrderPaymentStatus } from "@/lib/pesapal-sync";
import OrderStatusClient, { OrderSummary } from "./OrderStatusClient";

export const dynamic = "force-dynamic";
export const metadata = { title: "Order Status — StickerKat" };

export default async function OrderConfirmationPage({
  searchParams,
}: {
  searchParams: Promise<{
    ref?: string;
    OrderMerchantReference?: string;
    orderMerchantReference?: string;
    OrderTrackingId?: string;
    orderTrackingId?: string;
  }>;
}) {
  const params = await searchParams;
  const merchantReference = (
    params.ref ||
    params.OrderMerchantReference ||
    params.orderMerchantReference ||
    ""
  ).trim();
  const orderTrackingId = (
    params.OrderTrackingId ||
    params.orderTrackingId ||
    ""
  ).trim();

  let initialOrder: OrderSummary | null = null;
  if (merchantReference || orderTrackingId) {
    try {
      const order = await syncOrderPaymentStatus({
        merchantReference,
        orderTrackingId,
      });
      if (order) {
        initialOrder = {
          payment_status: order.payment_status,
          merchant_reference: order.pesapal_merchant_reference,
          total_amount: order.total_amount,
          payment_method: order.payment_method || "",
          confirmation_code: order.pesapal_confirmation_code || "",
          item_count: order.items.reduce((sum, item) => sum + item.quantity, 0),
        };
      }
    } catch (error) {
      console.error("Order confirmation sync failed:", error);
    }
  }

  return (
    <OrderStatusClient
      initialOrder={initialOrder}
      merchantReference={merchantReference}
      orderTrackingId={orderTrackingId}
    />
  );
}
