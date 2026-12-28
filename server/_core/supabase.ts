import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL;
// Prefer the correctly named variable, while supporting the legacy typo already
// present in the first Vercel configuration during the rename transition.
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPBASE_SERVICE_ROLE_KEY;

export const supabaseConfigured = Boolean(url && serviceKey);
export const supabaseAdmin: SupabaseClient | null = supabaseConfigured ? createClient(url!, serviceKey!, {
  auth: { autoRefreshToken: false, persistSession: false },
}) : null;

const attempts = new Map<string, { count: number; resetAt: number }>();
export function allowAuthAttempt(identifier: string) {
  const now = Date.now();
  const current = attempts.get(identifier);
  if (!current || current.resetAt <= now) {
    attempts.set(identifier, { count: 1, resetAt: now + 15 * 60 * 1000 });
    return true;
  }
  if (current.count >= 8) return false;
  current.count += 1;
  return true;
}

export function normalizeKenyanPhone(value: string) {
  const compact = value.trim().replace(/[\s()-]/g, "");
  if (/^\+254(7|1)\d{8}$/.test(compact)) return compact;
  if (/^0(7|1)\d{8}$/.test(compact)) return `+254${compact.slice(1)}`;
  return null;
}
