-- Set by the Stripe webhook on charge.refunded once a payment is fully refunded.
alter table public.orders add column refunded_at timestamptz;
