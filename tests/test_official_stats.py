import json
import tempfile
import unittest
from pathlib import Path

from official_stats import official_stats, read_official, power_model

ROOT = Path(__file__).resolve().parents[1]


class OfficialStatsTests(unittest.TestCase):
    def test_release_snapshot(self):
        for maximum in (55, 58):
            stats = read_official(ROOT / "data", maximum)
            self.assertTrue(stats["available"])
            self.assertEqual(stats["count"], 41)
            self.assertEqual(stats["first"], "2026-10-03")
            self.assertEqual(stats["latest"], "2026-12-30")
            self.assertEqual(sum(row["count"] for row in stats["frequencies"]), 246)
            self.assertEqual(len(stats["frequencies"]), maximum)

    def test_power_model_uses_official_snapshot(self):
        model = power_model(ROOT / "data")
        self.assertEqual((model["source"], model["draws"], model["after"]), ("official", 41, "2026-12-30"))
        self.assertEqual(len(set(model["ticket"])), 6)

    def test_missing_and_invalid_snapshot(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            self.assertFalse(official_stats(root)["55"]["available"])
            (root / "official_power_655_provenance.json").write_text(json.dumps({
                "source_name": "Sports Toto", "source_url": "https://www.sportstoto.com.my/results_download.asp",
                "retrieved_at": "2026-12-31T03:02:30Z"
            }))
            path = root / "official_power_655.csv"
            for rows in (
                "2026-12-30,1,2,3,4,5,56\n",
                "2026-12-30,1,2,3,4,5,5\n",
                "2026-12-30,1,2,3,4,5,6\n2026-12-30,1,2,3,4,5,6\n",
                "2027-01-01,1,2,3,4,5,6\n",
            ):
                path.write_text("date,n1,n2,n3,n4,n5,n6\n" + rows)
                self.assertFalse(official_stats(root)["55"]["available"])
