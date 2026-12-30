import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { isValidObjectId } from "mongoose";
import dbConnect from "@/lib/db";
import Order from "@/lib/models/Order";
import Sticker from "@/lib/models/Sticker";
import { submitOrder, getOrRegisterIPN, normalizeKenyanPhone } from "@/lib/pesapal";
import { finishPrice, FINISH_MULTIPLIER, Finish } from "@/lib/catalog";
import { getCurrentUser } from "@/lib/auth";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: NextRequest) {
  let createdOrderId: string | null = null;

  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Please sign in or create an account to make a payment" },
        { status: 401 }
      );
    }

    const body = await request.json();

    const customer_name = String(body?.customer_name || "").trim();
    const customer_email = String(body?.customer_email || "").trim().toLowerCase();
    const rawPhone = String(body?.customer_phone || "");
    const customer_phone = normalizeKenyanPhone(rawPhone);
    const cartItems = body?.items;

    if (!customer_name || !customer_email || !rawPhone || !Array.isArray(cartItems) || !cartItems.length) {
      return NextResponse.json(
        { error: "Missing required checkout fields" },
        { status: 400 }
      );
    }

    if (!EMAIL_REGEX.test(customer_email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address" },
        { status: 400 }
      );
    }

    if (!customer_phone) {
      return NextResponse.json(
        { error: "Enter a valid Kenyan phone number (e.g. 0712345678 or 254712345678)" },
        { status: 400 }
      );
    }

    await dbConnect();

    // Prices come from the database, never from the browser
    const items = [];
    const seenStickerIds = new Set<string>();
    for (const item of cartItems) {
      const quantity = Number(item?.quantity);
      const finish = item?.finish as Finish;
      if (!Number.isInteger(quantity) || quantity !== 1) {
        return NextResponse.json(
          { error: "Quantity is limited to 1 per sticker." },
          { status: 400 }
        );
      }
      const rawStickerId = String(item?.sticker_id || "");
      if (isValidObjectId(rawStickerId)) {
        if (seenStickerIds.has(rawStickerId)) {
          return NextResponse.json(
            { error: "Each sticker can only be ordered once per checkout." },
            { status: 400 }
          );
        }
        seenStickerIds.add(rawStickerId);
      }
      const sticker = isValidObjectId(rawStickerId)
        ? await Sticker.findOne({ _id: rawStickerId, is_active: true })
        : null;
      if (!sticker || !Object.hasOwn(FINISH_MULTIPLIER, finish)) {
        return NextResponse.json(
          { error: "An item in your cart is no longer available. Please clear the cart and add it again." },
          { status: 400 }
        );
      }
      items.push({
        type: "PRE_MADE" as const,
        sticker_id: sticker._id,
        size: "10x10 cm" as const,
        finish,
        quantity: 1,
        price: finishPrice(sticker.price, finish),
      });
    }

    const total_amount = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
    if (!Number.isFinite(total_amount) || total_amount <= 0) {
      return NextResponse.json(
        { error: "Order total must be greater than zero" },
        { status: 400 }
      );
    }

    const baseUrl = (process.env.NEXT_PUBLIC_BASE_URL || request.nextUrl.origin).replace(/\/+$/, "");
    const ipnUrl = (process.env.PESAPAL_IPN_URL || `${baseUrl}/api/pesapal/ipn`).replace(/\/+$/, "");

    // 1. Resolve or register IPN before creating an order
    let notificationId: string;
    try {
      notificationId = await getOrRegisterIPN(ipnUrl);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      const isLocal = /^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(ipnUrl);
      return NextResponse.json(
        {
          error: isLocal
            ? `Pesapal IPN registration failed (${msg}). Localhost URLs cannot receive Pesapal IPN callbacks — set PESAPAL_IPN_ID or use a public HTTPS NEXT_PUBLIC_BASE_URL (e.g. ngrok/cloudflared).`
            : `Pesapal IPN setup failed: ${msg}`,
        },
        { status: 502 }
      );
    }

    // 2. Create PENDING order in MongoDB
    const merchantReference = crypto.randomUUID();
    const orderData = {
      user_id: user.id,
      customer_name,
      customer_email,
      customer_phone,
      items,
      total_amount,
      pesapal_merchant_reference: merchantReference,
      payment_status: "PENDING" as const,
    };
    let order;
    try {
      order = await Order.create(orderData);
    } catch (err) {
      const e = err as { code?: number; message?: string };
      if (e?.code === 11000 && e.message?.includes("reference_1")) {
        await Order.collection.dropIndex("reference_1").catch(() => undefined);
        order = await Order.create(orderData);
      } else {
        throw err;
      }
    }
    createdOrderId = String(order._id);

    // 3. Split customer name
    const nameParts = customer_name.split(/\s+/);
    const firstName = nameParts[0] || "Customer";
    const lastName = nameParts.slice(1).join(" ") || "N/A";

    // 4. Submit order to Pesapal
    let pesapalResponse;
    try {
      pesapalResponse = await submitOrder({
        id: merchantReference,
        currency: "KES",
        amount: total_amount,
        description: `StickerKat order - ${items.length} item(s)`,
        callback_url: `${baseUrl}/order-confirmation?ref=${encodeURIComponent(merchantReference)}`,
        notification_id: notificationId,
        billing_address: {
          email_address: customer_email,
          phone_number: customer_phone,
          country_code: "KE",
          first_name: firstName,
          last_name: lastName,
        },
      });
    } catch (err) {
      await Order.findByIdAndDelete(order._id).catch(() => undefined);
      createdOrderId = null;
      const msg = err instanceof Error ? err.message : "Pesapal rejected the order";
      console.error("Pesapal submitOrder error:", err);
      return NextResponse.json({ error: msg }, { status: 502 });
    }

    // 5. Save tracking ID to order
    await Order.findByIdAndUpdate(order._id, {
      pesapal_order_tracking_id: pesapalResponse.order_tracking_id,
    });

    return NextResponse.json({
      redirect_url: pesapalResponse.redirect_url,
      order_id: order._id,
      merchant_reference: merchantReference,
      order_tracking_id: pesapalResponse.order_tracking_id,
    });
  } catch (error) {
    if (createdOrderId) {
      await Order.findByIdAndDelete(createdOrderId).catch(() => undefined);
    }
    console.error("Checkout error:", error);
    const message = error instanceof Error ? error.message : "Checkout failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
