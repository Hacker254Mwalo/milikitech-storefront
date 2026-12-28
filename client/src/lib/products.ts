import { supabase } from "@/lib/supabase";
import type { ProductCategory } from "@/lib/financingEngine";

export type CatalogCategory = ProductCategory | "playstation";
export type StockStatus = "ready_to_dispatch" | "prep_on_order" | "out_of_stock";
export type ProductCondition = "Brand New" | "Certified Grade-A" | "Ex-UK Grade A";
export type GalleryImage = { url: string; label: string; caption: string };

export type Product = {
  id: string;
  slug: string;
  name: string;
  category: CatalogCategory;
  brand: string;
  condition: ProductCondition;
  description: string;
  cash_price_kes: number;
  minimum_deposit_percent: number;
  minimum_deposit_kes: number;
  stock_status: StockStatus;
  stock_quantity: number;
  specs: Record<string, string>;
  image_url: string | null;
  gallery_images: GalleryImage[];
  cloudinary_public_id: string | null;
  active: boolean;
};

export const categoryOptions: { key: "all" | CatalogCategory; label: string }[] = [
  { key: "all", label: "All" },
  { key: "ebike", label: "E-Bikes" },
  { key: "iphone", label: "iPhones" },
  { key: "galaxy", label: "Samsung Galaxy" },
  { key: "laptop", label: "Laptops" },
  { key: "playstation", label: "PlayStations" },
];

export const stockOptions: { key: "all" | StockStatus; label: string }[] = [
  { key: "all", label: "All stock" },
  { key: "ready_to_dispatch", label: "Ready to Dispatch" },
  { key: "prep_on_order", label: "Prep on Order" },
  { key: "out_of_stock", label: "Out of Stock" },
];

export function categoryLabel(category: CatalogCategory) {
  return categoryOptions.find((item) => item.key === category)?.label ?? category;
}

export function stockLabel(status: StockStatus) {
  if (status === "ready_to_dispatch") return "Ready to Dispatch";
  if (status === "prep_on_order") return "Prep on Order";
  return "Out of Stock";
}

const productSelect = "id,slug,name,category,brand,condition,description,cash_price_kes,minimum_deposit_percent,minimum_deposit_kes,stock_status,stock_quantity,specs,image_url,gallery_images,cloudinary_public_id,active";
const productListSelect = "id,slug,name,category,brand,condition,description,cash_price_kes,minimum_deposit_percent,minimum_deposit_kes,stock_status,stock_quantity,image_url,active";
const productListCache = new Map<string, { expiresAt: number; promise: Promise<{ data: Product[]; error: unknown }> }>();

export async function fetchProducts(filters?: { category?: "all" | CatalogCategory; stockStatus?: "all" | StockStatus }) {
  if (!supabase) return { data: [] as Product[], error: new Error("Supabase is not configured") };
  const key = JSON.stringify(filters ?? {});
  const cached = productListCache.get(key);
  if (cached && cached.expiresAt > Date.now()) return cached.promise;
  const promise = (async () => {
    let query = supabase.from("products").select(productListSelect).eq("active", true).order("created_at", { ascending: false });
    if (filters?.category && filters.category !== "all") query = query.eq("category", filters.category);
    if (filters?.stockStatus && filters.stockStatus !== "all") query = query.eq("stock_status", filters.stockStatus);
    const result = await query;
    const data = (result.data ?? []).map((product) => ({ ...product, specs: {}, gallery_images: [], cloudinary_public_id: null })) as Product[];
    return { data, error: result.error };
  })();
  productListCache.set(key, { expiresAt: Date.now() + 30_000, promise });
  return promise;
}

export async function fetchProductBySlug(slug: string) {
  if (!supabase) return { data: null as Product | null, error: new Error("Supabase is not configured") };
  const result = await supabase.from("products").select(productSelect).eq("slug", slug).eq("active", true).maybeSingle();
  return { data: (result.data ?? null) as Product | null, error: result.error };
}
