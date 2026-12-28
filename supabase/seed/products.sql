insert into public.products (
  slug, name, category, description, cash_price_kes,
  minimum_deposit_percent, minimum_deposit_kes,
  stock_status, stock_quantity, image_url, cloudinary_public_id, active
)
values
  ('city-lite-250w', 'City Lite 250W', 'ebike', '250W electric bike · 45 km flat range · 240V charge · 12-month asset warranty.', 65000, 10, 6500, 'ready_to_dispatch', 3, null, null, true),
  ('urban-commuter-250w', 'Urban Commuter', 'ebike', '250W electric bike · 50 km flat range · rear rack · 12-month asset warranty.', 70000, 10, 7000, 'prep_on_order', 0, null, null, true),
  ('iphone-13-128gb', 'iPhone 13 128GB Unlocked', 'iphone', '128GB · unlocked · battery health checked · Face ID · 6-month device warranty.', 68000, 10, 6800, 'ready_to_dispatch', 2, null, null, true),
  ('iphone-12-128gb', 'iPhone 12 128GB Unlocked', 'iphone', '128GB · unlocked · battery health checked · Face ID · 6-month device warranty.', 48000, 10, 4800, 'prep_on_order', 0, null, null, true),
  ('galaxy-a55-5g', 'Samsung Galaxy A55 5G', 'galaxy', 'Dual SIM · 5G · bright display · 6-month device warranty.', 52000, 10, 5200, 'ready_to_dispatch', 2, null, null, true),
  ('galaxy-s23-5g', 'Samsung Galaxy S23 5G', 'galaxy', 'Flagship 5G · premium camera · 6-month device warranty.', 85000, 10, 8500, 'prep_on_order', 0, null, null, true),
  ('business-14-i5', 'Business Laptop 14-inch Core i5', 'laptop', 'Core i5 · 8GB RAM · 256GB SSD · Grade A refurb · 6-month hardware warranty.', 45000, 10, 4500, 'ready_to_dispatch', 4, null, null, true),
  ('creator-pro-15-i7', 'Creator Pro 15-inch Core i7', 'laptop', 'Core i7 · 16GB RAM · 512GB SSD · 15.6-inch display · 6-month hardware warranty.', 75000, 10, 7500, 'prep_on_order', 0, null, null, true),
  ('playstation-5-slim', 'PlayStation 5 Slim', 'playstation', 'Slim console · standard controller · HDMI cable · 12-month console warranty.', 85000, 10, 8500, 'ready_to_dispatch', 1, null, null, true),
  ('playstation-4-pro', 'PlayStation 4 Pro', 'playstation', '4K-ready console · standard controller · HDMI cable · 6-month console warranty.', 48000, 10, 4800, 'prep_on_order', 0, null, null, true)
on conflict (slug) do update set
  name = excluded.name,
  category = excluded.category,
  description = excluded.description,
  cash_price_kes = excluded.cash_price_kes,
  minimum_deposit_percent = excluded.minimum_deposit_percent,
  minimum_deposit_kes = excluded.minimum_deposit_kes,
  stock_status = excluded.stock_status,
  stock_quantity = excluded.stock_quantity,
  image_url = excluded.image_url,
  cloudinary_public_id = excluded.cloudinary_public_id,
  active = excluded.active,
  updated_at = now();
