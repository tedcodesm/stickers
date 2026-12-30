import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import OrdersClient from "./OrdersClient";

export const dynamic = "force-dynamic";
export const metadata = { title: "My Orders — StickerKat" };

export default async function OrdersPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?next=/orders");
  }
  return <OrdersClient userName={user.name} />;
}
