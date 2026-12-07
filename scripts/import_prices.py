"""Rebuild the reviewed price series from ISED HTML. Install beautifulsoup4 and lxml."""

import argparse, json, re
from decimal import Decimal
from pathlib import Path
from urllib.request import Request, urlopen
from bs4 import BeautifulSoup

DATA = Path(__file__).resolve().parents[1] / "web/data"
REGIONS = "NS QC ON MB SK BC Canada".split()


def cents(cell):
    s = re.sub(r"[\s$]", "", cell)
    if s.lower() in ("n.a.", "n.a", "n/a", "-"):
        return None
    if not re.fullmatch(r"\d+(?:\.\d{1,2})?", s):
        raise ValueError(f"Unexpected price {cell!r}")
    return int(Decimal(s) * 100)


def grid(table):
    return [
        [" ".join(c.stripped_strings) for c in r.select("th,td")]
        for r in table.select("tr")
    ]


def parse(new, old):
    output = {}

    def add(series, level, year, region, value):
        key = (series, int(level), int(year), region)
        if key in output:
            if key == ("mobile", 5, 2025, "QC available") and output[key] == value:
                return
            raise ValueError(f"Duplicate {key}")
        output[key] = value

    for service, hist, offers in [("fixed", "t6", "t31"), ("mobile", "t5", "tf30")]:
        rows = grid(new.select_one("#" + hist))
        if rows[1] != REGIONS:
            raise ValueError("Changed historical regions")
        for row in rows[2:]:
            if len(row) > 8:
                level = re.match(r"Level\s*(\d+)", row[0])[1]
            year = "".join(row[-8].split())
            for region, v in zip(REGIONS, row[-7:], strict=True):
                add(service, level, year, region, cents(v))
        for row in grid(new.select_one("#" + offers))[1:]:
            if len(row) == 4:
                level = row.pop(0).split()[-1]
            region, average, lowest = row
            add(
                service,
                level,
                2025,
                region + " available",
                [cents(average), cents(lowest)],
            )
    tables = old.select("table")
    for level, t in enumerate(tables[75:82], 1):
        rows = grid(t)
        if (
            not t.caption.get_text(strip=True).startswith("Level " + str(level))
            or rows[0][1:8] != REGIONS
        ):
            raise ValueError("Review old bands")
        for row in rows[1:-1]:
            for region, v in zip(REGIONS, row[1:8], strict=True):
                add("archive", level, row[0], region, cents(v))
    cities = grid(tables[53])
    if cities[0][1:] != ["Whitehorse", "Yellowknife", "Iqaluit"]:
        raise ValueError("Review northern cities")
    for level, row in enumerate(cities[1:], 1):
        for city, v in zip(cities[0][1:], row[1:], strict=True):
            add("archive", level, 2023, city, cents(v))
    if len(output) != 1223 or output["fixed", 4, 2025, "Canada"] != 8365:
        raise ValueError(f"Review table layout and anchor prices ({len(output)} cells)")
    return [[*k, v] for k, v in sorted(output.items())]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--folder",
        type=Path,
        help="Optional folder containing ised2025 and ised2023 HTML",
    )
    folder = parser.parse_args().folder
    urls = json.loads((DATA / "settings.json").read_text())["sources"]

    def get(year):
        raw = (
            (folder / ("ised" + year)).read_bytes()
            if folder
            else urlopen(
                Request(
                    urls[year], headers={"User-Agent": "CoolCode.ca Internet Bills"}
                ),
                timeout=90,
            ).read()
        )
        return BeautifulSoup(raw, "lxml")

    rows = parse(get("2025"), get("2023"))
    (DATA / "prices.json").write_text(
        "[\n" + ",\n".join(json.dumps(r) for r in rows) + "\n]\n"
    )


if __name__ == "__main__":
    main()
