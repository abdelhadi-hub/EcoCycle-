import unittest
from unittest.mock import patch
from test_flow import client, login
from local_market import neighborhood


class RegionalTests(unittest.TestCase):
    @patch("local_market.local_history")
    def test_local_threshold_and_filters(self, history):
        cases = [[10, 3, 90, 5, 10] for _ in range(4)]
        history.return_value = {"blida": cases, "alger": cases * 2}
        cases.extend([[11, 3, 450, 40, 30], [10, 30, 900, 45, 100]])
        def estimate():
            return neighborhood(None, None, 10, 3, "Blida")
        self.assertEqual(estimate(), {"n": 4, "estimate": None})
        cases.append([10, 3, 90, 5, 10])
        self.assertEqual(estimate()["estimate"], dict(payout=90, expense=5, minutes=10))

    def test_demo_has_no_local_forecast(self):
        login("contributor")
        response = client.get("/api/local-estimate?material=1&kg=3&wilaya=Blida")
        self.assertTrue(response.json()["demo"])
        self.assertIsNone(response.json().get("estimate"))

