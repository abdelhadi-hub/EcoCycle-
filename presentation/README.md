# EcoCycle AI • six-minute jury pitch

Open index.html in Chrome or Edge. Keep the folders together. No server, npm install, account or network is required. Present in landscape. The standalone HTML has the same slides, code and assets embedded.

## On stage

- F toggles fullscreen. Space starts or pauses the six-minute timeline. Starting from the middle uses the remaining slides.
- Arrow keys, Page Up/Down, mouse wheel and horizontal swipes change slides. Home or R returns to the opening. N opens speaker notes and pauses the timeline. Escape closes notes or releases an input. Notes appear on the shared screen. Use Speaker-notes.md on a separate device for a private script.
- Slide 4 cycles every 30 seconds. Pause the sorting line independently, select a stage or highlight a material. With WebGL unavailable, the illustrated fallback highlights the same workflow. To rehearse the fallback, append ?fallback to the local file URL.
- Slide 7 changes financial assumptions. Slide 9 has six sliders per scenario. Select Reset assumptions to restore all projections. Reload to restore all controls.

## Evidence and limits

The centre, automated sorting gates, animated materials, grades, confidence scores and scale output are illustrations of a proposal. No results from a working sorting line are claimed. Collectors retain ownership. The proposed PET fee is the lower of 2 DZD per kg accepted and sold, or one third of positive additional gain compared with a direct sale after extra costs. If the gain is zero or negative the fee is zero. All monetary values are hypothetical DZD planning inputs supplied for this pitch. Validate local prices, subscriptions, costs, buyer acceptance and carrier terms before making commitments.

AND (Algeria), Rapport sur l’état de la gestion des déchets en Algérie, exercice 2020, section 2.1.5.1, PDF dated September 2021. The 13.5 million tonnes refer to 2020. https://and.dz/site/wp-content/uploads/rapport%20DMA2.pdf#page=80
AND, Les déchets plastiques en Algérie, 2019/2020 edition, PDF dated November 2021. April 2018–March 2019 survey across three climatic zones, 15.31% plastic by weight. https://and.dz/site/wp-content/uploads/RapportPlastique.pdf#page=13

Local evidence reviewed in the Symbios repository: train_models.py, ml/README.md, ml/trained.json, planning.py, localai.jsx and test_models.py. SHA-256 hashes of ml/countries.csv and ml/monthly.xlsx match the saved training record. Four Ridge fits concern generation, four-material share, international copper and aluminium. No centre-trained detector or notebook was identified in the model directory. Five-fold mean absolute error on generation is 0.3034 vs 0.5438 kg/person/day, or 44.2% lower. Algeria was excluded. The international metal forecasts showed little benefit and are not local PET quotes. Current recommendation code scores multilingual term overlap via TF-IDF and cosine similarity, with locality preference.
Model sources: https://datacatalog.worldbank.org/infrastructure-data/search/dataset/0039597/what-a-waste-global-database and https://www.worldbank.org/en/research/commodity-markets
Proposed training references: https://docs.ultralytics.com/models/yolo11 and https://github.com/pedropro/TACO . Review rights before model deployment.

## How to interpret the projections

Revenue is subscription receipts plus ads plus coordination and weight-based sorting fees. Low, base and high cases assume 5,000, 10,000 and 15,000 kg per month respectively at the full 2 DZD/kg ceiling. These volumes are illustrative, separate from the ten-year simulator. Subtract the editable monthly expense assumption for operating result. The equipment budget is a partial estimate excluding automatic diverters, the second inspection system, controls, premises and additional launch costs. The arithmetic midpoint of 1,890,000 and 3,500,000 is 2,695,000 DZD. The 2,800,000 DZD planning allowance is a separate example.

All three projections start at one site with 400 tonnes/year and 75% utilisation. In year y from 1 to 10, sites = 1 + floor((year-ten sites − 1) × (y − 1) / 9). Annual throughput = sites × starting annual capacity × (1 + capacity growth)^(y − 1) × utilisation. Verified tonnes = throughput × pass rate. Delivered tonnes = verified × sold-and-delivered share. Sum unrounded annual values. We assume enough inbound collection to sustain throughput. The scenarios model delivery to a recycler only. They do not establish final conversion or emissions savings.

Local dependencies: Three.js r160, GSAP 3.12.5, Chart.js 4.4.7, Lucide 0.468.0 and Manrope. See vendor and assets for notices. GSAP license https://gsap.com/standard-license/. The bottle artwork and rendered simulation are proposed concepts. No physical facility is represented as real.
