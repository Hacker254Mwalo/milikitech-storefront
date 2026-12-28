create table if not exists public.application_documents (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  document_type text not null check (document_type in ('national_id_front', 'national_id_back', 'mpesa_statement')),
  storage_path text not null unique,
  mime_type text not null check (mime_type in ('image/jpeg', 'image/png', 'application/pdf')),
  size_bytes integer not null check (size_bytes > 0 and size_bytes <= 5242880),
  created_at timestamptz not null default now()
);

alter table public.applications add column if not exists cadence text not null default 'monthly' check (cadence in ('daily', 'weekly', 'biweekly', 'monthly'));
alter table public.applications add column if not exists deposit_percent numeric(5,2) not null default 10 check (deposit_percent >= 10 and deposit_percent <= 100);
alter table public.applications add column if not exists total_payable_kes integer;
alter table public.applications add column if not exists monthly_payment_kes integer;
alter table public.applications add column if not exists quote_snapshot jsonb not null default '{}'::jsonb;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('kyc-documents', 'kyc-documents', false, 5242880, array['image/jpeg', 'image/png', 'application/pdf'])
on conflict (id) do update set public = false, file_size_limit = 5242880, allowed_mime_types = excluded.allowed_mime_types;

alter table public.application_documents enable row level security;
drop policy if exists application_documents_owner_insert on public.application_documents;
create policy application_documents_owner_insert on public.application_documents
for insert to authenticated
with check (auth.uid() = user_id and exists (select 1 from public.applications a where a.id = application_id and a.user_id = auth.uid()));
drop policy if exists application_documents_owner_read on public.application_documents;
create policy application_documents_owner_read on public.application_documents
for select to authenticated
using (auth.uid() = user_id);
drop policy if exists application_documents_staff_read on public.application_documents;
create policy application_documents_staff_read on public.application_documents
for select to authenticated
using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('staff', 'admin')));

drop policy if exists kyc_documents_owner_upload on storage.objects;
create policy kyc_documents_owner_upload on storage.objects
for insert to authenticated
with check (bucket_id = 'kyc-documents' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists kyc_documents_owner_read on storage.objects;
create policy kyc_documents_owner_read on storage.objects
for select to authenticated
using (bucket_id = 'kyc-documents' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists kyc_documents_staff_read on storage.objects;
create policy kyc_documents_staff_read on storage.objects
for select to authenticated
using (bucket_id = 'kyc-documents' and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('staff', 'admin')));

create or replace function public.create_secure_application(
  p_product_slug text,
  p_deposit_percent numeric,
  p_cadence text,
  p_full_name text,
  p_phone_e164 text,
  p_county text,
  p_delivery_hub text default null,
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
  if v_deposit_percent < 10 or v_deposit_percent > 100 then raise exception 'Deposit must be between 10 and 100 percent'; end if;
  select * into v_product from public.products where slug = p_product_slug and active = true limit 1;
  if not found then raise exception 'Product is unavailable'; end if;
  if v_deposit_percent < 20 then v_term_months := 18;
  elsif v_deposit_percent < 30 then v_term_months := 12;
  else v_term_months := 6;
  end if;
  v_min_deposit := greatest(round(v_product.cash_price_kes * 0.1 / 100) * 100, v_product.minimum_deposit_kes);
  v_deposit := greatest(v_min_deposit, round(v_product.cash_price_kes * v_deposit_percent / 100));
  v_financed := greatest(0, v_product.cash_price_kes - v_deposit);
  v_admin_fee := case when v_deposit_percent >= 50 then 0 when v_deposit_percent >= 30 then round((case when v_product.cash_price_kes < 30000 then 500 when v_product.cash_price_kes < 80000 then 1000 when v_product.cash_price_kes < 120000 then 2000 else 2500 end) / 2.0) else case when v_product.cash_price_kes < 30000 then 500 when v_product.cash_price_kes < 80000 then 1000 when v_product.cash_price_kes < 120000 then 2000 else 2500 end end;
  v_monthly := case when 0.03 = 0 then (v_financed + v_admin_fee)::numeric / v_term_months else (v_financed + v_admin_fee) * ((0.03 * power(1.03, v_term_months)) / (power(1.03, v_term_months) - 1)) end;
  v_monthly_payment := round(v_monthly);
  v_total := round(v_deposit + v_monthly * v_term_months);
  insert into public.saved_quotes (user_id, quote_ref, product_name, product_category, cash_price_kes, deposit_kes, term_months, total_payable_kes, payload)
  values (v_user_id, v_quote_ref, v_product.name, v_product.category, v_product.cash_price_kes, v_deposit, v_term_months, v_total, jsonb_build_object('product_slug', v_product.slug, 'deposit_percent', v_deposit_percent, 'cadence', p_cadence, 'monthly_payment_kes', v_monthly_payment, 'grace_period_hours', 48, 'flat_late_fee_kes', 250)) returning id into v_quote_id;
  insert into public.applications (user_id, quote_id, status, full_name, phone_e164, county, delivery_hub, delivery_address, product_name, cash_price_kes, deposit_kes, term_months, notes, cadence, deposit_percent, total_payable_kes, monthly_payment_kes, quote_snapshot)
  values (v_user_id, v_quote_id, 'submitted', trim(p_full_name), p_phone_e164, trim(p_county), nullif(trim(p_delivery_hub), ''), nullif(trim(p_delivery_address), ''), v_product.name, v_product.cash_price_kes, v_deposit, v_term_months, nullif(trim(p_notes), ''), p_cadence, v_deposit_percent, v_total, v_monthly_payment, jsonb_build_object('product_slug', v_product.slug, 'product_category', v_product.category, 'cash_price_kes', v_product.cash_price_kes, 'deposit_kes', v_deposit, 'deposit_percent', v_deposit_percent, 'term_months', v_term_months, 'cadence', p_cadence, 'monthly_payment_kes', v_monthly_payment, 'total_payable_kes', v_total, 'grace_period_hours', 48, 'flat_late_fee_kes', 250)) returning id into v_application_id;
  return jsonb_build_object('application_id', v_application_id, 'quote_id', v_quote_id, 'product_name', v_product.name, 'cash_price_kes', v_product.cash_price_kes, 'deposit_kes', v_deposit, 'deposit_percent', v_deposit_percent, 'term_months', v_term_months, 'cadence', p_cadence, 'monthly_payment_kes', v_monthly_payment, 'total_payable_kes', v_total, 'grace_period_hours', 48, 'flat_late_fee_kes', 250);
end;
$$;

grant execute on function public.create_secure_application(text, numeric, text, text, text, text, text, text, text) to authenticated;
