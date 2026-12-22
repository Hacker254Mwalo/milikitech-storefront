# MilikiTech Architecture & Design

## Selected direction: Institutional retail storefront

MilikiTech is a real-store retail interface rather than a SaaS landing page. The layout is compact and information-dense: a utility bar establishes nationwide coverage, a short hero introduces the offer, category tabs and product cards appear immediately, and every card reads like a small financing ledger.

### Core principles
1. **Retail first** — product discovery and category navigation come before long brand storytelling.
2. **Numbers in the open** — cash price, deposit, weekly/monthly repayment, TCC, total payable and APR sit on each product card.
3. **Photo-ready, not fake** — neutral 4:3 photography slots are explicit placeholders for real product photography.
4. **Institutional calm** — no countdown timers, cartoon product art, inflated counters or lone weekly/monthly prices.

### Visual system
The canvas remains warm off-white `#F7F6F2`, cards are white, ink is `#111827`, primary action is deep forest emerald `#0F5C4A`, decision accents use brushed amber `#B7791F`, and borders use `#E5E7EB`. Plus Jakarta Sans handles headings and the MilikiTech wordmark; Inter handles body copy and controls. Financial figures use tabular numerals.

### Interaction model
The search field filters the unified product list. Category tabs filter without leaving the storefront. Product cards link to the single plan builder, which keeps the selected asset and shows the same financing engine outputs as the card. The cart and portal icons are intentionally compact affordances until their authenticated workflows are wired.

### Financing boundaries
`client/src/lib/financingEngine.ts` is the single-source client calculation module for the preview. It owns category floors, scaled admin fees, reducing-balance payments, weekly/monthly cadence conversion, total cost of credit and monthly IRR-based all-in APR. Before production, mirror the module on the server and recompute before saving quotes, contracts or payment records.

### Asset and trust boundaries
Real product imagery, product specs, warranty data and delivery fees are configuration-controlled. Private KYC documents, statements, PDI video and serial/IMEI data must stay in private storage with signed URLs and append-only audit logs. The public UI may only show verified, launch-approved values.
