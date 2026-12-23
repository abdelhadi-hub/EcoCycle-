# EcoCycle AI • Six-minute pitch

## 1. Opening • 0:00 (23 seconds)

Imagine a resident who sees a pile of bottles, a collector who needs a worthwhile pickup and a factory looking for clean PET. They share a problem. How can one person’s report become material a factory can accept? That is the question behind EcoCycle AI.

## 2. Algeria • 0:23 (28 seconds)

Algeria’s National Waste Agency estimated 13.5 million tonnes of household and similar waste in 2020. In a separate survey conducted in 2018 and 2019, plastics accounted for over fifteen percent by weight. Those are historical measurements. Before we size a centre, we need to find out what local collectors can recover and what buyers will accept.

## 3. Ecosystem • 0:51 (29 seconds)

Residents simply report a location and take a picture. They never need to handle the waste. A collector checks access, collects eligible material and brings it to our proposed centre. We sort it, verify it and hand it back. The collector keeps ownership and chooses a buyer. Subscribing factories can compare material type, weight, grade and location before making an offer.

## 4. Sorting centre • 1:20 (66 seconds)

The proposed line uses two AI checkpoints. Watch the first camera as the batch moves onto the belt. We would train a lightweight YOLO11n model to recognize visible categories. A controller uses each position and the belt speed to fire a diverter at the right moment. Low confidence items and organics go into a separate hold bin.

At the second checkpoint, another model checks a fresh image against the expected category and looks for visible contamination. The second model can reject the first decision. If the two disagree, the controller blocks release. A scale then measures net weight and we return the separated lots to their owner.

This is a simulation. We still need to train and test both models, including cases where both make the same mistake.

## 5. Intelligence • 2:26 (32 seconds)

Our prototype matches multilingual material terms and prioritises local profiles. We also trained four experimental regressions on World Bank data for national waste generation, composition and two international metal prices. Waste generation error fell by 44 percent against a median baseline. Copper did worse than repeating the previous price. We will separately test the camera, buyer recommendations and route grouping.

## 6. Business model • 2:58 (35 seconds)

The proposed sorting fee depends on weight. For PET, the ceiling is two dinars per kilogram accepted and sold. Ten kilograms would cost at most twenty dinars. We also cap the charge at a third of the extra gain after additional costs compared with selling directly. If the collector gains nothing, we charge nothing. Factories subscribe for verified listings. We also plan relevant advertising and optional delivery coordination.

## 7. Financial scenarios • 3:33 (53 seconds)

Imagine one month with forty-five subscribing industries. They contribute 395,000 dinars. Advertising adds 75,000 and delivery coordination adds 60,000. If ten thousand eligible kilograms qualify for the full two-dinar rate, sorting adds 20,000 dinars. That gives 550,000 dinars in monthly revenue, or 6.6 million over twelve identical months.

At an assumed monthly expense of 450,000 dinars, this leaves a 100,000 dinar operating surplus. These are scenarios. Lower collector gains would reduce the fee, and automated equipment may increase our costs. We need buyer commitments and a measured cost per kilogram to judge viability.

## 8. Investment • 4:26 (27 seconds)

Our preliminary equipment range is 1.89 to 3.5 million dinars. This covers the original equipment list only. We use 2.8 million as a planning allowance. We still need supplier quotes and a separate budget for premises, installation, people and working capital. We need separate quotes for automated gates, controls and the second inspection stage.

## 9. Ten-year projection • 4:53 (48 seconds)

Start with one PET pilot. At 400 tonnes of annual capacity and 75 percent utilisation we process 300 tonnes in year one. If 80 percent passes verification and 85 percent of that is sold and delivered, 204 tonnes reach a recycler.

Collection alone does not count. The first graph tracks annual processing and the second adds up only deliveries. Adjust the pass rate or expansion plan to see what happens. Each scenario opens centres in stages, with annual growth in capacity per centre. These are projections, and we cannot claim final recycling without confirmation from the plant.

## 10. Invitation • 5:41 (19 seconds)

A resident identifies a site. A collector keeps the value of a sorted lot. A recycler gets a clearer view of supply. We are looking for a buyer and collectors to test our first route together. EcoCycle AI. Giving waste a second life.