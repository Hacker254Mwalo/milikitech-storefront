import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { ArrowLeft, FileCheck2, ShieldCheck, Upload } from "lucide-react";
import { Link, useLocation } from "wouter";
import { supabase, supabaseConfigured } from "@/lib/supabase";

const DRAFT_KEY = "miliki:parts-request:draft";
const counties = ["Nairobi", "Mombasa", "Kisumu", "Nakuru", "Uasin Gishu", "Nyeri", "Kiambu", "Machakos", "Kajiado", "Meru", "Other county"];
const categories = [["ebike", "E-Bike"], ["laptop", "Laptop"], ["iphone", "iPhone"], ["galaxy", "Samsung Galaxy"]] as const;
const parts = [["battery", "Battery"], ["charger", "Charger"], ["tire_brake", "Tire / brake"], ["screen", "Screen"], ["keyboard", "Keyboard"], ["cable", "Cable"], ["other", "Other"]] as const;

type FormState = { asset_category: string; device_model: string; part_needed: string; quantity: number; description: string; county: string };
const initialForm: FormState = { asset_category: "ebike", device_model: "", part_needed: "battery", quantity: 1, description: "", county: "Nairobi" };

export default function PartsRequest() {
  const [, navigate] = useLocation();
  const [form, setForm] = useState<FormState>(initialForm);
  const [photo, setPhoto] = useState<File | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [busy, setBusy] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    try { const draft = sessionStorage.getItem(DRAFT_KEY); if (draft) setForm({ ...initialForm, ...JSON.parse(draft) }); } catch { /* ignore invalid local draft */ }
    supabase?.auth.getSession().then(({ data }) => { setUserId(data.session?.user.id ?? null); setBusy(false); });
  }, []);

  const update = (key: keyof FormState, value: string | number) => setForm((current) => ({ ...current, [key]: value }));
  const choosePhoto = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    if (file && (file.size > 5 * 1024 * 1024 || !file.type.startsWith("image/"))) { setError("Choose an image under 5 MB."); return; }
    setError(""); setPhoto(file);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault(); setError("");
    if (!supabaseConfigured || !supabase) return setError("Parts requests are being connected. Please try again shortly.");
    if (!userId) { sessionStorage.setItem(DRAFT_KEY, JSON.stringify(form)); navigate("/login?next=/parts-request"); return; }
    if (form.description.trim().length < 5 || !form.device_model.trim()) return setError("Add the device model and a short description so our team can quote accurately.");
    setSaving(true);
    const result = await supabase.from("spare_requests").insert({ ...form, device_model: form.device_model.trim(), description: form.description.trim(), user_id: userId }).select("id").single();
    if (result.error || !result.data) { setSaving(false); return setError("We could not create the request. Please check your details and try again."); }
    if (photo) {
      const safeName = photo.name.toLowerCase().replace(/[^a-z0-9._-]/g, "-");
      const path = `${userId}/${crypto.randomUUID()}-${safeName}`;
      const uploaded = await supabase.storage.from("parts-attachments").upload(path, photo, { contentType: photo.type, upsert: false });
      if (!uploaded.error) await supabase.from("spare_requests").update({ photo_key: path }).eq("id", result.data.id).eq("user_id", userId);
    }
    sessionStorage.removeItem(DRAFT_KEY); navigate(`/portal/parts/${result.data.id}`);
  };

  if (busy) return <div className="auth-gate"><div className="auth-gate-card"><ShieldCheck size={28} color="var(--forest)" /><h1>Preparing your request</h1><p>Checking your secure account session…</p></div></div>;
  return <div className="admin-shell"><header className="admin-header"><Link className="admin-link" href="/"><ArrowLeft size={14} /> Storefront</Link><strong className="wordmark">Request a genuine part</strong><span className="admin-kicker">Account protected</span></header><main className="admin-main"><span className="admin-kicker"><FileCheck2 size={14} /> Parts desk</span><h1>Get the right replacement.</h1><p>Request genuine batteries, chargers, screens, and parts for E-Bikes, Laptops, iPhones & Samsung Galaxy. Create an account or sign in so our admin team can quote you and reply directly inside your portal.</p><div className="portal-layout"><section className="admin-card"><form onSubmit={submit} className="auth-form"><div className="plan-row"><label className="field-label">Asset category<select className="profile-input" value={form.asset_category} onChange={(e) => update("asset_category", e.target.value)}>{categories.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label><label className="field-label">Part needed<select className="profile-input" value={form.part_needed} onChange={(e) => update("part_needed", e.target.value)}>{parts.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label></div><label className="field-label">Device or asset model<input className="profile-input" value={form.device_model} onChange={(e) => update("device_model", e.target.value)} placeholder="e.g. City Lite 250W or Galaxy A-Series" required /></label><div className="plan-row"><label className="field-label">Quantity<input className="profile-input" type="number" min="1" max="99" value={form.quantity} onChange={(e) => update("quantity", Number(e.target.value))} /></label><label className="field-label">County<select className="profile-input" value={form.county} onChange={(e) => update("county", e.target.value)}>{counties.map((county) => <option key={county}>{county}</option>)}</select></label></div><label className="field-label">What do you need help with?<textarea className="profile-input" rows={5} value={form.description} onChange={(e) => update("description", e.target.value)} placeholder="Describe the fault, size, colour, serial/IMEI or any compatibility details." required /></label><label className="field-label">Optional photo<input className="profile-input" type="file" accept="image/*" onChange={choosePhoto} /><small className="auth-hint"><Upload size={12} /> Private image upload, maximum 5 MB.</small></label>{error && <p className="auth-error">{error}</p>}<button className="auth-submit" disabled={saving}>{saving ? "Submitting request…" : userId ? "Submit parts request" : "Sign in to submit"}</button></form></section><aside className="admin-card apply-side"><ShieldCheck size={25} color="var(--forest)" /><h2>Approve first</h2><p>Every request receives a unique #SP code. Our team confirms fit, part price and county delivery before any payment is requested.</p><p className="auth-hint">Need help? Your conversation and quote stay inside your secure portal.</p></aside></div></main></div>;
}
