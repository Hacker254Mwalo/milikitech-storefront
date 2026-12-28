create extension if not exists pgcrypto;

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  category text not null check (category in ('ebike', 'iphone', 'galaxy', 'laptop', 'playstation')),
  description text not null default '',
  cash_price_kes integer not null check (cash_price_kes > 0),
  minimum_deposit_percent numeric(5,2) not null default 10 check (minimum_deposit_percent >= 10 and minimum_deposit_percent <= 100),
  minimum_deposit_kes integer not null default 0 check (minimum_deposit_kes >= 0),
  stock_status text not null default 'prep_on_order' check (stock_status in ('ready_to_dispatch', 'prep_on_order', 'out_of_stock')),
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  image_url text,
  cloudinary_public_id text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists products_active_category_idx
  on public.products(category, active);
create index if not exists products_active_stock_idx
  on public.products(stock_status, active);

create or replace function public.set_products_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists products_updated_at on public.products;
create trigger products_updated_at
before update on public.products
for each row execute function public.set_products_updated_at();

alter table public.products enable row level security;
drop policy if exists products_public_active_read on public.products;
create policy products_public_active_read
on public.products
for select
to anon, authenticated
using (active = true);

-- Product writes must be performed through a trusted admin/service-role path.
