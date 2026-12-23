# EcoCycle AI | Financial model for an Algerian pilot

**Decision for the jury.** The primary product to test is industrial visibility at **3,000 DZD per 30 days**. Under the base assumptions, 12 subscribers and complementary sales generate 66,000 DZD per month against 75,000 DZD in operating costs. The monthly gap is **9,000 DZD**. Three additional subscribers close it if the other assumptions hold.

This is a planning exercise in Algerian dinars. No market survey, supplier quotes, paid invoices or customer conversion history were supplied. Prices taken from the application are product settings. All other numbers are explicitly proposed experiment sizes, spending limits or calculations. None are observed Algerian averages.

## What is configured and what could generate income?

The read-only market.db snapshot of 22 December 2026 shows one industry test account, one active 3,000 DZD subscription flag, zero enrollment rows, zero campaigns, zero shipments and zero transactions. The flag belongs to the demo industry. **No cash receipts can be verified.** An active flag does not demonstrate a paid subscription. Two cancelled listings carry a featured marker of −1, which is a code for included placement, not a negative price or a sale.

| Channel | Payer and benefit | Implemented behavior | Evidence |
|---|---|---|---|
| Industrial subscriptions | An industry pays for included featured placement and greater marketplace visibility. | One active Industry Plus plan at 3,000 DZD for 30 days. Admin manages activation, duration and status. The feature action checks subscription and expiry. No automatic payment or renewal. Other plan descriptions do not create automatic feature gates. | plans, subscriptions, enrollments. [network.py:634–665](network.py), [main.py:487–495](main.py), [platform.jsx, Business](platform.jsx). |
| Advertising | A company, supplier or carrier buys exposure to selected users. | Admin enters advertiser, price, optional image, URL, dates, audience and placement. Campaigns can be paused. The UI displays Sponsored. No standard campaign price, impression guarantee or billing record. | campaigns. network.py campaigns and extra_action, platform.jsx Ads and Business. |
| Individual sponsored listings | An industry outside the plan pays to feature an eligible listing. | Latest fee setting is 500 DZD. A positive amount or an included marker gives priority in the marketplace. The application records a marker, not a settled invoice. Count only separately sold placements. | fees row 2, listings.featured. main.py latest and feature, [app.jsx, market and card](app.jsx). |
| Optional coordination | Participating collectors share the cost of organizing compatible loads. | Policy currently sets **0 DZD per shipment**. The admin can change it. The carrier quote and additional charges remain separate. No payment collection. | policy row 1, shipments and cargo. network.py:510–538 and platform.jsx Logistics. |
| Deal commission | The calculation engine can deduct a fee on completion. | The current fee is **0% plus 0 DZD fixed**. Earlier row 1 was 3%. The latest row governs new agreements. No commission is included in any scenario. | fees rows 1–2. main.py latest, accept and confirm, [economics.py, charge](economics.py). |

The website can coordinate a deal without earning its sale value. A 20,000 DZD material estimate, a 15,000 DZD truck quote and a 3,000 DZD subscription represent three different cash flows. Only the subscription would be platform income if collected. The model assumes that carriers receive their quote and extras directly, with no carrier markup or fleet expense on EcoCycle's books.

## Planning assumptions

Treat a month as one operating cycle and a year as 12 equal cycles. The plan in software lasts 30 days. Twelve cycles approximate an annual run rate, not exact calendar billing. Each scenario describes a steady month after recruitment. A launch ramp, unpaid invoices, churn and seasonal changes would alter results.

| Driver | Conservative | Base case | Optimistic | Why model it this way? |
|---|---:|---:|---:|---|
| Registered industrial accounts | 20 | 60 | 120 | Pilot recruitment targets equivalent to 5, 15 or 30 accounts in each of four hypothetical outreach areas. Requires direct prospecting beyond the CSV. |
| Paying share | 10% | 20% | 30% | Tests one in ten, one in five and three in ten upgrading. No conversion data exists. The high case requires demonstrable buyer value. |
| Paying industries | 2 | 12 | 36 | Registered accounts × paying share. These are targets, not current subscribers. |
| Subscription DZD per cycle | 3,000 | 3,000 | 3,000 | Existing plan setting. Price sensitivity should be tested before scaling. |
| Advertising customers | 1 | 4 | 8 | One campaign each per month. Base tests the ability to sell roughly one campaign each week. |
| DZD per campaign | 5,000 | 5,000 | 5,000 | Proposed test price equal to ten individual boosts for broader exposure. No advertiser has validated it. |
| Separately sold listing boosts | 2 | 8 | 16 | Approximately one boost for every 9, 6 or 5 non-subscribing accounts. Included premium boosts are excluded. |
| DZD per boost | 500 | 500 | 500 | Latest featured-listing configuration. |
| Coordinated shipments per month | 5 | 20 | 50 | Around one per week, one per working day or two to three per working day, assuming 20 working days. Each consolidated load counts once. |
| Coordination DZD per shipment | 0 | 300 | 300 | Zero matches current policy. 300 is a proposed trial fee, twice the modeled 150 DZD handling effort. Requires explicit activation and customer consent. |

The directory lists 50 organizations including 44 collector/recoverer records. It supplies only 17 contacts and no buying prices. It cannot serve as a count of industries, reachable customers or potential subscribers. [CSV](algeria_recycling_clean.csv) · [project data audit](ECOCYCLE_PROJECT_SUMMARY.md)

## Revenue formulas and breakdown

- Subscription income = registered industries × paying share × 3,000.
- Advertising income = paying advertisers × 5,000, assuming one monthly campaign each.
- Standalone promotion income = separately paid boosts × 500.
- Coordination income = coordinated shipments × optional platform fee.
- Gross platform revenue = sum of these four streams. Annualized revenue = monthly amount × 12.

| Revenue source in DZD | Conservative monthly | Conservative annual | Base monthly | Base annual | Optimistic monthly | Optimistic annual |
|---|---:|---:|---:|---:|---:|---:|
| Industrial subscriptions | 6,000 | 72,000 | 36,000 | 432,000 | 108,000 | 1,296,000 |
| Campaigns | 5,000 | 60,000 | 20,000 | 240,000 | 40,000 | 480,000 |
| Standalone boosts | 1,000 | 12,000 | 4,000 | 48,000 | 8,000 | 96,000 |
| Coordination | 0 | 0 | 6,000 | 72,000 | 15,000 | 180,000 |
| **Gross platform revenue** | **12,000** | **144,000** | **66,000** | **792,000** | **171,000** | **2,052,000** |

**Base-case revenue mix for a chart** — subscriptions 36,000 DZD (54.5%), advertising including standalone boosts 24,000 DZD (36.4%), logistics coordination 6,000 DZD (9.1%). These percentages use gross platform revenue as the denominator.

## Operating costs

These are proposed lean pilot budgets, not invoices or wage benchmarks. They assume part-time founder support, remote work and no owned fleet. The optimistic case uses the same fixed budget to isolate volume effects. It is a favorable capacity assumption, not a staffing forecast.

| Monthly platform expense | DZD | Budget basis |
|---|---:|---|
| Hosting, storage and backups | 5,000 | Spending cap for a small hosted pilot. Current deployment is local. |
| Domain and software | 2,000 | 24,000 per year allocated evenly. |
| Development and maintenance | 40,000 | 40 hours × assumed 1,000 DZD per hour. |
| Marketing and acquisition | 15,000 | Three local outreach activities × 5,000. |
| Administration and support | 10,000 | 20 hours × assumed 500 DZD per hour. |
| **Fixed monthly budget** | **72,000** | **864,000 per year.** |
| Incremental coordination | 150 per shipment | 15 minutes of additional staff time × assumed 600 DZD per hour. No carrier charge included. |

Operating expenses = 72,000 + 150 × shipment count. Operating result = gross platform revenue − operating expenses. The result excludes tax, financing, initial development, payment-processing expenses, full founder salaries and any increased staffing beyond these allowances. These are planning results before those items, not distributable profit.

## Presentation-ready comparison

| Financial measure, DZD unless stated | Conservative | Base | Optimistic |
|---|---:|---:|---:|
| Paying subscribers | 2 | 12 | 36 |
| Monthly revenue | 12,000 | 66,000 | 171,000 |
| Monthly operating expenses | 72,750 | 75,000 | 79,500 |
| **Monthly operating result** | **−60,750** | **−9,000** | **+91,500** |
| Annualized revenue | 144,000 | 792,000 | 2,052,000 |
| Annualized operating expenses | 873,000 | 900,000 | 954,000 |
| **Annualized operating result** | **−729,000** | **−108,000** | **+1,098,000** |
| Break-even paying subscribers at the assumed other sales | 23 | 15 | 6 |

### Break-even and cash needs

Round up (monthly expenses − campaign income − standalone boosts − coordination income) / 3,000, with a minimum of zero. Hold all other sales and costs fixed. This answers how many subscribers would be needed, not how many are available.

- **Base:** (75,000 − 20,000 − 4,000 − 6,000) / 3,000 = **15 subscribers**, or 25% of 60 registered industries. Twelve leave a 9,000 DZD monthly shortfall.
- **At the current zero coordination fee:** base revenue falls to 60,000. The loss rises to 15,000 and **17 subscribers** are needed. With subscriptions alone and 20 shipments to support, the threshold is **25**.
- **Conservative:** 23 required exceeds the assumed 20 registered accounts. This scenario cannot break even with subscriptions alone at that recruitment level and the modeled other sales.
- **Funding illustration:** three months of base expenses with no collections require 225,000 DZD. Three months at the full base revenue and immediate collection require 27,000 DZD to cover the modeled gap. Neither includes launch costs or a safety reserve. No evidence supports a specific initial build cost or payback date.

### What could invalidate the model?

The biggest risks are insufficient active listings, low renewal rates, unproven advertiser demand, manual coordination effort and incomplete directory contacts. Losing a single 5,000 DZD campaign increases the base deficit to 14,000. Doubling coordination effort adds 3,000 in monthly costs at 20 shipments. Track paid invoices, renewal cohorts, cost per acquired industry, qualified advertiser leads, delivered loads and staff minutes before presenting a forecast. The code currently tracks application events and status flags, not a verified cash ledger.

## One-minute pitch

> Our main commercial customer is an industry that wants its material requirements seen by more collectors. We have configured a 3,000-dinar plan for 30 days, with featured placement. We can also offer sponsored campaigns and standalone promotions. The current transaction commission and logistics fee are both zero. Our pilot model asks what happens if 12 out of 60 industries subscribe, four advertisers buy campaigns, eight standalone listings are promoted and 20 shipments carry a proposed 300-dinar coordination fee. That gives 66,000 dinars of monthly platform revenue. With 75,000 dinars in modeled costs, we would still be 9,000 short. Three more paying industries close that gap. We have not proven those sales. The next milestone is to validate renewals, advertising demand and the cost of each coordinated shipment.

