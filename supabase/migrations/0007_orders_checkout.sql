create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending_confirmation' check (status in ('pending_confirmation', 'confirmed', 'preparing', 'ready_to_dispatch', 'dispatched', 'completed', 'cancelled')),
  payment_status text not null default 'unpaid' check (payment_status in ('unpaid', 'pending', 'paid', 'failed', 'refunded')),
  subtotal_kes integer not null check (subtotal_kes > 0),
  delivery_county text not null,
  delivery_hub text not null,
  delivery_carrier text not null check (delivery_carrier in ('g4s', 'fargo')),
  delivery_address text,
  client_ip inet,
  user_agent text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid not null references public.products(id),
  product_slug text not null,
  product_name text not null,
  unit_price_kes integer not null check (unit_price_kes > 0),
  quantity integer not null check (quantity > 0 and quantity <= 20),
  created_at timestamptz not null default now()
);

create index if not exists orders_user_created_idx on public.orders(user_id, created_at desc);
create index if not exists order_items_order_idx on public.order_items(order_id);

create or replace function public.set_orders_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists orders_updated_at on public.orders;
create trigger orders_updated_at before update on public.orders
for each row execute function public.set_orders_updated_at();

alter table public.orders enable row level security;
alter table public.order_items enable row level security;

drop policy if exists orders_owner_read on public.orders;
create policy orders_owner_read on public.orders for select to authenticated
using (auth.uid() = user_id or public.is_operations_staff());
drop policy if exists order_items_owner_read on public.order_items;
create policy order_items_owner_read on public.order_items for select to authenticated
using (exists (select 1 from public.orders o where o.id = order_id and (o.user_id = auth.uid() or public.is_operations_staff())));
drop policy if exists orders_staff_update on public.orders;
create policy orders_staff_update on public.orders for update to authenticated
using (public.is_operations_staff()) with check (public.is_operations_staff());

-- Inserts are performed by the trusted server checkout endpoint after it validates
-- the Supabase access token, live product prices, stock, and request IP.
