-- Our own copy of every Stripe Checkout order. Amounts are in cents.
-- Written by the Stripe webhook (src/app/api/webhooks/stripe/route.ts);
-- older orders were loaded by scripts/backfill-orders.ts.

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  stripe_session_id text not null unique,
  stripe_payment_intent_id text,
  printify_order_id text,
  livemode boolean not null,
  currency text not null,
  subtotal integer not null,
  shipping integer not null default 0,
  tax integer not null default 0,
  discount integer not null default 0,
  total integer not null,
  customer_name text,
  customer_email text,
  customer_phone text,
  shipping_name text,
  shipping_address jsonb,
  utm_source text,
  utm_medium text,
  utm_campaign text,
  utm_content text,
  utm_term text,
  referrer text,
  landing_page text,
  placed_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index orders_placed_at_idx on public.orders (placed_at);

create table public.order_items (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders (id) on delete cascade,
  printify_product_id text not null,
  printify_variant_id integer not null,
  title text,
  quantity integer not null,
  unit_amount integer,
  amount_total integer
);

create index order_items_order_id_idx on public.order_items (order_id);

-- Only the server (secret key) touches these tables. RLS with no policies
-- blocks the public anon key entirely.
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
