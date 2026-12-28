import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, CheckCircle2, FileCheck2, ShieldCheck } from "lucide-react";
import { Link } from "wouter";
import {
  calculateFinancing,
  durationRuleForDepositPercent,
  FINANCING_CADENCES,
  FLAT_LATE_FEE_KES,
  GRACE_PERIOD_HOURS,
  type Cadence,
} from "@/lib/financingEngine";
import { fetchProductBySlug, type Product } from "@/lib/products";
import { normalizeKenyanPhone, supabase, supabaseConfigured } from "@/lib/supabase";
import { carrierLabel, carriersForHub, countyOptions, deliveryHubs, type DeliveryCarrier } from "@/lib/delivery";

const counties = ["Nairobi", "Mombasa", "Kisumu", "Nakuru", "Uasin Gishu", "Nyeri", "Kiambu", "Machakos", "Kajiado", "Meru", "Other county"];
const money = (value: number) => `KES ${Math.round(value).toLocaleString("en-KE")}`;
const ACCEPTED_MIME = ["image/jpeg", "image/png", "application/pdf"];
const MAX_FILE_BYTES = 5 * 1024 * 1024;
type DocumentType = "national_id_front" | "national_id_back" | "mpesa_statement";
const documentFields: Array<{ type: DocumentType; label: string }> = [
  { type: "national_id_front", label: "National ID — front" },
  { type: "national_id_back", label: "National ID — back" },
  { type: "mpesa_statement", label: "M-Pesa statement" },
];

export default function Apply() {
  const [product, setProduct] = useState<Product | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const defaultDelivery = deliveryHubs.find((hub) => hub.county === "Nairobi") ?? deliveryHubs[0];
  const [form, setForm] = useState({ name: "", phone: "", county: "Nairobi", hub: "", address: "", notes: "" });
  const [deliveryCounty, setDeliveryCounty] = useState(defaultDelivery.county);
  const [deliveryHub, setDeliveryHub] = useState(defaultDelivery.pickupTown);
  const [deliveryCarrier, setDeliveryCarrier] = useState<DeliveryCarrier>(carriersForHub(defaultDelivery)[0] ?? "g4s");
  const [depositPercent, setDepositPercent] = useState(10);
  const [cadence, setCadence] = useState<Cadence>("monthly");
  const [documents, setDocuments] = useState<Partial<Record<DocumentType, File>>>({});
  const [busy, setBusy] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    let slug = params.get("product");
    try { if (!slug) slug = JSON.parse(localStorage.getItem("miliki:selected-product") ?? "{}").slug ?? null; } catch { /* ignore malformed local state */ }
    Promise.all([
      slug ? fetchProductBySlug(slug) : Promise.resolve({ data: null }),
      supabase?.auth.getUser() ?? Promise.resolve({ data: { user: null } }),
    ]).then(async ([productResult, authResult]) => {
      setProduct(productResult.data);
      const user = authResult.data.user;
      if (user && supabase) {
        setUserId(user.id);
        const profile = await supabase.from("profiles").select("full_name,phone_e164,county,delivery_hub,delivery_address").eq("id", user.id).single();
        if (profile.data) setForm({ name: profile.data.full_name, phone: profile.data.phone_e164 ?? "", county: profile.data.county ?? "Nairobi", hub: profile.data.delivery_hub ?? "", address: profile.data.delivery_address ?? "", notes: "" });
      }
      setBusy(false);
    });
  }, []);

  const months = durationRuleForDepositPercent(depositPercent).months;
  const quote = useMemo(() => product ? calculateFinancing({ cashPrice: product.cash_price_kes, category: product.category, depositPercent, months, annualApr: 36, cadence }) : null, [product, depositPercent, months, cadence]);

  const onFile = (type: DocumentType, file?: File) => {
    if (!file) return;
    if (!ACCEPTED_MIME.includes(file.type)) return setError("KYC files must be PDF, JPG, or PNG files.");
    if (file.size > MAX_FILE_BYTES) return setError("Each KYC file must be 5 MB or smaller.");
    setError("");
    setDocuments((current) => ({ ...current, [type]: file }));
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    const phone = normalizeKenyanPhone(form.phone);
    if (!userId || !supabase || !product || !quote) return setError("Please sign in before submitting an application.");
    if (!form.name.trim() || !phone || !form.county || !deliveryCounty || !deliveryHub || !deliveryCarrier) return setError("Complete your name, phone, residence county, delivery county, pickup hub and carrier.");
    if (!documents.national_id_front || !documents.national_id_back || !documents.mpesa_statement) return setError("Upload the front and back of your National ID and your M-Pesa statement.");
    setSubmitting(true);
    const { data: serverQuote, error: quoteError } = await supabase.rpc("create_secure_application", {
      p_product_slug: product.slug,
      p_deposit_percent: depositPercent,
      p_cadence: cadence,
      p_full_name: form.name.trim(),
      p_phone_e164: phone,
      p_county: form.county,
      p_delivery_county: deliveryCounty,
      p_delivery_hub: deliveryHub,
      p_delivery_carrier: deliveryCarrier,
      p_delivery_address: form.address.trim(),
      p_notes: form.notes.trim(),
    });
    if (quoteError || !serverQuote?.application_id) { setSubmitting(false); return setError(quoteError?.message ?? "We could not validate your financing quote."); }
    const applicationId = serverQuote.application_id as string;
    for (const { type } of documentFields) {
      const file = documents[type]!;
      const path = `${userId}/${applicationId}/${type}-${crypto.randomUUID()}.${file.name.split(".").pop()?.toLowerCase() ?? "bin"}`;
      const upload = await supabase.storage.from("kyc-documents").upload(path, file, { contentType: file.type, upsert: false });
      if (upload.error) { setSubmitting(false); return setError(`Could not upload ${type.replaceAll("_", " ")}. Please try again.`); }
      const metadata = await supabase.from("application_documents").insert({ application_id: applicationId, user_id: userId, document_type: type, storage_path: path, mime_type: file.type, size_bytes: file.size });
      if (metadata.error) { setSubmitting(false); return setError("Your documents uploaded but could not be linked to the application. Please contact support before retrying."); }
    }
    setSubmitting(false);
    setSubmitted(true);
  };

  if (!supabaseConfigured) return <div className="auth-gate"><div className="auth-gate-card"><FileCheck2 size={28} color="var(--forest)" /><h1>Application setup</h1><p>Add the Supabase environment keys to enable secure application submission.</p><Link href="/signup" className="auth-link">Create an account</Link></div></div>;
  if (busy) return <div className="auth-gate"><div className="auth-gate-card"><ShieldCheck size={28} color="var(--forest)" /><h1>Preparing application</h1><p>Loading your selected product…</p></div></div>;
  if (!product || !quote) return <div className="auth-gate"><div className="auth-gate-card"><h1>Product unavailable</h1><p>Choose an active product from the shop before applying.</p><Link href="/shop" className="button button-primary">Open shop</Link></div></div>;
  if (submitted) return <div className="auth-gate"><div className="auth-gate-card"><CheckCircle2 size={32} color="var(--forest)" /><h1>Application received</h1><p>Our team will review your details and confirm the offer before any deposit is requested.</p><Link href="/portal" className="button button-primary">Open my portal</Link></div></div>;

  return <div className="admin-shell"><header className="admin-header"><Link className="admin-link" href="/shop"><ArrowLeft size={14} /> Shop</Link><strong className="wordmark">MilikiTech Application</strong><span className="admin-kicker">Approve first</span></header><main className="admin-main"><span className="admin-kicker">Secure application</span><h1>Let’s prepare your plan.</h1><p>Your final price and quote are rechecked securely by Supabase when you submit.</p><div className="apply-layout"><section className="admin-card"><h2>{product.name}</h2><p>{product.description}</p><div className="apply-quote"><span>Deposit from</span><strong>{money(quote.deposit)}</strong><span>{months}-month plan · {money(quote.periodicPayment)} {cadence}</span><small>{durationRuleForDepositPercent(depositPercent).label}</small></div><form onSubmit={submit} className="auth-form"><label className="field-label">Deposit percentage<select className="profile-input" value={depositPercent} onChange={e => setDepositPercent(Number(e.target.value))}>{[10, 15, 20, 25, 30, 40, 50].map(value => <option key={value} value={value}>{value}%</option>)}</select></label><label className="field-label">Repayment cadence<select className="profile-input" value={cadence} onChange={e => setCadence(e.target.value as Cadence)}>{FINANCING_CADENCES.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label><label className="field-label">Full name<input className="profile-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required /></label><label className="field-label">Kenyan phone<input className="profile-input" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} required placeholder="0712 345 678" /></label><label className="field-label">County<select className="profile-input" value={form.county} onChange={e => setForm({ ...form, county: e.target.value })}>{counties.map(county => <option key={county}>{county}</option>)}</select></label><label className="field-label">Delivery county<select className="profile-input" value={deliveryCounty} onChange={e => { const next = deliveryHubs.find(hub => hub.county === e.target.value) ?? deliveryHubs[0]; setDeliveryCounty(next.county); setDeliveryHub(next.pickupTown); setDeliveryCarrier(carriersForHub(next)[0] ?? "g4s"); }}>{countyOptions.map(county => <option key={county}>{county}</option>)}</select></label><label className="field-label">Pickup hub / town<select className="profile-input" value={deliveryHub} onChange={e => setDeliveryHub(e.target.value)}>{deliveryHubs.filter(hub => hub.county === deliveryCounty).map(hub => <option key={hub.pickupTown} value={hub.pickupTown}>{hub.pickupTown}</option>)}</select></label><label className="field-label">Preferred carrier<select className="profile-input" value={deliveryCarrier} onChange={e => setDeliveryCarrier(e.target.value as DeliveryCarrier)}>{carriersForHub(deliveryHubs.find(hub => hub.county === deliveryCounty && hub.pickupTown === deliveryHub)).map(carrier => <option key={carrier} value={carrier}>{carrierLabel(carrier)}</option>)}</select></label><p className="auth-hint">{deliveryHubs.find(hub => hub.county === deliveryCounty && hub.pickupTown === deliveryHub)?.transitWindow ?? "Transit confirmed before dispatch"} · Original National ID required at branch pickup. Bulky e-bike freight confirmed before dispatch.</p><label className="field-label">Delivery address<input className="profile-input" value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} placeholder="Estate, building or landmark" /></label>{documentFields.map(field => <label className="field-label" key={field.type}>{field.label}<input className="profile-input" type="file" accept="image/jpeg,image/png,application/pdf" onChange={e => onFile(field.type, e.target.files?.[0])} required /><small>PDF, JPG or PNG · max 5 MB {documents[field.type] ? `· ${documents[field.type]!.name}` : ""}</small></label>)}<label className="field-label">Anything we should know? <textarea className="profile-input" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} rows={3} /></label>{!userId && <p className="auth-error">Sign in or create an account before submitting your application.</p>}{error && <p className="auth-error">{error}</p>}<button className="auth-submit" disabled={!userId || submitting}>{submitting ? "Securing application…" : "Submit application"}</button></form></section><aside className="admin-card apply-side"><ShieldCheck size={25} color="var(--forest)" /><h2>Secure review</h2><p>Your ID and M-Pesa statement are stored in a private bucket. Only authorized staff can create signed review links.</p><div className="summary-ledger"><div><span>Grace period</span><b>{GRACE_PERIOD_HOURS} hours</b></div><div><span>Late fee</span><b>{money(FLAT_LATE_FEE_KES)} flat</b></div></div><p>After {GRACE_PERIOD_HOURS} hours past a due date, the flat late fee applies according to the final approved agreement.</p>{!userId && <Link href="/signup" className="button button-primary">Create account</Link>}</aside></div></main></div>;
}
