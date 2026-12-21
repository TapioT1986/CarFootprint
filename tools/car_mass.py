#!/usr/bin/env python3
"""Median total mass (kg) per catalogue row, for the propulsion tax (data/car_mass.json).

Source: Traficom, open data of registered vehicles (TieliikenneAvoinData_<date>.csv, CC BY 4.0), the same extract and
the same brand + model + powertrain grouping as tools/build.py. The propulsion tax is charged for every started 100 kg of
total mass (Vehicle Tax Act), so only diesel, electric and plug-in hybrid rows and diesel hybrids are needed. Total mass = the largest mass
allowed in road traffic (tieliikSuurSallKokmassa), or the technical one when that is missing.

Standard library only (Smart App Control blocks pandas on the owner's PC). Reads about 1 GB, takes about a minute.
    py tools/car_mass.py sources/build_2026-09-30/TieliikenneAvoinData_2026-09-30.csv
"""
import csv
import json
import pathlib
import re
import statistics
import sys

import build

MIN_CARS = 20


def model_name(brand, commercial):
    """Same cleaning as in build.build_catalog()."""
    name = str(commercial).strip().upper()
    for prefix in (brand.upper() + " ", build.norm(brand) + " "):
        if name.startswith(prefix):
            name = name[len(prefix):]
    name = re.sub(r"\s+(HYBRID|PLUG-IN|PHEV)$", "", name)
    return name if len(name) <= 4 or re.search(r"[\d\-]", name) else name.title()


def main():
    path = pathlib.Path(sys.argv[1])
    root = pathlib.Path(__file__).resolve().parent.parent
    cat = json.loads((root / "data" / "catalog.json").read_text(encoding="utf-8"))
    rows = cat["models"] if isinstance(cat, dict) else cat
    want = {(*r[:3], build.burns_diesel(r)): ([], []) for r in rows if r[2] in "DEP" or build.burns_diesel(r)}
    with path.open(encoding="latin-1", newline="") as f:
        rd = csv.reader(f, delimiter=";")
        h = {n: i for i, n in enumerate(next(rd))}
        c = [h[n] for n in ("ajoneuvoluokka", "ensirekisterointipvm", "kayttovoima", "sahkohybridinluokka",
                            "merkkiSelvakielinen", "kaupallinenNimi", "tieliikSuurSallKokmassa", "teknSuurSallKokmassa")]
        for r in rd:
            if r[c[0]] != "M1":
                continue
            pt = build.powertrain(r[c[2]], r[c[3]])
            if pt not in ("D", "E", "P", "H") or not r[c[1]][-4:].isdigit():
                continue
            year = int(r[c[1]][-4:])
            if not build.OLD_FIRST_YEAR <= year <= build.LAST_YEAR:
                continue
            brand = re.sub(r",\s*VW$", "", r[c[4]]).strip()
            key = (brand, model_name(brand, r[c[5]]), pt, pt in "HP" and r[c[2]] in build.DIESEL_CODES)
            m = r[c[6]] or r[c[7]]
            if key in want and m.isdigit() and 800 <= int(m) <= 5000:
                want[key][year < build.FIRST_YEAR].append(int(m))
    want = {k: new if len(new) >= MIN_CARS else new + old for k, (new, old) in want.items()}  # older cars only for models that had ended
    out = [[*k[:3], int(statistics.median(v)), len(v)] + [1] * k[3] for k, v in want.items() if len(v) >= MIN_CARS]
    data = {"source": "Traficom, open data of registered vehicles, extract " + re.search(r"\d{4}-\d\d-\d\d", path.name)[0],
            "url": "https://tieto.traficom.fi/fi/tietotraficom/avoin-data/ajoneuvojen-avoin-data", "unit": "kg, median total mass; number of cars; 1 = diesel hybrid",
            "rows": out}
    txt = json.dumps(data, ensure_ascii=False, indent=1)
    txt = re.sub(r"\[\s+(\"[^\n]*\"),\s+(\"[^\n]*\"),\s+(\"[^\n]*\"),\s+(\d+),\s+(\d+)(,\s+1)?\s+\]",
                 lambda m: f"[{m[1]}, {m[2]}, {m[3]}, {m[4]}, {m[5]}{', 1' if m[6] else ''}]", txt)
    (root / "data" / "car_mass.json").write_text(txt + "\n", encoding="utf-8", newline="\n")
    print(f"{len(out)} of {len(want)} rows")
    for pt in "DEPH":
        v = [r[3] for r in out if r[2] == pt]
        print(pt, "median of models", statistics.median(v), min(v), max(v), "over cars",
              statistics.median([r[3] for r in out if r[2] == pt for _ in range(r[4] // 20)]))


if __name__ == "__main__":
    main()
