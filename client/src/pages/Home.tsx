import { useEffect, useMemo, useState, type CSSProperties } from "react";
import {
  ArrowRight,
  Bike,
  Check,
  ChevronDown,
  CircleUserRound,
  FileCheck2,
  Laptop,
  Menu,
  Search,
  ShoppingCart,
  ShieldCheck,
  Smartphone,
  Truck,
  X,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { calculateFinancing, type ProductCategory } from "@/lib/financingEngine";
import { supabase } from "@/lib/supabase";
import { Link } from "wouter";

type Category = "all" | ProductCategory;
export type Product = {
  name: string;
  category: ProductCategory;
  label: string;
  cash: number;
  tag: string;
  specs: string;
  photoLabel: string;
  warranty: string;
};

const categories: { key: Category; label: string }[] = [
  { key: "all", label: "All" },
  { key: "ebike", label: "E-Bikes" },
  { key: "laptop", label: "Laptops" },
  { key: "iphone", label: "iPhones" },
  { key: "galaxy", label: "Galaxy" },
];

export const products: Product[] = [
  { name: "City Lite 250W", category: "ebike", label: "E-Bike", cash: 65000, tag: "From KES 6,500 deposit", specs: "250W · 45 km flat range · 240V charge", photoLabel: "E-BIKE / CITY LITE", warranty: "12-month asset warranty" },
  { name: "Urban Commuter", category: "ebike", label: "E-Bike", cash: 70000, tag: "Easy city ownership", specs: "250W · 50 km flat range · 240V charge", photoLabel: "E-BIKE / URBAN", warranty: "12-month asset warranty" },
  { name: "Everyday Cargo / Range", category: "ebike", label: "E-Bike", cash: 95000, tag: "Cargo + Commute", specs: "350W · 55 km flat range · rear rack", photoLabel: "E-BIKE / CARGO", warranty: "12-month asset warranty" },
  { name: "Range Pro Commuter", category: "ebike", label: "E-Bike", cash: 120000, tag: "For longer routes", specs: "500W · 70 km flat range · hill-ready", photoLabel: "E-BIKE / RANGE PRO", warranty: "12-month asset warranty" },
  { name: "ThinkPad / Business 14\"", category: "laptop", label: "Laptop", cash: 38000, tag: "Min KES 4,500 deposit", specs: "Core i5 · 8GB / 256GB · Grade A refurb", photoLabel: "LAPTOP / THINKPAD", warranty: "6-month hardware warranty" },
  { name: "Core Business 14\"", category: "laptop", label: "Laptop", cash: 45000, tag: "Min KES 4,500 deposit", specs: "Core i5 · 16GB / 256GB · backlit keyboard", photoLabel: "LAPTOP / BUSINESS", warranty: "6-month hardware warranty" },
  { name: "Creator Pro 15\"", category: "laptop", label: "Laptop", cash: 75000, tag: "For heavier work", specs: "Core i7 · 16GB / 512GB · 15.6\" display", photoLabel: "LAPTOP / CREATOR", warranty: "6-month hardware warranty" },
  { name: "iPhone 12 128GB Unlocked", category: "iphone", label: "iPhone", cash: 48000, tag: "10% min deposit", specs: "128GB · Battery health checked · Face ID", photoLabel: "IPHONE / 12", warranty: "6-month device warranty" },
  { name: "iPhone 13 128GB Unlocked", category: "iphone", label: "iPhone", cash: 68000, tag: "Popular", specs: "128GB · Battery health checked · Face ID", photoLabel: "IPHONE / 13", warranty: "6-month device warranty" },
  { name: "Samsung Galaxy A-Series", category: "galaxy", label: "Samsung Galaxy", cash: 35000, tag: "[REPLACE BEFORE LAUNCH]", specs: "Mid-range A-Series · dual SIM · illustrative SKU", photoLabel: "GALAXY / A-SERIES", warranty: "6-month device warranty" },
  { name: "Samsung Galaxy S-Series", category: "galaxy", label: "Samsung Galaxy", cash: 85000, tag: "[REPLACE BEFORE LAUNCH]", specs: "Flagship S-Series · 5G · illustrative SKU", photoLabel: "GALAXY / S-SERIES", warranty: "6-month device warranty" },
];

const counties = ["Nairobi", "Mombasa", "Kisumu", "Nakuru", "Uasin Gishu", "Nyeri", "Any county"];
const money = (value: number) => `KES ${Math.round(value).toLocaleString("en-KE")}`;
const depositCopy = (product: Product, quote: ReturnType<typeof calculateFinancing>) => {
  const percentageDeposit = Math.round(product.cash * 0.1);
  if (quote.deposit > percentageDeposit || product.category === "laptop" && quote.deposit === 4500 && product.cash < 45000) return `${money(quote.deposit)} min`;
  return `${money(quote.deposit)} (10%)`;
};

function Wordmark() {
  return <a className="wordmark" href="#top" aria-label="MilikiTech home"><span className="wordmark-block"><i /><i /><i /></span><span>MilikiTech</span></a>;
}

function ProductIllustration({ product }: { product: Product }) {
  const icon = product.category === "ebike" ? <Bike size={74} strokeWidth={1.35} /> : product.category === "laptop" ? <Laptop size={70} strokeWidth={1.35} /> : <Smartphone size={64} strokeWidth={1.35} />;
  return <div className="product-illustration" aria-hidden="true"><span className="illustration-glow" />{icon}<i className="illustration-shadow" /></div>;
}

function PhotoSlot({ product }: { product: Product }) {
  return <div className={`photo-slot photo-${product.category}`} aria-label={`${product.photoLabel} illustrative product preview`}><ProductIllustration product={product} /><span>{product.photoLabel}</span><small>ILLUSTRATIVE PREVIEW</small><i className="preview-watermark">MILIKITECH · PREVIEW</i></div>;
}

function Ledger({ product }: { product: Product }) {
  const quote = calculateFinancing({ cashPrice: product.cash, category: product.category, depositPercent: 10, months: 12, annualApr: 36 });
  return <div className="ledger-grid">
    <div><span>Cash price</span><b>{money(product.cash)}</b></div>
    <div><span>Min deposit</span><b className="ledger-highlight">{depositCopy(product, quote)}</b></div>
    <div className="ledger-subheader"><span>12-mo sample plan</span><b>Reducing balance</b></div>
    <div><span>Weekly payment</span><b>{money(quote.weeklyPayment)}</b></div>
    <div><span>Monthly payment</span><b>{money(quote.monthlyPayment)}</b></div>
    <div><span>Total cost of credit</span><b>{money(quote.totalCostOfCredit)}</b></div>
    <div><span>Total payable</span><b>{money(quote.totalPayable)}</b></div>
    <div><span>All-in APR</span><b>{quote.allInApr.toFixed(1)}%</b></div>
    <div><span>Admin fee</span><b>{money(quote.adminFee)}</b></div>
  </div>;
}

function ProductCard({ product, onPlan }: { product: Product; onPlan: (product: Product) => void }) {
  return <article className="retail-card">
    <div className="retail-card-media"><PhotoSlot product={product} /><span className="retail-tag">{product.tag}</span></div>
    <div className="retail-card-body"><div className="retail-card-meta"><span>{product.label}</span></div><h3>{product.name}</h3><p>{product.specs}</p><Ledger product={product} /><small className="card-warranty">12-mo warranty · Delivers to all 47 counties</small><small className="compliance-note">Cap 507 · Reg 59 disclosure</small><div className="retail-actions"><button className="retail-cta" onClick={() => onPlan(product)}>Build Lipa Mdogo Plan <ArrowRight size={15} /></button><button className="cart-cta" aria-label={`Add ${product.name} to financing cart`} onClick={() => toast.success("Added to financing cart", { description: `${product.name} can share one Lipa Mdogo plan with approved parts.` })}><ShoppingCart size={16} /></button></div></div>
  </article>;
}

function PlanBuilder({ initialProduct, county, onCountyChange }: { initialProduct: Product; county: string; onCountyChange: (county: string) => void }) {
  const [product, setProduct] = useState(initialProduct);
  const [depositPercent, setDepositPercent] = useState(10);
  const [months, setMonths] = useState(12);
  const [rollDelivery, setRollDelivery] = useState(true);
  const deliveryFee = county === "Nairobi" ? 0 : county === "Any county" ? 3500 : 2800;
  const quote = useMemo(() => calculateFinancing({ cashPrice: product.cash, category: product.category, depositPercent, months, annualApr: 36, deliveryFee, rollDelivery }), [product, depositPercent, months, deliveryFee, rollDelivery]);
  return <section className="plan-section" id="plan-builder"><div className="container"><div className="section-kicker"><FileCheck2 size={14} /> Transparent plan builder</div><div className="plan-header"><div><h2>See your deposit before you commit.</h2><p>Approve first. Pay deposit second. Every repayment is shown before your application is submitted.</p></div><span className="replace-note">Final offer confirmed before payment</span></div><div className="plan-grid"><div className="plan-controls"><label className="field-label">Product<select value={product.name} onChange={(e) => setProduct(products.find((item) => item.name === e.target.value) ?? initialProduct)}>{products.map((item) => <option key={item.name}>{item.name}</option>)}</select></label><div className="field-label"><div className="field-heading"><span>Deposit</span><b>{depositPercent}%</b></div><input type="range" min="10" max="70" step="5" value={depositPercent} onChange={(e) => setDepositPercent(Number(e.target.value))} style={{ "--progress": `${((depositPercent - 10) / 60) * 100}%` } as CSSProperties} /><div className="range-note"><span>10% minimum</span><span>50%+ = KES 0 fee</span></div></div><div className="plan-row"><label className="field-label">Term<div className="term-buttons">{[6, 12, 18].map((term) => <button key={term} className={months === term ? "selected" : ""} onClick={() => setMonths(term)}>{term} mo</button>)}</div></label><label className="field-label">County<select value={county} onChange={(e) => onCountyChange(e.target.value)}>{counties.map((item) => <option key={item}>{item}</option>)}</select></label></div><label className="check-line"><input type="checkbox" checked={rollDelivery} onChange={(e) => setRollDelivery(e.target.checked)} /><span>Roll county delivery into this plan</span></label></div><div className="plan-summary"><div className="summary-top"><span>PLAN PREVIEW</span><span><ShieldCheck size={14} /> APPROVE FIRST</span></div><div className="summary-product"><PhotoSlot product={product} /><div><small>{product.label}</small><h3>{product.name}</h3><span>{product.specs}</span></div></div><div className="summary-deposit"><span>Deposit today</span><strong>{money(quote.deposit)}</strong><small>{depositCopy(product, quote)}</small></div><div className="summary-ledger"><div><span>12-mo sample plan</span><b>Reducing balance</b></div><div><span>Weekly payment</span><b>{money(quote.weeklyPayment)}</b></div><div><span>Monthly payment</span><b>{money(quote.monthlyPayment)}</b></div><div><span>Total cost of credit</span><b>{money(quote.totalCostOfCredit)}</b></div><div><span>Total payable</span><b>{money(quote.totalPayable)}</b></div><div><span>All-in APR</span><b>{quote.allInApr.toFixed(1)}%</b></div></div><button className="button button-primary button-wide" onClick={() => toast.success("Plan prepared", { description: "Your figures are ready. Our team confirms approval and payment details before you pay." })}>Build my Lipa Mdogo plan <ArrowRight size={16} /></button><small className="rounding-note">Final instalment adjusts by a few shillings for rounding.</small><small className="no-payment"><ShieldCheck size={13} /> No payment is requested on this page.</small></div></div></div></section>;
}

export default function Home({ initialCategory = "all" }: { initialCategory?: Category }) {
  const [accountName, setAccountName] = useState<string | null>(null);
  useEffect(() => { const client = supabase; if (!client) return; client.auth.getUser().then(({ data }) => setAccountName(data.user?.user_metadata?.full_name?.split(" ")[0] ?? null)); }, []);
  const [category, setCategory] = useState<Category>(initialCategory);
  const [query, setQuery] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [planProduct, setPlanProduct] = useState(products[0]);
  const [county, setCounty] = useState("Nairobi");
  const filtered = products.filter((product) => (category === "all" || product.category === category) && `${product.name} ${product.label} ${product.specs}`.toLowerCase().includes(query.toLowerCase()));
  const onPlan = (product: Product) => { setPlanProduct(product); localStorage.setItem("miliki:selected-product", JSON.stringify(product)); document.querySelector("#plan-builder")?.scrollIntoView({ behavior: "smooth" }); };
  return <div className="storefront" id="top">
    <div className="utility-bar">Delivering to all 47 Kenyan counties <span>·</span> 10% min deposit <span>·</span> 0% early-payoff fee</div>
    <header className="store-header"><div className="container store-header-inner"><Wordmark /><nav className={menuOpen ? "nav-open" : ""}><a href="#catalog">Shop</a><a href="#plan-builder">Lipa Mdogo</a><a href="#trust">How approval works</a></nav><div className="header-icons"><button aria-label="Cart" onClick={() => toast("Your financing cart is ready for products you choose.")}><ShoppingCart size={18} /></button><Link aria-label="Account portal" className="account-link" href={accountName ? "/portal" : "/login"}><CircleUserRound size={18} /> <span>{accountName ?? "Sign in"}</span></Link><button className="menu-toggle" aria-label="Menu" onClick={() => setMenuOpen((value) => !value)}>{menuOpen ? <X size={20} /> : <Menu size={20} />}</button></div></div></header>
    <main>
      <section className="retail-hero"><div className="container retail-hero-inner"><div><div className="hero-kicker"><Zap size={14} /> Kenya-wide asset store</div><h1>Own it on<br /><span>Lipa Mdogo Mdogo.</span></h1><p>E-bikes from KES 6,500 deposit, laptops from KES 4,500, plus iPhones & Samsung Galaxy—delivered to all 47 counties.</p><div className="hero-search"><Search size={17} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search e-bike, laptop, iPhone, Galaxy..." aria-label="Search products" /></div><div className="hero-actions"><a className="button button-primary" href="#catalog">Browse Lipa Mdogo <ArrowRight size={16} /></a><a className="approval-link" href="#trust">How Approval Works</a></div></div><div className="hero-side"><div><b>100%</b><span>of products<br />Lipa Mdogo eligible</span></div><div><b>47</b><span>counties<br />served</span></div><div><b>0%</b><span>early-payoff<br />fee</span></div></div></div></section>
      <section className="trust-rail" aria-label="MilikiTech purchase assurances"><div className="container trust-rail-grid"><div><ShieldCheck size={18} /><span><b>Clear numbers</b><small>Cash price, deposit and APR shown upfront</small></span></div><div><FileCheck2 size={18} /><span><b>Approve first</b><small>No payment is requested before confirmation</small></span></div><div><Truck size={18} /><span><b>47-county delivery</b><small>County and delivery fee selected before applying</small></span></div><div><Check size={18} /><span><b>Written record</b><small>Your quote and replies stay in your account</small></span></div></div></section>
      <section className="category-strip" id="catalog"><div className="container category-strip-inner">{categories.map((item) => <button key={item.key} className={category === item.key ? "active" : ""} onClick={() => setCategory(item.key)}>{item.label}</button>)}</div></section>
      <div className="county-strip"><div className="container county-strip-inner"><div className="county-picker"><Truck size={15} /><span>Delivering to: <strong>{county} <small>({county === "Nairobi" ? "Zone 1" : "Zone 2/3"})</small></strong></span><select value={county} onChange={(e) => setCounty(e.target.value)} aria-label="Change delivery county">{counties.map((item) => <option key={item}>{item}</option>)}</select><ChevronDown size={14} /></div></div></div>
      <section className="catalog-section"><div className="container"><div className="catalog-heading"><div><span className="section-kicker">The store</span><h2>Everything you need.<br /><span>One clear plan.</span></h2></div><span className="catalog-count">{filtered.length} products · pricing shown upfront</span></div><div className="retail-grid">{filtered.map((product) => <ProductCard key={product.name} product={product} onPlan={onPlan} />)}</div>{filtered.length === 0 && <div className="empty-state">No products match that search. Try “laptop”, “Galaxy” or “iPhone”.</div>}</div></section>
      <PlanBuilder initialProduct={planProduct} county={county} onCountyChange={setCounty} />
      <section className="trust-section" id="trust" ><div className="container trust-grid-new"><div><span className="section-kicker"><ShieldCheck size={14} /> Approval & asset protection</span><h2>Buy like there is<br /><span>a record of it.</span></h2><p>We show the contract, verify the payment channel and document the exact asset before dispatch. No payment gatekeeping through WhatsApp.</p></div><div className="trust-points"><div><b>01 / Approve first</b><span>Application and M-Pesa review happens before any deposit request.</span></div><div><b>02 / Serial-numbered PDI</b><span>Frame, battery serial or IMEI is filmed with the date and your application reference before shipping.</span></div><div><b>03 / 48-hour shield</b><span>Unboxing transit damage is reported within 48 hours with a clear resolution path.</span></div><div><b>04 / Ethical recovery</b><span>Zero surprise locking. Never disable an active device or interfere with an asset holding stock. Full serial/IMEI logging is on the signed contract.</span></div></div></div><div className="container customer-flow"><div className="section-kicker"><FileCheck2 size={14} /> A simple, documented flow</div><div className="flow-steps"><div><b>01</b><strong>Choose an asset</strong><span>Browse the public catalog and select your county.</span></div><div><b>02</b><strong>See your plan</strong><span>Adjust deposit and term before you commit.</span></div><div><b>03</b><strong>Apply securely</strong><span>Sign in and send details for human review.</span></div><div><b>04</b><strong>Confirm delivery</strong><span>Receive the final written offer before payment.</span></div></div></div><div className="container cohort-line"><span>BUILT FOR KENYA</span><span>Human support from application to delivery</span></div></section>
    </main>
    <footer className="store-footer"><div className="container store-footer-inner"><Wordmark /><span>Nationwide mobility and household assets, with the numbers in the open. <Link href="/parts-request">Need a replacement battery, charger, screen or part? Request it through your account.</Link></span><div><a href="#catalog">Shop</a><a href="#plan-builder">Financing</a><a href="#trust">Trust</a></div></div><div className="container footer-legal">Pricing, delivery and eligibility are confirmed before your application is submitted. · Kenya · hello@milikitech.co.ke</div></footer>
  </div>;
}
