# MilikiTech — Own Your Ride

MilikiTech is a Kenyan multi-category retail storefront for transparent **Lipa Mdogo Mdogo** plans across e-bikes, laptops, iPhones and Samsung Galaxy devices. The storefront shows cash price, deposit, term, repayment, total payable and all-in APR before a customer applies.

## Included

Public routes include `/`, `/catalog`, `/bikes`, `/laptops`, `/iphones`, `/galaxy`, `/financing`, `/delivery`, `/trust`, `/apply` and `/parts-request`. Account routes include `/signup`, `/login`, `/forgot-password`, `/account/password` and `/portal`. `/admin` is restricted to Supabase `staff` or `admin` profiles.

The account layer uses Supabase Auth, normalized Kenyan phone numbers, profile completion, password recovery, optional Google OAuth, application persistence and RLS-backed customer records. Signup always creates a customer profile through the database trigger. Staff/admin roles must be assigned through a controlled server/service-role operation; they are never accepted from browser input.

## Development

```bash
pnpm install
pnpm dev
pnpm check
pnpm test
pnpm build
```

The managed Webdev project uses port 3000. The route manifest is served at `/manus-routes.json`.

## Supabase setup

1. Create a Supabase project and run `supabase/migrations/0001_milikitech_accounts.sql` in the SQL editor or through Supabase migrations.
2. Configure Auth > URL Configuration with the production Vercel URL and the local preview URL.
3. Enable Email provider. Email confirmation may be enabled for production; if enabled, change signup UX to show a confirmation state before redirecting to the portal.
4. For Google OAuth, enable the Google provider and add the Supabase callback URL shown in Auth > Providers. Add the same callback/production site to the Google Cloud OAuth client. The application redirect used after sign-in is `${SITE_URL}/portal`.
5. Keep `kyc-documents` and `pdi-media` private if created. Store object paths, validate type/size server-side and issue short-lived signed URLs only. Never expose the service role key in browser code.
6. Assign staff/admin roles only from a trusted server-side admin operation. Do not update roles from the customer client.

Required browser variables:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_ANON_KEY
```

Required server variables for phone login:

```env
SUPABASE_URL=https://YOUR_PROJECT.supabase.co
SUPABASE_SERVICE_ROLE_KEY=YOUR_SERVICE_ROLE_KEY
```

The service-role key is server-only and must never be prefixed with `VITE_`, committed, or placed in a public Vercel variable.

## Vercel setup

Import the private GitHub repository, select the project root, use the existing package manager/build configuration, and add the four Supabase variables above. Set the production domain in Supabase Auth URL Configuration. Deploy a preview first, verify `/signup`, `/login`, `/portal`, `/apply` and `/admin`, then promote to production. Add the production URL and any preview URL used for OAuth redirects.

## Launch checklist

Replace all `[REPLACE BEFORE LAUNCH]` configuration tokens with approved product, financing, delivery, legal, Paybill/Till and support details. Confirm all 47 county delivery rules, stock images, terms, privacy notice, KYC retention policy and payment reconciliation before taking deposits. The financing helper remains deterministic in `client/src/lib/financingEngine.ts`; production applications should additionally recompute and validate quotes in a trusted server endpoint.

## Production Supabase launch

The browser uses only `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. Apply `supabase/migrations/0001_milikitech_accounts.sql` and then `supabase/migrations/0002_spare_requests.sql` in the Supabase SQL editor before enabling the portal, parts requests, or admin desk. Keep `SUPABASE_SERVICE_ROLE_KEY` server-only; never place it in a `VITE_` variable.

For Vercel, add the two browser-safe variables to the **Production** environment and redeploy. The parts request flow is protected by Supabase RLS; customers can access only their own requests and staff roles can quote and reply.
