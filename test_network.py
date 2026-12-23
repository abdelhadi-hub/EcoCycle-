from test_flow import client, login, main
from pathlib import Path
import unittest


def send(a, **kw):
    r = client.post("/api/do/" + a, json=kw)
    assert r.is_success, r.text


def state():
    return client.get("/api/state").json()


def register(role, name):
    data = dict(
        register=True,
        role=role,
        name=name,
        phone="0555000000",
        email=name + "@example.test",
        password="demo-test",
        wilaya="Blida",
        commune="Blida",
        address="Centre",
        preferences=["1", "6", "4", "10"],
        needs=["10"],
        capacity=650,
        company=name,
        responsible="Example",
        description="Demo",
        sector="Packaging",
    )
    r = client.post("/api/auth", json=data)
    assert r.is_success, r.text
    client.headers["Authorization"] = "Bearer " + r.json()
    return r.json()


def publish(kind, m, kg, unit):
    r = client.post(
        "/api/draft",
        json=dict(
            kind=kind,
            title="Blida demo",
            location="Centre",
            description="Clean material",
            wilaya="Blida",
            commune="Blida",
            unit=unit,
            distance=10,
            workers=2,
            complexity="Easy",
            equipment=100,
            other=0,
            ask=0,
            items=[dict(material=m, kg=kg, quality="Clean")],
        ),
    )
    assert r.is_success, r.text
    send("publish", id=r.json())
    return r.json()


class Scenarios(unittest.TestCase):
    def test_directory(self):
        login("collector")
        data = dict(
            csv=Path("algeria_recycling_clean.csv").read_text(encoding="utf-8-sig"),
            mapping={},
        )
        assert client.post("/api/import", json=data).status_code == 403
        assert client.post("/api/do/enroll", json={}).status_code == 403
        login("admin")
        rows = state()["orgs"]
        assert len(rows) == 50 and len({x["wilaya"] for x in rows}) == 22
        assert (
            len([x for x in rows if "confirm still active" in x["validation_status"]])
            == 42
        )
        preview = client.post("/api/import", json=data).json()
        assert preview["valid"] == 0 and len(preview["rows"]) == 50
        assert client.post(
            "/api/import", json=dict(**data, confirm=preview["token"])
        ).is_success
        assert len(state()["orgs"]) == 50

    def test_transport(self):
        tokens = []
        for i, weight in enumerate([300, 500, 700]):
            tokens.append(register("collector", "shipper" + str(i)))
            send(
                "requestTrip",
                provider=1,
                cargoType=1,
                origin="Blida",
                destination="Algiers",
                handling="Dry separated loads",
                weight=weight,
                delivery="2030-11-11",
            )
        login("admin")
        send("advance", id=1)
        send("quote", id=1, quote=15000, extra=0)
        assert sorted(x["share"] for x in state()["cargo"]) == [3000, 5000, 7000]
        for token in tokens:
            client.headers["Authorization"] = "Bearer " + token
            send("approveTrip", id=1)
        assert state()["shipments"][0]["status"] == "Scheduled"
        login("admin")
        for i in range(3):
            send("advance", id=1)
        assert state()["shipments"][0]["status"] == "Delivered"

    def test_journey(self):
        collector = register("collector", "collectorB")
        register("contributor", "visitorA")
        l = publish("Collection", 1, 500, "kg")
        client.headers["Authorization"] = "Bearer " + collector
        assert any("New Collection" in x["body"] for x in state()["notifications"])
        assert (
            next(x for x in state()["listings"] if x["id"] == l)["estimate"]["gross"]
            == 20000
        )
        publish("Collection", 1, 300, "kg")
        industry = register("industry", "industrialC")
        owner = state()["me"]["id"]
        target = publish("Demand", 10, 2, "tonnes")
        client.headers["Authorization"] = "Bearer " + collector
        send("offer", id=target, amount=50000, bidKg=2000, bidGrade="A")
        client.headers["Authorization"] = "Bearer " + industry
        bid = state()["offers"][0]
        send("accept", id=bid["id"])
        client.headers["Authorization"] = "Bearer " + collector
        send("schedule", id=target, scheduled="2030-09-10")
        send("start", id=target)
        send("complete", id=target, kg=2000, costs=1000)
        client.headers["Authorization"] = "Bearer " + industry
        send("confirm", id=target, received=1999, grade="B")
        terms = next(x for x in state()["listings"] if x["id"] == target)["terms"]
        assert (
            terms["verifiedGrade"] == "B"
            and terms["items"][0]["quality"] == "Clean"
            and terms["items"][0]["kg"] == 2000
        )
        login("admin")
        send("enroll", industry=owner, plan=1, enabled="Yes")
        send(
            "campaign",
            advertiser="Test",
            url="https://example.org",
            start="2020-01-01",
            end="2035-01-01",
            placement="Home",
            audience="All",
            price=500,
        )
        assert client.get("/api/public").json()["campaigns"]
        client.headers["Authorization"] = "Bearer " + industry
        assert state()["subscriptions"][0]["active"]


def tearDownModule():
    main.engine.dispose()
