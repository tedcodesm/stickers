import { NextRequest, NextResponse } from "next/server";
import { syncOrderPaymentStatus } from "@/lib/pesapal-sync";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const merchantReference =
      searchParams.get("ref") ||
      searchParams.get("OrderMerchantReference") ||
      searchParams.get("orderMerchantReference");
    const orderTrackingId =
      searchParams.get("OrderTrackingId") ||
      searchParams.get("orderTrackingId");

    if (!merchantReference && !orderTrackingId) {
      return NextResponse.json(
        { error: "Missing order reference or tracking ID" },
        { status: 400 }
      );
    }

    const order = await syncOrderPaymentStatus({
      merchantReference,
      orderTrackingId,
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    return NextResponse.json({
      payment_status: order.payment_status,
      merchant_reference: order.pesapal_merchant_reference,
      total_amount: order.total_amount,
      payment_method: order.payment_method || "",
      confirmation_code: order.pesapal_confirmation_code || "",
      item_count: order.items.reduce((sum, item) => sum + item.quantity, 0),
      created_at: order.created_at,
    });
  } catch (error) {
    console.error("Order status check failed:", error);
    const message = error instanceof Error ? error.message : "Failed to check order status";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
