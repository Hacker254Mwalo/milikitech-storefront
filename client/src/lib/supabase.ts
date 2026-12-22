import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const supabaseConfigured = Boolean(url && anonKey);
export const supabase: SupabaseClient | null = supabaseConfigured ? createClient(url!, anonKey!, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
}) : null;

export const normalizeKenyanPhone = (value: string) => {
  const compact = value.trim().replace(/[\s()-]/g, "");
  if (/^\+254(7|1)\d{8}$/.test(compact)) return compact;
  if (/^0(7|1)\d{8}$/.test(compact)) return `+254${compact.slice(1)}`;
  return null;
};

export const isValidEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
