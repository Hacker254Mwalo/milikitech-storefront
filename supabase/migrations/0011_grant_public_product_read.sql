-- The storefront reads the catalog with the anonymous browser role; RLS policies still limit rows to active products.
grant select on table public.products to anon, authenticated;
