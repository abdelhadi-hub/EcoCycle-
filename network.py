from models import *
from pathlib import Path
from datetime import date, timedelta
import csv, io, hashlib, json, re
from fastapi import HTTPException
from economics import money


class Organization(Row):
    __tablename__ = "organizations"
    fingerprint = field(unique=True)
    original = field(JSON)
    details = field(JSON, default=dict)
    verified = field(default="")


class Region(Row):
    __tablename__ = "regions"
    owner = ref("users", True)
    info = field(JSON)
    verified = field(Boolean, default=False)


class Provider(Row):
    __tablename__ = "providers"
    info = field(JSON)


class Shipment(Row):
    __tablename__ = "shipments"
    provider = ref("providers")
    material = ref("materials")
    origin = field()
    destination = field()
    handling = field()
    delivery = field()
    status = field(default="Gathering participants")
    quote = field(Float, default=0)
    extra = field(Float, default=0)
    fee = field(Float, default=0)


class Cargo(Row):
    __tablename__ = "cargo"
    shipment = ref("shipments")
    owner = ref("users")
    kg = field(Float)
    listing = Column(Integer, ForeignKey("listings.id"))
    accepted = field(Boolean, default=False)
    share = field(Float, default=0)
    __table_args__ = (UniqueConstraint("shipment", "owner"),)


class Campaign(Row):
    __tablename__ = "campaigns"
    info = field(JSON)
    active = field(Boolean, default=True)


class Plan(Row):
    __tablename__ = "plans"
    info = field(JSON)
    active = field(Boolean, default=True)


class Enrollment(Row):
    __tablename__ = "enrollments"
    owner = ref("users", True)
    plan = ref("plans")
    expires = field()


class Policy(Row):
    __tablename__ = "policy"
    rate = field(Float)
    coordination = field(Float)
    grades = field(JSON)


class BidDetails(Row):
    __tablename__ = "bid_details"
    offer = ref("offers", True)
    kg = field(Float)
    grade = field()
    delivery = field()


Base.metadata.create_all(engine)


def require(ok, msg="Invalid request", code=400):
    if not ok:
        raise HTTPException(code, msg)


def serialize(row):
    return {c.name: getattr(row, c.name) for c in row.__table__.columns}


def clean(d, k, required=True):
    v = d.get(k, "")
    require(
        isinstance(v, str) and len(v) <= 600 and (v.strip() or not required),
        "Check " + k,
    )
    return v.strip()


def number(d, k, minimum=0):
    try:
        v = round(float(d.get(k) or 0), 2)
    except Exception:
        v = -1
    require(minimum <= v <= 1e9, "Check " + k)
    return v


def day(d, k):
    try:
        return date.fromisoformat(clean(d, k))
    except Exception:
        raise HTTPException(400, "Check " + k)


def save_region(db, u, d):
    r = db.query(Region).filter_by(owner=u.id).first() or Region(owner=u.id)
    info = {k: clean(d, k) for k in ["wilaya", "commune"]}
    info.update(
        phone=clean(d, "phone", u.role != "contributor"),
        capacity=number(d, "capacity"),
        notes=clean(d, "notes", False),
    )
    if u.role != "contributor":
        info["address"] = clean(d, "address")
        info["nearby"] = clean(d, "nearby", False)
        for k in (
            ["preferences", "needs"] if u.role == "industry" else ["preferences"]
        ):
            ids = d.get(k, [])
            require(isinstance(ids, list))
            info[k] = [m.id for m in db.query(Material) if str(m.id) in ids]
        require(info["preferences"], "Choose at least one material")
    u.name = clean(d, "name")
    if u.role == "industry":
        for k in ["company", "responsible", "sector", "description"]:
            info[k] = clean(d, k)
        b = db.query(IndustryProfile).filter_by(owner=u.id).first() or IndustryProfile(
            owner=u.id
        )
        b.company = info["company"]
        db.add(b)
        r.verified = False
    if u.role == "collector":
        b = db.query(CollectorProfile).filter_by(
            owner=u.id
        ).first() or CollectorProfile(owner=u.id)
        b.preferences = info["preferences"]
        b.bio = info["address"] + " " + info["notes"]
        db.add(b)
    r.info = info
    db.add(r)


columns = "company wilaya facility_type material accepted_conditions buying_price_dzd_kg contact source validation_status wilaya_valid has_price has_contact commune".split()


def ingest(db, raw, mapping, commit=False):
    require(
        isinstance(raw, str) and 0 < len(raw) < 2000000 and isinstance(mapping, dict)
    )
    reader = csv.DictReader(io.StringIO(raw.lstrip("\ufeff")))
    require(
        reader.fieldnames and len(set(reader.fieldnames)) == len(reader.fieldnames),
        "Missing or repeated headers",
    )
    seen = {o.fingerprint for o in db.query(Organization)}
    results = []
    for n, row in enumerate(reader, 2):
        require(n < 5002, "Maximum 5000 rows")
        data = {k: (row.get(mapping.get(k, k)) or "").strip() for k in columns}
        key = "|".join(
            " ".join(data[k].casefold().split())
            for k in ["company", "wilaya", "facility_type", "material"]
        )
        missing = [k for k, v in data.items() if not v or v.lower() == "not specified"]
        err = ""
        if None in row or any(
            k in missing for k in ["company", "wilaya", "facility_type", "source"]
        ):
            err = "Missing required fields or extra columns"
        elif key in seen:
            err = "Duplicate"
        elif any(len(v) > 2000 for v in data.values()):
            err = "Field too long"
        elif data["buying_price_dzd_kg"] and not re.fullmatch(
            r"\d+(\.\d+)?", data["buying_price_dzd_kg"]
        ):
            err = "Invalid price"
        if not err:
            seen.add(key)
            if commit:
                db.add(Organization(fingerprint=key, original=data))
        results.append(
            dict(
                row=n,
                name=data["company"],
                error=err,
                missing=missing,
                status=data["validation_status"],
            )
        )
    require(results, "No records")
    return dict(rows=results, valid=sum(not x["error"] for x in results))


def restricted(m):
    return m.name.casefold() not in {
        "plastic",
        "pet",
        "hdpe",
        "cardboard",
        "glass",
        "steel",
        "iron",
        "aluminum",
        "copper",
        "paper",
    }


def policy(db):
    return db.query(Policy).first()


with Session.begin() as db:
    if not policy(db):
        db.add(
            Policy(
                rate=30,
                coordination=0,
                grades={
                    "All": {
                        "A": "Clean and separated",
                        "B": "Some sorting needed",
                        "C": "Significant contamination",
                    }
                },
            )
        )
        f = db.query(PlatformFee).order_by(PlatformFee.id.desc()).first()
        if f and f.id == 1 and f.commission == 3:
            db.add(
                PlatformFee(
                    commission=0, fixed=f.fixed, premium=f.premium, featured=f.featured
                )
            )
        for name, price in [
            ("PET", 45),
            ("HDPE", 42),
            ("Batteries", 0),
            ("Electronic waste", 0),
        ]:
            if not db.query(Material).filter_by(name=name).first():
                m = Material(
                    name=name,
                    category="Restricted" if not price else "Plastic",
                    unit="kg",
                    minimum=0,
                )
                db.add(m)
                db.flush()
                db.add(MaterialPrice(material=m.id, price=price))
        ingest(
            db,
            Path("algeria_recycling_clean.csv").read_text(encoding="utf-8-sig"),
            {},
            True,
        )
        db.add(
            Plan(
                info=dict(
                    name="Industry Plus",
                    features="Featured placement",
                    price=3000,
                    days=30,
                )
            )
        )
        if os.getenv("DEMO", "1") == "1":
            db.add(
                Provider(
                    info=dict(
                        company="Demo carrier",
                        vehicle="Box truck",
                        capacity=2000,
                        regions="Blida, Algiers",
                        restriction="Dry separated loads",
                        pricing="By quotation",
                        available="Yes",
                        verified="No",
                        allowed=[1, 6],
                        demo=True,
                    )
                )
            )


def directory(db):
    return [
        dict(
            id=o.id,
            **{**o.original, **o.details},
            verified=o.verified,
            original=o.original,
        )
        for o in db.query(Organization)
    ]


def campaigns(db, audience):
    today = date.today().isoformat()
    return [
        serialize(x)
        for x in db.query(Campaign)
        if audience == "admin"
        or (
            x.active
            and x.info["start"] <= today <= x.info["end"]
            and x.info["audience"] in ["All", audience]
        )
    ]


def extras(db, u, data):
    admin = u.role == "admin"
    data.update(
        orgs=directory(db),
        policy=serialize(policy(db)),
        campaigns=campaigns(db, u.role),
    )
    data["regions"] = [
        dict(
            id=r.id,
            owner=r.owner,
            verified=r.verified,
            info=(
                r.info
                if r.owner == u.id
                else {
                    k: v
                    for k, v in r.info.items()
                    if k
                    in [
                        "wilaya",
                        "commune",
                        "preferences",
                        "needs",
                        "capacity",
                        "sector",
                        "description",
                    ]
                }
            ),
        )
        for r in db.query(Region)
        if r.owner == u.id or db.get(User, r.owner).role in ["collector", "industry"]
    ]
    for cls in [Provider, Shipment, Plan, Enrollment, BidDetails]:
        data[cls.__tablename__] = [
            serialize(x)
            for x in db.query(cls)
            if (cls != Enrollment or admin or x.owner == u.id)
            and (cls != BidDetails or x.offer in [o["id"] for o in data["offers"]])
        ]
    for sub in data["subscriptions"]:
        en = next((x for x in data["enrollments"] if x["owner"] == sub["owner"]), None)
        if en and en["expires"] < date.today().isoformat():
            sub["active"] = False
    data["cargo"] = []
    for c in db.query(Cargo):
        info = serialize(c)
        if c.owner != u.id and not admin:
            info.update(owner=None, listing=None)
        data["cargo"].append(info)
    for l in data["listings"]:
        for c in data["cargo"]:
            if (
                c["listing"] == l["id"]
                and c["owner"] == u.id
                and c["share"]
                and db.get(Shipment, c["shipment"]).status != "Cancelled"
            ):
                e = l["estimate"]
                diff = c["share"] - e["costs"]["Transport"]
                e["costs"]["Transport"] = c["share"]
                e.update(
                    quoted=True,
                    expenses=money(e["expenses"] + diff),
                    profit=money(e["profit"] - diff),
                )


def visible_load(l, u, db):
    return (
        l.owner == u.id
        or l.status in ["Published", "Under negotiation"]
        or db.query(Offer)
        .filter_by(listing=l.id, bidder=u.id, status="Accepted")
        .first()
    )


def extra_action(db, u, a, d, get, notice):
    def allow(ok):
        require(ok, "Not authorized", 403)

    admin = u.role == "admin"

    def info(keys):
        return {k: clean(d, k) for k in keys.split()}

    if a == "region":
        allow(not admin)
        save_region(db, u, d)
    elif a == "requestTrip":
        allow(u.role == "collector")
        provider = get(Provider, "provider")
        m = get(Material, "cargoType")
        p = provider.info
        require(
            not restricted(m) and m.id in p["allowed"] and p["available"] == "Yes",
            "Cargo or provider unavailable",
        )
        kg = number(d, "weight", 0.01)
        route = {
            k: v.casefold() for k, v in info("origin destination handling").items()
        }
        require(
            all(
                route[k] in [v.strip().casefold() for v in p["regions"].split(",")]
                for k in ["origin", "destination"]
            ),
            "Use exact service regions",
        )
        require(
            day(d, "delivery") >= date.today() and kg <= p["capacity"],
            "Check date and capacity",
        )
        route.update(
            provider=provider.id,
            material=m.id,
            delivery=d["delivery"],
            status="Gathering participants",
        )
        link = None
        if d.get("link"):
            l = get(Listing, "link")
            require(
                visible_load(l, u, db)
                and any(x["material"] == m.id for x in l.terms["items"])
                and l.status not in ["Cancelled", "Completed"]
            )
            require(
                not any(
                    db.get(Shipment, c.shipment).status != "Cancelled"
                    for c in db.query(Cargo).filter_by(owner=u.id, listing=l.id)
                ),
                "Already linked",
            )
            link = l.id
        trip = None
        for s in db.query(Shipment).filter_by(**route):
            loads = db.query(Cargo).filter_by(shipment=s.id).all()
            if (
                all(c.owner != u.id for c in loads)
                and sum(c.kg for c in loads) + kg <= p["capacity"]
            ):
                trip = s
                break
        if not trip:
            trip = Shipment(**route)
            db.add(trip)
            db.flush()
        db.add(Cargo(shipment=trip.id, owner=u.id, kg=kg, listing=link))
        notice(u.id, f"Transport request added to shipment #{trip.id}")
    elif a in ["advance", "approveTrip", "cancelTrip", "quote"]:
        s = get(Shipment)
        loads = db.query(Cargo).filter_by(shipment=s.id).order_by(Cargo.id).all()
        mine = next((c for c in loads if c.owner == u.id), None)
        if a == "approveTrip":
            allow(mine and s.status in ["Quoted", "Awaiting confirmation"])
            mine.accepted = True
            s.status = (
                "Scheduled"
                if all(c.accepted for c in loads)
                else "Awaiting confirmation"
            )
        elif a == "cancelTrip":
            allow(admin or mine)
            require(
                s.status
                in [
                    "Gathering participants",
                    "Ready for quotation",
                    "Quoted",
                    "Awaiting confirmation",
                ]
            )
            s.status = "Cancelled"
        elif a == "quote":
            allow(admin)
            require(s.status == "Ready for quotation")
            s.quote = number(d, "quote", 0.01)
            s.extra = number(d, "extra")
            s.fee = policy(db).coordination
            total = round((s.quote + s.extra + s.fee) * 100)
            weight = sum(x.kg for x in loads)
            used = 0
            for idx, c in enumerate(loads):
                cents = (
                    int(total * c.kg / weight) if idx < len(loads) - 1 else total - used
                )
                used += cents
                c.share = cents / 100
            s.status = "Quoted"
        else:
            allow(admin or (mine and s.status == "Gathering participants"))
            transitions = {
                "Gathering participants": "Ready for quotation",
                "Scheduled": "Loading",
                "Loading": "In transit",
                "In transit": "Delivered",
            }
            require(s.status in transitions)
            s.status = transitions[s.status]
        for c in loads:
            notice(c.owner, f"Shipment #{s.id} · {s.status} · {c.share} DZD share")
    else:
        allow(admin)
        if a == "changeRole":
            target = get(User)
            allow(
                target.role != "admin"
                and d.get("role") in ["collector", "industry", "contributor"]
            )
            require(
                not any(
                    db.query(cls).filter_by(**{attr: target.id}).first()
                    for cls, attr in [
                        (Listing, "owner"),
                        (Offer, "bidder"),
                        (Subscription, "owner"),
                        (Cargo, "owner"),
                    ]
                ),
                "Roles are locked after marketplace activity",
            )
            if target.role != d["role"]:
                for cls in [CollectorProfile, IndustryProfile, Region]:
                    db.query(cls).filter_by(owner=target.id).delete()
                target.role = d["role"]
                notice(target.id, "Role changed. Please complete your new profile.")
        elif a == "organization":
            o = get(Organization)
            changes = {
                k: clean(d, k, False)
                for k in [
                    "company",
                    "facility_type",
                    "material",
                    "commune",
                    "wilaya",
                    "contact",
                    "accepted_conditions",
                    "capacity",
                    "address",
                    "operation",
                    "grade",
                    "review",
                ]
            }
            if changes["capacity"]:
                number(d, "capacity", 0.01)
            o.details = {k: v for k, v in changes.items() if v}
            if d.get("verified") == "Yes":
                require(changes["review"], "Enter verification evidence")
            o.verified = date.today().isoformat() if d.get("verified") == "Yes" else ""
        elif a == "verifyCompany":
            r = get(Region)
            require(db.get(User, r.owner).role == "industry")
            r.verified = not r.verified
        elif a == "provider":
            p = get(Provider) if d.get("id") else Provider()
            values = info(
                "company vehicle regions restriction pricing available verified"
            )
            values.update(
                capacity=number(d, "capacity", 0.01),
                allowed=[
                    m.id
                    for m in db.query(Material)
                    if str(m.id) in d.get("preferences", []) and not restricted(m)
                ],
            )
            require(values["allowed"], "Select permitted materials")
            if p.id:
                require(
                    not any(
                        x.status not in ["Delivered", "Cancelled"]
                        for x in db.query(Shipment).filter_by(provider=p.id)
                    ),
                    "Provider has active shipments",
                )
            p.info = values
            db.add(p)
        elif a == "policy":
            p = policy(db)
            p.rate = number(d, "rate")
            p.coordination = number(d, "coordination")
            p.grades = {**p.grades, clean(d, "scope"): info("A B C")}
        elif a == "campaign":
            v = info("advertiser url placement audience start end")
            require(
                day(d, "start") <= day(d, "end")
                and re.match(r"^https?://[^\s]+$", v["url"]),
                "Check dates or URL",
            )
            v.update(price=number(d, "price"), photo=clean(d, "photo", False))
            require(
                not v["photo"]
                or re.fullmatch(str(u.id) + r"-[a-f0-9]{36}\.jpg", v["photo"])
            )
            db.add(Campaign(info=v))
        elif a == "plan":
            db.add(
                Plan(
                    info=dict(
                        **info("name features"),
                        days=int(number(d, "days", 1)),
                        price=number(d, "price"),
                    )
                )
            )
        elif a in ["togglePlan", "toggleAd"]:
            x = get(Plan if a == "togglePlan" else Campaign)
            x.active = not x.active
        elif a == "enroll":
            target = get(User, "industry")
            plan = get(Plan, "plan")
            require(
                target.role == "industry" and plan.active and plan.info["days"] <= 36500
            )
            row = db.query(Enrollment).filter_by(owner=target.id).first() or Enrollment(
                owner=target.id
            )
            row.plan = plan.id
            row.expires = (date.today() + timedelta(days=plan.info["days"])).isoformat()
            db.add(row)
            sub = db.query(Subscription).filter_by(
                owner=target.id
            ).first() or Subscription(owner=target.id)
            sub.active = d.get("enabled") == "Yes"
            sub.amount = plan.info["price"]
            db.add(sub)
            notice(target.id, "Subscription updated by administrator")
        else:
            require(False)
