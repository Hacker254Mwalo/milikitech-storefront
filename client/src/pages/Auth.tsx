import { useEffect, useState } from "react";
import { Eye, EyeOff, LockKeyhole, Mail, Phone, ShieldCheck, UserRound } from "lucide-react";
import { Link, useLocation } from "wouter";
import { isValidEmail, normalizeKenyanPhone, supabase, supabaseConfigured } from "@/lib/supabase";

function explainAuthError(message: string, fallback: string) {
  const normalized = message.toLowerCase();
  if (normalized.includes("already registered") || normalized.includes("already exists") || normalized.includes("user already")) return "This email is already registered. Sign in instead or use Forgot password.";
  if (normalized.includes("invalid api key") || normalized.includes("project not found") || normalized.includes("failed to fetch")) return "Account service is temporarily unavailable. Please refresh and try again; if it continues, contact MilikiTech support.";
  if (normalized.includes("rate limit") || normalized.includes("too many")) return "Too many attempts. Please wait a few minutes and try again.";
  if (normalized.includes("password")) return "Supabase rejected this password. Use at least 8 characters with a capital letter, number and symbol.";
  if (normalized.includes("redirect") || normalized.includes("url")) return "This site is not yet approved in the account security settings. Please contact MilikiTech support.";
  const safeMessage = message.replace(/https?:\/\/\S+/gi, "[link hidden]").replace(/Bearer\s+\S+/gi, "[token hidden]").trim();
  return safeMessage ? `${fallback} (${safeMessage})` : fallback;
}

function AuthShell({ children, title, subtitle }: { children: React.ReactNode; title: string; subtitle: string }) {
  return <main className="auth-page"><div className="auth-card"><Link href="/" className="auth-brand">MilikiTech</Link><div className="auth-heading"><ShieldCheck size={22} /><div><h1>{title}</h1><p>{subtitle}</p></div></div>{children}</div></main>;
}

function Field({ label, icon, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { label: string; icon: React.ReactNode }) {
  return <label className="auth-field"><span>{label}</span><div className="auth-input"><i>{icon}</i><input {...props} /></div></label>;
}

export function Signup() {
  const [, navigate] = useLocation();
  const next = new URLSearchParams(window.location.search).get("next") || "/portal";
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "", confirm: "" });
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const strength = [form.password.length >= 8, /[A-Z]/.test(form.password), /\d/.test(form.password), /[^A-Za-z0-9]/.test(form.password)].filter(Boolean).length;
  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); setError("");
    const phone = normalizeKenyanPhone(form.phone);
    if (!form.name.trim() || !isValidEmail(form.email) || !phone) return setError("Enter your name, a valid email and a Kenyan number such as 0712 345 678.");
    if (form.password.length < 8 || strength < 3) return setError("Use at least 8 characters with a capital letter, number and symbol.");
    if (form.password !== form.confirm) return setError("Passwords do not match.");
    if (!supabase) return setError("Account setup is being connected. Please use the contact details on the storefront for now.");
    setBusy(true);
    const { data: signUpData, error: signUpError } = await supabase.auth.signUp({ email: form.email.trim().toLowerCase(), password: form.password, options: { data: { full_name: form.name.trim(), phone_e164: phone } } });
    setBusy(false);
    if (signUpError) return setError(explainAuthError(signUpError.message, "We could not create your account. Please check your details and try again."));
    if (!signUpData.session) return setError("Account created. Check your email to confirm the account, then sign in to continue.");
    navigate(next);
  };
  const google = async () => { if (!supabase) return setError("Google sign-in will appear after Supabase OAuth is configured."); await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${window.location.origin}/portal` } }); };
  return <AuthShell title="Create your account" subtitle="Save plans, apply once and follow delivery from one secure account."><form onSubmit={submit} className="auth-form"><Field label="Full name" icon={<UserRound size={15} />} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} autoComplete="name" required placeholder="Your full name" /><Field label="Email address" icon={<Mail size={15} />} value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} type="email" autoComplete="email" required placeholder="you@example.com" /><Field label="Kenyan phone number" icon={<Phone size={15} />} value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} autoComplete="tel" required placeholder="0712 345 678 or +254712345678" /><Field label="Password" icon={<LockKeyhole size={15} />} value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} type={show ? "text" : "password"} autoComplete="new-password" required placeholder="At least 8 characters" /><button type="button" className="password-toggle" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"}>{show ? <EyeOff size={15} /> : <Eye size={15} />}</button><div className="strength-meter"><span className={strength > 0 ? "on" : ""} /><span className={strength > 1 ? "on" : ""} /><span className={strength > 2 ? "on" : ""} /><span className={strength > 3 ? "on" : ""} /><small>{strength < 3 ? "Add a capital letter, number and symbol" : "Strong password"}</small></div><Field label="Confirm password" icon={<LockKeyhole size={15} />} value={form.confirm} onChange={e => setForm({ ...form, confirm: e.target.value })} type={show ? "text" : "password"} autoComplete="new-password" required placeholder="Repeat your password" />{error && <p className="auth-error">{error}</p>}<button className="auth-submit" disabled={busy}>{busy ? "Creating account…" : "Create account"}</button><button type="button" className="google-button" onClick={google}>Continue with Google</button>{!supabaseConfigured && <p className="auth-hint">Google and account storage activate after the Supabase environment keys are added.</p>}<p className="auth-switch">Already have an account? <Link href="/login">Sign in</Link></p></form></AuthShell>;
}

export function Login() {
  const [, navigate] = useLocation();
  const next = new URLSearchParams(window.location.search).get("next") || "/portal";
  const [identifier, setIdentifier] = useState(""); const [password, setPassword] = useState(""); const [show, setShow] = useState(false); const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  const submit = async (event: React.FormEvent) => { event.preventDefault(); setError(""); if (!supabase) return setError("Account sign-in is being connected. Please try again shortly."); setBusy(true); const phone = normalizeKenyanPhone(identifier); let result; if (phone) { result = await fetch("/api/auth/phone-login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ phone, password }) }).then(async response => ({ data: response.ok ? (await response.json()).session : null, error: response.ok ? null : new Error("Invalid login credentials") })); } else if (isValidEmail(identifier)) { result = await supabase.auth.signInWithPassword({ email: identifier.trim().toLowerCase(), password }); } else result = { data: null, error: new Error("Invalid login credentials") }; setBusy(false); if (result.error || !result.data) return setError("Invalid login credentials"); if (phone) await supabase.auth.setSession(result.data); navigate(next); };
  return <AuthShell title="Sign in to MilikiTech" subtitle="Use your email or Kenyan phone number to continue."><form onSubmit={submit} className="auth-form"><Field label="Email or Kenyan phone" icon={<UserRound size={15} />} value={identifier} onChange={e => setIdentifier(e.target.value)} autoComplete="username" required placeholder="Email or 0712 345 678" /><Field label="Password" icon={<LockKeyhole size={15} />} value={password} onChange={e => setPassword(e.target.value)} type={show ? "text" : "password"} autoComplete="current-password" required placeholder="Your password" /><button type="button" className="password-toggle" onClick={() => setShow(!show)}>{show ? <EyeOff size={15} /> : <Eye size={15} />}</button>{error && <p className="auth-error">{error}</p>}<button className="auth-submit" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button><Link href="/forgot-password" className="auth-link">Forgot password?</Link><p className="auth-switch">New to MilikiTech? <Link href={`/signup?next=${encodeURIComponent(next)}`}>Create an account</Link></p></form></AuthShell>;
}

export function ForgotPassword() {
  const [email, setEmail] = useState(""); const [sent, setSent] = useState(false); const [error, setError] = useState("");
  const submit = async (event: React.FormEvent) => { event.preventDefault(); setError(""); if (!supabase || !isValidEmail(email)) return setError("Enter the email used for your account."); const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), { redirectTo: `${window.location.origin}/account/password` }); if (resetError) return setError("We could not send the reset email. Please try again."); setSent(true); };
  return <AuthShell title="Reset your password" subtitle="We will send a secure reset link to your email."><form onSubmit={submit} className="auth-form">{sent ? <div className="auth-success">Check your inbox for a password reset link.</div> : <><Field label="Email address" icon={<Mail size={15} />} value={email} onChange={e => setEmail(e.target.value)} type="email" autoComplete="email" required placeholder="you@example.com" />{error && <p className="auth-error">{error}</p>}<button className="auth-submit">Send reset link</button></>}<p className="auth-switch"><Link href="/login">Back to sign in</Link></p></form></AuthShell>;
}
