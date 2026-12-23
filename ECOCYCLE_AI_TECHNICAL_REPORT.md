# EcoCycle AI | Technical intelligence audit

**Accurate description:** EcoCycle uses explainable rules to rank listings, screen potential destinations, estimate costs and group compatible shipments. No trained prediction model, neural network, LLM, external AI API or image recognition pipeline was identified. The application makes conditional estimates from supplied inputs. It has no measured predictive accuracy.

## Two ways to explain it

**For a non-technical jury.** A collector tells EcoCycle where they work, which materials they handle and how much they can carry. The app highlights suitable listings and tells them why. It shows the arithmetic behind potential earnings and checks whether other loads could share a truck. The user still confirms the material, destination and economics.

**For a technical jury.** A React client computes an additive relevance score over open records returned by FastAPI. It performs material-ID comparisons, normalized text matching and threshold checks. Python computes deterministic per-line financial estimates from SQLAlchemy records, then substitutes a linked quote where applicable. Shared transport uses first-fit grouping under exact equality and capacity constraints. These are hand-written decision rules. No training or inference service appears in [requirements.txt](requirements.txt), [package.json](package.json), [main.py](main.py), [network.py](network.py), [economics.py](economics.py), [app.jsx](app.jsx) or [platform.jsx](platform.jsx).

## Data flow

~~~mermaid
flowchart TD
  A[Region, preferences and capacity] --> D[(SQLite)]
  B[Listing items, grade, route and costs] --> D
  C[CSV directory and admin reviews] --> D
  D --> E[FastAPI state and economic estimate]
  Q[Linked shipment share] --> E
  E --> F[React filters open listings]
  F --> G[Weighted ranking and reasons]
  E --> H[Directory compatibility checks]
  G --> I[Human compares offers and terms]
  H --> I
  I --> J[Schedule, record weight and confirm]
  J --> D
  D --> K[Accepted material history]
  K --> G
  L[Transport requests] --> M[Exact route and load matching]
  M --> N[Admin quote and proportional allocation]
  N --> Q
~~~

**Operational sequence.** Profiles and listings enter via main.py auth, draft and act. Directory records enter via network.py ingest. main.py state calls economics.py estimate, followed by network.py extras. The interface calls platform.jsx ranked and Facilities. Users make the final decisions through app.jsx card and Logistics. The feedback arrow represents a lookup of accepted material IDs, not retraining.

## 1. Collector ranking

**Source:** [platform.jsx:512–582, ranked](platform.jsx), normalization helpers at lines 12–21, [app.jsx, active, rankedRows, market and Overview](app.jsx), [main.py:253, OPEN](main.py).

The dashboard takes Published and Under negotiation listings. It excludes the current user's own listings and dismissed opportunities. It takes preferences from the region profile, falling back to CollectorProfile. For industry users the preference list combines needs and accepted materials. Each matching rule adds points once.

| Rule | Points | Exact qualification |
|---|---:|---|
| Same wilaya | 35 | Compare profile wilaya with listing wilaya, falling back to its location. |
| Served commune | 15 | Same wilaya and commune present in the user's comma-separated nearby list. |
| Short declared route | 3 | User-entered round-trip distance is greater than 0 and at most 20 km. |
| Same commune | 32 | Same wilaya and matching profile and listing communes. Can stack with served commune. |
| Preferred material | 45 | At least one listing material ID is in preferences. Multiple matches still earn 45 total. |
| Fits capacity | 15 | A nonzero stated capacity is at least the total listed kilograms. |
| Previously accepted material | 10 | History contains at least two material entries and the candidate shares at least one ID. |
| Grade A throughout | 6 | Every item has quality Clean. |
| Positive estimate | 4 | Estimated profit is strictly positive, regardless of magnitude. |
| Recency | Up to 8 for nonfuture dates | max(0, 8 − elapsed days), with fractional days measured from published date or creation time. |

**Score = sum of satisfied points + recency.** Sort descending. The score is neither a probability nor a confidence percentage. Date math uses the browser clock and 86,400,000 milliseconds per day. Future timestamps could exceed eight points. The interface joins explanations for successful rules. Recency is added separately without its own reason. No match yields “Other open listing” when there are no explicit reasons.

**Worked example.** A Blida collector handles plastic and has 650 kg capacity. A 500 kg clean-plastic listing in the same commune has a 15 km declared route, a positive estimate and age of exactly one day. Assume no history bonus and no separate served-commune match. Score = 35 + 32 + 3 + 45 + 15 + 6 + 4 + 7 = **147 points**. This is a constructed explanation, not an observed result. A listing that fails the capacity test simply misses the bonus and can still appear.

**What the rankings mean.** Region comparison trims text, lowercases it and removes combining accents. No coordinates, travel-time lookup or road distances are calculated. An entered route is not the collector's current distance from the load. The nearby list comes from the profile. The prior-material rule flattens items from listings with an Accepted offer by this bidder. One multi-material deal can supply the two entries. Completion, profitability and unique deal counts are not required.

The overview separates local collections, other collections and industrial opportunities and takes up to four per group. A lower-scoring local item may therefore appear above a higher-scoring nonlocal item. The main marketplace uses explicit filters and sorts featured records first, then by descending listing ID. Paid visibility does not add points to ranked. New-listing notifications check collector material IDs and exclude the publisher. They do not execute the full scoring function. [main.py:469–486](main.py) · [app.jsx, market and Overview](app.jsx)

## 2. Industries and destinations

| Decision | Implemented rule | Practical limitation |
|---|---|---|
| Relevant listings for an industry | Use the ranking above with needs plus accepted IDs, then retain overlaps and show up to four. | An overlap is enough. No automated purchase decision or price optimization. See app.jsx Overview and platform.jsx ranked. |
| Relevant collectors | Compare the industry's open listing items with collector preferences. Show material overlap, region and whether capacity covers the lot. | Capacity is informative. Delivery and grade require confirmation. See app.jsx Collectors. |
| Offer comparison | The interface compares offered kg to total kg, an offered letter grade to requested grades and delivery text to stated terms. Owners accept or decline. | A single bid grade covers the lot. Text equality is not semantic negotiation. No auction or automated winning bid. See app.jsx card, network.py BidDetails and main.py act. |
| Directory suggestions | Exclude records explicitly marked Inactive and types matching Producer/Distributor. When capacity exists it must cover the full lot. Every listed material must pass text and applicable grade checks. Same-wilaya candidates sort first. Up to five are displayed. | Unknown capacity and grade pass. Admin verification is not mandatory. No ranking by buying price, carrier cost, certification or distance. See platform.jsx:583–627, Facilities. |

**Material matching details.** Facilities normalizes names and accepts a material-name substring. Iron and steel can match ferrous text after removing “non-ferrous”. Copper and aluminum can match non-ferrous text. Grade A corresponds to Clean, B to Mixed and C to Damaged. A candidate grade must be at least as good as the stored facility requirement when it is A, B or C. The comparison uses letter order. Descriptive acceptance text is not parsed. These are internal categories, not official standards. Text matching can create false positives and miss synonyms.

The directory is distinct from registered buyers. A CSV organization can be suggested without a user account, an offer or proof of operation. The 42 official-list labels require confirmation. The other eight entries have weaker source labels. No imported record supplies a buying price. A user must confirm contact, material acceptance and capacity before dispatch. See [CSV](algeria_recycling_clean.csv), network.py Organization, ingest, directory, and platform.jsx Directory.

## 3. Financial estimation

**Source:** [economics.py, money, charge and estimate](economics.py), [main.py, Terms, draft, state and act](main.py), [network.py:334–401, extras](network.py). Monetary rounding uses Decimal applied to a string conversion of the computed value, rounded half-up to two decimals. Intermediate operations use Python numeric values.

| Output | Actual calculation | Input provenance |
|---|---|---|
| Weight | W = sum of item kg. Tonnes are multiplied by 1,000 at draft creation. | User-entered quantity, not vision or scale telemetry. |
| Unit value | Use the nonzero expected price entered on each item, otherwise its latest MaterialPrice by descending ID. | User forecast or simulated database reference. Zero forecast means fallback. |
| Gross estimate | Round each kg × unit value × 1, then sum and round. | **All grades have factor 1.** Grade affects matching and ranking only in this calculation pipeline. |
| Trips | Round W / 1,000 up to the next whole trip. | Fixed planning capacity. Actual vehicle capacity is checked separately during shipment grouping. |
| Effort | Easy 1, Standard 1.5, Difficult 2. | User selects a preset. |
| Hours | Ceiling of W × effort / (100 × workers). | Assumes 100 kg per worker-hour before complexity. |
| Labor | Hours × workers × 250 DZD. | Hardcoded demonstration labor rate. |
| Suggested workforce | Ceiling of W × effort / 800. | Implies an eight-hour shift. The entered worker count still drives labor cost. |
| Gear | At least 500 kg gives pallet jack and truck. Below 500 kg gives hand trolley and van. | Hard threshold with no assessment of site access. |
| Transport | Round declared round-trip km × trips × configured rate. Current rate is 30 DZD/km. | Policy.rate. A linked noncancelled positive shipment share for this user replaces this component, even before final confirmation. |
| Expenses | Transport + labor + entered equipment + entered other costs + purchase amount for Supply only. | The Supply purchase amount is the asking price. A Collection owner payment and a Demand budget are not automatically included. |
| Estimated platform fee | Round gross × commission / 100 + fixed fee. | Latest PlatformFee. Current values are 0% and 0 DZD. |
| Estimated collector net | Round gross − expenses − projected fee. | Conditional estimate, not EcoCycle revenue or a guaranteed resale margin. |

**Reproducible demo calculation.** Select 500 kg of plastic, no price override, Standard difficulty, two workers, 15 km round trip, 200 DZD equipment, no other cost, no linked quote and a Collection listing. The stored demo price is 40 DZD/kg. Gross is 20,000. One trip costs 450. Hours round up from 3.75 to 4. Labor costs 2,000. Expenses total 2,650. The current fee is zero. **Estimated net is 17,350 DZD before any negotiated payment to the owner.** Suggested staffing is one worker for an eight-hour shift. The selected two workers yield the four-hour estimate. This example differs from test_network.py's Easy preset.

**Confirmation is separate.** Offer acceptance stores the fee rate and fixed amount in Transaction. Confirmation uses the accepted total for the fee base. The bidder supplies actual kg and operating costs. Demand proceeds equal the agreed total. Otherwise proceeds are self-reported. Industry receipt stores inspected grade and received kg alongside the declaration and does not reprice the deal. The collector display subtracts costs, fee and, for non-Demand listings, the accepted purchase amount. It does not establish payment settlement. See main.py:446–462 and 509–546, app.jsx earned.

## 4. Logistics logic

[network.py:216–229 and 425–538](network.py) implements an allowlist and **first-fit grouping**. Eligible materials are plastic, PET, HDPE, cardboard, glass, steel, iron, aluminum, copper and paper. Batteries, electronic waste, Other and unknown material names are blocked for standard draft creation and shipment requests. This is not a hazardous-waste authorization system.

1. Check the selected provider's availability and allowed material IDs. Origin and destination must be among the provider's service regions. Reject past dates and loads beyond vehicle capacity. The verification label itself is not an authorization gate.
2. Match a gathering shipment on provider, material, origin, destination, handling text and date. Use the first group that does not already contain this collector and still fits the vehicle. Otherwise create a group. No route optimization or geographic detour calculation occurs.
3. An admin enters the carrier quote and extras. Add the separate policy coordination fee once. Allocate the combined total in hundredths of a dinar by kg share, truncating all but the last share. The final participant receives the remainder so totals reconcile.
4. Participants accept their shares. Once all agree, the shipment becomes Scheduled. An admin records Loading, In transit and Delivered. A status update generates notifications.

**Test fixture, not a real shipment.** [test_network.py, test_transport](test_network.py) uses 300, 500 and 700 kg, totaling 1,500 kg. A 15,000 DZD quote with zero extras and zero coordination fee allocates 3,000, 5,000 and 7,000 DZD. There is no separate-truck baseline from which to claim savings.

## 5. Input inventory and limits

| Data | Actual use | Evidence at inspection |
|---|---|---|
| Directory CSV and reviews | Directory search and facility screening. No training or price extraction. | 50 organizations, 22 wilayas, 17 contacts, zero buying prices, no admin verification dates. organizations.original and details. |
| Materials and prices | Economic estimate, filters and ID matching. | 13 rows each. Demo DZD/kg on 21 December 2026 were plastic 40, steel 65, iron 50, aluminum 120, copper 400, cardboard 15, paper 12, glass 8, Other 5. On 22 December PET 45, HDPE 42, batteries 0, electronic waste 0. Dates are database row creation dates, not market verification dates. |
| Profiles | Preferences, region, declared capacity and nearby communes. | One collector profile with five preference IDs. No Region records in this snapshot. No live evidence of regional relevance. |
| Listings, offers and transactions | Terms feed estimates and rankings. Accepted-offer materials can trigger history weighting. | Three cancelled listings, zero offers, zero transactions. No empirical training or validation set. |
| Quotes and shipments | Linked transport share can replace the fallback expense. | One unverified demo vehicle, 2,000 kg capacity. Zero cargo and shipment records. |
| Photos, notes and messages | Evidence, communication and human review. | No image or message inference. Pillow processes image files. main.py upload and act. |
| Ads, subscriptions and verification flags | Control visibility, expiry and review displays. | No input to the collector score. network.py campaigns/extras and app.jsx market. |

Other deterministic logic includes CSV duplicate detection by normalized company, wilaya, type and material, signed import preview confirmation, campaign status/date/audience/placement checks and subscription expiry checks. These automate business decisions, not prediction. See network.py ingest, campaigns and extras, main.py preview and feature, platform.jsx Ads.

## 6. What could become machine learning?

| Future objective | Data to collect first | Validation before claiming improvement |
|---|---|---|
| Forecast DZD/kg | Dated settled prices by material, region, grade and unit | Compare future-period absolute error with the last observed price. |
| Predict buyer acceptance | Accepted and rejected offers, reasons, terms, inspected grades and buyer constraints | Evaluate on later offers, check probability calibration and compare with current filters. |
| Predict collection profitability | Paid proceeds, costs, actual distance, labor, rejected loads and losses | Compare predicted net with reconciled net, including negative outcomes. |
| Improve routes and consolidation | Consented locations, time windows, vehicle constraints, quotes and delivered trips | Compare feasible distance, cost and delays against first-fit. This can use operations research without ML. |
| Learn better rankings | Impressions, dismissals, bids, acceptances and completed outcomes | Compare top-four completion rates with the current rules, split by time and geography. Keep sponsored exposure distinct. |

No such performance results were found. Missing observations, unverified prices, biased exposure and sparse location coverage would undermine early models. Start with data quality, consent and a baseline, then test whether a model actually improves decisions.

## One-minute jury explanation

> Our intelligence is a set of transparent decisions. Imagine a collector in Blida who handles plastic and can carry 650 kilograms. For a 500-kilogram listing, we check whether the material matches, whether the load fits and whether the commune is served. We also consider declared quality, recency and the estimated economics. The collector sees reasons for the recommendation. Next, we show the price and every cost assumption. A shared transport quote can replace the distance estimate. The directory suggests organizations to call, with warnings about missing or outdated information. We have implemented those rules without training a model. Our next step is to collect verified prices and completed outcomes, then test whether learned predictions can outperform this transparent baseline.

