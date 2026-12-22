import { ArrowLeft, CircleUserRound, ShieldCheck } from "lucide-react";
import { Link } from "wouter";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";

export default function Portal() {
  const { user, loading } = useAuth({ redirectOnUnauthenticated: true });
  const profile = trpc.portal.me.useQuery(undefined, { enabled: Boolean(user) });
  if (loading || !user) return <div className="auth-gate"><div className="auth-gate-card"><ShieldCheck size={28} color="var(--forest)" /><h1>Opening your portal</h1><p>Sign-in is required before saved plans are shown.</p></div></div>;
  return <div className="admin-shell"><header className="admin-header"><div><strong className="wordmark">MilikiTech Portal</strong><small>Private customer area</small></div><Link className="admin-link" href="/"><ArrowLeft size={14} /> Storefront</Link></header><main className="admin-main"><span className="admin-kicker"><CircleUserRound size={14} /> Customer portal</span><h1>Welcome back{profile.data?.name ? `, ${profile.data.name}` : ""}.</h1><p>Your saved plans, application status and delivery updates will appear here after your first approved application.</p><div className="admin-notice"><b>No saved plans yet.</b> Build a plan from the storefront and our team will confirm approval before any payment is requested.</div></main></div>;
}
