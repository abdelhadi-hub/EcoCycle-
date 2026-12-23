# EcoCycle AI · Training record

Four independent scikit-learn Ridge regressions run in the Intelligence tab. Authentication is required. These models support comparative planning, separate from the rule-based collector score and DZD estimates. Earlier project audit reports describe the pre-training version. No local deals were used. No hackathon eligibility rules were supplied, so confirm whether external data and these targets meet the rubric.

## Reproduce from the Symbios root in PowerShell

~~~powershell
.venv\Scripts\python -m pip install -r ml/requirements.txt
.venv\Scripts\python train_models.py
.venv\Scripts\python -m unittest -v
~~~

The training script reads countries.csv and monthly.xlsx locally. Pass the original country workbook as an optional argument to regenerate the selected-column CSV. See [training code](../train_models.py), [saved parameters and hashes](trained.json), [inference code](../planning.py) and [API](../main.py). The scaler is folded into each exported coefficient vector. Training checks numerical parity against the scikit-learn pipeline. FastAPI loads JSON, computes predictions and never unpickles a model. Refresh the Intelligence tab after retraining.

## Waste generation and composition

Adapted from Cook, Ionkova, Bhada-Tata, Yadav and Van Woerden, World Bank Group, March 2026. [What a Waste 3.0 country dataset](https://datacatalog.worldbank.org/infrastructure-data/search/dataset/0039597/what-a-waste-global-database), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Source workbook from Downloads, what_a_waste_country.xlsx.xlsx. Selected Country dataset columns A, B, F, G, H, K, Y, Z, AA, AB. Retained 217 country/economy rows. GDP per person is GDP in USD divided by population. Composition is the sum of glass, metal, paper/cardboard and plastic fractions multiplied by 100. No projected target columns used.

Features are log GDP per person, log population and one-hot world region. Fit separate log-target ridge models with alpha 15, using rows with usable socioeconomic values and complete positive target totals. Standardization is fitted within each fold. Algeria is excluded from fitting and cross-validation. Five shuffled folds with seed 42 compare out-of-fold mean absolute error with each training fold’s median. The final fit uses all eligible non-Algerian rows.

| Target | Final training rows | Model MAE | Median baseline MAE | Algeria estimate | Algeria data |
|---|---:|---:|---:|---:|---:|
| kg per person per day |196|0.3034|0.5438|0.7883|0.8467|
| Four material groups in municipal waste |156|8.0346 pp|9.7844 pp|25.81%|24.83%|

Algeria's generation record is from 2020. Composition may refer to a different period. Labels vary in year, quality and measurement method. This is a cross-country comparison, not a city forecast or an estimate of marketable material. Hypothetical inputs can be out of distribution. A single held-out country cannot establish national accuracy.

## International metal prices

Source: [World Bank Commodity Price Data, Pink Sheet](https://www.worldbank.org/en/research/commodity-markets), [monthly workbook](https://thedocs.worldbank.org/en/doc/74e8be41ceb20fa0da750cda2f6b9e4e-0050012026/related/CMO-Historical-Data-Monthly.xlsx), 2 December 2026 release. Copper and aluminum monthly nominal USD per metric tonne, January 1960 through November 2026. Each series has 803 observations and 790 usable examples.

Each model uses the latest 1-, 2-, 3-, 6- and 12-month log returns to estimate the next monthly log return. Standardized ridge with alpha 1000. Train on 730 examples, freeze coefficients, then evaluate the last 60 target months (December 2021 to November 2026), using only observations available before each target month. Benchmark repeats last month’s price. Refit on 790 examples for the December 2026 estimate. The snapshot does not update automatically.

| USD/t | Test MAE | Previous-month MAE | Experimental December 2026 estimate |
|---|---:|---:|---:|
| Copper |364.94|358.17|12,941.10|
| Aluminum |110.57|111.52|3,087.99|

Copper lost to persistence. Aluminum improved by less than 1 USD/t. Neither result establishes a robust advantage. Neither series measures Algerian scrap or DZD prices. Keep these results out of quotes, price recommendations, and profit claims. Collect realized local prices, rejected and accepted offers, expenses and outcomes before training marketplace-specific models.

