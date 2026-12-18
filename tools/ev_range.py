#!/usr/bin/env python3
"""Official WLTP electric range per model, from the EEA register extracts for Finland.

Source: EEA, Monitoring of CO2 emissions from passenger cars (Regulation (EU) 2019/631),
CC BY 4.0. Each extract is the EEA data viewer's "Download search results (CSV)" for
Country = FI and one registration year (co2cars.apps.eea.europa.eu), saved as
sources/eea_fi_<year><F|P>*range*.csv (F = final, P = provisional; 11-21 MB each, not committed):
2025 provisional, and 2020-2024 final for models no longer sold new.

Each row is one registered car. For electric and plug-in hybrid cars this writes the
median "Electric range (km)", the median WLTP consumption (z, Wh/km -> kWh/100 km) and the
number of cars per make, commercial name and powertrain into data/eea_ev_range_fi.csv, in two
periods: "2025" (the latest year) and "2020-2024" (older years). build.py uses the 2025 figure
when the model is there with enough cars, and the older one otherwise (see ev_range_for_page),
matching the model list the same way as the electricity consumption.

The same medians per registration year go to data/eea_ev_years_fi.csv: the page gives a used car the
figures of its own model year (build.ev_years_for_page).

Plain Python (no pandas), so it runs on the owner's PC:
    py tools/ev_range.py
"""
import csv
import pathlib
import re
import statistics
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from build import EEA_BRAND_ALIASES, norm  # noqa: E402

PT = {"electric": "E", "petrol/electric": "P", "diesel/electric": "P"}
SANE = (10, 1200)  # km; a value outside this is a reporting error
LATEST = "2025"


def read(src, groups, period, years, year):
    rows = 0
    with src.open(encoding="utf-8-sig", newline="") as f:
        for r in csv.DictReader(f):
            rows += 1
            pt = PT.get((r.get("Ft") or "").strip().lower())
            if r.get("Country") != "FI" or not pt:
                continue
            try:
                km = float(r.get("Electric range (km)") or "nan")
            except ValueError:
                continue
            if not SANE[0] <= km <= SANE[1]:
                continue
            brand = norm(r["Mk"])
            brand = EEA_BRAND_ALIASES.get(brand, brand)
            model = norm(r["Cn"])
            if model.startswith(brand + " "):  # "VOLVO EX40" -> "EX40"
                model = model[len(brand) + 1:]
            try:
                wh = float(r.get("z (Wh/km)") or "nan")
            except ValueError:
                wh = float("nan")
            for g in (groups.setdefault((period, brand, model, pt), ([], [])),
                      years.setdefault((year, brand, model, pt), ([], []))):
                g[0].append(km)
                if 80 <= wh <= 400:  # Wh/km; outside = reporting error (same limits as build.add_electricity)
                    g[1].append(wh)
    return rows


def main():
    root = pathlib.Path(__file__).resolve().parent.parent
    files = sorted((root / "sources").glob("eea_fi_*range*.csv"))
    if not files:
        print("no sources/eea_fi_*range*.csv found", file=sys.stderr)
        return 1
    groups, years, used = {}, {}, []
    for src in files:
        m = re.match(r"eea_fi_(\d{4})([FP])", src.name)
        if not m:
            continue
        year, status = m.groups()
        period = LATEST if year == LATEST else "2020-2024" if "2020" <= year <= "2024" else None
        if period is None:
            continue
        rows = read(src, groups, period, years, year)
        used.append(f"{year} {'final' if status == 'F' else 'provisional'} ({src.name}, {rows} rows)")
        print(f"  {src.name}: {rows} rows", file=sys.stderr)
    out = root / "data" / "eea_ev_range_fi.csv"
    lines = [
        "# Official WLTP electric range (km) of electric and plug-in hybrid cars registered in Finland,",
        "# median per period, make, commercial name and powertrain (E = electric, P = plug-in hybrid), n = cars,",
        "# kwh = median WLTP electric energy consumption (kWh/100 km, EEA column z) of the same cars (blank if none).",
        "# Source: EEA, Monitoring of CO2 emissions from passenger cars (Regulation (EU) 2019/631), CC BY 4.0,",
        "# data viewer co2cars.apps.eea.europa.eu, Country FI: " + "; ".join(used) + ".",
        "# Made by tools/ev_range.py.",
        "period|make|model|pt|range_km|n|kwh",
    ]
    def table(g):
        for (per, b, m, p), (v, wh) in sorted(g.items()):
            kwh = f"{statistics.median(wh) / 10:.1f}" if wh else ""
            yield f"{per}|{b}|{m}|{p}|{round(statistics.median(v))}|{len(v)}|{kwh}"

    out.write_text("\n".join(lines + list(table(groups))) + "\n", encoding="utf-8", newline="\n")
    head = [lines[0], lines[1].replace("per period", "per registration year"), *lines[2:-1],
            "year|make|model|pt|range_km|n|kwh"]
    (root / "data" / "eea_ev_years_fi.csv").write_text("\n".join(head + list(table(years))) + "\n",
                                                       encoding="utf-8", newline="\n")
    print(f"{len(groups)} model groups from {len(used)} files -> {out.relative_to(root)}", file=sys.stderr)
    return 0


if __name__ == "__main__":
    sys.exit(main())
