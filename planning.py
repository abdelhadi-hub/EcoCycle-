import math, json
from pathlib import Path


def country_features(income, population, region, regions):
    return [
        math.log(income),
        math.log(population),
        *[float(region == r) for r in regions],
    ]


def price_features(prices):
    return [math.log(prices[-1] / prices[-1 - lag]) for lag in (1, 2, 3, 6, 12)]


def predict(model, features):
    return model["intercept"] + sum(
        w * x for w, x in zip(model["weights"], features, strict=True)
    )


def load_models():
    return json.loads(
        Path(__file__)
        .with_name("ml")
        .joinpath("trained.json")
        .read_text(encoding="utf8")
    )
