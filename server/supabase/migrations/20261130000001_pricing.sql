-- Pricing: remember which package the client picked and the price-list
-- estimate at the time of the request, so Billy's quote can be pre-filled.
-- Part of the billyarts database. Applied in filename order. Safe to re-run.

alter table public.commissions add column if not exists estimate numeric(12,2);

alter table public.bookings add column if not exists package  text;
alter table public.bookings add column if not exists estimate numeric(12,2);

comment on column public.commissions.estimate is 'Price-list amount shown to the client when they submitted (KES). The real quote is quote_amount.';
comment on column public.bookings.package     is 'Package id from client/src/config/pricing.js, e.g. wedding-gold';
comment on column public.bookings.estimate    is 'Package + add-ons from the price list when submitted (KES). The real quote is quote_amount.';
