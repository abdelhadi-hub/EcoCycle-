from models import *
from fastapi import FastAPI, Depends, HTTPException, Header, UploadFile
from fastapi.responses import FileResponse
from sqlalchemy.exc import IntegrityError
from pathlib import Path
from PIL import Image
import hashlib, hmac, jwt, secrets, time, math, re
from io import BytesIO

app = FastAPI()
Base.metadata.create_all(engine)
key = Path(".market-key")
if not key.exists():
    key.write_text(secrets.token_hex(32))
secret = os.getenv("MARKET_SECRET") or key.read_text()
folder = Path("evidence")
folder.mkdir(exist_ok=True)

demo = os.getenv("DEMO", "1") == "1"


def hashed(p, s=None):
    s = s or secrets.token_hex(16)
    return s + ":" + hashlib.pbkdf2_hmac("sha256", p.encode(), s.encode(), 600000).hex()


def add(db, cls, **kw):
    row = cls(**kw)
    db.add(row)
    db.flush()
    return row


def check(ok, msg="Invalid input or workflow state", code=400):
    if not ok:
        raise HTTPException(code, msg)


def session():
    with Session() as db:
        yield db


def user(authorization: str = Header(""), db=Depends(session)):
    try:
        u = db.get(
            User,
            int(
                jwt.decode(
                    authorization.removeprefix("Bearer "), secret, algorithms=["HS256"]
                )["sub"]
            ),
        )
    except Exception:
        u = None
    check(u and not u.disabled, "Sign in again", 401)
    return u


def string(d, k, n=150):
    v = d.get(k)
    check(isinstance(v, str) and 0 < len(v.strip()) <= n, "Check " + k)
    return v.strip()


@app.post("/api/auth")
def auth(d: dict, db=Depends(session)):
    email = string(d, "email").lower()
    p = string(d, "password", 256)
    u = db.query(User).filter_by(email=email).first()
    if d.get("register"):
        check(isinstance(d.get("role"), str))
        check(
            not u and len(p) >= 8 and re.fullmatch(r"[^@ ]+@[^@ ]+\.[^@ ]+", email),
            "Use a new email and 8+ character password",
        )
        check(d.get("role") in ["contributor", "collector", "industry"])
        u = add(
            db,
            User,
            email=email,
            password=hashed(p),
            role=d["role"],
            name=string(d, "name"),
        )
        save_region(db, u, d)
        db.commit()
    check(
        u
        and not u.disabled
        and hmac.compare_digest(u.password, hashed(p, u.password.split(":")[0])),
        "Invalid credentials",
        401,
    )
    return jwt.encode(
        dict(sub=str(u.id), exp=time.time() + 43200), secret, algorithm="HS256"
    )


@app.post("/api/photo")
def upload(file: UploadFile, u=Depends(user)):
    check(u.role in ["contributor", "collector", "admin", "industry"], "Forbidden", 403)
    data = file.file.read(8000001)
    check(len(data) <= 8000000, "8 MB maximum")
    try:
        im = Image.open(BytesIO(data))
        assert im.width * im.height <= 20000000
        im = im.convert("RGB")
        im.thumbnail((1600, 1600))
    except Exception:
        raise HTTPException(400, "Invalid or oversized image")
    name = f"{u.id}-{secrets.token_hex(18)}.jpg"
    im.save(folder / name, quality=90)
    return dict(photo=name)


@app.get("/api/image/{name}")
def image(name: str):
    check(re.fullmatch(r"\d+-[a-f0-9]{36}\.jpg", name) and (folder / name).exists())
    return FileResponse(folder / name)


def export(row):
    data = {
        c.name: getattr(row, c.name)
        for c in row.__table__.columns
        if c.name not in ["password", "email"]
    }
    return data


from economics import estimate, money, charge
from pydantic import BaseModel, Field, ConfigDict
from typing import Literal


class Data(BaseModel):
    model_config = ConfigDict(allow_inf_nan=False, str_strip_whitespace=True)


class Item(Data):
    material: int = Field(gt=0)
    quality: Literal["Clean", "Mixed", "Damaged"]
    kg: float = Field(ge=0.01, le=1000000)
    expected: float = Field(ge=0, le=1000000, default=0)


class Terms(Data):
    items: list[Item] = Field(min_length=1, max_length=20)
    location: str = Field(min_length=2, max_length=120)
    description: str = Field(min_length=2, max_length=600)
    kind: Literal["Collection", "Supply", "Demand"]
    distance: float = Field(ge=0, le=20000)
    workers: int = Field(ge=1, le=500)
    complexity: Literal["Easy", "Standard", "Difficult"]
    equipment: float = Field(ge=0, le=1e9)
    other: float = Field(ge=0, le=1e9)
    ask: float = Field(ge=0, le=1e12)
    photo: str = ""
    title: str = Field(min_length=2, max_length=120)
    wilaya: str = Field(min_length=2, max_length=80)
    commune: str = Field(min_length=2, max_length=80)
    purpose: Literal["Available waste", "Polluted area"] = "Available waste"
    unit: Literal["kg", "tonnes"] = "kg"
    delivery: str = Field(default="", max_length=500)
    preferred: str = Field(default="", max_length=20)


def latest(db):
    return db.query(PlatformFee).order_by(PlatformFee.id.desc()).first()


with Session.begin() as db:
    if not latest(db):
        add(db, PlatformFee, commission=0, fixed=0, premium=3000, featured=500)
        for name, price in zip(
            "Plastic Steel Iron Aluminum Copper Cardboard Paper Glass Other".split(),
            [40, 65, 50, 120, 400, 15, 12, 8, 5],
        ):
            m = add(
                db,
                Material,
                name=name,
                unit="kg",
                minimum=0,
                category="Metal" if price >= 50 else name,
            )
            add(db, MaterialPrice, material=m.id, price=price)
    if demo and not db.query(User).first():
        for role in ["contributor", "collector", "industry", "admin"]:
            u = add(
                db,
                User,
                name=dict(
                    contributor="Inès",
                    collector="Amine",
                    industry="Atlas Demo",
                    admin="Lina",
                )[role],
                role=role,
                email=role + "@eco.test",
                password=hashed(os.getenv("DEMO_PASSWORD") or "CycleDemo26"),
            )
            if role == "collector":
                add(
                    db,
                    CollectorProfile,
                    owner=u.id,
                    bio="Algiers • truck and crew",
                    preferences=[1, 2],
                )
            if role == "industry":
                add(db, IndustryProfile, owner=u.id, company="Atlas Demo")
            if role in ["industry", "contributor"]:
                for kind, mat, kg, location, desc in (
                    [
                        (
                            "Collection",
                            2,
                            350,
                            "Oran",
                            "Dry steel offcuts, loading access",
                        )
                    ]
                    if role == "contributor"
                    else [
                        ("Supply", 1, 850, "Blida", "Sorted PET flakes"),
                        ("Demand", 6, 1200, "Algiers", "Dry baled cardboard"),
                    ]
                ):
                    add(
                        db,
                        Listing,
                        owner=u.id,
                        kind=kind,
                        location=location,
                        description=desc,
                        status="Published",
                        terms=dict(
                            items=[
                                dict(material=mat, kg=kg, quality="Clean", expected=0)
                            ],
                            distance=15,
                            workers=2,
                            complexity="Easy",
                            equipment=200,
                            other=0,
                            ask=10000 if kind == "Supply" else 0,
                        ),
                    )
from network import *
from local_market import (
    SiteReport,
    Assessment,
    publish_site,
    assess,
    neighborhood,
    place,
)


Base.metadata.create_all(engine)

OPEN = ["Published", "Under negotiation"]


def visible(l, u):
    return l.owner == u.id or u.role == "admin" or l.status in OPEN


@app.post("/api/draft")
def draft(t: Terms, u=Depends(user), db=Depends(session)):
    check(
        u.role
        in (["contributor", "collector"] if t.kind == "Collection" else ["industry"]),
        "Wrong listing type",
        403,
    )
    for x in t.items:
        m = db.get(Material, x.material)
        if t.unit == "tonnes":
            x.kg *= 1000
        check(
            m and not restricted(m),
            "Special authorization required. This material is unavailable for ordinary trade.",
        )
        check(
            m and m.active and x.kg >= m.minimum, "Inactive material or below minimum"
        )
    check(
        len(set(x.material for x in t.items)) == len(t.items),
        "Combine duplicate material quantities",
    )
    if t.photo:
        check(
            re.fullmatch(str(u.id) + r"-[a-f0-9]{36}\.jpg", t.photo)
            and (folder / t.photo).is_file()
        )
    cls = {
        "Collection": WasteOpportunity,
        "Supply": IndustrialListing,
        "Demand": Requirement,
    }[t.kind]
    l = add(
        db,
        cls,
        owner=u.id,
        location=t.location,
        description=t.description,
        photo=t.photo,
        terms=t.model_dump(exclude={"kind", "description", "location", "photo"}),
    )
    db.commit()
    return l.id


@app.post("/api/site")
def site(t: SiteReport, u=Depends(user), db=Depends(session)):
    return publish_site(db, u, t, folder, demo)


@app.get("/api/local-estimate")
def local_estimate(
    material: int, kg: float, wilaya: str, u=Depends(user), db=Depends(session)
):
    check(0 < kg <= 20000000 and 1 <= material <= 2147483647 and 2 <= len(wilaya) <= 80)
    if demo:
        return dict(n=0, estimate=None, demo=True)
    return neighborhood(db, u, material, kg, wilaya)


@app.get("/api/state")
def state(u=Depends(user), db=Depends(session)):
    admin = u.role == "admin"
    data = dict(me=export(u), demo=demo, fees=export(latest(db)))

    def rows(cls, condition=True):
        return [
            export(r) for r in db.query(cls).filter(condition).order_by(cls.id.desc())
        ]

    for cls in (Material, IndustryProfile, CollectorProfile):
        data[cls.__tablename__] = rows(cls)
    for m in data["materials"]:
        p = (
            db.query(MaterialPrice)
            .filter_by(material=m["id"])
            .order_by(MaterialPrice.id.desc())
            .first()
        )
        m.update(price=p.price, updated=p.created)
    data["users"] = rows(User)
    for account in data["users"]:
        if (
            not admin
            and account["id"] != u.id
            and account["role"] in ["admin", "contributor"]
        ):
            account["name"] = "Account #" + str(account["id"])
    data["notifications"] = rows(Notification, Notification.owner == u.id)[:30]
    data["subscriptions"] = rows(Subscription, admin or Subscription.owner == u.id)
    data["dismissals"] = rows(Dismissal, Dismissal.owner == u.id)
    data["reports"] = rows(Report) if admin else []
    data["threads"] = rows(
        Conversation, (Conversation.sender == u.id) | (Conversation.recipient == u.id)
    )
    data["messages"] = rows(
        Message, Message.thread.in_([x["id"] for x in data["threads"]])
    )
    own = db.query(Listing.id).filter_by(owner=u.id)
    data["offers"] = rows(
        Offer, admin or ((Offer.bidder == u.id) | Offer.listing.in_(own))
    )
    data["transactions"] = rows(
        Transaction, Transaction.offer.in_([x["id"] for x in data["offers"]])
    )
    if u.role != "collector":
        for t in data["transactions"]:
            t.pop("costs")
            t.pop("proceeds")
    data["listings"] = [
        dict(export(l), estimate=estimate(db, l))
        for l in db.query(Listing).order_by(Listing.featured.desc(), Listing.id.desc())
        if visible(l, u) or any(o["listing"] == l.id for o in data["offers"])
    ]
    data["assessments"] = rows(
        Assessment, Assessment.offer.in_([o["id"] for o in data["offers"]])
    )
    for listing in data["listings"]:
        if listing["terms"].get("site") and not admin and listing["owner"] != u.id:
            accepted = any(
                o["listing"] == listing["id"]
                and o["status"] == "Accepted"
                and o["bidder"] == u.id
                for o in data["offers"]
            )
            if not accepted:
                listing["location"] = (
                    listing["terms"]["commune"]
                    + " · exact location shared after acceptance"
                )
            for k in ["actualExpense", "actualMinutes"]:
                listing["terms"].pop(k, None)
    extras(db, u, data)
    return data


@app.post("/api/do/{action}")
def act(action: str, d: dict, u=Depends(user), db=Depends(session)):
    db.execute(text("BEGIN IMMEDIATE"))

    def num(k, maxval=1e12, minval=0):
        try:
            v = float(d[k])
        except Exception:
            raise HTTPException(400, "Check " + k)
        check(minval <= v <= maxval, "Check " + k)
        return money(v)

    def get(cls, k="id"):
        v = num(k, 2147483647, 1)
        check(v.is_integer())
        obj = db.get(cls, int(v))
        check(obj, "Unknown record")
        return obj

    def notice(uid, body):
        add(db, Notification, owner=uid, body=body)

    def permit(ok):
        check(ok, "Not authorized", 403)

    def send(thread, to):
        add(db, Message, thread=thread.id, author=u.id, body=string(d, "body", 1000))
        notice(to, u.name + " sent a message")

    admin = u.role == "admin"
    f = latest(db)
    if action in ["fees", "material", "disable", "resolve"]:
        permit(admin)
        if action == "fees":
            add(
                db,
                PlatformFee,
                commission=num("commission", 100),
                fixed=num("fixed"),
                premium=f.premium,
                featured=num("featured"),
            )
        if action == "material":
            m = get(Material) if d.get("id") else Material()
            m.name = string(d, "name", 50)
            m.category = string(d, "category", 50)
            m.minimum = num("minimum", 1000000)
            m.unit = string(d, "unit")
            check(m.unit in ["kg", "tonne"])
            m.active = d.get("active") == "yes"
            db.add(m)
            try:
                db.flush()
            except IntegrityError:
                raise HTTPException(400, "Material already exists")
            add(db, MaterialPrice, material=m.id, price=num("price", 1000000, 0.01))
        if action == "disable":
            target = get(User)
            check(target.role != "admin")
            target.disabled = not target.disabled
        if action == "resolve":
            get(Report).resolved = True
    elif (
        action
        in "changeRole region requestTrip advance approveTrip cancelTrip quote organization verifyCompany provider policy campaign plan togglePlan toggleAd enroll".split()
    ):
        extra_action(db, u, action, d, get, notice)
    elif action == "reply":
        t = get(Conversation)
        permit(u.id in [t.sender, t.recipient])
        send(t, t.sender if u.id == t.recipient else t.recipient)
    elif action == "direct":
        target = get(User)
        permit(
            not target.disabled
            and (
                (u.role == "industry" and target.role == "collector")
                or (u.role == "contributor" and target.role == "industry")
            )
        )
        send(add(db, Conversation, sender=u.id, recipient=target.id), target.id)
    elif action in ["accept", "reject"]:
        o = get(Offer)
        l = db.get(Listing, o.listing)
        permit(l.owner == u.id)
        check(l.status in OPEN and o.status == "Pending")
        o.status = "Accepted" if action == "accept" else "Rejected"
        notice(o.bidder, f"Offer on #{l.id} {o.status}")
        db.flush()
        pending = db.query(Offer).filter_by(listing=l.id, status="Pending")
        if action == "accept":
            check(not db.get(User, o.bidder).disabled)
            for other in pending.all():
                notice(other.bidder, f"Offer on #{l.id} declined")
            pending.update(dict(status="Rejected"))
            l.status = "Accepted"
            add(
                db,
                Transaction,
                listing=l.id,
                offer=o.id,
                rate=f.commission,
                fixed=f.fixed,
            )
        elif not pending.count():
            l.status = "Published"
    else:
        l = get(Listing)
        owner = l.owner == u.id
        if action == "publish":
            permit(owner)
            check(
                l.status == "Draft"
                and all(
                    db.get(Material, x["material"]).active for x in l.terms["items"]
                )
            )
            l.status = "Published"
            l.terms = {**l.terms, "published": date.today().isoformat()}
            for prof in db.query(CollectorProfile):
                if prof.owner != u.id and any(
                    x["material"] in prof.preferences for x in l.terms["items"]
                ):
                    notice(
                        prof.owner,
                        f"New {l.kind} #{l.id} · {l.terms.get('title',l.description)}",
                    )
        elif action == "feature":
            permit(owner and u.role == "industry")
            check(l.status in OPEN)
            check(not l.featured, "Already featured")
            sub = db.query(Subscription).filter_by(owner=u.id, active=True).first()
            en = db.query(Enrollment).filter_by(owner=u.id).first()
            if en and en.expires < date.today().isoformat():
                sub = None
            l.featured = -1 if sub or not f.featured else f.featured
        elif action == "cancel":
            permit(owner or admin)
            check(l.status in OPEN + ["Draft"])
            for other in db.query(Offer).filter_by(listing=l.id, status="Pending"):
                notice(other.bidder, f"Listing #{l.id} cancelled")
            l.status = "Cancelled"
            db.query(Offer).filter_by(listing=l.id, status="Pending").update(
                dict(status="Rejected")
            )
        elif action in ["schedule", "start", "complete", "confirm"]:
            t = db.query(Transaction).filter_by(listing=l.id).first()
            check(t)
            o = db.get(Offer, t.offer)
            if action == "confirm":
                permit(owner)
                check(l.status == "In progress" and t.kg > 0)
                if u.role == "industry":
                    check(d.get("grade") in ["A", "B", "C"])
                    l.terms = {
                        **l.terms,
                        "verifiedGrade": d["grade"],
                        "received": num("received", 20000000, 0.01),
                    }
                if l.terms.get("site") and d.get("actualMinutes"):
                    check(
                        d.get("actualExpense") not in ("", None),
                        "Enter actual expenses, including zero",
                    )
                    l.terms = {
                        **l.terms,
                        "actualMinutes": num("actualMinutes", 100000, 1),
                        "actualExpense": num("actualExpense"),
                    }
                t.amount = o.amount
                t.fee = charge(t.amount, t.rate, t.fixed)
                l.status = "Completed"
                notice(o.bidder, f"Deal #{l.id} confirmed")
            else:
                permit(o.bidder == u.id)
                if action == "schedule":
                    check(
                        l.status == "Accepted" and day(d, "scheduled") >= date.today()
                    )
                    l.terms = {**l.terms, "scheduled": d["scheduled"]}
                    l.status = "Collection scheduled"
                    notice(l.owner, "Collection scheduled for " + d["scheduled"])
                elif action == "start":
                    check(l.status == "Collection scheduled")
                    l.status = "In progress"
                    notice(l.owner, f"Collection #{l.id} in progress")
                else:
                    check(
                        l.status == "In progress" and not t.kg,
                        "Awaiting owner confirmation",
                    )
                    t.kg = num("kg", 20000000, 0.01)
                    t.costs = num("costs")
                    t.proceeds = o.amount if l.kind == "Demand" else num("proceeds")
                    notice(l.owner, f"Confirm weight and settlement on #{l.id}")
        else:
            check(not owner and l.status in OPEN)
            if action == "report":
                add(db, Report, listing=l.id, author=u.id, reason=string(d, "reason"))
            elif action == "contact":
                send(
                    add(db, Conversation, listing=l.id, sender=u.id, recipient=l.owner),
                    l.owner,
                )
            elif action == "dismiss":
                permit(u.role == "collector")
                old = db.query(Dismissal).filter_by(listing=l.id, owner=u.id).first()
                if old:
                    db.delete(old)
                else:
                    add(db, Dismissal, listing=l.id, owner=u.id)
            elif action == "offer":
                permit(u.role == "collector")
                check(
                    not db.query(Offer)
                    .filter_by(listing=l.id, bidder=u.id, status="Pending")
                    .first(),
                    "Offer already pending",
                )
                bid = add(
                    db,
                    Offer,
                    listing=l.id,
                    bidder=u.id,
                    amount=num("amount", 1e12, 0.01),
                )
                if l.terms.get("site"):
                    assess(db, bid, d)
                if d.get("bidGrade"):
                    check(d["bidGrade"] in ["A", "B", "C"])
                    add(
                        db,
                        BidDetails,
                        offer=bid.id,
                        grade=d["bidGrade"],
                        kg=num("bidKg", 20000000, 0.01),
                        delivery=clean(d, "bidDelivery", False),
                    )
                l.status = "Under negotiation"
                notice(l.owner, f"New offer on #{l.id}")
            else:
                raise HTTPException(400, "Unknown action")
    db.commit()
    return True


@app.get("/api/public")
def public(db=Depends(session)):
    return dict(
        orgs=directory(db),
        columns=columns,
        demo=demo,
        campaigns=campaigns(db, "Public"),
        materials=[serialize(m) for m in db.query(Material) if m.active],
        listings=[
            dict(
                id=l.id,
                title=l.terms.get("title", l.description),
                region=l.terms.get("wilaya", l.location),
                kind=l.kind,
                materials=[
                    db.get(Material, x["material"]).name for x in l.terms["items"]
                ],
                kg=sum(x["kg"] for x in l.terms["items"]) or None,
            )
            for l in db.query(Listing)
            .filter(Listing.status.in_(OPEN))
            .order_by(Listing.id.desc())
        ],
        completed=db.query(Listing).filter_by(status="Completed").count(),
        kg=sum(t.kg for t in db.query(Transaction) if t.amount > 0),
        volume=sum(t.amount for t in db.query(Transaction)),
    )


@app.post("/api/import")
def preview(d: dict, u=Depends(user), db=Depends(session)):
    check(u.role == "admin", "Admin only", 403)
    db.execute(text("BEGIN IMMEDIATE"))
    result = ingest(db, d.get("csv"), d.get("mapping", {}))
    digest = hashlib.sha256(
        json.dumps([d["csv"], d.get("mapping"), result], sort_keys=True).encode()
    ).hexdigest()
    token = hmac.new(secret.encode(), digest.encode(), "sha256").hexdigest()
    if d.get("confirm"):
        check(d.get("confirm") == token, "Preview again before confirming")
        ingest(db, d["csv"], d.get("mapping", {}), True)
        db.commit()
    return dict(**result, token=token)


from fastapi import Query
from planning import load_models, country_features, price_features, predict


@app.get("/api/planning")
def planning(
    population: int | None = Query(None, ge=10000, le=1600000000),
    income: float | None = Query(None, ge=100, le=300000),
    region: str | None = None,
    u=Depends(user),
):
    try:
        models = load_models()
    except (OSError, ValueError):
        raise HTTPException(503, "Training artifacts unavailable")
    defaults = models["defaults"]
    region = region or defaults["region"]
    check(region in models["regions"], "Unknown region")
    inputs = dict(
        population=population or defaults["population"],
        income=income or defaults["income"],
        region=region,
    )
    features = country_features(**inputs, regions=models["regions"])

    def metrics(m):
        return {k: m[k] for k in ["mae", "baseline", "n"]}

    data = dict(inputs=inputs, regions=models["regions"], prices={})
    for k in ["generation", "dryShare"]:
        m = models[k]
        data[k] = dict(
            **metrics(m), value=math.exp(predict(m, features)), observed=m["observed"]
        )
    for k, m in models["prices"].items():
        year, month = map(int, m["last"].split("M"))
        value = m["history"][-1] * math.exp(predict(m, price_features(m["history"])))
        data["prices"][k] = dict(
            **metrics(m),
            value=value,
            previous=m["history"][-1],
            month=f"{year+month//12}-{month%12+1:02d}",
            last=m["last"].replace("M", "-"),
        )
    return data
