create table if not exists public.delivery_hubs (
  id uuid primary key default gen_random_uuid(),
  county text not null,
  pickup_town text not null,
  available_carrier text not null check (available_carrier in ('g4s', 'fargo', 'both')),
  transit_window text not null check (transit_window in ('Same-Day / Next-Day', '1–2 Days', '2–3 Days')),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (county, pickup_town)
);

create index if not exists delivery_hubs_county_idx on public.delivery_hubs(county, active);
alter table public.delivery_hubs enable row level security;
drop policy if exists delivery_hubs_public_read on public.delivery_hubs;
create policy delivery_hubs_public_read on public.delivery_hubs for select to anon, authenticated using (active = true);
drop policy if exists delivery_hubs_staff_write on public.delivery_hubs;
create policy delivery_hubs_staff_write on public.delivery_hubs for all to authenticated using (public.is_operations_staff()) with check (public.is_operations_staff());

insert into public.delivery_hubs (county, pickup_town, available_carrier, transit_window) values
('Baringo','Kabarnet','g4s','2–3 Days'),('Bomet','Bomet','g4s','1–2 Days'),('Bungoma','Bungoma','g4s','1–2 Days'),('Busia','Busia','g4s','1–2 Days'),('Elgeyo-Marakwet','Iten','g4s','2–3 Days'),('Embu','Embu','both','1–2 Days'),('Garissa','Garissa','g4s','2–3 Days'),('Homa Bay','Homa Bay','g4s','2–3 Days'),('Isiolo','Isiolo','g4s','2–3 Days'),('Kajiado','Kajiado','g4s','1–2 Days'),('Kakamega','Kakamega','g4s','1–2 Days'),('Kericho','Kericho','both','1–2 Days'),('Kiambu','Kiambu','g4s','Same-Day / Next-Day'),('Kilifi','Kilifi','g4s','1–2 Days'),('Kirinyaga','Kerugoya','g4s','1–2 Days'),('Kisii','Kisii','both','1–2 Days'),('Kisumu','Kisumu','both','Same-Day / Next-Day'),('Kitui','Kitui','g4s','2–3 Days'),('Kwale','Kwale','g4s','2–3 Days'),('Laikipia','Nanyuki','g4s','1–2 Days'),('Lamu','Lamu','g4s','2–3 Days'),('Machakos','Machakos','g4s','1–2 Days'),('Makueni','Wote','g4s','2–3 Days'),('Mandera','Mandera','g4s','2–3 Days'),('Marsabit','Marsabit','g4s','2–3 Days'),('Meru','Meru','both','1–2 Days'),('Migori','Migori','g4s','2–3 Days'),('Mombasa','Mombasa','both','Same-Day / Next-Day'),('Murang''a','Murang''a','g4s','1–2 Days'),('Nairobi','Nairobi CBD / Embakasi','both','Same-Day / Next-Day'),('Nakuru','Nakuru','both','Same-Day / Next-Day'),('Nandi','Kapsabet','g4s','1–2 Days'),('Narok','Narok','g4s','2–3 Days'),('Nyamira','Nyamira','g4s','2–3 Days'),('Nyandarua','Ol Kalou','g4s','2–3 Days'),('Nyeri','Nyeri','both','1–2 Days'),('Samburu','Maralal','g4s','2–3 Days'),('Siaya','Siaya','g4s','2–3 Days'),('Taita-Taveta','Voi','g4s','1–2 Days'),('Tana River','Hola','g4s','2–3 Days'),('Tharaka-Nithi','Chuka','g4s','2–3 Days'),('Trans Nzoia','Kitale','both','1–2 Days'),('Turkana','Lodwar','both','2–3 Days'),('Uasin Gishu','Eldoret','both','Same-Day / Next-Day'),('Vihiga','Mbale','g4s','2–3 Days'),('Wajir','Wajir','g4s','2–3 Days'),('West Pokot','Kapenguria','both','2–3 Days')
on conflict (county, pickup_town) do update set available_carrier = excluded.available_carrier, transit_window = excluded.transit_window, active = true;

alter table public.applications add column if not exists delivery_county text;
alter table public.applications add column if not exists delivery_carrier text check (delivery_carrier in ('g4s', 'fargo'));
alter table public.applications add column if not exists waybill_ref text;

 drop function if exists public.create_secure_application(text, numeric, text, text, text, text, text, text, text);
create or replace function public.create_secure_application(
  p_product_slug text,
  p_deposit_percent numeric,
  p_cadence text,
  p_full_name text,
  p_phone_e164 text,
  p_county text,
  p_delivery_county text,
  p_delivery_hub text,
  p_delivery_carrier text,
  p_delivery_address text default null,
  p_notes text default null
)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_product public.products%rowtype;
  v_hub public.delivery_hubs%rowtype;
  v_application_id uuid;
  v_quote_id uuid;
  v_deposit_percent numeric := round(p_deposit_percent, 2);
  v_term_months integer;
  v_min_deposit integer;
  v_deposit integer;
  v_financed integer;
  v_admin_fee integer;
  v_monthly numeric;
  v_monthly_payment integer;
  v_total integer;
  v_quote_ref text := 'MT-' || upper(substr(md5(clock_timestamp()::text || random()::text), 1, 6));
begin
  if v_user_id is null then raise exception 'Authentication required'; end if;
  if p_cadence not in ('daily', 'weekly', 'biweekly', 'monthly') then raise exception 'Unsupported cadence'; end if;
  if p_delivery_carrier not in ('g4s', 'fargo') then raise exception 'Choose a valid delivery carrier'; end if;
  if v_deposit_percent < 10 or v_deposit_percent > 100 then raise exception 'Deposit must be between 10 and 100 percent'; end if;
  select * into v_product from public.products where slug = p_product_slug and active = true limit 1;
  if not found then raise exception 'Product is unavailable'; end if;
  select * into v_hub from public.delivery_hubs where county = p_delivery_county and pickup_town = p_delivery_hub and active = true limit 1;
  if not found then raise exception 'Choose a valid pickup hub for that county'; end if;
  if v_hub.available_carrier <> 'both' and v_hub.available_carrier <> p_delivery_carrier then raise exception 'That carrier does not serve the selected pickup hub'; end if;
  if v_deposit_percent < 20 then v_term_months := 18; elsif v_deposit_percent < 30 then v_term_months := 12; else v_term_months := 6; end if;
  v_min_deposit := greatest(round(v_product.cash_price_kes * 0.1 / 100) * 100, v_product.minimum_deposit_kes);
  v_deposit := greatest(v_min_deposit, round(v_product.cash_price_kes * v_deposit_percent / 100));
  v_financed := greatest(0, v_product.cash_price_kes - v_deposit);
  v_admin_fee := case when v_deposit_percent >= 50 then 0 when v_deposit_percent >= 30 then round((case when v_product.cash_price_kes < 30000 then 500 when v_product.cash_price_kes < 80000 then 1000 when v_product.cash_price_kes < 120000 then 2000 else 2500 end) / 2.0) else case when v_product.cash_price_kes < 30000 then 500 when v_product.cash_price_kes < 80000 then 1000 when v_product.cash_price_kes < 120000 then 2000 else 2500 end end;
  v_monthly := (v_financed + v_admin_fee) * ((0.03 * power(1.03, v_term_months)) / (power(1.03, v_term_months) - 1));
  v_monthly_payment := round(v_monthly);
  v_total := round(v_deposit + v_monthly * v_term_months);
  insert into public.saved_quotes (user_id, quote_ref, product_name, product_category, cash_price_kes, deposit_kes, term_months, total_payable_kes, payload)
  values (v_user_id, v_quote_ref, v_product.name, v_product.category, v_product.cash_price_kes, v_deposit, v_term_months, v_total, jsonb_build_object('product_slug', v_product.slug, 'deposit_percent', v_deposit_percent, 'cadence', p_cadence, 'delivery_county', p_delivery_county, 'delivery_hub', p_delivery_hub, 'delivery_carrier', p_delivery_carrier, 'transit_window', v_hub.transit_window, 'monthly_payment_kes', v_monthly_payment, 'grace_period_hours', 48, 'flat_late_fee_kes', 250)) returning id into v_quote_id;
  insert into public.applications (user_id, quote_id, status, full_name, phone_e164, county, delivery_county, delivery_hub, delivery_carrier, delivery_address, waybill_ref, product_name, cash_price_kes, deposit_kes, term_months, notes, cadence, deposit_percent, total_payable_kes, monthly_payment_kes, quote_snapshot)
  values (v_user_id, v_quote_id, 'submitted', trim(p_full_name), p_phone_e164, trim(p_county), p_delivery_county, p_delivery_hub, p_delivery_carrier, nullif(trim(p_delivery_address), ''), null, v_product.name, v_product.cash_price_kes, v_deposit, v_term_months, nullif(trim(p_notes), ''), p_cadence, v_deposit_percent, v_total, v_monthly_payment, jsonb_build_object('product_slug', v_product.slug, 'product_category', v_product.category, 'cash_price_kes', v_product.cash_price_kes, 'deposit_kes', v_deposit, 'deposit_percent', v_deposit_percent, 'term_months', v_term_months, 'cadence', p_cadence, 'delivery_county', p_delivery_county, 'delivery_hub', p_delivery_hub, 'delivery_carrier', p_delivery_carrier, 'transit_window', v_hub.transit_window, 'monthly_payment_kes', v_monthly_payment, 'total_payable_kes', v_total, 'grace_period_hours', 48, 'flat_late_fee_kes', 250)) returning id into v_application_id;
  return jsonb_build_object('application_id', v_application_id, 'quote_id', v_quote_id, 'product_name', v_product.name, 'cash_price_kes', v_product.cash_price_kes, 'deposit_kes', v_deposit, 'deposit_percent', v_deposit_percent, 'term_months', v_term_months, 'cadence', p_cadence, 'delivery_county', p_delivery_county, 'delivery_hub', p_delivery_hub, 'delivery_carrier', p_delivery_carrier, 'transit_window', v_hub.transit_window, 'monthly_payment_kes', v_monthly_payment, 'total_payable_kes', v_total, 'grace_period_hours', 48, 'flat_late_fee_kes', 250);
end;
$$;
grant execute on function public.create_secure_application(text, numeric, text, text, text, text, text, text, text, text, text) to authenticated;
