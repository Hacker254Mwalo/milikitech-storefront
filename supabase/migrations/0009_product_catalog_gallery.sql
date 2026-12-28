-- Extend the live catalog without replacing the existing products table.
alter table public.products
  add column if not exists brand text not null default 'MilikiTech Select',
  add column if not exists condition text not null default 'Brand New',
  add column if not exists specs jsonb not null default '{}'::jsonb,
  add column if not exists gallery_images jsonb not null default '[]'::jsonb;

alter table public.products drop constraint if exists products_condition_check;
alter table public.products add constraint products_condition_check
  check (condition in ('Brand New', 'Certified Grade-A', 'Ex-UK Grade A'));

alter table public.products drop constraint if exists products_gallery_images_check;
alter table public.products add constraint products_gallery_images_check
  check (jsonb_typeof(gallery_images) = 'array');

create index if not exists products_condition_active_idx
  on public.products(condition, active);
