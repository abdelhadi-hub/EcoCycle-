import unittest
from test_flow import client, login, main
from planning import load_models


class PlanningTest(unittest.TestCase):
    def test_inference(self):
        login("collector")
        model = load_models()
        result = client.get("/api/planning").json()
        for key in ["dryShare", "generation"]:
            self.assertAlmostEqual(result[key]["value"], model[key]["algeria"])
            self.assertLess(result[key]["mae"], result[key]["baseline"])
        for key in ["Copper", "Aluminum"]:
            self.assertAlmostEqual(
                result["prices"][key]["value"], model["prices"][key]["next_value"]
            )
        self.assertNotEqual(
            result["generation"]["value"],
            client.get("/api/planning?income=10000").json()["generation"]["value"],
        )
        self.assertEqual(client.get("/api/planning?income=-1").status_code, 422)
        self.assertEqual(client.get("/api/planning?region=invalid").status_code, 400)
        self.assertEqual(
            client.get("/api/planning", headers={"Authorization": ""}).status_code, 401
        )
        main.engine.dispose()
