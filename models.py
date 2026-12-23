from sqlalchemy import *
from sqlalchemy.orm import declarative_base, sessionmaker
from datetime import datetime, timezone
import os
from dotenv import load_dotenv

load_dotenv()
engine = create_engine(os.getenv("MARKET_DATABASE_URL", "sqlite:///market.db"))


@event.listens_for(engine, "connect")
def setup(conn, _):
    conn.execute("PRAGMA foreign_keys=ON")


Session = sessionmaker(engine, expire_on_commit=False)
Base = declarative_base()


class Row(Base):
    __abstract__ = True
    id = Column(Integer, primary_key=True)
    created = Column(DateTime, default=lambda: datetime.now(timezone.utc))


def field(t=String, **kw):
    return Column(t, nullable=False, **kw)


def ref(table, unique=False):
    return Column(Integer, ForeignKey(table + ".id"), nullable=False, unique=unique)


class User(Row):
    __tablename__ = "users"
    name = field()
    email = field(unique=True)
    password = field()
    role = field()
    disabled = field(Boolean, default=False)


class CollectorProfile(Row):
    __tablename__ = "collectors"
    owner = ref("users", True)
    bio = field()
    preferences = field(JSON)


class IndustryProfile(Row):
    __tablename__ = "industries"
    owner = ref("users", True)
    company = field()


class Material(Row):
    __tablename__ = "materials"
    name = field(unique=True)
    category = field()
    unit = field()
    minimum = field(Float)
    active = field(Boolean, default=True)


class MaterialPrice(Row):
    __tablename__ = "prices"
    material = ref("materials")
    currency = field(default="DZD")
    price = field(Float)


class PlatformFee(Row):
    __tablename__ = "fees"
    commission = field(Float)
    fixed = field(Float)
    premium = field(Float)
    featured = field(Float)


class Listing(Row):
    __tablename__ = "listings"
    owner = ref("users")
    kind = field()
    location = field()
    description = field()
    photo = field(default="")
    terms = field(JSON)
    status = field(default="Draft")
    featured = field(Float, default=0)
    __mapper_args__ = {"polymorphic_on": kind, "polymorphic_identity": "listing"}


class WasteOpportunity(Listing):
    __mapper_args__ = {"polymorphic_identity": "Collection"}


class IndustrialListing(Listing):
    __mapper_args__ = {"polymorphic_identity": "Supply"}


class Requirement(IndustrialListing):
    __mapper_args__ = {"polymorphic_identity": "Demand"}


class Conversation(Row):
    __tablename__ = "threads"
    listing = Column(Integer, ForeignKey("listings.id"))
    sender = ref("users")
    recipient = ref("users")


class Message(Row):
    __tablename__ = "messages"
    thread = ref("threads")
    author = ref("users")
    body = field()


class Offer(Row):
    __tablename__ = "offers"
    listing = ref("listings")
    bidder = ref("users")
    amount = field(Float)
    status = field(default="Pending")


class Transaction(Row):
    __tablename__ = "transactions"
    listing = ref("listings", True)
    offer = ref("offers", True)
    kg = field(Float, default=0)
    amount = field(Float, default=0)
    fee = field(Float, default=0)
    rate = field(Float)
    fixed = field(Float)
    proceeds = field(Float, default=0)
    costs = field(Float, default=0)


class Subscription(Row):
    __tablename__ = "subscriptions"
    owner = ref("users", True)
    amount = field(Float)
    active = field(Boolean)


class Notification(Row):
    __tablename__ = "notifications"
    owner = ref("users")
    body = field()


class Report(Row):
    __tablename__ = "reports"
    listing = ref("listings")
    author = ref("users")
    reason = field()
    resolved = field(Boolean, default=False)


class Dismissal(Row):
    __tablename__ = "dismissals"
    listing = ref("listings")
    owner = ref("users")
    __table_args__ = (UniqueConstraint("listing", "owner"),)
