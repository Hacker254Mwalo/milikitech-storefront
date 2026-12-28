import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, ShieldCheck } from "lucide-react";
import { Link, useRoute } from "wouter";
import { calculateFinancing } from "@/lib/financingEngine";
import { categoryLabel, fetchProductBySlug, stockLabel, type Product } from "@/lib/products";
import { addToCart } from "@/lib/cart";
import { PhotoSlot } from "@/pages/Home";

const money = (value: number) => `KES ${Math.round(value).toLocaleString("en-KE")}`;

export default function ProductDetails() {
  const [, params] = useRoute("/product/:slug");
  const [product, setProduct] = useState<Product | null>(null);
  const [depositPercent, setDepositPercent] = useState(10);
  const [months, setMonths] = useState(12);
  const [loading, setLoading] = useState(true);
  useEffect(() => { if (!params?.slug) return; fetchProductBySlug(params.slug).then(({ data }) => { setProduct(data); if (data) setDepositPercent(data.minimum_deposit_percent); setLoading(false); }); }, [params?.slug]);
  const quote = useMemo(() => product ? calculateFinancing({ cashPrice: product.cash_price_kes, category: product.category, depositPercent, months, annualApr: 36 }) : null, [product, depositPercent, months]);
  if (loading) return <div className="auth-gate"><div className="auth-gate-card"><ShieldCheck size={28} color="var(--forest)" /><h1>Loading product</h1><p>Fetching the live product record…</p></div></div>;
  if (!product || !quote) return <div className="auth-gate"><div className="auth-gate-card"><h1>Product not found</h1><p>This product is unavailable or no longer active.</p><Link className="button button-primary" href="/shop">Back to shop</Link></div></div>;
  return <div className="storefront"><header className="store-header"><div className="container store-header-inner"><Link className="wordmark" href="/">MilikiTech</Link><Link className="account-link" href="/shop"><ArrowLeft size={15} /> Shop</Link></div></header><main className="product-detail"><div className="container"><div className="product-detail-grid"><div><PhotoSlot product={product} /></div><section><span className="section-kicker">{categoryLabel(product.category)}</span><h1>{product.name}</h1><p className="product-description">{product.description}</p><div className={`stock-badge stock-${product.stock_status} product-stock`}><span />{stockLabel(product.stock_status)}</div><div className="product-price"><span>Cash price</span><strong>{money(product.cash_price_kes)}</strong></div><div className="product-finance"><h2>Build your Lipa Mdogo plan</h2><label className="field-label">Deposit <b>{depositPercent}%</b><input type="range" min={product.minimum_deposit_percent} max="70" step="5" value={depositPercent} onChange={(e) => setDepositPercent(Number(e.target.value))} /></label><div className="term-buttons">{[6, 12, 18].map((term) => <button type="button" key={term} className={months === term ? "selected" : ""} onClick={() => setMonths(term)}>{term} months</button>)}</div><div className="summary-ledger"><div><span>Deposit</span><b>{money(quote.deposit)}</b></div><div><span>Monthly payment</span><b>{money(quote.monthlyPayment)}</b></div><div><span>Weekly payment</span><b>{money(quote.weeklyPayment)}</b></div><div><span>Total payable</span><b>{money(quote.totalPayable)}</b></div><div><span>All-in APR</span><b>{quote.allInApr.toFixed(1)}%</b></div></div><div className="retail-actions"><button className="retail-cta" type="button" onClick={() => addToCart(product)}>Add to cash cart</button><Link className="button button-primary" href={`/apply?product=${product.slug}`}>Apply for this product <ArrowRight size={16} /></Link></div><small className="no-payment"><ShieldCheck size={13} /> Approval comes before payment. Cash checkout records an order request before any payment is collected.</small></div></section></div></div></main></div>;
}
