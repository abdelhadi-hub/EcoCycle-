import atexit, os, tempfile, unittest, subprocess
from pathlib import Path

tmp = tempfile.TemporaryDirectory()
os.environ.update(
    MARKET_DATABASE_URL="sqlite:///" + Path(tmp.name, "test.db").as_posix(),
    DEMO="1",
    DEMO_PASSWORD="test-only",
)
import main
from fastapi.testclient import TestClient
from fastapi.staticfiles import StaticFiles

client = TestClient(main.app)
atexit.register(main.engine.dispose)
atexit.register(client.close)


def login(role):
    client.headers["Authorization"] = (
        "Bearer "
        + client.post(
            "/api/auth", json=dict(email=role + "@eco.test", password="test-only")
        ).json()
    )


class Flow(unittest.TestCase):
    def test_permissions(self):
        login("collector")
        for action in ["fees", "material", "cancel", "disable"]:
            assert client.post("/api/do/" + action, json=dict(id=1)).status_code == 403
        assert (
            client.post("/api/do/offer", json=dict(id=1, amount=-1)).status_code == 400
        )
        assert client.post("/api/do/offer", json=dict(id=1, amount=200)).is_success
        login("contributor")
        assert client.post("/api/do/accept", json=dict(id=1)).is_success
        t = client.get("/api/state").json()["transactions"][0]
        assert t["fee"] == t["amount"] == 0
        assert client.post("/api/do/confirm", json=dict(id=1)).status_code == 400
        main.engine.dispose()


if __name__ == "__main__":
    import uvicorn, threading, time

    main.app.mount("/", StaticFiles(directory="dist", html=True))
    server = uvicorn.Server(
        uvicorn.Config(main.app, host="127.0.0.1", port=8126, log_level="error")
    )
    th = threading.Thread(target=server.run, daemon=True)
    th.start()
    time.sleep(1)
    try:
        subprocess.run(["node", "market-test.cjs"], check=True)
    finally:
        server.should_exit = True
        th.join(3)
        main.engine.dispose()

