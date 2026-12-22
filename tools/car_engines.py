#!/usr/bin/env python3
"""Official consumption by engine for the petrol, diesel and hybrid rows of the catalogue (data/car_engines.json).

One catalogue row holds every engine of a model, so its figure is the median of them all: a 2002 Nissan Almera is 6.9 l/100 km, but
the 1.8-litre one alone is 7.9 (user feedback 21.12.2026). The page offers these engines as an optional choice where it matters.

Source: Traficom, open data of registered vehicles (TieliikenneAvoinData_<date>.csv, CC BY 4.0), the same extract and the same
brand + model + powertrain grouping as tools/build.py: engine size (iskutilavuus), power (suurinNettoteho) and the official CO2 figure,
NEDC by model year until 2017 and WLTP after that, turned into litres like in build.py. Unlike the catalogue's yearly figures, cars
first registered in Finland since 2001 are used for every row, so that also the older model years have enough cars.

Engines are told apart by size in 0.1 l. One size is split by power only when the powers differ in consumption by more than
SPLIT (Golf 1.4: 55 and 90 kW). An engine needs MIN_CARS cars and MIN_SHARE of the row; a year needs MIN_YEAR cars. A row is left out
when no engine differs from the row's own figure by more than SPLIT in a year with a choice of engines.

Standard library only. Reads about 1 GB, takes about a minute. Rerun after a catalogue refresh, then a plain build.
    py tools/car_engines.py sources/build_2026-09-30/TieliikenneAvoinData_2026-09-30.csv
"""
import collections
import csv
import json
import pathlib
import re
import statistics
import sys

import build
from car_mass import model_name

MIN_CARS, MIN_SHARE, MIN_YEAR, SPLIT = 30, 0.005, 10, 0.05


def median(values):
    return statistics.median(values)


def power_groups(cars):
    """Powers within 3 kW of the next one (84 and 85 kW) are one engine; returns [cars of the engine] by power."""
    groups, last = [], None
    for car in sorted(cars, key=lambda c: c[1]):
        if last is None or car[1] - last > 3 or car[1] - groups[-1][0][1] > 6:
            groups.append([])
        groups[-1].append(car)
        last = car[1]
    return [g for g in groups if len(g) >= MIN_CARS]


def by_year(cars):
    years = collections.defaultdict(list)
    for year, _, _, litres in cars:
        years[year].append(litres)
    return years


def differs(groups, cars):
    """True when a power group differs from all the cars of the same engine size by more than SPLIT, compared year by year."""
    all_years = {y: median(v) for y, v in by_year(cars).items()}
    return any(median([c[3] / all_years[c[0]] for c in g]) - 1 > SPLIT or 1 - median([c[3] / all_years[c[0]] for c in g]) > SPLIT
               for g in groups)


def nedc_series(cars):
    """[last year, first year, l/100 km, year of the next change, l/100 km, ...]; empty when no year has enough cars."""
    years = {y: round(median(v), 1) for y, v in sorted(by_year(cars).items()) if len(v) >= MIN_YEAR}
    if not years:
        return []
    out = [max(years)]
    for y, litres in years.items():
        if len(out) == 1 or out[-1] != litres:
            out += [y, litres]
    return out


def at(series, year):
    """The series' figure for a year; the nearest end outside its years. The page does the same (engAt())."""
    litres = series[2]
    for y, v in zip(series[1::2], series[2::2]):
        if y <= year:
            litres = v
    return litres


def engines(nedc, wltp):
    """[[litres of engine size, kW or 0, cars, NEDC series or 0, [first year, last year, WLTP l/100 km] or 0], ...]"""
    total, out = len(nedc) + len(wltp), []
    sizes = collections.Counter(c[2] for c in nedc + wltp)
    for size, n in sorted(sizes.items()):
        if n < max(MIN_CARS, MIN_SHARE * total):
            continue
        a, b = ([c for c in cars if c[2] == size] for cars in (nedc, wltp))
        # one grouping for both tests, so that an engine sold in both periods keeps its name
        split = any(len(g) > 1 and differs(g, cars) for g, cars in ((power_groups(a), a), (power_groups(b), b)))
        groups = power_groups([(*c, 0) for c in a] + [(*c, 1) for c in b]) if split else [[(*c, 0) for c in a] + [(*c, 1) for c in b]]
        for g in groups:
            if len(g) < max(MIN_CARS, MIN_SHARE * total):
                continue
            series, new = nedc_series([c[:4] for c in g if not c[4]]), [c for c in g if c[4]]
            w = 0
            if len(new) >= MIN_YEAR:
                years = sorted(c[0] for c in new)
                w = [years[int(0.02 * (len(years) - 1))], years[int(0.98 * (len(years) - 1))], round(median([c[3] for c in new]), 1)]
            if series or w:
                kw = collections.Counter(c[1] for c in g).most_common(1)[0][0] if split else 0
                out.append([size, kw, len(g), series or 0, w])
    return out


def matters(row, found):
    """Is there a model year with a choice of engines (sold that year, a year to spare) where one of them differs from the row's
    own figure by more than SPLIT? The page shows the choice by the same rule (engChoices())."""
    first, last = (int(y) for y in re.findall(r"\d{4}", row[5])[:2]) if "\u2013" in row[5] else (int(row[5]),) * 2
    own = dict(row[11])
    for year in range(first, last + 1):
        if year <= build.LAST_NEDC_YEAR or row[3] is None:
            figures = [at(e[3], year) for e in found if e[3] and e[3][1] - 1 <= year <= e[3][0] + 1]
            ref = own[min(own, key=lambda o: abs(o - year))] if own else row[3]
        else:
            figures = [e[4][2] for e in found if e[4] and e[4][0] - 1 <= year <= e[4][1] + 1]
            ref = row[3]
        if len(figures) > 1 and any(abs(f / ref - 1) > SPLIT for f in figures):
            return True
    return False


def main():
    path = pathlib.Path(sys.argv[1])
    root = pathlib.Path(__file__).resolve().parent.parent
    rows = json.loads((root / "data" / "catalog.json").read_text(encoding="utf-8"))
    want = {build.row_name(r): (r, [], []) for r in rows if r[2] in "BDH"}  # [(year, kW, size, l/100 km)], NEDC and WLTP
    names = {}
    with path.open(encoding="latin-1", newline="") as f:
        rd = csv.reader(f, delimiter=";")
        h = {n: i for i, n in enumerate(next(rd))}
        cols = [h[n] for n in ("ajoneuvoluokka", "ensirekisterointipvm", "kayttoonottopvm", "kayttovoima", "sahkohybridinluokka",
                               "merkkiSelvakielinen", "kaupallinenNimi", "iskutilavuus", "suurinNettoteho", "NEDC_Co2", "WLTP_Co2")]

        def number(text):
            try:
                return float(text.replace(",", "."))
            except ValueError:
                return 0

        for r in rd:
            cls, reg, use, fuel, hyb, make, model, size, kw, nedc, wltp = (r[i] for i in cols)
            if cls != "M1" or not reg[-4:].isdigit() or not build.OLD_FIRST_YEAR <= int(reg[-4:]) <= build.LAST_YEAR:
                continue
            pt = build.powertrain(fuel, hyb)
            if pt not in ("B", "D", "H"):
                continue
            k = (make, model)
            if k not in names:
                brand = re.sub(r",\s*VW$", "", make).strip()
                names[k] = (brand, model_name(brand, model))
            brand, name = names[k]
            if pt == "B" and (brand.upper(), name.upper()) in build.ALWAYS_HYBRID:
                pt = "H"
            diesel = pt == "D" or fuel in build.DIESEL_CODES
            row = want.get(f"{brand}|{name}|{pt}".upper() + ("|D" if pt == "H" and diesel else ""))
            litres, power = round(number(size) / 1000, 1), round(number(kw))
            if row is None or not 0.5 <= litres <= 9 or not power:
                continue
            year = int(use[:4]) if use[:4].isdigit() else int(reg[-4:])
            factor = build.CO2_PER_LITRE["D" if diesel else pt]
            if 50 <= number(nedc) <= 400 and (year <= build.LAST_NEDC_YEAR or row[0][3] is None):
                row[1].append((year, power, litres, number(nedc) / factor))
            if 50 <= number(wltp) <= 400:
                row[2].append((year, power, litres, number(wltp) / factor))
    out, considered = {}, 0
    for key, (row, nedc, wltp) in want.items():
        found = engines(nedc, wltp)
        considered += len(found) > 1
        if len(found) > 1 and matters(row, found):
            out[key] = found
    data = {"source": "Traficom, open data of registered vehicles, extract " + re.search(r"\d{4}-\d\d-\d\d", path.name)[0],
            "url": "https://tieto.traficom.fi/fi/tietotraficom/avoin-data/ajoneuvojen-avoin-data",
            "unit": "per engine: size in litres, kW (0 = all powers of the size), figures (a car of 2017-2018 can have both), NEDC [last year, first year, l/100 km, year of the "
                    "next change, l/100 km, ...] or 0, WLTP [first year, last year, l/100 km] or 0"}
    lines = ",\n".join("  " + json.dumps(k, ensure_ascii=False) + ": " + json.dumps(v, separators=(",", ":")) for k, v in out.items())
    text = json.dumps(data, ensure_ascii=False, indent=1)[:-2] + ',\n "rows": {\n' + lines + "\n }\n}\n"
    json.loads(text)
    (root / "data" / "car_engines.json").write_text(text, encoding="utf-8", newline="\n")
    print(f"{sum(map(len, out.values()))} engines for {len(out)} rows; {considered} of {len(want)} rows have several engines")


if __name__ == "__main__":
    main()
