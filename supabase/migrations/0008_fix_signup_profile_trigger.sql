-- Fix signup failures caused by the over-escaped Kenyan phone regex in the original profiles constraint.
alter table public.profiles drop constraint if exists profiles_phone_e164_check;
alter table public.profiles add constraint profiles_phone_e164_check
  check (phone_e164 is null or phone_e164 ~ E'^\\+254[17][0-9]{8}$');

-- Never let optional signup metadata abort auth.users creation. Store only a valid
-- Kenyan phone value; the account can be completed from the customer portal.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_full_name text := nullif(trim(new.raw_user_meta_data->>'full_name'), '');
  v_phone text := nullif(trim(new.raw_user_meta_data->>'phone_e164'), '');
begin
  if v_phone is not null and v_phone !~ E'^\\+254[17][0-9]{8}$' then
    v_phone := null;
  end if;

  insert into public.profiles (id, full_name, phone_e164, role)
  values (new.id, coalesce(v_full_name, 'MilikiTech customer'), v_phone, 'customer')
  on conflict (id) do update
    set full_name = excluded.full_name,
        phone_e164 = excluded.phone_e164,
        updated_at = now();
  return new;
end;
$$;
