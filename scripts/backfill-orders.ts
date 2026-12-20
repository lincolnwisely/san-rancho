// Loads paid Stripe Checkout orders into Supabase (see src/lib/orders.ts),
// linking each to its Printify order. Safe to rerun: saved orders are skipped.
//
//   npx tsx --env-file=.env.local scripts/backfill-orders.ts
//
// Uses STRIPE_BACKFILL_KEY if set (e.g. a restricted live key that can read
// Checkout Sessions), otherwise STRIPE_SECRET_KEY.
import { saveOrder } from "@/lib/orders";
import { getStripe } from "@/lib/stripe";

// Orders the site sent to Printify carry the Stripe session id in metadata.
async function printifyOrderIds(): Promise<Map<string, string>> {
  const ids = new Map<string, string>();
  const shop = process.env.PRINTIFY_SHOP_ID;
  for (let page = 1; ; page++) {
    const res = await fetch(
      `https://api.printify.com/v1/shops/${shop}/orders.json?limit=10&page=${page}`,
      { headers: { Authorization: `Bearer ${process.env.PRINTIFY_API_TOKEN}` } }
    );
    if (!res.ok) throw new Error(`Printify orders: ${res.status}`);
    const body = await res.json();
    for (const order of body.data) {
      if (order.metadata?.shop_order_id) ids.set(order.metadata.shop_order_id, order.id);
    }
    if (page >= body.last_page) return ids;
  }
}

async function main() {
  // getStripe() reads the key on first use, so this takes effect.
  if (process.env.STRIPE_BACKFILL_KEY) {
    process.env.STRIPE_SECRET_KEY = process.env.STRIPE_BACKFILL_KEY;
  }
  const printify = await printifyOrderIds();
  let count = 0;
  for await (const session of getStripe().checkout.sessions.list({
    status: "complete",
    limit: 100,
  })) {
    if (session.payment_status !== "paid") continue;
    await saveOrder(session, printify.get(session.id));
    count++;
    console.log(session.id.slice(0, 20), new Date(session.created * 1000).toISOString().slice(0, 10), printify.get(session.id) ?? "-");
  }
  console.log(`${count} orders checked`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
