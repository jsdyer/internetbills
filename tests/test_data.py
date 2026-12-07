import json, sys, unittest
from pathlib import Path

root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root / "scripts"))


class Data(unittest.TestCase):
    def test_prices(self):
        rows = json.loads((root / "web/data/prices.json").read_text())
        self.assertEqual(len(rows), len({tuple(r[:4]) for r in rows}))
        self.assertIn(["archive", 1, 2008, "Canada", 3288], rows)
        self.assertIn(["fixed", 4, 2025, "Canada", 8365], rows)
        self.assertIn(["mobile", 6, 2025, "Canada", None], rows)
