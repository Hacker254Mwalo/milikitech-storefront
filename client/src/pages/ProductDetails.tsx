import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, ShieldCheck } from "lucide-react";
import { Link, useRoute } from "wouter";
import { calculateFinancing, durationRuleForDepositPercent, FINANCING_CADENCES, GRACE_PERIOD_HOURS, FLAT_LATE_FEE_KES, type Cadence } from "@/lib/financingEngine";
import { categoryLabel, fetchProductBySlug, stockLabel, type Product } from "@/lib/products";
import { addToCart } from "@/lib/cart";

const money = (value: number) => `KES ${Math.round(value).toLocaleString("en-KE")}`;

function ProductGallery({ product }: { product: Product }) {
  const images = product.gallery_images?.length ? product.gallery_images : product.image_url ? [{ url: product.image_url, label: "Product view", caption: "Product image from the live catalog." }] : [];
  const [selected, setSelected] = useState(0);
  const current = images[selected] ?? images[0];
  if (!current) return <div className="product-photo-fallback">MilikiTech catalog image pending</div>;
  return <div className="product-gallery"><div className="product-gallery-main"><img src={current.url} alt={`${product.name} — ${current.label}`} /><span>MilikiTech · Product preview</span></div><div className="product-gallery-thumbs">{images.map((image, index) => <button type="button" key={`${image.url}-${index}`} className={selected === index ? "selected" : ""} onClick={() => setSelected(index)}><img src={image.url} alt={image.label} /><small>{image.label}</small></button>)}</div><p className="auth-hint">{current.caption}</p></div>;
}

export default function ProductDetails() {
  const [, params] = useRoute("/product/:slug");
  const [product, setProduct] = useState<Product | null>(null);
  const [depositPercent, setDepositPercent] = useState(10);
  const [cadence, setCadence] = useState<Cadence>("monthly");
  const [loading, setLoading] = useState(true);
  useEffect(() => { if (!params?.slug) return; fetchProductBySlug(params.slug).then(({ data }) => { setProduct(data); if (data) setDepositPercent(data.minimum_deposit_percent); setLoading(false); }); }, [params?.slug]);
  const months = durationRuleForDepositPercent(depositPercent).months;
  const quote = useMemo(() => product ? calculateFinancing({ cashPrice: product.cash_price_kes, category: product.category, depositPercent, months, annualApr: 36, cadence }) : null, [product, depositPercent, months, cadence]);
  if (loading) return <div className="auth-gate"><div className="auth-gate-card"><ShieldCheck size={28} color="var(--forest)" /><h1>Loading product</h1><p>Fetching the live product record…</p></div></div>;
  if (!product || !quote) return <div className="auth-gate"><div className="auth-gate-card"><h1>Product not found</h1><p>This product is unavailable or no longer active.</p><Link className="button button-primary" href="/shop">Back to shop</Link></div></div>;
  return <div className="storefront"><header className="store-header"><div className="container store-header-inner"><Link className="wordmark" href="/">MilikiTech</Link><Link className="account-link" href="/shop"><ArrowLeft size={15} /> Shop</Link></div></header><main className="product-detail"><div className="container"><div className="product-detail-grid"><div><ProductGallery product={product} /></div><section><span className="section-kicker">{categoryLabel(product.category)} · {product.brand}</span><h1>{product.name}</h1><p className="product-description">{product.description}</p><div className="product-meta-line"><span>{product.condition}</span><span>{product.stock_quantity > 0 ? `${product.stock_quantity} available` : "Sourced and prepared on order"}</span></div><div className={`stock-badge stock-${product.stock_status} product-stock`}><span />{stockLabel(product.stock_status)}</div><div className="product-price"><span>Cash price</span><strong>{money(product.cash_price_kes)}</strong></div><div className="product-finance"><h2>Cash or Lipa Pole Pole</h2><label className="field-label">Deposit <b>{depositPercent}%</b><input type="range" min={product.minimum_deposit_percent} max="50" step="1" value={depositPercent} onChange={(e) => setDepositPercent(Number(e.target.value))} /></label><p className="auth-hint">{durationRuleForDepositPercent(depositPercent).label}</p><div className="term-buttons">{FINANCING_CADENCES.map((item) => <button type="button" key={item.value} className={cadence === item.value ? "selected" : ""} onClick={() => setCadence(item.value)}>{item.label}</button>)}</div><div className="summary-ledger"><div><span>Deposit</span><b>{money(quote.deposit)}</b></div><div><span>{cadence} payment</span><b>{money(quote.periodicPayment)}</b></div><div><span>Term</span><b>{months} months</b></div><div><span>Total payable</span><b>{money(quote.totalPayable)}</b></div></div><p className="trust-note"><ShieldCheck size={14} /> 48-hour grace period. Flat late fee: {money(FLAT_LATE_FEE_KES)}.</p><div className="retail-actions"><Link className="retail-cta" href={`/cart`} onClick={() => addToCart(product)}>Buy Cash Now <ArrowRight size={16} /></Link><Link className="button button-primary" href={`/apply?product=${product.slug}`}>Apply for Lipa Pole Pole <ArrowRight size={16} /></Link></div><small className="no-payment">Approval comes before payment. Payment collection remains disabled until the first paying client.</small></div></section></div><section className="product-specs"><span className="section-kicker">Catalog record</span><h2>What is included</h2><div className="spec-grid">{Object.entries(product.specs ?? {}).map(([key, value]) => <div key={key}><span>{key.replaceAll("_", " ")}</span><b>{value}</b></div>)}</div></section></div></main></div>;
}
