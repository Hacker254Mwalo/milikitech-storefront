create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  phone_e164 text unique check (phone_e164 is null or phone_e164 ~ '^\\+254[17][0-9]{8}$'),
  role text not null default 'customer' check (role in ('customer', 'staff', 'admin')),
  county text,
  delivery_hub text,
  delivery_address text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, phone_e164, role)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''), nullif(new.raw_user_meta_data->>'phone_e164', ''), 'customer')
  on conflict (id) do update set full_name = excluded.full_name, phone_e164 = excluded.phone_e164, updated_at = now();
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

create table if not exists public.saved_quotes (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  quote_ref text not null unique, product_name text not null, product_category text not null, cash_price_kes integer not null,
  deposit_kes integer not null, term_months integer not null, total_payable_kes integer not null, payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  quote_id uuid references public.saved_quotes(id) on delete set null, status text not null default 'submitted' check (status in ('submitted','reviewing','approved','declined','completed')),
  full_name text not null, phone_e164 text not null, county text not null, delivery_hub text, delivery_address text,
  product_name text not null, cash_price_kes integer not null, deposit_kes integer not null, term_months integer not null,
  notes text, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(), application_id uuid not null references public.applications(id) on delete cascade,
  mpesa_receipt_no text not null unique, amount_kes integer not null, status text not null default 'received', received_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.saved_quotes enable row level security;
alter table public.applications enable row level security;
alter table public.payments enable row level security;

drop policy if exists profiles_self_read on public.profiles;
create policy profiles_self_read on public.profiles for select using (auth.uid() = id);
drop policy if exists profiles_self_update on public.profiles;
create policy profiles_self_update on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id and role = 'customer');

drop policy if exists quotes_self_access on public.saved_quotes;
create policy quotes_self_access on public.saved_quotes for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists applications_self_access on public.applications;
create policy applications_self_access on public.applications for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists payments_self_read on public.payments;
create policy payments_self_read on public.payments for select using (exists (select 1 from public.applications a where a.id = application_id and a.user_id = auth.uid()));

-- Create these buckets as private in Supabase Storage. Store only object paths in tables and issue signed URLs server-side.
-- insert into storage.buckets (id, name, public) values ('kyc-documents','kyc-documents',false), ('pdi-media','pdi-media',false) on conflict (id) do nothing;
