import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import type Stripe from "stripe";
import { markRefunded, saveOrder, setPrintifyOrderId } from "@/lib/orders";
import { UNITS_SOLD_CACHE_TAG } from "@/lib/sales";
import { getStripe } from "@/lib/stripe";
import {
  createOrder,
  sendOrderToProduction,
  type PrintifyOrderLineItem,
} from "@/lib/printify";

function validPhone(phone: string | null | undefined): string | undefined {
  if (!phone) return undefined;
  const digits = phone.replace(/[^\d]/g, "");
  return digits.length >= 7 && digits.length <= 15 ? phone : undefined;
}

// Printify puts orders on hold for "+tag" emails (e.g. name+shop@gmail.com).
function printifyEmail(email: string | null | undefined): string {
  return (email ?? "").replace(/\+[^@]*@/, "@");
}

export async function POST(request: Request) {
  const signature = request.headers.get("stripe-signature");
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!signature || !webhookSecret) {
    return NextResponse.json({ error: "Missing webhook signature" }, { status: 400 });
  }

  const body = await request.text();
  const stripe = getStripe();

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
  } catch {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  if (event.type === "charge.refunded") {
    const charge = event.data.object as Stripe.Charge;
    if (charge.refunded && typeof charge.payment_intent === "string") {
      await markRefunded(charge.payment_intent, new Date(event.created * 1000));
    }
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    // Saved first, so a retried event (Stripe resends on errors and timeouts)
    // finds the order and doesn't send a second one to Printify. Test-mode
    // orders are saved too (livemode = false) but never sent to Printify.
    const saved = await saveOrder(session);
    if (!event.livemode || saved.printify_order_id) {
      return NextResponse.json({ received: true });
    }

    revalidateTag(UNITS_SOLD_CACHE_TAG, "max");
    const lineItems: PrintifyOrderLineItem[] = JSON.parse(
      session.metadata?.line_items ?? "[]"
    );
    const details =
      session.collected_information?.shipping_details ?? session.customer_details;
    const address = details?.address;
    const [firstName, ...rest] = (details?.name ?? "Customer").split(" ");

    if (lineItems.length > 0 && address?.line1) {
      const order = await createOrder({
        externalId: session.id,
        lineItems,
        address: {
          first_name: firstName || "Customer",
          last_name: rest.join(" ") || "-",
          email: printifyEmail(session.customer_details?.email),
          phone: validPhone(session.customer_details?.phone),
          country: address.country ?? "US",
          region: address.state ?? undefined,
          address1: address.line1,
          address2: address.line2 ?? undefined,
          city: address.city ?? "",
          zip: address.postal_code ?? "",
        },
      });
      await setPrintifyOrderId(saved.id, order.id);
      await sendOrderToProduction(order.id);
    }
  }

  return NextResponse.json({ received: true });
}
