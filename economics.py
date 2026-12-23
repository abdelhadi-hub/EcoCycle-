from models import Material, MaterialPrice, PlatformFee
from math import ceil
from decimal import Decimal, ROUND_HALF_UP


def money(v):
    return float(Decimal(str(v)).quantize(Decimal(".01"), rounding=ROUND_HALF_UP))


def charge(value, rate, fixed):
    return money(value * rate / 100 + fixed)


def estimate(db, l):
    t = l.terms
    if t.get("site"):
        return dict(lines=[], kg=None, gross=None, profit=None, pending=True)
    lines = []
    for item in t["items"]:
        m = db.get(Material, item["material"])
        p = (
            db.query(MaterialPrice)
            .filter_by(material=m.id)
            .order_by(MaterialPrice.id.desc())
            .first()
        )
        factor = 1
        unit = item["expected"] or p.price
        value = money(item["kg"] * unit * factor)
        lines.append(
            dict(
                **item,
                name=m.name,
                price=unit,
                updated=p.created,
                factor=factor,
                value=value
            )
        )
    kg = sum(x["kg"] for x in lines)
    gross = money(sum(x["value"] for x in lines))
    trips = ceil(kg / 1000)
    effort = {"Easy": 1, "Standard": 1.5, "Difficult": 2}[t["complexity"]]
    hours = ceil(kg * effort / 100 / t["workers"])
    from network import policy

    costs = {
        "Transport": money(t["distance"] * trips * policy(db).rate),
        "Labor": hours * t["workers"] * 250,
        "Equipment": t["equipment"],
        "Other": t["other"],
    }
    if l.kind == "Supply":
        costs["Purchase"] = t["ask"]
    expenses = money(sum(costs.values()))
    f = db.query(PlatformFee).order_by(PlatformFee.id.desc()).first()
    fee = charge(gross, f.commission, f.fixed)
    return dict(
        lines=lines,
        gross=gross,
        kg=kg,
        trips=trips,
        hours=hours,
        team=ceil(kg * effort / 800),
        costs=costs,
        expenses=expenses,
        fee=fee,
        profit=money(gross - expenses - fee),
        gear="Pallet jack and truck" if kg >= 500 else "Hand trolley and van",
    )
