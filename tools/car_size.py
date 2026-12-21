#!/usr/bin/env python3
"""Length per catalogue row (data/car_size.json), for comparing the size of cars.

Source: Traficom, open data of registered vehicles (TieliikenneAvoinData_<date>.csv, CC BY 4.0), the same extract and the same
brand + model + powertrain grouping as tools/build.py. Length = ajonKokPituus: 10th percentile, median and 90th percentile, because
one name can cover a hatchback and an estate (Golf 4.29-4.67 m). Cars first registered in Finland in 2001-2007 have three
figures of their own after the others when there are enough of both (a 2005 Corolla is shorter than a 2015 one). A row needs MIN_CARS cars with a length. The register also has a
body type code (korityyppi), but manufacturers use it differently (the VW ID.3 is an estate, the Kia Picanto a multi-purpose
vehicle), so it is not used. Boot volume is not in the register.

Standard library only. Reads about 1 GB, takes about half a minute.
    py tools/car_size.py sources/build_2026-09-30/TieliikenneAvoinData_2026-09-30.csv
"""
import csv
import json
import pathlib
import re
import sys

import build
from car_mass import model_name

MIN_CARS = 20


def main():
    path = pathlib.Path(sys.argv[1])
    root = pathlib.Path(__file__).resolve().parent.parent
    rows = json.loads((root / "data" / "catalog.json").read_text(encoding="utf-8"))
    # per row: [cars registered since 2008, older cars]
    want = {build.row_name(r): ([], []) for r in rows}
    names = {}
    with path.open(encoding="latin-1", newline="") as f:
        rd = csv.reader(f, delimiter=";")
        h = {n: i for i, n in enumerate(next(rd))}
        cls, reg, fuel, hyb, make, model, length = (h[n] for n in (
            "ajoneuvoluokka", "ensirekisterointipvm", "kayttovoima", "sahkohybridinluokka", "merkkiSelvakielinen",
            "kaupallinenNimi", "ajonKokPituus"))
        for r in rd:
            if r[cls] != "M1" or not r[reg][-4:].isdigit():
                continue
            year = int(r[reg][-4:])
            pt = build.powertrain(r[fuel], r[hyb])
            if pt is None or not build.OLD_FIRST_YEAR <= year <= build.LAST_YEAR:
                continue
            k = (r[make], r[model])
            if k not in names:
                brand = re.sub(r",\s*VW$", "", r[make]).strip()
                names[k] = (brand, model_name(brand, r[model]))
            brand, name = names[k]
            if pt == "B" and (brand.upper(), name.upper()) in build.ALWAYS_HYBRID:
                pt = "H"
            key = f"{brand}|{name}|{pt}".upper() + ("|D" if pt in "HP" and r[fuel] in build.DIESEL_CODES else "")
            if key in want:
                if r[length].isdigit() and 2400 <= int(r[length]) <= 6500:
                    want[key][year < build.FIRST_YEAR].append(int(r[length]))
    out = {}
    for key, (new, old) in want.items():
        for mm in ([new, old] if min(len(new), len(old)) >= MIN_CARS else [new + old]):
            if len(mm) >= MIN_CARS:
                mm = sorted(mm)
                out[key] = out.get(key, []) + [round(mm[int(p * (len(mm) - 1))] / 10) for p in (0.1, 0.5, 0.9)]
    data = {"source": "Traficom, open data of registered vehicles, extract " + re.search(r"\d{4}-\d\d-\d\d", path.name)[0],
            "url": "https://tieto.traficom.fi/fi/tietotraficom/avoin-data/ajoneuvojen-avoin-data",
            "unit": "length, cm: 10th percentile, median, 90th percentile; the same for cars registered in 2001-2007 if there are three more"}
    lines = ",\n".join("  " + json.dumps(k, ensure_ascii=False) + ": " + json.dumps(v) for k, v in out.items())
    text = json.dumps(data, ensure_ascii=False, indent=1)[:-2] + ',\n "rows": {\n' + lines + "\n }\n}\n"
    json.loads(text)
    (root / "data" / "car_size.json").write_text(text, encoding="utf-8", newline="\n")
    print(f"length for {len(out)} of {len(want)} rows, {sum(1 for v in out.values() if v[2] - v[0] > 15)} with versions of different length")


if __name__ == "__main__":
    main()
