import { ArrowLeft, CheckCircle2, ShieldCheck } from "lucide-react";
import { Link } from "wouter";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";

export default function Admin() {
  const { user, loading } = useAuth({ redirectOnUnauthenticated: true });
  const summary = trpc.admin.summary.useQuery(undefined, { enabled: user?.role === "admin" });

  if (loading || !user) return <div className="auth-gate"><div className="auth-gate-card"><ShieldCheck size={28} color="var(--forest)" /><h1>Opening secure workspace</h1><p>Sign-in is required before operational tools are shown.</p></div></div>;
  if (user.role !== "admin") return <div className="auth-gate"><div className="auth-gate-card"><ShieldCheck size={28} color="var(--forest)" /><h1>Restricted workspace</h1><p>This area is available to approved MilikiTech administrators only.</p><Link className="admin-link" href="/">Return to storefront</Link></div></div>;

  const stats = summary.data;
  return <div className="admin-shell">
    <header className="admin-header"><div><strong className="wordmark">MilikiTech Admin</strong><small>Operations workspace</small></div><div className="admin-header-actions"><Link className="admin-link" href="/"><ArrowLeft size={14} /> Storefront</Link></div></header>
    <main className="admin-main"><span className="admin-kicker">Secure operations</span><h1>Run the store with confidence.</h1><p>Review applications, confirm inventory and keep every approval step documented before requesting a deposit.</p>
      <div className="admin-grid"><div className="admin-card"><span>Applications</span><strong>{stats?.applications ?? 0}</strong></div><div className="admin-card"><span>Pending review</span><strong>{stats?.pendingReview ?? 0}</strong></div><div className="admin-card"><span>System status</span><strong><CheckCircle2 size={28} /></strong></div></div>
      <div className="admin-table"><div className="admin-table-head"><span>Work queue</span><span>Owner</span><span>Status</span><span>Next action</span></div><div className="admin-table-row"><span>Customer applications</span><span>MilikiTech team</span><span>Ready for intake</span><span>Connect Supabase table</span></div><div className="admin-table-row"><span>Inventory & serials</span><span>Operations</span><span>Awaiting feed</span><span>Connect stock source</span></div><div className="admin-table-row"><span>Delivery zones</span><span>Fulfilment</span><span>Configured</span><span>Verify county charges</span></div></div>
      <div className="admin-notice"><b>Launch control:</b> this workspace deliberately shows zero records until a real Supabase application table and RLS policies are connected. No customer or KYC data is fabricated in the preview.</div>
    </main>
  </div>;
}
