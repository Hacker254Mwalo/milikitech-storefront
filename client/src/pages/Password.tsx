import { useState } from "react";
import { LockKeyhole, ShieldCheck } from "lucide-react";
import { Link, useLocation } from "wouter";
import { supabase, supabaseConfigured } from "@/lib/supabase";

export default function Password() {
  const [, navigate] = useLocation();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); setError(""); setMessage("");
    if (password.length < 8 || !/[A-Z]/.test(password) || !/\d/.test(password) || !/[^A-Za-z0-9]/.test(password)) return setError("Use at least 8 characters with a capital letter, number and symbol.");
    if (password !== confirm) return setError("Passwords do not match.");
    if (!supabase) return setError("Account setup is not configured yet.");
    setBusy(true); const { error: updateError } = await supabase.auth.updateUser({ password }); setBusy(false);
    if (updateError) return setError("This reset link has expired. Request a new one and try again.");
    setMessage("Password updated. You can now continue to your portal.");
    setTimeout(() => navigate("/portal"), 900);
  };
  if (!supabaseConfigured) return <main className="auth-page"><div className="auth-card"><ShieldCheck size={28} color="var(--forest)" /><h1>Password setup</h1><p className="auth-heading"><span>Supabase account setup is required.</span></p><Link href="/login" className="auth-link">Back to sign in</Link></div></main>;
  return <main className="auth-page"><div className="auth-card"><Link href="/" className="auth-brand">MilikiTech</Link><div className="auth-heading"><ShieldCheck size={22} /><div><h1>Choose a new password</h1><p>Use a strong password to protect your applications and delivery details.</p></div></div><form className="auth-form" onSubmit={submit}><label className="auth-field"><span>New password</span><div className="auth-input"><i><LockKeyhole size={15} /></i><input value={password} onChange={e => setPassword(e.target.value)} type="password" autoComplete="new-password" required /></div></label><label className="auth-field"><span>Confirm password</span><div className="auth-input"><i><LockKeyhole size={15} /></i><input value={confirm} onChange={e => setConfirm(e.target.value)} type="password" autoComplete="new-password" required /></div></label>{error && <p className="auth-error">{error}</p>}{message && <p className="auth-success">{message}</p>}<button className="auth-submit" disabled={busy}>{busy ? "Updating…" : "Update password"}</button></form></div></main>;
}
