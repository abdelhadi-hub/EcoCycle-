# EcoCycle AI | Project summary

**Jury takeaway.** EcoCycle AI is a working Algerian marketplace prototype. It links a material listing to potential collectors, a cost estimate, an agreement, a collection record and, optionally, shared transport. It also suggests organizations to contact. The evidence supports a demonstration of this workflow. It does not establish adoption, profitability or diversion from landfill.

## What problem does it address?

A resident with recyclable material may not know who collects it. A collector needs to decide whether a load fits the vehicle and whether the trip could pay. A factory needs information about quantity, grade and delivery before agreeing to a purchase. EcoCycle puts those decisions alongside the listing. Compared with a simple classified ad, the distinguishing features are explained ranking, two-sided industrial listings, grade inspection, preliminary destination matching and cost sharing before transport confirmation. This is a product comparison, not a claim of market exclusivity. [app.jsx, App and card](app.jsx) · [platform.jsx, ranked, Facilities and Logistics](platform.jsx) · [economics.py, estimate](economics.py)

## Evidence and status conventions

The audit inspected active source files, dependency manifests, the CSV and the configured SQLite file on **22 December 2026**, using the project machine's database clock. SQLite was opened in read-only mode with query-only enabled. No application modules were started or tests executed during this audit. Both main.py and network.py contain initialization writes, so the audit read their source directly. The existing test scripts provide coverage evidence, not a new test run. See [test_flow.py](test_flow.py), [test_network.py](test_network.py), [market-test.cjs](market-test.cjs) and [journey.cjs](journey.cjs).

- **Functional** means the stated prototype action has an implemented interface and data path. It is not a production certification.
- **Partial** means a narrower or manual workflow exists. **Demo** means an illustrative display, seed or simulation. **Absent** means no implementation was identified in the active project.
- Source references below identify files and functions. Database counts are observations from market.db. The older eco.db and backup directory are excluded because [models.py, engine](models.py) uses MARKET_DATABASE_URL with a market.db default and no local .env was present. An external runtime override cannot be ruled out.

## Feature inventory by user

| User | Status | What is available and where to verify it |
|---|---|---|
| Public visitor | Functional | Home, how it works, marketplace summaries, About, directory filters and individual records, sources, contacts where supplied, login and sign-up. See platform.jsx Public, Directory and main.py public. |
| Public visitor | Partial | Activity counters add database values. Public contact guidance points to the in-app inbox. No independent measurement of pollution or public support desk was found. See main.py public and platform.jsx Public. |
| All account holders | Functional | Role selection for contributor, collector or industry, password login, logout, profile editing, server role checks, dashboard navigation and manual refresh. See app.jsx App, platform.jsx Profile, main.py auth/user/act and network.py save_region. |
| Contributor | Functional | Create a draft, choose available waste or polluted area, enter title, wilaya, commune, address, quantities, condition, grade, access, delivery terms and preferred date. Attach an optional image. Estimate, publish, track, cancel eligible listings, review offers, message and confirm completion. See main.py Terms/draft/act and app.jsx Publish, Listings, Deals and Inbox. |
| Contributor | Partial | One supporting photo per listing. Polluted areas use a purpose field in a Collection listing, not a separate municipal incident-response service. The interface has a shared listing history. See main.py upload, Terms and models.py Listing. |
| Collector | Functional | Set materials, capacity, region and served communes. See local, other and industrial suggestions, reasons, marketplace filters and passed listings. Publish own material, offer on others' listings, communicate, schedule, record weight/costs/proceeds and review completed earnings. See platform.jsx Profile/ranked, app.jsx market/card/earned, main.py act. |
| Collector | Partial | Destination suggestions use material text and optional constraints. Route distance is supplied by a user. Quotes and earnings are entered manually. No GPS, guaranteed buyer, automatic weighing or payout. See platform.jsx Facilities and network.py extras. |
| Industry | Functional | Company and purchasing profile, Supply and Demand listings, relevant opportunities, collector search by browsing profiles, direct contact, comparison of offered quantity, grade and terms, accept/reject and record received weight and inspected grade. See app.jsx Collectors/card, network.py Region/BidDetails and main.py act. |
| Industry | Partial | Admin-reviewed company flag, featured placement and manual subscription status. Registration does not establish official approval. Plan benefits are text apart from the featured-listing logic. See network.py verifyCompany/enroll branches and main.py feature branch. |
| Admin | Functional | Suspend accounts, change non-admin roles before specified activity, maintain categories, prices and A/B/C descriptions, inspect offers and transactions, cancel eligible listings, review reports, maintain organizations, review companies, import CSV, manage carriers, shipments, plans, campaigns and fees. See app.jsx Settings/Prices/Moderation, platform.jsx Business/Imports/Logistics and network.py extra_action. |
| Admin | Partial | Role changes clear prior profiles and are blocked after listing, bid, subscription or cargo activity. Reports can be resolved. No full dispute settlement, financial reconciliation or audit-grade identity verification. See main.py act and network.py changeRole. |
| Transport provider | Partial | Administrator maintains vehicle, regions, cargo allowlist, restrictions, capacity, availability, pricing text and verification. Collectors request loads and accept quotes. Admin enters carrier quotes and advances delivery. See network.py Provider/Shipment/Cargo and platform.jsx Logistics. |
| Transport provider | Absent | No independent driver registration, dispatch API, GPS tracking or carrier payment service. See main.py auth and network.py extra_action. |
| Marketplace data | Demo | Four test accounts, sample material prices and one demo carrier. No live price feed. The public activity display depends on stored records. See main.py seed block, network.py initialization and the snapshot below. |
| Cross-platform | Absent | Trained AI, image classification, automated billing, Excel ingestion, company self-claim workflow and measured carbon savings. See requirements.txt, package.json and the active API surface below. |

## Actual journey

1. **Join.** Choose an account type, supply profile and contact fields, then authenticate. Visitors can browse public data before registration. Administrators are outside public registration. [main.py:67–99](main.py) · [network.py:125, save_region](network.py)
2. **Describe the load.** Contributors and collectors create Collection listings. Industries create Supply or Demand. The server converts tonnes to kilograms and checks material eligibility and minimums. A draft gives the owner a chance to inspect the estimate before publishing. [main.py:137–168 and 261–305](main.py)
3. **Discover.** Publication creates notifications for collector profiles with matching material IDs. The collector homepage scores open listings. The industry view uses stated needs and accepted materials. Directory matches are leads, not industrial bids. [main.py:469–486](main.py) · [platform.jsx:512–627](platform.jsx)
4. **Negotiate.** Collectors submit total DZD offers and the UI captures weight, grade and delivery terms. Contact creates a listing-linked conversation. Participants reply through the inbox. Industries can also contact collectors directly. Owners accept one offer or reject offers. Other pending offers are rejected on acceptance. [main.py:431–468 and 547–591](main.py)
5. **Schedule and close.** Acceptance creates a transaction with the agreed fee settings. The bidder schedules a date, starts collection and records weight and costs. The owner confirms. An industry owner additionally enters received weight and grade. Original declarations remain. Confirmation records the offer amount, with no automatic repricing for a weight or grade difference. [main.py:509–546](main.py)
6. **Optional shared transport.** A collector requests a carrier and route, with an optional listing link. Compatible requests group by exact fields and remaining capacity. An admin quotes, participants approve, and an admin records loading, transit and delivery. Transport can run separately from the sale. [network.py:425–538](network.py)
7. **Review.** Notifications and messages persist in SQLite. Users refresh to see new events. Admins can inspect activity and moderate content. The code does not establish instant push delivery. [models.py, Message, Notification, Report](models.py) · [app.jsx, Inbox and Moderation](app.jsx)

**Stored listing path** — Draft → Published → Under negotiation → Accepted → Collection scheduled → In progress → Completed. Rejecting the last pending offer can return a listing to Published. Owners or admins can cancel drafts and open listings. “Awaiting offers” and “Offers received” are interface descriptions. A message alone need not change the stored status. [main.py, OPEN and act](main.py) · [app.jsx, card](app.jsx)

## Architecture

| Layer | Implementation and evidence |
|---|---|
| Browser | React 18, React Router 6 with hash navigation, Vite 5, Tailwind 3, custom CSS and Lucide icons. Leaflet and Recharts remain dependencies. The active recommendation code does not use a routing service. See [package.json](package.json), app.jsx, platform.jsx and [style.css](style.css). |
| API | FastAPI on Uvicorn, Pydantic validation, SQLAlchemy ORM, SQLite with foreign keys. GET /api/public, /api/state and /api/image/{name}. POST /api/auth, /api/photo, /api/draft, /api/do/{action} and /api/import. See main.py route decorators, [models.py](models.py), [network.py](network.py) and [requirements.txt](requirements.txt). |
| Access | Salted PBKDF2-HMAC-SHA256 with 600,000 iterations. HS256 bearer JWT with a 43,200-second lifetime. Browser session storage, disabled-account checks and endpoint role guards. The image route accepts a filename without an authenticated user parameter. Do not promise confidential evidence storage. See main.py hashed, auth, user, image and app.jsx api. |
| Intelligence | Browser scoring and destination filters, Python economic calculations and shipment rules. Pillow processes evidence photos. No external AI, market-price, geocoding or payment integration identified. See economics.py, platform.jsx, network.py, main.py upload and dependency manifests. |
| Deployment | [vite.config.mjs](vite.config.mjs) binds localhost port 5175 and proxies /api to 127.0.0.1:8010. No production hosting, container deployment or cloud infrastructure definition was found in the active project root. |

## Directory and activity evidence

The 50 source rows in [algeria_recycling_clean.csv](algeria_recycling_clean.csv) matched all original CSV fields in the 50 organizations.original JSON records, compared in ID order. The database has **22 distinct wilayas, 0 local verification dates and 0 edited directory records**. Source status is separate from later administrator review.

| Source observation | Count | Interpretation |
|---|---:|---|
| Ministry-list label | 42 | Source describes a 2024 list with 2019–2020 decisions. The supplied label explicitly says to confirm continued activity. No independent revalidation was performed. |
| Unverified secondary sources | 4 | Scribd source descriptions. |
| Unverified business directory | 4 | Kompass. |
| Organization types | 44 + 2 + 2 + 1 + 1 | Collector/recoverer, collection/recycling, recycler, producer/distributor, plastic recycler/distributor respectively. |
| Material specified | 48 | Two unspecified. Four descriptions contain “plastic”. |
| Contacts supplied | 17 | 33 missing. Presence does not verify a contact. |
| Buying prices and acceptance conditions | 0 each | No local buyer price or acceptance guarantee can be derived. Commune, precise coordinates and capacity are absent from the CSV schema. |

**Import workflow.** network.py ingest and its initialization block seed the directory and retain originals. Admins can map CSV columns, preview row warnings, see duplicates, confirm a signed preview and download a template. Duplicate keys normalize company, wilaya, type and material. A spelling change can evade this check. The public directory reads database records with review fields overlaid. See main.py preview, network.py directory and platform.jsx Imports/Directory.

**Marketplace snapshot.** SQLite users has four demo-domain accounts, one per role. There is one collector profile, one industry profile and zero regional profiles. All three listings are cancelled, one of each kind. There are zero offers, transactions, messages, notifications, shipments, cargo rows and campaigns. One active subscription flag exists without an enrollment or payment record. The catalog contains 13 materials and 13 reference-price rows. The one demo carrier is unverified. These counts describe the database at inspection, not past test activity.

## Impact and demonstration advice

The intended benefits are fewer missed pickups, more reusable supply, better cost visibility and less duplicated transport. The public endpoint counts completed listings, sums collector-recorded kg for positive-value transactions and sums deal amounts. **Current totals are 0 completed deals, 0 recorded kg and 0 DZD deal volume.** These measures do not establish actual recycling, emissions avoided, carrier savings or platform revenue. No baseline or independently verified environmental outcome was found. [main.py:595–622, public](main.py)

For the jury, start with the populated directory. The present marketplace has no live listings and the demo collector has no saved region. A personalized live demonstration would require an open listing and a completed regional profile in a separate demo environment. Nothing was added to the application for this audit.

## KEY FACTS FOR THE HACKATHON JURY

- **Strongest demonstration:** publish a load, explain why it matches a collector, inspect the itemized estimate, compare terms and show how a shared quote changes the transport cost. See app.jsx card, platform.jsx ranked and network.py extras.
- **Technical innovation:** one listing connects ranking, cost arithmetic, destination screening and load sharing. There is no trained model or measured accuracy. See the [technical audit](ECOCYCLE_AI_TECHNICAL_REPORT.md).
- **Financial headline:** the configured plan is 3,000 DZD per 30 days. Current deal commission and coordination fees are zero. The illustrative base case makes 66,000 DZD in monthly revenue against 75,000 in expenses. It needs 15 subscribers to break even with the proposed fee and other sales, or 17 with zero coordination fee. See the [financial assumptions](ECOCYCLE_FINANCIAL_MODEL.md).
- **Evidence boundary:** 50 directory records across 22 wilayas, no confirmed operating network, zero completed deals and no verified receipts. The strongest evidence is the implemented workflow.

### Five questions to rehearse

1. **“Why use AI in the name if nothing was trained?”** Today we use explainable decision rules. We can show each scoring weight, the price source and how the truck quote is allocated. We make no claim about trained prediction accuracy. See platform.jsx ranked and economics.py estimate.
2. **“Do you have 50 industrial partners?”** No. They are directory records, including 44 collector/recoverer entries. Only 17 have contacts. The 42 official-list records still require current operating checks. See organizations.original and the source CSV.
3. **“Can you guarantee the collector will earn 17,350 DZD?”** No. That result assumes a 40 DZD/kg demonstration price, 500 kg, 2,650 DZD of costs and no acquisition payment. A different sale price or payment to the owner changes the result. See economics.py estimate and app.jsx earned.
4. **“Is the business profitable already?”** We have no verified sales. The base scenario loses 9,000 DZD monthly. Three additional upgrades would close that gap only if the proposed coordination fee, ad sales and expenses hold. See the financial report and subscriptions, enrollments and campaigns tables.
5. **“How much waste and fuel have you saved?”** The database shows zero completed transactions. Our test fixture shows how 1,500 kg can share a quote. We would need verified delivery records, separate-trip costs and actual distances to establish savings. See main.py public and test_network.py test_transport.

