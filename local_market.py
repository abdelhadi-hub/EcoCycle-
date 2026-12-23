"""Regional planning and contributor reports. No mass is inferred from an image."""

from datetime import date, timedelta
from pathlib import Path
import math, re, unicodedata
from pydantic import BaseModel, ConfigDict, Field
from typing import Literal
from fastapi import HTTPException
from models import (
    Row,
    ref,
    field,
    Float,
    User,
    Material,
    Listing,
    Transaction,
    Offer,
    WasteOpportunity,
    Notification,
)
from network import Region, restricted, require, number
from economics import money


class SiteReport(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    purpose: Literal["Available waste", "Polluted area"]
    wilaya: str = Field(min_length=2, max_length=80)
    commune: str = Field(min_length=2, max_length=80)
    location: str = Field(min_length=2, max_length=120)
    preferred: date
    photo: str = ""


class Assessment(Row):
    __tablename__ = "assessments"
    offer = ref("offers", True)
    material = ref("materials")
    expense = field(Float)
    minutes = field(Float)


def place(value):
    key = re.sub(
        r"[^a-z0-9\u0600-\u06ff]",
        "",
        unicodedata.normalize("NFKD", value or "").casefold(),
    )
    return {
        "algiers": "alger",
        "الجزائر": "alger",
        "البليدة": "blida",
        "وهران": "oran",
        "سطيف": "setif",
        "تيزيوزو": "tiziouzou",
        "المسيلة": "msila",
        "الجلفة": "djelfa",
        "الشلف": "chlef",
        "باتنة": "batna",
    }.get(key, key)


def publish_site(db, u, t, folder, demo):
    require(t.preferred <= date.today(), "Observation date must not be in the future")
    require(u.role == "contributor", "Contributors only", 403)
    require(place(t.wilaya) and place(t.commune), "Enter a valid wilaya and commune")
    if t.photo:
        require(
            re.fullmatch(str(u.id) + r"-[a-f0-9]{36}\.jpg", t.photo)
            and (folder / t.photo).is_file(),
            "Invalid photo",
        )
    row = WasteOpportunity(
        owner=u.id,
        location=t.location,
        description="Site report · material and weight need confirmation",
        photo=t.photo,
        status="Published",
        terms=dict(
            site=True,
            simulation=demo,
            items=[],
            title=t.purpose + " in " + t.commune,
            published=date.today().isoformat(),
            **t.model_dump(mode="json", exclude={"location", "photo"}),
        ),
    )
    db.add(row)
    db.flush()
    for r in (
        db.query(Region)
        .join(User, Region.owner == User.id)
        .filter(User.role == "collector", User.disabled == False)
    ):
        if place(r.info["wilaya"]) == place(t.wilaya):
            db.add(
                Notification(
                    owner=r.owner, body=f"New site report #{row.id} • {t.commune}"
                )
            )
    db.commit()
    return row.id


def assess(db, bid, d):
    try:
        mat = db.get(Material, int(d.get("siteMaterial", 0)))
    except (TypeError, ValueError, OverflowError):
        mat = None
    require(
        mat and mat.active and not restricted(mat),
        "Only assessed ordinary recyclable materials are eligible",
    )
    require(
        d.get("bidGrade") in ["A", "B", "C"], "Provide a grade and estimated weight"
    )
    require(
        d.get("siteExpense") not in ("", None),
        "Specify contributor costs, including zero",
    )
    db.add(
        Assessment(
            offer=bid.id,
            material=mat.id,
            expense=number(d, "siteExpense"),
            minutes=number(d, "siteMinutes", 1),
        )
    )


def local_history(db, u):
    # Only owner-confirmed completed site pickups. Never infer current rates from sample listings.
    rows = (
        db.query(Listing, Transaction, Assessment)
        .join(Transaction, Transaction.listing == Listing.id)
        .join(Assessment, Assessment.offer == Transaction.offer)
        .filter(Listing.status == "Completed")
        .all()
    )
    result = {}
    for l, t, a in rows:
        if (
            l.terms.get("simulation", True)
            or not t.kg
            or not l.terms.get("actualMinutes")
        ):
            continue
        key = place(l.terms["wilaya"])
        result.setdefault(key, []).append(
            [
                a.material,
                t.kg,
                t.amount,
                l.terms["actualExpense"],
                l.terms["actualMinutes"],
            ]
        )
    return result


def neighborhood(db, u, material, kg, wilaya):
    # Non-parametric regression. No training/testing on simulated marketplace transactions.
    samples = [
        x
        for x in local_history(db, u).get(place(wilaya), [])
        if x[0] == material and 0.5 * kg <= x[1] <= 2 * kg
    ]
    if len(samples) < 5:
        return dict(n=len(samples), estimate=None)
    neighbors = sorted(samples, key=lambda x: abs(math.log(x[1] / kg)))[:5]
    weights = [1 / (0.1 + abs(math.log(x[1] / kg))) for x in neighbors]

    def mean(i):
        return money(sum(w * x[i] for w, x in zip(weights, neighbors)) / sum(weights))

    return dict(
        n=len(samples), estimate=dict(payout=mean(2), expense=mean(3), minutes=mean(4))
    )
