import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Search, ShieldCheck } from "lucide-react";
import { Link } from "wouter";
import { categoryLabel, categoryOptions, fetchProducts, stockLabel, stockOptions, type CatalogCategory, type Product, type StockStatus } from "@/lib/products";
import { calculateFinancing } from "@/lib/financingEngine";
import { PhotoSlot } from "@/pages/Home";

const money = (value: number) => `KES ${Math.round(value).toLocaleString("en-KE")}`;

function ShopCard({ product }: { product: Product }) {
  const quote = calculateFinancing({ cashPrice: product.cash_price_kes, category: product.category, depositPercent: product.minimum_deposit_percent, months: 12, annualApr: 36 });
  return <article className="retail-card"><div className="retail-card-media"><PhotoSlot product={product} /><span className={`stock-badge stock-${product.stock_status}`}><span />{stockLabel(product.stock_status)}</span></div><div className="retail-card-body"><div className="retail-card-meta">{categoryLabel(product.category)}</div><h3>{product.name}</h3><p>{product.description}</p><div className="ledger-grid"><div><span>Cash price</span><b>{money(product.cash_price_kes)}</b></div><div><span>Min deposit</span><b className="ledger-highlight">{money(Math.max(quote.deposit, product.minimum_deposit_kes))}</b></div><div><span>Monthly from</span><b>{money(quote.monthlyPayment)}</b></div><div><span>Weekly from</span><b>{money(quote.weeklyPayment)}</b></div></div><div className="retail-actions"><Link className="retail-cta" href={`/product/${product.slug}`}>View product <ArrowRight size={15} /></Link></div></div></article>;
}

export default function Shop() {
  const [products, setProducts] = useState<Product[]>([]);
  const [category, setCategory] = useState<"all" | CatalogCategory>("all");
  const [stockStatus, setStockStatus] = useState<"all" | StockStatus>("all");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => { fetchProducts().then(({ data }) => { setProducts(data); setLoading(false); }); }, []);
  const filtered = useMemo(() => products.filter((product) => (category === "all" || product.category === category) && (stockStatus === "all" || product.stock_status === stockStatus) && `${product.name} ${product.description}`.toLowerCase().includes(query.toLowerCase())), [products, category, stockStatus, query]);
  return <div className="storefront"><header className="store-header"><div className="container store-header-inner"><Link className="wordmark" href="/">MilikiTech</Link><Link className="account-link" href="/">Back to home</Link></div></header><main className="catalog-section"><div className="container"><div className="section-kicker"><ShieldCheck size={14} /> Live catalog</div><div className="catalog-heading"><div><h1>Shop all products.</h1><p className="shop-subtitle">Choose a category, check the stock state, then see your full Lipa Mdogo plan.</p></div><span className="catalog-count">{loading ? "Loading…" : `${filtered.length} products`}</span></div><div className="shop-filters"><label className="hero-search"><Search size={17} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search products" /></label><select className="profile-input" value={category} onChange={(e) => setCategory(e.target.value as "all" | CatalogCategory)}>{categoryOptions.map((item) => <option key={item.key} value={item.key}>{item.label}</option>)}</select><select className="profile-input" value={stockStatus} onChange={(e) => setStockStatus(e.target.value as "all" | StockStatus)}>{stockOptions.map((item) => <option key={item.key} value={item.key}>{item.label}</option>)}</select></div>{loading ? <div className="empty-state">Loading live products from Supabase…</div> : <div className="retail-grid">{filtered.map((product) => <ShopCard key={product.id} product={product} />)}{filtered.length === 0 && <div className="empty-state">No active products match those filters.</div>}</div>}</div></main></div>;
}
