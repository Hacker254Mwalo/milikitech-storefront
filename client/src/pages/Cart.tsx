import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, CheckCircle2, Minus, Plus, ShieldCheck, Trash2 } from "lucide-react";
import { Link, useLocation } from "wouter";
import { addToCart, cartCount, clearCart, getCart, onCartChange, removeFromCart, updateCartQuantity, type CartItem } from "@/lib/cart";
import { carrierLabel, carriersForHub, countyOptions, deliveryHubs, type DeliveryCarrier } from "@/lib/delivery";
import { normalizeKenyanPhone, supabase, supabaseConfigured } from "@/lib/supabase";

const money = (value: number) => `KES ${Math.round(value).toLocaleString("en-KE")}`;
const defaultHub = deliveryHubs.find((hub) => hub.county === "Nairobi") ?? deliveryHubs[0];

export default function Cart() {
  const [, navigate] = useLocation();
  const [items, setItems] = useState<CartItem[]>([]);
  const [deliveryCounty, setDeliveryCounty] = useState(defaultHub.county);
  const [deliveryHub, setDeliveryHub] = useState(defaultHub.pickupTown);
  const [deliveryCarrier, setDeliveryCarrier] = useState<DeliveryCarrier>(carriersForHub(defaultHub)[0] ?? "g4s");
  const [address, setAddress] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const sync = () => setItems(getCart());
    sync();
    return onCartChange(sync);
  }, []);

  const subtotal = useMemo(() => items.reduce((total, item) => total + item.product.cash_price_kes * item.quantity, 0), [items]);
  const selectedHub = deliveryHubs.find((hub) => hub.county === deliveryCounty && hub.pickupTown === deliveryHub) ?? defaultHub;

  const changeCounty = (county: string) => {
    const next = deliveryHubs.find((hub) => hub.county === county) ?? defaultHub;
    setDeliveryCounty(next.county);
    setDeliveryHub(next.pickupTown);
    setDeliveryCarrier(carriersForHub(next)[0] ?? "g4s");
  };

  const submitOrder = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    if (!supabase || !supabaseConfigured) return setError("Checkout is not configured yet.");
    const session = await supabase.auth.getSession();
    if (!session.data.session) return navigate("/login?next=/cart");
    if (!items.length) return setError("Your cart is empty.");
    setSubmitting(true);
    const response = await fetch("/api/checkout", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${session.data.session.access_token}` },
      body: JSON.stringify({ items: items.map((item) => ({ product_id: item.product.id, quantity: item.quantity })), delivery_county: deliveryCounty, delivery_hub: deliveryHub, delivery_carrier: deliveryCarrier, delivery_address: address.trim() || null }),
    });
    const result = await response.json().catch(() => ({}));
    setSubmitting(false);
    if (!response.ok) return setError(result.error ?? "We could not create the order. Please try again.");
    clearCart();
    setSubmitted(result.order_ref ?? result.order_id);
  };

  if (!supabaseConfigured) return <div className="auth-gate"><div className="auth-gate-card"><ShieldCheck size={28} color="var(--forest)" /><h1>Checkout setup</h1><p>Add the Supabase browser keys to enable account checkout.</p><Link href="/shop" className="button button-primary">Back to shop</Link></div></div>;
  if (submitted) return <div className="auth-gate"><div className="auth-gate-card"><CheckCircle2 size={32} color="var(--forest)" /><h1>Order received</h1><p>Your order reference is <strong>{submitted}</strong>. Our team will confirm stock, delivery and the next step before any payment is requested.</p><Link href="/portal" className="button button-primary">Open my portal</Link></div></div>;

  return <div className="admin-shell"><header className="admin-header"><Link className="admin-link" href="/shop"><ArrowLeft size={14} /> Shop</Link><strong className="wordmark">MilikiTech Checkout</strong><span className="admin-kicker">Approve first</span></header><main className="admin-main"><span className="admin-kicker">Your cart · {cartCount(items)} item{cartCount(items) === 1 ? "" : "s"}</span><h1>Review your order.</h1><p>We verify live product pricing and stock on the server before creating your order.</p>{!items.length ? <section className="admin-card"><h2>Your cart is empty</h2><p className="auth-hint">Choose a live product, then return here to complete your delivery request.</p><Link href="/shop" className="button button-primary">Browse products</Link></section> : <div className="portal-layout"><section className="admin-card"><h2>Items</h2><div className="admin-product-list">{items.map((item) => <div className="parts-queue-row" key={item.product.id}><span><b>{item.product.name}</b><small>{money(item.product.cash_price_kes)} each · {item.product.stock_status === "ready_to_dispatch" ? "Ready to Dispatch" : item.product.stock_status === "prep_on_order" ? "Prep on Order" : "Out of Stock"}</small></span><span className="retail-actions"><button className="cart-cta" type="button" aria-label={`Decrease ${item.product.name}`} onClick={() => updateCartQuantity(item.product.id, item.quantity - 1)}><Minus size={14} /></button><strong>{item.quantity}</strong><button className="cart-cta" type="button" aria-label={`Increase ${item.product.name}`} onClick={() => addToCart(item.product)}><Plus size={14} /></button><button className="cart-cta" type="button" aria-label={`Remove ${item.product.name}`} onClick={() => removeFromCart(item.product.id)}><Trash2 size={14} /></button></span></div>)}</div><div className="summary-ledger"><div><span>Server-verified subtotal</span><b>{money(subtotal)}</b></div></div></section><section className="admin-card"><h2>Delivery & confirmation</h2><form onSubmit={submitOrder} className="auth-form"><label className="field-label">Delivery county<select className="profile-input" value={deliveryCounty} onChange={(event) => changeCounty(event.target.value)}>{countyOptions.map((county) => <option key={county}>{county}</option>)}</select></label><label className="field-label">Pickup hub / town<select className="profile-input" value={deliveryHub} onChange={(event) => { setDeliveryHub(event.target.value); const hub = deliveryHubs.find((candidate) => candidate.county === deliveryCounty && candidate.pickupTown === event.target.value); setDeliveryCarrier(carriersForHub(hub)[0] ?? "g4s"); }}>{deliveryHubs.filter((hub) => hub.county === deliveryCounty).map((hub) => <option key={hub.pickupTown}>{hub.pickupTown}</option>)}</select></label><label className="field-label">Preferred carrier<select className="profile-input" value={deliveryCarrier} onChange={(event) => setDeliveryCarrier(event.target.value as DeliveryCarrier)}>{carriersForHub(selectedHub).map((carrier) => <option key={carrier} value={carrier}>{carrierLabel(carrier)}</option>)}</select></label><p className="auth-hint">{selectedHub.transitWindow} · Original National ID required at branch pickup. Bulky e-bike freight confirmed before dispatch.</p><label className="field-label">Delivery address<input className="profile-input" value={address} onChange={(event) => setAddress(event.target.value)} placeholder="Estate, building or landmark" /></label><p className="auth-hint"><ShieldCheck size={13} /> Payment collection is disabled until the first paying client. This checkout records your order request only.</p>{error && <p className="auth-error">{error}</p>}<button className="auth-submit" disabled={submitting}>{submitting ? "Securing order…" : "Confirm order request"}</button></form></section></div>}</main></div>;
}
