import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// These are public browser values protected by Supabase RLS. The fallback keeps
// the static Vercel deployment functional if project env injection is delayed.
const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined) ?? "https://phlgayxlklkcjbezvlqm.supabase.co";
const anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ?? "sb_publishable_AOQf2QD-5iSDFrUHSrEAeA_equm-mbb";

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
