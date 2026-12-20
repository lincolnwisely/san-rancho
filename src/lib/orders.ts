import type Stripe from "stripe";
import { cleanAttribution } from "@/lib/attribution";
import type { PrintifyOrderLineItem } from "@/lib/printify";
import { getStripe } from "@/lib/stripe";
import { getSupabase } from "@/lib/supabase";

export interface SavedOrder {
  id: string;
  printify_order_id: string | null;
}

// Records a completed Checkout session in the orders tables. Safe to call more
// than once for the same session: a repeat returns the row already saved.
export async function saveOrder(
  session: Stripe.Checkout.Session,
  printifyOrderId?: string
): Promise<SavedOrder> {
  const db = getSupabase();

  const { data: existing, error: findError } = await db
    .from("orders")
    .select("id, printify_order_id")
    .eq("stripe_session_id", session.id)
    .maybeSingle();
  if (findError) throw findError;
  if (existing) return existing;

  const shipping = session.collected_information?.shipping_details;
  const customer = session.customer_details;
  const { data: order, error: insertError } = await db
    .from("orders")
    .insert({
      stripe_session_id: session.id,
      stripe_payment_intent_id:
        typeof session.payment_intent === "string" ? session.payment_intent : null,
      printify_order_id: printifyOrderId ?? null,
      livemode: session.livemode,
      currency: session.currency ?? "usd",
      subtotal: session.amount_subtotal ?? 0,
      shipping: session.total_details?.amount_shipping ?? 0,
      tax: session.total_details?.amount_tax ?? 0,
      discount: session.total_details?.amount_discount ?? 0,
      total: session.amount_total ?? 0,
      customer_name: customer?.name ?? null,
      customer_email: customer?.email ?? null,
      customer_phone: customer?.phone ?? null,
      shipping_name: shipping?.name ?? customer?.name ?? null,
      shipping_address: shipping?.address ?? customer?.address ?? null,
      ...cleanAttribution(session.metadata),
      placed_at: new Date(session.created * 1000).toISOString(),
    })
    .select("id, printify_order_id")
    .single();
  if (insertError) throw insertError;

  // Printify ids come from our metadata; prices from Stripe's line items,
  // which list in the order the checkout route created them.
  const ids: PrintifyOrderLineItem[] = JSON.parse(session.metadata?.line_items ?? "[]");
  const { data: stripeItems } = await getStripe().checkout.sessions.listLineItems(
    session.id,
    { limit: 100 }
  );
  const items = ids.map((item, i) => ({
    order_id: order.id,
    printify_product_id: item.product_id,
    printify_variant_id: item.variant_id,
    quantity: item.quantity,
    title: stripeItems[i]?.description ?? null,
    unit_amount: stripeItems[i]?.price?.unit_amount ?? null,
    amount_total: stripeItems[i]?.amount_total ?? null,
  }));

  if (items.length > 0) {
    const { error: itemsError } = await db.from("order_items").insert(items);
    if (itemsError) {
      // Don't leave an order without its items; the next retry starts over.
      await db.from("orders").delete().eq("id", order.id);
      throw itemsError;
    }
  }

  return order;
}

// Marks the order paid by this payment as refunded. Partial refunds are left
// alone (no order has had one yet); check Stripe for those.
export async function markRefunded(paymentIntentId: string, refundedAt: Date) {
  const { error } = await getSupabase()
    .from("orders")
    .update({ refunded_at: refundedAt.toISOString() })
    .eq("stripe_payment_intent_id", paymentIntentId);
  if (error) throw error;
}

export async function setPrintifyOrderId(orderId: string, printifyOrderId: string) {
  const { error } = await getSupabase()
    .from("orders")
    .update({ printify_order_id: printifyOrderId })
    .eq("id", orderId);
  if (error) throw error;
}
