create or replace function public.is_operations_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role in ('staff', 'admin', 'owner', 'underwriter'));
$$;

alter table public.applications drop constraint if exists applications_status_check;
alter table public.applications add constraint applications_status_check check (status in ('submitted', 'reviewing', 'approved', 'prep', 'ready_to_dispatch', 'dispatched', 'declined', 'completed'));

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  application_id uuid references public.applications(id) on delete cascade,
  title text not null,
  body text not null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.notifications enable row level security;
drop policy if exists notifications_owner_read on public.notifications;
create policy notifications_owner_read on public.notifications for select to authenticated using (auth.uid() = user_id);
drop policy if exists notifications_owner_update on public.notifications;
create policy notifications_owner_update on public.notifications for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists notifications_staff_insert on public.notifications;
create policy notifications_staff_insert on public.notifications for insert to authenticated with check (public.is_operations_staff());

create or replace function public.application_status_label(p_status text)
returns text language sql immutable as $$
  select case p_status when 'submitted' then 'Submitted' when 'reviewing' then 'Under Review' when 'approved' then 'Approved' when 'prep' then 'In Preparation' when 'ready_to_dispatch' then 'Ready to Dispatch' when 'dispatched' then 'Dispatched' when 'declined' then 'Declined' when 'completed' then 'Completed' else initcap(replace(p_status, '_', ' ')) end;
$$;

create or replace function public.notify_application_status_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' or old.status is distinct from new.status then
    insert into public.notifications (user_id, application_id, title, body)
    values (new.user_id, new.id, 'Application ' || public.application_status_label(new.status), case new.status when 'submitted' then 'Your application was received and is waiting for review.' when 'reviewing' then 'Our team is reviewing your details and documents.' when 'approved' then 'Your application is approved. We will prepare the item next.' when 'prep' then 'Your item is being prepared for dispatch.' when 'ready_to_dispatch' then 'Your item is ready to dispatch. We will confirm delivery details.' when 'dispatched' then 'Your item has been dispatched.' when 'declined' then 'Your application was declined. Please contact support if you need help.' when 'completed' then 'Your order is marked complete. Thank you for choosing MilikiTech.' else 'Your application status changed.' end);
  end if;
  return new;
end;
$$;

drop trigger if exists applications_status_notification on public.applications;
create trigger applications_status_notification after insert or update of status on public.applications for each row execute function public.notify_application_status_change();

-- Existing customer-only policies remain in place; these additional policies grant staff operational access.
drop policy if exists applications_staff_read on public.applications;
create policy applications_staff_read on public.applications for select to authenticated using (public.is_operations_staff());
drop policy if exists applications_staff_update on public.applications;
create policy applications_staff_update on public.applications for update to authenticated using (public.is_operations_staff()) with check (public.is_operations_staff());
drop policy if exists application_documents_staff_read on public.application_documents;
create policy application_documents_staff_read on public.application_documents for select to authenticated using (public.is_operations_staff());

-- Staff may maintain the live catalog; public users retain active-product read-only access.
drop policy if exists products_staff_insert on public.products;
create policy products_staff_insert on public.products for insert to authenticated with check (public.is_operations_staff());
drop policy if exists products_staff_update on public.products;
create policy products_staff_update on public.products for update to authenticated using (public.is_operations_staff()) with check (public.is_operations_staff());
drop policy if exists products_staff_delete on public.products;
create policy products_staff_delete on public.products for delete to authenticated using (public.is_operations_staff());

create table if not exists public.feature_flags (
  key text primary key,
  enabled boolean not null default false,
  description text not null default '',
  updated_at timestamptz not null default now()
);
insert into public.feature_flags (key, enabled, description) values
  ('PAYMENTS_ENABLED', false, 'Keep payment collection disabled until the first paying client.'),
  ('SMS_ENABLED', false, 'Keep outbound SMS disabled until messaging is approved.'),
  ('MDM_ENABLED', false, 'Keep device management disabled until an approved deployment.'),
  ('GPS_ENABLED', false, 'Keep GPS/location features disabled until an approved deployment.')
on conflict (key) do nothing;
alter table public.feature_flags enable row level security;
drop policy if exists feature_flags_authenticated_read on public.feature_flags;
create policy feature_flags_authenticated_read on public.feature_flags for select to authenticated using (true);
drop policy if exists feature_flags_staff_update on public.feature_flags;
create policy feature_flags_staff_update on public.feature_flags for update to authenticated using (public.is_operations_staff()) with check (public.is_operations_staff());
