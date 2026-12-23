"""Rebuild the EcoCycle planning models. No database access."""

from pathlib import Path
import json, csv, math, sys, hashlib
import numpy as np
from openpyxl import load_workbook
from sklearn.linear_model import Ridge
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import make_pipeline
from sklearn.model_selection import KFold
from sklearn.metrics import mean_absolute_error
from planning import predict, country_features, price_features

OUT = Path(__file__).resolve().parent / "ml"


def read_excel(path, sheet, start, cols):
    book = load_workbook(path, read_only=True, data_only=True)
    try:
        return list(
            book[sheet].iter_rows(min_row=start, max_col=cols, values_only=True)
        )
    finally:
        book.close()


def extract(path):
    rows = read_excel(path, "Country dataset", 2, 28)
    assert rows[0][10] == "msw_total_msw_generated_kg_per_cap_per_day"
    assert rows[0][27] == "composition_msw_plastic_percent"
    with (OUT / "countries.csv").open("w", newline="", encoding="utf8") as f:
        out = csv.writer(f)
        out.writerow(
            "iso region gdp population year kg_day glass metal paper plastic".split()
        )
        for r in rows[1:]:
            out.writerow([r[i] for i in [0, 1, 5, 6, 7, 10, 24, 25, 26, 27]])


def fit(x, y, alpha):
    return make_pipeline(StandardScaler(), Ridge(alpha=alpha)).fit(x, y)


def export(model, x):
    scaler, ridge = model.steps[0][1], model.steps[1][1]
    coef = ridge.coef_ / scaler.scale_
    artifact = dict(
        weights=coef.tolist(), intercept=float(ridge.intercept_ - coef @ scaler.mean_)
    )
    np.testing.assert_allclose(
        [predict(artifact, row) for row in x], model.predict(x), atol=1e-10
    )
    return artifact


def country_models():
    with (OUT / "countries.csv").open(encoding="utf8") as f:
        rows = list(csv.DictReader(f))
    assert len({r["iso"] for r in rows}) == len(rows)

    def valid(v):
        try:
            return math.isfinite(float(v)) and float(v) > 0
        except ValueError:
            return False

    available = [
        r for r in rows if valid(r["population"]) and valid(r["gdp"]) and r["region"]
    ]
    dz = next(r for r in available if r["iso"] == "DZA")
    regions = sorted({r["region"] for r in available if r["iso"] != "DZA"})

    def features(r):
        return country_features(
            float(r["gdp"]) / float(r["population"]),
            float(r["population"]),
            r["region"],
            regions,
        )

    results = {}
    for name, keys in [
        ("generation", ["kg_day"]),
        ("dryShare", ["glass", "metal", "paper", "plastic"]),
    ]:

        def target(r):
            try:
                v = [float(r[k]) for k in keys]
            except ValueError:
                return None
            if min(v) < 0 or not 0 < sum(v) <= (1 if name == "dryShare" else 100):
                return None
            return sum(v) * (100 if name == "dryShare" else 1)

        sample = [r for r in available if r["iso"] != "DZA" and target(r) != None]
        x = np.array([features(r) for r in sample])
        y = np.array([target(r) for r in sample])
        pred = np.zeros(len(y))
        baseline = np.zeros(len(y))
        for train, test in KFold(n_splits=5, shuffle=True, random_state=42).split(x):
            model = fit(x[train], np.log(y[train]), 15)
            pred[test] = np.exp(model.predict(x[test]))
            baseline[test] = np.median(y[train])
        model = fit(x, np.log(y), 15)
        result = export(model, x)
        result.update(
            n=len(y),
            mae=float(mean_absolute_error(y, pred)),
            baseline=float(mean_absolute_error(y, baseline)),
            observed=target(dz),
            algeria=math.exp(predict(result, features(dz))),
        )
        results[name] = result
    return dict(
        countries=len(rows),
        regions=regions,
        defaults=dict(
            population=int(dz["population"]),
            income=float(dz["gdp"]) / float(dz["population"]),
            region=dz["region"],
            year=dz["year"],
        ),
        **results
    )


def price_models():
    rows = read_excel(OUT / "monthly.xlsx", "Monthly Prices", 5, 65)
    results = {}
    for key in ["Copper", "Aluminum"]:
        col = rows[0].index(key)
        assert rows[1][col] == "($/mt)"
        series = [(r[0], float(r[col])) for r in rows[2:] if r[0] and r[col] != None]

        def month(k):
            return int(k[:4]) * 12 + int(k[-2:])

        assert all(month(b[0]) - month(a[0]) == 1 for a, b in zip(series, series[1:]))
        y = np.array([p for _, p in series])
        x = np.array([price_features(y[i - 13 : i]) for i in range(13, len(y))])
        ret = np.log(y[13:] / y[12:-1])
        # Frozen coefficients. At each test month the preceding observations are known.
        model = fit(x[:-60], ret[:-60], 1000)
        pred = y[-61:-1] * np.exp(model.predict(x[-60:]))
        model = fit(x, ret, 1000)
        result = export(model, x)
        result.update(
            n=len(x),
            mae=float(mean_absolute_error(y[-60:], pred)),
            baseline=float(mean_absolute_error(y[-60:], y[-61:-1])),
            first=series[0][0],
            last=series[-1][0],
            test_start=series[-60][0],
            history=y[-13:].tolist(),
            next_value=float(y[-1] * np.exp(predict(result, price_features(y[-13:])))),
        )
        results[key] = result
    return results


if __name__ == "__main__":
    if len(sys.argv) > 1:
        extract(Path(sys.argv[1]))
    data = country_models()
    data["prices"] = price_models()
    data["sha256"] = {
        p: hashlib.sha256((OUT / p).read_bytes()).hexdigest()
        for p in ["countries.csv", "monthly.xlsx"]
    }
    (OUT / "trained.json").write_text(
        json.dumps(data, indent=2, allow_nan=False), encoding="utf8"
    )
    for name, m in [
        ("generation", data["generation"]),
        ("dryShare", data["dryShare"]),
        *data["prices"].items(),
    ]:
        print(
            name,
            {
                k: v
                for k, v in m.items()
                if k not in ["weights", "intercept", "history"]
            },
        )
