import { supabase } from "@/lib/supabase";
import type { ProductCategory } from "@/lib/financingEngine";

export type CatalogCategory = ProductCategory | "playstation";
export type StockStatus = "ready_to_dispatch" | "prep_on_order" | "out_of_stock";

export type Product = {
  id: string;
  slug: string;
  name: string;
  category: CatalogCategory;
  description: string;
  cash_price_kes: number;
  minimum_deposit_percent: number;
  minimum_deposit_kes: number;
  stock_status: StockStatus;
  stock_quantity: number;
  image_url: string | null;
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

export async function fetchProducts(filters?: {
  category?: "all" | CatalogCategory;
  stockStatus?: "all" | StockStatus;
}) {
  if (!supabase) return { data: [] as Product[], error: new Error("Supabase is not configured") };
  let query = supabase
    .from("products")
    .select("id,slug,name,category,description,cash_price_kes,minimum_deposit_percent,minimum_deposit_kes,stock_status,stock_quantity,image_url,cloudinary_public_id,active")
    .eq("active", true)
    .order("created_at", { ascending: false });
  if (filters?.category && filters.category !== "all") query = query.eq("category", filters.category);
  if (filters?.stockStatus && filters.stockStatus !== "all") query = query.eq("stock_status", filters.stockStatus);
  const result = await query;
  return { data: (result.data ?? []) as Product[], error: result.error };
}

export async function fetchProductBySlug(slug: string) {
  if (!supabase) return { data: null as Product | null, error: new Error("Supabase is not configured") };
  const result = await supabase
    .from("products")
    .select("id,slug,name,category,description,cash_price_kes,minimum_deposit_percent,minimum_deposit_kes,stock_status,stock_quantity,image_url,cloudinary_public_id,active")
    .eq("slug", slug)
    .eq("active", true)
    .maybeSingle();
  return { data: (result.data ?? null) as Product | null, error: result.error };
}
