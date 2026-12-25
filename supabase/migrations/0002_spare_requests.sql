-- Production parts desk: customer-owned requests plus staff-only quoting and messaging.
create extension if not exists pgcrypto;

alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check check (role in ('customer','staff','admin','owner','underwriter'));

create or replace function public.is_parts_staff()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role in ('staff','admin','owner','underwriter'));
$$;

create or replace function public.generate_sp_request_code()
returns text language plpgsql security definer set search_path = public as $$
declare code text;
begin
  loop
    code := '#SP-' || upper(substr(encode(gen_random_bytes(3), 'hex'), 1, 4));
    exit when not exists (select 1 from public.spare_requests where request_code = code);
  end loop;
  return code;
end;
$$;

create table if not exists public.spare_requests (
  id uuid primary key default gen_random_uuid(),
  request_code text not null unique default public.generate_sp_request_code(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  linked_order_ref text,
  asset_category text not null check (asset_category in ('ebike','laptop','iphone','galaxy')),
  device_model text not null,
  part_needed text not null check (part_needed in ('battery','charger','tire_brake','screen','keyboard','cable','other')),
  quantity integer not null default 1 check (quantity between 1 and 99),
  description text not null check (char_length(description) between 5 and 2000),
  county text not null,
  photo_key text,
  quoted_part_kes integer check (quoted_part_kes is null or quoted_part_kes >= 0),
  quoted_delivery_kes integer check (quoted_delivery_kes is null or quoted_delivery_kes >= 0),
  payment_mode text not null default 'cash_paybill' check (payment_mode in ('cash_paybill','owner_split_approved')),
  mpesa_receipt_no text unique,
  status text not null default 'open' check (status in ('open','reviewing','quoted','accepted','paid','dispatched','closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.spare_request_messages (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.spare_requests(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  sender_role text not null check (sender_role in ('customer','staff')),
  message_body text not null check (char_length(message_body) between 1 and 4000),
  attachment_key text,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists spare_requests_user_idx on public.spare_requests(user_id, updated_at desc);
create index if not exists spare_requests_queue_idx on public.spare_requests(status, asset_category, updated_at desc);
create index if not exists spare_request_messages_thread_idx on public.spare_request_messages(request_id, created_at);

create or replace function public.set_spare_request_updated_at()
returns trigger language plpgsql as $$ begin new.updated_at = now(); return new; end; $$;
drop trigger if exists spare_requests_updated_at on public.spare_requests;
create trigger spare_requests_updated_at before update on public.spare_requests for each row execute function public.set_spare_request_updated_at();

create or replace function public.enforce_parts_request_write()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if public.is_parts_staff() then return new; end if;
  if tg_op = 'INSERT' then
    if new.user_id <> auth.uid() or new.status <> 'open' or new.quoted_part_kes is not null or new.quoted_delivery_kes is not null or new.mpesa_receipt_no is not null or new.payment_mode <> 'cash_paybill' then
      raise exception 'invalid customer parts request';
    end if;
    return new;
  end if;
  if tg_op = 'UPDATE' then
    if old.user_id <> auth.uid() or new.user_id <> old.user_id or new.request_code <> old.request_code or new.quoted_part_kes is distinct from old.quoted_part_kes or new.quoted_delivery_kes is distinct from old.quoted_delivery_kes or new.payment_mode is distinct from old.payment_mode or new.mpesa_receipt_no is distinct from old.mpesa_receipt_no then
      raise exception 'protected parts request fields';
    end if;
    if old.status = 'open' and new.status = old.status and new.asset_category = old.asset_category and new.device_model = old.device_model and new.part_needed = old.part_needed and new.quantity = old.quantity and new.description = old.description and new.county = old.county and new.photo_key is distinct from old.photo_key then
      return new;
    end if;
    if old.status <> 'quoted' or new.status <> 'accepted' then raise exception 'customers may only accept a quote'; end if;
    return new;
  end if;
  return new;
end;
$$;
drop trigger if exists enforce_parts_request_write on public.spare_requests;
create trigger enforce_parts_request_write before insert or update on public.spare_requests for each row execute function public.enforce_parts_request_write();

create or replace function public.set_parts_message_role()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if public.is_parts_staff() then new.sender_role := 'staff'; else new.sender_role := 'customer'; end if;
  return new;
end;
$$;
drop trigger if exists set_parts_message_role on public.spare_request_messages;
create trigger set_parts_message_role before insert on public.spare_request_messages for each row execute function public.set_parts_message_role();

alter table public.spare_requests enable row level security;
alter table public.spare_request_messages enable row level security;

drop policy if exists spare_requests_customer_select on public.spare_requests;
create policy spare_requests_customer_select on public.spare_requests for select using (user_id = auth.uid() or public.is_parts_staff());
drop policy if exists spare_requests_customer_insert on public.spare_requests;
create policy spare_requests_customer_insert on public.spare_requests for insert with check (user_id = auth.uid() or public.is_parts_staff());
drop policy if exists spare_requests_customer_update on public.spare_requests;
create policy spare_requests_customer_update on public.spare_requests for update using (user_id = auth.uid() or public.is_parts_staff()) with check (user_id = auth.uid() or public.is_parts_staff());

drop policy if exists spare_request_messages_select on public.spare_request_messages;
create policy spare_request_messages_select on public.spare_request_messages for select using (public.is_parts_staff() or exists (select 1 from public.spare_requests r where r.id = request_id and r.user_id = auth.uid()));
drop policy if exists spare_request_messages_insert on public.spare_request_messages;
create policy spare_request_messages_insert on public.spare_request_messages for insert with check ((sender_id = auth.uid()) and (public.is_parts_staff() or exists (select 1 from public.spare_requests r where r.id = request_id and r.user_id = auth.uid())));
drop policy if exists spare_request_messages_update_read on public.spare_request_messages;
create policy spare_request_messages_update_read on public.spare_request_messages for update using (public.is_parts_staff() or exists (select 1 from public.spare_requests r where r.id = request_id and r.user_id = auth.uid())) with check (public.is_parts_staff() or exists (select 1 from public.spare_requests r where r.id = request_id and r.user_id = auth.uid()));

insert into storage.buckets (id, name, public) values ('parts-attachments', 'parts-attachments', false) on conflict (id) do nothing;
drop policy if exists parts_attachment_read on storage.objects;
create policy parts_attachment_read on storage.objects for select using (bucket_id = 'parts-attachments' and (public.is_parts_staff() or (storage.foldername(name))[1] = auth.uid()::text));
drop policy if exists parts_attachment_insert on storage.objects;
create policy parts_attachment_insert on storage.objects for insert with check (bucket_id = 'parts-attachments' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_parts_staff()));
