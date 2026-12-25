import { useEffect, useState } from "react";
import { ArrowLeft, CheckCircle2, ShieldCheck } from "lucide-react";
import { Link } from "wouter";
import { supabase, supabaseConfigured } from "@/lib/supabase";
import PartsDesk from "@/components/PartsDesk";

type Role = "customer" | "staff" | "admin";
export default function Admin() {
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState<Role | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [signedOut, setSignedOut] = useState(false);
  useEffect(() => { const client = supabase; if (!client) { setLoading(false); return; } let active = true; client.auth.getUser().then(async ({ data }) => { if (!active) return; if (!data.user) { setSignedOut(true); setLoading(false); return; } setEmail(data.user.email ?? null); const profile = await client.from("profiles").select("role").eq("id", data.user.id).single(); setRole((profile.data?.role as Role) ?? "customer"); setLoading(false); }); return () => { active = false; }; }, []);
  if (!supabaseConfigured) return <div className="auth-gate"><div className="auth-gate-card"><ShieldCheck size={28} color="var(--forest)" /><h1>Admin setup</h1><p>Configure Supabase browser keys and apply the account migration before opening staff tools.</p><Link className="admin-link" href="/">Return to storefront</Link></div></div>;
  if (loading) return <div className="auth-gate"><div className="auth-gate-card"><ShieldCheck size={28} color="var(--forest)" /><h1>Opening secure workspace</h1><p>Checking your staff session…</p></div></div>;
  if (signedOut) return <div className="auth-gate"><div className="auth-gate-card"><ShieldCheck size={28} color="var(--forest)" /><h1>Sign in required</h1><p>Approved MilikiTech staff must sign in before operational tools are shown.</p><Link className="admin-link" href="/login">Sign in</Link></div></div>;
  if (role !== "staff" && role !== "admin") return <div className="auth-gate"><div className="auth-gate-card"><ShieldCheck size={28} color="var(--forest)" /><h1>Restricted workspace</h1><p>This area is available to approved MilikiTech staff and administrators only.</p><Link className="admin-link" href="/">Return to storefront</Link></div></div>;
  return <div className="admin-shell"><header className="admin-header"><div><strong className="wordmark">MilikiTech Admin</strong><small>Operations workspace · {email}</small></div><div className="admin-header-actions"><Link className="admin-link" href="/"><ArrowLeft size={14} /> Storefront</Link></div></header><main className="admin-main"><span className="admin-kicker">Secure operations</span><h1>Run the store with confidence.</h1><p>Review applications, confirm inventory and keep every approval step documented before requesting a deposit.</p><div className="admin-grid"><div className="admin-card"><span>Applications</span><strong>Connected</strong></div><div className="admin-card"><span>Role</span><strong>{role}</strong></div><div className="admin-card"><span>System status</span><strong><CheckCircle2 size={28} /></strong></div></div><div className="admin-notice"><b>Production controls:</b> customer data is protected by Supabase RLS. Review requests, issue quotes, and keep payment confirmation inside the request record.</div><PartsDesk /></main></div>;
}
