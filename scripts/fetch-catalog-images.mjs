import "dotenv/config";
import { mkdir, writeFile } from "node:fs/promises";

const key = process.env.UNSPLASH_ACCESS_KEY;
if (!key || key.includes("PASTE_")) throw new Error("UNSPLASH_ACCESS_KEY is missing or still a placeholder");

const searches = {
  ebike: ["electric bike", "ebike commuter", "folding electric bicycle", "electric mountain bike"],
  laptop: ["modern laptop desk", "lenovo thinkpad laptop", "macbook laptop", "business laptop keyboard"],
  iphone: ["iphone smartphone", "iphone pro camera", "iphone minimal desk"],
  galaxy: ["samsung galaxy smartphone", "android smartphone modern", "smartphone closeup"],
  playstation: ["playstation 5 console", "ps5 controller dualsense", "gaming setup playstation"],
};

async function searchPhotos(query) {
  const url = new URL("https://api.unsplash.com/search/photos");
  url.searchParams.set("query", query);
  url.searchParams.set("per_page", "30");
  url.searchParams.set("content_filter", "high");
  const response = await fetch(url, { headers: { Authorization: `Client-ID ${key}` } });
  if (!response.ok) throw new Error(`Unsplash ${response.status} for ${query}: ${await response.text()}`);
  const payload = await response.json();
  return (payload.results ?? []).map((item) => {
    const raw = item?.urls?.raw;
    if (!raw) return null;
    const image = new URL(raw);
    image.searchParams.set("w", "800");
    image.searchParams.set("auto", "format");
    image.searchParams.set("fit", "crop");
    return { url: image.toString(), source: "Unsplash", query, alt: item.alt_description ?? query, author: item.user?.name ?? "Unsplash contributor" };
  }).filter(Boolean);
}

const images = {};
for (const [category, queries] of Object.entries(searches)) {
  const seen = new Set();
  images[category] = [];
  for (const query of queries) {
    for (const item of await searchPhotos(query)) {
      if (!seen.has(item.url)) { seen.add(item.url); images[category].push(item); }
    }
  }
  if (images[category].length < 4) throw new Error(`Only ${images[category].length} verified images returned for ${category}`);
}

await mkdir("scripts", { recursive: true });
await writeFile("scripts/fetched_images.json", JSON.stringify({ fetched_at: new Date().toISOString(), source: "Unsplash API", images }, null, 2) + "\n");

const range = (count, start, end) => Array.from({ length: count }, (_, index) => Math.round(start + ((end - start) * index) / Math.max(count - 1, 1)));
const sql = (value) => `'${String(value).replaceAll("'", "''")}'`;
const json = (value) => sql(JSON.stringify(value));
const gallery = (items, index, labels, caption) => labels.map((label, offset) => ({ ...items[(index + offset) % items.length], label, caption })).map(({ url, label, caption }) => ({ url, label, caption }));
const pick = (category, index) => images[category][index % images[category].length];

const products = [];
function addProduct(category, index, name, brand, condition, price, specs, caption) {
  const cover = pick(category, index).url;
  const photos = gallery(images[category], index * 3, ["Front View", "Detail", "In Use"], caption).slice(0, 3);
  products.push({ slug: `${category}-${String(index + 1).padStart(3, "0")}`, name, category, brand, condition, description: `${name}. Sourced, checked and prepared before dispatch.`, cash_price_kes: price, minimum_deposit_percent: 10, minimum_deposit_kes: Math.round(price * 0.1), stock_status: "prep_on_order", stock_quantity: 0, specs, image_url: cover, gallery_images: photos, cloudinary_public_id: null, active: true });
}

const bikePrices = range(100, 35000, 170000);
for (let i = 0; i < 100; i++) addProduct("ebike", i, `${["City", "Urban", "Trail", "Cargo"][i % 4]} ${250 + (i % 4) * 250}W ${i + 1}`, "MilikiTech Mobility", "Brand New", bikePrices[i], { motor_w: `${250 + (i % 4) * 250}W`, battery_v_ah: `${36 + (i % 3) * 12}V ${10 + (i % 4) * 5}Ah`, range_km: `${35 + (i % 6) * 10}–${50 + (i % 6) * 12} km`, charge_time: "5–8 hours", accessories: "Charger, lights, rack" }, "A practical e-bike setup prepared for Kenyan town and commuter routes.");
const laptopPrices = range(100, 15000, 160000);
for (let i = 0; i < 100; i++) addProduct("laptop", i, `${["ThinkPad", "Latitude", "ProBook", "Creator"][i % 4]} ${14 + (i % 3)} ${i + 1}`, i % 3 === 0 ? "Lenovo" : i % 3 === 1 ? "Dell" : "HP", i % 5 === 0 ? "Certified Grade-A" : "Ex-UK Grade A", laptopPrices[i], { cpu: `${["Core i5 8th Gen", "Core i7 10th Gen", "Ryzen 5", "Ryzen 7"][i % 4]}`, ram: `${8 + (i % 3) * 8}GB`, storage: `${256 + (i % 3) * 256}GB SSD`, screen: `${14 + (i % 3)}-inch FHD`, battery: "Tested before dispatch" }, "Cleaned, tested and prepared for work, study or creative use.");
const iphoneNames = ["iPhone XR", "iPhone 11", "iPhone 12", "iPhone 13", "iPhone 14", "iPhone 15", "iPhone 16"];
for (let i = 0; i < 25; i++) addProduct("iphone", i, `${iphoneNames[i % iphoneNames.length]} ${[64, 128, 256][i % 3]}GB`, "Apple", i % 4 === 0 ? "Brand New" : "Certified Grade-A", range(25, 18000, 190000)[i], { storage: `${[64, 128, 256][i % 3]}GB`, battery_health: i % 4 === 0 ? "New" : "80%+ verified", sim_type: "Nano-SIM + eSIM", camera: i % 3 === 0 ? "Dual camera" : "Pro camera system" }, "Device condition, core functions and battery health checked before dispatch.");
const galaxyNames = ["Galaxy A15", "Galaxy A35", "Galaxy A55", "Galaxy S23", "Galaxy S24", "Galaxy S25"];
for (let i = 0; i < 25; i++) addProduct("galaxy", i, `${galaxyNames[i % galaxyNames.length]} ${[128, 256][i % 2]}GB`, "Samsung", i % 5 === 0 ? "Brand New" : "Certified Grade-A", range(25, 18000, 120000)[i], { ram_storage: `${[6, 8, 12][i % 3]}GB / ${[128, 256][i % 2]}GB`, camera: "Multi-camera system", battery_mah: `${4500 + (i % 2) * 500}mAh`, network: i % 3 === 0 ? "4G LTE" : "5G" }, "A dependable Galaxy option prepared and photographed before dispatch.");
const psNames = ["PS4", "PS4 Pro", "PS5 Slim Digital", "PS5 Slim Disc", "PS5 Pro"];
for (let i = 0; i < 10; i++) addProduct("playstation", i, `${psNames[i % psNames.length]} Bundle ${i + 1}`, "Sony", i % 3 === 0 ? "Brand New" : "Certified Grade-A", range(10, 28000, 170000)[i], { edition: psNames[i % psNames.length], storage: i % 2 ? "1TB SSD" : "825GB SSD", controllers: i % 3 === 0 ? "2 controllers" : "1 controller", included: "HDMI cable, power cable" }, "Console, controller and essential cables checked before dispatch.");

const values = products.map((p) => `(${[p.slug, p.name, p.category, p.brand, p.condition, p.description].map(sql).join(", ")}, ${p.cash_price_kes}, ${p.minimum_deposit_percent}, ${p.minimum_deposit_kes}, ${sql(p.stock_status)}, ${p.stock_quantity}, ${json(p.specs)}, ${sql(p.image_url)}, ${json(p.gallery_images)}, NULL, ${p.active})`).join(",\n");
const seed = `-- Generated from verified Unsplash API URLs in scripts/fetched_images.json.\n-- Re-runnable by slug; public catalog images stay external and out of Supabase Storage.\ninsert into public.products (slug,name,category,brand,condition,description,cash_price_kes,minimum_deposit_percent,minimum_deposit_kes,stock_status,stock_quantity,specs,image_url,gallery_images,cloudinary_public_id,active) values\n${values}\non conflict (slug) do update set name=excluded.name, category=excluded.category, brand=excluded.brand, condition=excluded.condition, description=excluded.description, cash_price_kes=excluded.cash_price_kes, minimum_deposit_percent=excluded.minimum_deposit_percent, minimum_deposit_kes=excluded.minimum_deposit_kes, stock_status=excluded.stock_status, stock_quantity=excluded.stock_quantity, specs=excluded.specs, image_url=excluded.image_url, gallery_images=excluded.gallery_images, cloudinary_public_id=excluded.cloudinary_public_id, active=excluded.active, updated_at=now();\n`;
await writeFile("supabase/seed_milikitech_catalog.sql", seed);
console.log(`Fetched ${Object.values(images).reduce((sum, list) => sum + list.length, 0)} verified image URLs and generated ${products.length} catalog products.`);
