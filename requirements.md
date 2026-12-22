# MilikiTech Retail Storefront Requirements

## Storefront objective
Make MilikiTech feel like a real Kenyan multi-category Lipa Mdogo Mdogo retailer. The first viewport should explain the offer, expose search and category navigation, and put products above the fold on mobile without using fake urgency or unexplained weekly rates.

## Categories and product model
The unified `Product` model covers `ebike`, `laptop`, `iphone`, `deep_freezer`, `battery` and `micro_part`. The storefront includes illustrative seed products across all five customer-facing categories: four e-bikes, three laptops, two iPhones, two deep freezers and four batteries/spares/accessories.

Every product card exposes cash price, minimum deposit, weekly and monthly payment, term, total cost of credit, total payable, all-in APR, admin fee and a primary “Build Lipa Mdogo Plan” action. Illustrative price/spec/photo data is visibly tagged `[REPLACE BEFORE LAUNCH]` without making the cards visually noisy.

## Financing rules
- Minimum deposit is universal and computed as `max(round(cashPrice * 10% to the nearest KES 100), category floor)`.
- E-bikes have a KES 6,500 floor; laptops have a KES 4,500 floor; iPhones, freezers and batteries use pure 10% minimum; micro-parts are bundle/add-on eligible.
- Reducing-balance amortization is used for every quote.
- The admin-fee ladder is KES 500 below KES 30,000, KES 1,000 from KES 30,000–79,999, KES 2,000 from KES 80,000–119,999 and KES 2,500 from KES 120,000+, halved at 30–39% deposit and zero at 50%+.
- Full ledger disclosure includes 0% early payoff fee, county delivery upfront/roll-in treatment, capped arrears rules and all-in APR based on monthly IRR including the admin fee.

## Trust and protection
The utility bar states delivery to all 47 counties, 10% minimum deposit and 0% early-payoff fee. Trust content covers approve-first/pay-deposit-second, serial/IMEI Video PDI with date and quote number, 48-hour unboxing damage protection and ethical recovery: zero surprise locking, no powering off moving e-bikes and no shutting down freezers holding stock.

## Stable public views
The app exposes `/`, `/catalog`, `/bikes`, `/laptops`, `/iphones`, `/freezers`, `/parts`, `/financing`, `/delivery`, `/trust` and `/apply`. The route manifest remains in `client/public/manus-routes.json`.

## Launch placeholders
All illustrative prices, specifications, photography, delivery charges, legal entity fields, Paybill/Till details, financing rules, warranty terms and support contacts must be verified before launch.
