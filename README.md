# MilikiTech — Own Your Ride

MilikiTech is a premium Kenyan multi-category retail storefront built around a transparent **Lipa Mdogo Mdogo** journey. The current slice is focused on the highest-impact conversion moment: let a rider see the cash price, deposit, term, weekly/monthly repayment, delivery treatment, total cost of credit, total payable and all-in APR before asking for a deposit.

## What is included

The public landing experience lives at `/` with stable entry points at `/catalog`, `/bikes`, `/laptops`, `/iphones`, `/freezers`, `/parts`, `/financing`, `/delivery`, `/trust` and `/apply`. The page includes a compact retail hero, search, sticky category tabs, 4:3 real-photo slots, 15 illustrative products across five categories, full ledger cards, a responsive plan builder, county delivery selection and approve-first trust messaging.

Financing math is kept in `client/src/lib/financingEngine.ts` as a deterministic category-aware reducing-balance helper. It enforces the KES 6,500 e-bike floor, KES 4,500 laptop floor, scaled admin fees and monthly-IRR all-in APR. The current sample rules and product values are intentionally illustrative and must be replaced with verified launch configuration before customer use.

## Development

```bash
pnpm install
pnpm dev
```

The managed Webdev project uses port 3000. TypeScript checks and the full test suite can be run with:

```bash
pnpm check
pnpm test
pnpm build
```

The route manifest is served at `/manus-routes.json` and is kept in `client/public/manus-routes.json`.

## Before launch

Replace illustrative prices, financing brackets, APRs, admin fees, delivery fees, legal entity details, Paybill/Till information, pilot counts and customer-support contacts with approved configuration. The next product layer should add server-side quote recomputation, the 47-county delivery engine, secure KYC/M-Pesa uploads, offer generation, Paybill matching, PDI upload and the customer portal described in `requirements.md`.

The visual system and extension points are documented in `architecture.md`. The product requirements record is in `requirements.md`.
