#!/usr/bin/env python3
"""Build AutonKulut.fi's index.html (repository CarFootprint) from the open data sources.

Steps
  1. realworld.json  from data/eea_obfcm_2024_aggregated.csv (committed, small)
  2. catalog.json    from the two large source files below (not committed)
  3. index.html      = tools/template.html with both JSON blobs inlined

Source files, downloaded by hand into --sources (default ./sources):

  TieliikenneAvoinData_*.csv
      Traficom, "Ajoneuvojen avoin data" (CC BY 4.0). The Finnish vehicle
      register: one row per vehicle, ~2.6 M passenger cars.
      https://avoindata.suomi.fi/data/fi/dataset/ajoneuvojen-avoin-data

  eea_fi_*.csv
      EEA, "CO2 emissions from new passenger cars" (CC BY 4.0), filtered to
      Country = FI. Carries z (Wh/km), the WLTP electricity consumption that
      the Finnish register does not record.
      https://co2cars.apps.eea.europa.eu/

Without those two files the script still rebuilds index.html from the JSON
already in data/, so a plain `python3 tools/build.py` always works.

Usage
    python3 tools/build.py [--sources DIR] [--root DIR]
"""

import argparse
import hashlib
import json
import pathlib
import re
import sys
import unicodedata

# --- tuning -----------------------------------------------------------------

MIN_CARS_PER_MODEL = 300      # drop models too rare to be worth listing
MIN_CARS_OTHER_FUEL = 30      # the rarer fuel of a hybrid already in the list (petrol V60 Cross Country) needs only this many
MIN_CARS_PER_BRAND_FUEL = 1000  # drop brand averages built on too few cars
MIN_CARS_PER_NEDC_YEAR = 30   # a model's NEDC figure for one year needs this many cars
MIN_ODOMETERS = 30            # with fewer odometer readings a model gets the median km per year of its powertrain
LAST_NEDC_YEAR = 2017         # WLTP applied to all new registrations from September 2018
FIRST_YEAR, LAST_YEAR = 2008, 2026
# Models that ended before FIRST_YEAR (Nissan Almera) come from cars registered since this year, when most have an NEDC figure.
OLD_FIRST_YEAR = 2001
# Date of the Traficom register extract as a year fraction (30.9.2026 = 2026.75). The age at the last inspection and so the
# km per year follow from it, so it must match the extract.
REGISTER_DATE = 2026.75
# WLTP CO2 (g/km) per litre of fuel burnt, used to turn the register's CO2
# figure into a consumption figure.
CO2_PER_LITRE = {"B": 23.3, "H": 23.3, "D": 26.4}
# Sold only as full hybrids, but the register has no hybrid class for many of the older cars and they would count as petrol.
ALWAYS_HYBRID = {("TOYOTA", "PRIUS"), ("HONDA", "INSIGHT"), ("LEXUS", "RX400H")}
# Register fuel codes whose fuel is diesel: diesel, and electricity + diesel. The hybrid class does not tell the fuel, so until
# 1.45 diesel hybrids (BMW 520d, Audi A6 TDI, Mercedes E 300 de, Volvo V60 plug-in) were calculated as petrol hybrids.
DIESEL_CODES = {"02", "44"}


def burns_diesel(row):
    """True for the catalogue rows of diesel hybrids. The 13th field is 1 = diesel hybrid, 0 = petrol version of a hybrid whose
    main row is a diesel one; other rows do not have it."""
    return len(row) > 12 and row[12] == 1


def row_name(row):
    """What identifies a catalogue row whatever its place: 'BRAND|MODEL|powertrain', with '|D' for a diesel hybrid. The page makes
    the id of a shared car from the same text (rowName())."""
    return "|".join(row[:3]).upper() + ("|D" if burns_diesel(row) else "")


# Register fuel/hybrid codes -> our powertrain letters.
# 04 = electric; hybrid class 01 = plug-in, 02 = full hybrid; else 01/02 = petrol/diesel.
def powertrain(fuel_code, hybrid_class):
    if fuel_code == "04":
        return "E"
    if hybrid_class == "01":
        return "P"
    if hybrid_class == "02":
        return "H"
    return {"01": "B", "02": "D"}.get(fuel_code)


# Manufacturer names in the EEA data are legal entities ("AUDI AG"), and one
# brand can sit under several of them. Everything a brand's cars are reported
# under is pooled into one average for that brand.
BRAND_TO_MANUFACTURERS = {
    "VOLKSWAGEN": ["VOLKSWAGEN"],
    "AUDI": ["AUDI AG", "AUDI HUNGARIA"],
    "BMW": ["BMW AG"],
    "MINI": ["BMW AG"],
    "MERCEDES-BENZ": ["MERCEDES-BENZ AG"],
    "SKODA": ["SKODA"],
    "SEAT": ["SEAT"],
    "CUPRA": ["SEAT"],
    "VOLVO": ["VOLVO"],
    "TOYOTA": ["TOYOTA", "TOYOTA MOTOR CORPORATION"],
    "LEXUS": ["TOYOTA MOTOR CORPORATION"],
    "KIA": ["KIA", "KIA SLOVAKIA"],
    "HYUNDAI": ["HYUNDAI", "HYUNDAI CZECH", "HYUNDAI ASSAN", "HYUNDAI TURKIYE"],
    "FORD": ["FORD WERKE GMBH"],
    "NISSAN": ["NISSAN AUTOMOTIVE EUROPE"],
    "PEUGEOT": ["AUTOMOBILES PEUGEOT", "PSA", "STELLANTIS AUTO"],
    "CITROEN": ["AUTOMOBILES CITROEN", "PSA", "STELLANTIS AUTO"],
    "DS": ["PSA", "STELLANTIS AUTO"],
    "OPEL": ["OPEL AUTOMOBILE", "STELLANTIS AUTO"],
    "FIAT": ["FIAT GROUP", "STELLANTIS EUROPE"],
    "JEEP": ["CHRYSLER", "STELLANTIS EUROPE"],
    "ALFA ROMEO": ["ALFA ROMEO"],
    "RENAULT": ["RENAULT"],
    "DACIA": ["DACIA"],
    "MAZDA": ["MAZDA", "MAZDA EUROPE"],
    "HONDA": ["HONDA MOTOR CO"],
    "SUZUKI": ["SUZUKI MOTOR CORPORATION", "MAGYAR SUZUKI"],
    "MITSUBISHI": ["MITSUBISHI MOTORS CORPORATION", "MITSUBISHI MOTORS THAILAND"],
    "SUBARU": ["SUBARU"],
    "PORSCHE": ["PORSCHE"],
    "LAND ROVER": ["JAGUAR LAND ROVER LIMITED"],
    "JAGUAR": ["JAGUAR LAND ROVER LIMITED"],
    "MG": ["SAIC MOTOR CORPORATION"],
    "BYD": ["BYD AUTO"],
}

# Brands with no measured data of their own (electric-only makers, and marques
# the EEA subset leaves out) fall back to the fleet average.
EEA_BRAND_ALIASES = {"TESLA MOTORS": "TESLA"}


def norm(s):
    """Upper-case, strip accents, squeeze spaces — for matching names."""
    s = unicodedata.normalize("NFD", str(s))
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    return re.sub(r"\s+", " ", s.upper()).strip()


# --- step 1: measured real-world consumption --------------------------------

def build_realworld(root):
    """Pool the EEA's per-manufacturer OBFCM averages into per-brand factors.

    For petrol/diesel/hybrid the useful number is the ratio measured/WLTP,
    because the calculator multiplies a model's WLTP figure by it.
    For plug-in hybrids the ratio is meaningless (WLTP assumes a full battery),
    so the measured litres/100 km is carried through instead.
    """
    # Plain Python on purpose: the default build (without the large source CSVs)
    # then needs no third-party packages at all.
    path = root / "data" / "eea_obfcm_2024_aggregated.csv"
    df = []
    for l in path.read_text(encoding="utf-8").splitlines():
        if not l.strip() or l.startswith("#") or l.startswith("year|"):
            continue
        year, man, fuel, n, obfcm, wltp, gap = l.split("|")
        df.append({"man": man, "fuel": fuel, "n": int(n),
                   "obfcm": float(obfcm), "wltp": float(wltp), "gap": float(gap)})

    # Sanity check: every row's own gap % must follow from its two consumption
    # figures. A row that fails was mis-transcribed, so drop it.
    def consistent(r):
        implied = (r["obfcm"] / r["wltp"] - 1) * 100
        rounding = max(1.5, (0.006 / r["wltp"] + 0.006 / r["obfcm"]) * 100
                       * (r["obfcm"] / r["wltp"]) + 0.6)
        return abs(implied - r["gap"]) <= rounding
    bad = sum(1 for r in df if not consistent(r))
    if bad:
        print(f"  dropped {bad} inconsistent row(s)", file=sys.stderr)
    df = [r for r in df if consistent(r)]

    def pooled(sub):
        n = sum(r["n"] for r in sub)
        return (n, sum(r["obfcm"] * r["n"] for r in sub) / n,
                sum(r["wltp"] * r["n"] for r in sub) / n)

    # "PE" pools plug-in petrol and plug-in diesel; both behave the same way. "DE" = plug-in diesel alone (fleet only), for
    # a diesel plug-in without a figure of its own.
    groups = {"P": ["P"], "D": ["D"], "PE": ["PE", "DE"]}
    fleet = {}
    for key, codes in {**groups, "DE": ["DE"]}.items():
        n, ob, wl = pooled([r for r in df if r["fuel"] in codes])
        fleet[key] = {"n": n, "ob": round(ob, 2), "wl": round(wl, 2), "k": round(ob / wl, 3)}

    brands = {}
    for brand, makers in BRAND_TO_MANUFACTURERS.items():
        entry = {}
        for key, codes in groups.items():
            sub = [r for r in df if r["man"] in makers and r["fuel"] in codes]
            if sub and sum(r["n"] for r in sub) >= MIN_CARS_PER_BRAND_FUEL:
                n, ob, wl = pooled(sub)
                entry[key] = [round(ob, 2) if key == "PE" else round(ob / wl, 3), n]
        if entry:
            brands[brand] = entry
    return {"fleet": fleet, "brand": brands}


# --- step 2: the model catalogue --------------------------------------------

def build_catalog(sources):
    """One row per brand + model + powertrain, from the Finnish register. Models with NEDC figures only come last."""
    reg = next(iter(sorted(sources.glob("TieliikenneAvoinData_*.csv"))), None)
    if reg is None:
        return None  # checked before importing pandas: sources/ may hold only small extracts
    import numpy as np
    import pandas as pd

    print(f"  reading {reg.name} (slow, ~2.6 M rows)", file=sys.stderr)

    cols = ["ajoneuvoluokka", "ensirekisterointipvm", "kayttovoima", "sahkohybridinluokka",
            "merkkiSelvakielinen", "kaupallinenNimi", "suurinNettoteho", "omamassa",
            "WLTP_Co2", "NEDC_Co2", "matkamittarilukema", "kayttoonottopvm"]
    df = pd.read_csv(reg, sep=";", encoding="latin-1", usecols=cols, dtype=str, low_memory=False)
    df = df[df.ajoneuvoluokka == "M1"]  # passenger cars only

    for c in ["WLTP_Co2", "NEDC_Co2", "matkamittarilukema"]:
        df[c] = pd.to_numeric(df[c].str.replace(",", "."), errors="coerce")
    df["year"] = pd.to_numeric(df.ensirekisterointipvm.str[-4:], errors="coerce")
    df["pt"] = [powertrain(f, h) for f, h in zip(df.kayttovoima, df.sahkohybridinluokka)]
    df = df[df.pt.notna() & df.year.between(OLD_FIRST_YEAR, LAST_YEAR)]

    # Model year = the year the car was first taken into use anywhere (kayttoonottopvm). ensirekisterointipvm is the first
    # registration in Finland: until 12/2026 the age was counted from it, so used imports (18 % of cars) looked too young.
    def year_fraction(year, month):
        month = pd.to_numeric(month, errors="coerce")
        return year + (month.where(month.between(1, 12), 6.5) - 0.5) / 12

    df["use"] = pd.to_numeric(df.kayttoonottopvm.str[:4], errors="coerce").fillna(df.year)
    first_use = year_fraction(df.use, df.kayttoonottopvm.str[4:6])
    # The odometer reading comes from the last periodic inspection (at 4, 6, 8 and 10 years, then every year) or from the
    # registration of a used import, so km per year = reading / age at that time, not age today. Cars under 4 years have a
    # reading only if imported or inspected early (3-5 % of them, 45,000 km a year, so mostly taxis): only the imports are used.
    age = REGISTER_DATE - first_use
    inspected = np.select([age >= 10, age >= 8, age >= 6, age >= 4], [np.floor(age), 8, 6, 4], 0.0)
    imported = year_fraction(df.year, df.ensirekisterointipvm.str[3:5]) - first_use
    read_at = np.maximum(inspected, imported.where(imported >= 1, 0))
    km = df.matkamittarilukema
    df["km_per_year"] = (km / read_at.where(read_at >= 1)).where(km.between(1000, 1_500_000))

    df["brand"] = df.merkkiSelvakielinen.fillna("").str.replace(r",\s*VW$", "", regex=True).str.strip()

    def model_name(brand, commercial):
        name = str(commercial).strip().upper()
        for prefix in (brand.upper() + " ", norm(brand) + " "):
            if name.startswith(prefix):
                name = name[len(prefix):]
        name = re.sub(r"\s+(HYBRID|PLUG-IN|PHEV)$", "", name)
        if len(name) <= 4 or re.search(r"[\d\-]", name):
            return name          # "ID.4", "A3", "C-HR" stay upper-case
        return name.title()

    df["model"] = [model_name(b, n) for b, n in zip(df.brand, df.kaupallinenNimi)]
    df = df[df.model.str.len() > 0]
    hybrid = [(b.upper(), m.upper()) in ALWAYS_HYBRID for b, m in zip(df.brand, df.model)]
    df.loc[pd.Series(hybrid, index=df.index) & (df.pt == "B"), "pt"] = "H"

    # A hybrid row (H, P) is either petrol or diesel, so that its consumption, years and mileage come from one fuel only. The
    # main row has the fuel of most of the cars (the size limit counts both); the rarer fuel gets a row of its own (1.46).
    name = ["brand", "model", "pt"]
    key = name + ["diesel"]
    df["diesel"] = df.pt.isin(["H", "P"]) & df.kayttovoima.isin(DIESEL_CODES)
    everyone, df = df, df[df.year >= FIRST_YEAR]  # models that ended before FIRST_YEAR are added last from 'everyone'
    size = df.groupby(name).size()
    main_diesel = df.groupby(name).diesel.mean() > 0.5

    def last_model_year(years):
        """The last year with at least 1 % of the model's cars (and 5 cars): drops strays, keeps a model still on sale."""
        n = years.value_counts()
        return int(max(n[n >= max(5, 0.01 * len(years))].index, default=years.median()))

    columns = dict(
        count=("year", "size"),
        year_lo=("use", lambda s: int(s.quantile(0.05))),
        year_hi=("use", last_model_year),
        wltp=("WLTP_Co2", "median"),
        km_per_year=("km_per_year", "median"),
        readings=("km_per_year", "count"),
    )
    grouped = df.groupby(key).agg(**columns).reset_index()
    # typical mileage by powertrain, diesel hybrids on their own ("HD", "PD")
    typical_km = df.groupby(df.pt.where(~df.diesel, df.pt + "D")).km_per_year.median()
    names = list(zip(grouped.brand, grouped.model, grouped.pt))
    grouped["main"] = [d == main_diesel[k] for d, k in zip(grouped.diesel, names)]
    grouped = grouped[[size[k] >= MIN_CARS_PER_MODEL and (m or n >= MIN_CARS_OTHER_FUEL)
                       for k, m, n in zip(names, grouped.main, grouped["count"])]]
    grouped = grouped.sort_values("count", ascending=False)

    # (key, row) pairs: the rows of the models and those of the rarer fuel of a hybrid
    catalog, other_fuel = [], []
    for r in grouped.itertuples():
        factor = None if r.pt == "P" else CO2_PER_LITRE.get("D" if r.diesel else r.pt)
        litres = round(r.wltp / factor, 1) if factor and pd.notna(r.wltp) else None
        km_year = int(round(r.km_per_year if r.readings >= MIN_ODOMETERS else typical_km[r.pt + "D" * bool(r.diesel)], -2))
        (catalog if r.main else other_fuel).append((
            (r.brand, r.model, r.pt, bool(r.diesel)),
            [r.brand, r.model, r.pt, litres, int(r.count), f"{r.year_lo}–{r.year_hi}", km_year]))

    # Models that ended before WLTP (Toyota Avensis, Volvo V70 diesel, Nissan Note...) have no WLTP figure at all. They are
    # handled below with their NEDC figures; until 12/2026 they were dropped here (user feedback: no Avensis in the search).
    nedc_only = [(k, c) for k, c in catalog if c[2] in "BDH" and c[3] is None and c[1] != "NAN"]
    catalog = [(k, c) for k, c in catalog if c[2] in "EP" or c[3] is not None]
    catalog.sort(key=lambda x: x[0])

    # Cars first registered up to 2017 were type-approved with the older NEDC
    # test, whose figures are much further from real-world consumption than
    # WLTP's. Keep their own NEDC figure per model and year, so the page can
    # use it with an NEDC-specific correction instead of the WLTP one.
    late = {k for k, c in nedc_only + other_fuel if c[3] is None}
    old = df[df.pt.isin(["B", "D", "H"]) & df.NEDC_Co2.between(50, 400)]
    per_year = old.groupby(key + ["use"]).NEDC_Co2.agg(["median", "size"]).reset_index()
    per_year = per_year[per_year["size"] >= MIN_CARS_PER_NEDC_YEAR]
    nedc = {}

    # Models that ended before 2008, or soon after, and are not in the catalogue yet, from cars registered since 2001. Their figures
    # are NEDC ones only, so a model still sold after the NEDC years is left out.
    listed = {k[:3] for k, _ in catalog + nedc_only + other_fuel}
    old = everyone[everyone.pt.isin(["B", "D", "H"]) & ~everyone.diesel & (everyone.model != "NAN")]
    old = old[[k not in listed for k in zip(old.brand, old.model, old.pt)]]
    old = old[old.groupby(name).year.transform("size") >= MIN_CARS_PER_MODEL]
    ended = [((r.brand, r.model, r.pt, False),
              [r.brand, r.model, r.pt, None, int(r.count), f"{max(r.year_lo, OLD_FIRST_YEAR)}–{r.year_hi}",
               int(round(r.km_per_year if r.readings >= MIN_ODOMETERS else typical_km[r.pt], -2))])
             for r in old.groupby(key).agg(**columns).reset_index().itertuples() if r.year_hi <= LAST_NEDC_YEAR]
    keys = {k for k, _ in ended}
    late |= keys
    per_year = per_year[[k not in keys for k in zip(per_year.brand, per_year.model, per_year.pt, per_year.diesel)]]
    ended_years = old[old.NEDC_Co2.between(50, 400) & (old.use >= OLD_FIRST_YEAR)].groupby(key + ["use"]).NEDC_Co2.agg(["median", "size"]).reset_index()
    per_year = pd.concat([per_year, ended_years[ended_years["size"] >= MIN_CARS_PER_NEDC_YEAR]])

    for r in per_year.itertuples():
        k = (r.brand, r.model, r.pt, bool(r.diesel))
        if r.use <= LAST_NEDC_YEAR or k in late:
            nedc.setdefault(k, []).append([int(r.use), round(r.median / CO2_PER_LITRE["D" if r.diesel else r.pt], 1)])

    # NEDC-only models come last, so that the row numbers in older share links still point to the same models; for the same
    # reason diesel hybrids (added in 1.45) come after the others and the rarer fuels of hybrids (1.46) after everything else.
    nedc_only = [(k, c) for k, c in nedc_only if k in nedc]
    nedc_only.sort(key=lambda x: (x[0][3], x[0]))
    other_fuel = [(k, c) for k, c in other_fuel if c[2] == "P" or c[3] is not None or k in nedc]
    other_fuel.sort(key=lambda x: x[0])
    print(f"   {len(nedc_only)} models with NEDC figures only", file=sys.stderr)
    for pt, v in typical_km.items():
        print(f"   typical {pt}: {v:.0f} km a year", file=sys.stderr)
    ended = sorted((k, c) for k, c in ended if k in nedc)
    print(f"   {len(ended)} models that ended before {FIRST_YEAR}, {sum(c[4] for _, c in ended)} cars", file=sys.stderr)
    everything = catalog + nedc_only + other_fuel + ended
    others = {k for k, _ in other_fuel}
    fuel = [1 if k[3] else 0 if k in others else None for k, _ in everything]
    return [c for _, c in everything], [sorted(nedc.get(k, [])) for k, _ in everything], fuel


def attach_nedc_and_fuel(catalog, nedc, fuel):
    """Append each row's [[year, NEDC l/100 km], ...] list (empty when none) and, for hybrid rows whose fuel must be told,
    r[12]: 1 = diesel, 0 = petrol (see burns_diesel()). Other rows stay one field shorter."""
    return [r + [n] + ([] if f is None else [f]) for r, n, f in zip(catalog, nedc, fuel, strict=True)]


def add_electricity(catalog, sources):
    """Append WLTP kWh/100 km to electric and plug-in rows, from the EEA file."""
    import pandas as pd

    eea = next(iter(sorted(sources.glob("eea_fi_*.csv"))), None)
    if eea is None or catalog is None:
        return catalog
    print(f"  reading {eea.name}", file=sys.stderr)

    e = pd.read_csv(eea, low_memory=False)
    e["brand"] = e.Mk.map(norm)
    e["model"] = e.Cn.map(norm)
    # The commercial name sometimes repeats the brand ("VOLVO EX40").
    e["model"] = [m[len(b) + 1:] if m.startswith(b + " ") else m for b, m in zip(e.brand, e.model)]
    e["pt"] = e.Ft.map({"electric": "E", "petrol/electric": "P", "diesel/electric": "P"})
    e["wh_km"] = e["z (Wh/km)"]
    e = e[e.pt.notna() & e.wh_km.between(80, 400)]

    ev_default = round(float(e[e.pt == "E"].wh_km.median()) / 10, 1)
    phev_default = round(float(e[e.pt == "P"].wh_km.median()) / 10, 1)

    out = []
    for row in catalog:
        brand, model, pt = EEA_BRAND_ALIASES.get(norm(row[0]), norm(row[0])), norm(row[1]), row[2]
        kwh, matched = None, 0
        if pt in "EP":
            same = e[(e.brand == brand) & (e.pt == pt)]
            hit = same[(same.model == model) | same.model.str.startswith(model + " ")]
            if not len(hit):
                # Fall back to the model family: "ID.4 PRO 150 KW" -> "ID.4".
                family = model.split(" ")[0]
                if len(family) >= 2:
                    wider = same[(same.model == family) | same.model.str.startswith(family + " ")]
                    hit = wider if len(wider) >= 5 else hit
            if len(hit):
                kwh, matched = round(float(hit.wh_km.median()) / 10, 1), len(hit)
        out.append(row + [kwh, matched])
    return out, ev_default, phev_default


def fill_old_electricity(catalog, root):
    """Fill missing kWh/100 km from data/eea_ev_consumption_fi_2020_2022.csv.

    The 2025 EEA extract only covers models still sold new in 2025, so older
    electric cars such as the Nissan Leaf 40 kWh or Renault Zoe got a default.
    The fallback file carries their WLTP figure from Finnish registrations in
    2020-2022. A model must match exactly, or be the only model starting with
    the catalogue's name, so a generic "LEAF" never borrows a 62 kWh figure.
    """
    path = root / "data" / "eea_ev_consumption_fi_2020_2022.csv"
    if not path.exists():
        return catalog, 0
    table = {}
    for line in path.read_text(encoding="utf-8").splitlines():
        if line.startswith("#") or line.startswith("make|") or not line.strip():
            continue
        make, model, pt, _years, rows, wh = line.split("|")
        table.setdefault((norm(make), pt), []).append((norm(model), int(rows), int(wh)))

    filled = 0
    out = []
    for r in catalog:
        r = list(r)
        if r[2] in "EP" and r[7] is None:
            cands = table.get((norm(r[0]), r[2]), [])
            model = norm(r[1])
            hit = [c for c in cands if c[0] == model] or \
                  [c for c in cands if c[0].startswith(model + " ")]
            if len(hit) == 1:
                r[7], r[8] = round(hit[0][2] / 10, 1), hit[0][1]
                filled += 1
        out.append(r)
    return out, filled


# --- model-level real-world consumption -------------------------------------

MIN_VEHICLES_PER_MODEL = 50     # below this the model average is too noisy
FACTOR_RANGE = (0.85, 2.0)      # a factor outside this means we matched the wrong car
PT_TO_EEA = {"B": "p", "H": "p", "D": "d"}


def attach_model_realworld(catalog, root, row_fuel):
    """Append each model's measured consumption to its catalogue row.

    data/eea_obfcm_2024_models.csv holds litres per 100 km measured from the
    cars' own fuel meters, pooled per make + model + fuel. For petrol, diesel
    and hybrids we store the ratio measured/WLTP, because the page multiplies a
    model's WLTP figure by it. For plug-in hybrids we store the measured litres
    themselves, since their WLTP figure assumes a full battery and means little.

    Rows keep two extra fields: the value and the number of vehicles behind it,
    or None and 0 when no model-level match was good enough.
    """
    path = root / "data" / "eea_obfcm_2024_models.csv"
    if not path.exists():
        return [r + [None, 0] for r in catalog]

    measured = {}
    for line in path.read_text(encoding="utf-8").splitlines():
        if line.startswith("#") or line.startswith("make|") or not line.strip():
            continue
        make, model, fuel, n, l100 = line.split("|")
        measured[(norm(make), norm(model), fuel)] = (int(n), float(l100))

    def look_up(brand, model, fuels):
        """Exact model first, then the model family ("ID.4 PRO" -> "ID.4")."""
        for f in fuels:
            hit = measured.get((brand, model, f))
            if hit and hit[0] >= MIN_VEHICLES_PER_MODEL:
                return hit
        family = model.split(" ")[0]
        if len(family) < 2:
            return None
        pooled_n, pooled_sum = 0, 0.0
        for (mk, cn, f), (n, l100) in measured.items():
            if mk == brand and f in fuels and (cn == family or cn.startswith(family + " ")):
                pooled_n += n
                pooled_sum += l100 * n
        if pooled_n >= MIN_VEHICLES_PER_MODEL:
            return pooled_n, pooled_sum / pooled_n
        return None

    out, exact = [], 0
    for r, f in zip(catalog, row_fuel, strict=True):
        brand, model, pt, wltp = norm(EEA_BRAND_ALIASES.get(norm(r[0]), r[0])), norm(r[1]), r[2], r[3]
        value, n = None, 0
        dsl = f == 1  # a hybrid's fuel must match: the V60 plug-in of 2012-2018 is a diesel, the later one not
        if pt == "P":
            hit = look_up(brand, model, ("de",) if dsl else ("pe",))
            if hit:
                n, value = hit[0], round(hit[1], 2)
        elif pt in PT_TO_EEA:
            hit = look_up(brand, model, ("d" if dsl else PT_TO_EEA[pt],))
            if hit and wltp:
                factor = hit[1] / wltp
                if FACTOR_RANGE[0] <= factor <= FACTOR_RANGE[1]:
                    n, value = hit[0], round(factor, 3)
        exact += value is not None
        out.append(r + [value, n])
    print(f"   model-level consumption for {exact} of {len(catalog)} models", file=sys.stderr)
    return out


# --- prices -----------------------------------------------------------------

MONTHS_FI = ["tammikuu", "helmikuu", "maaliskuu", "huhtikuu", "toukokuu", "kesäkuu",
             "heinäkuu", "elokuu", "syyskuu", "lokakuu", "marraskuu", "joulukuu"]
MONTHS_EN = ["January", "February", "March", "April", "May", "June",
             "July", "August", "September", "October", "November", "December"]
FALLBACK_PRICES = {"petrol": {"value": 1.85}, "diesel": {"value": 1.75},
                   "electricity": {"value": 0.15}}


def apply_prices(page, root):
    """Put the latest official prices into the page as its default values."""
    path = root / "data" / "prices.json"
    prices = json.loads(path.read_text(encoding="utf-8")) if path.exists() else dict(FALLBACK_PRICES)

    def month_name(period, names):
        # "2026M06" -> "kesäkuu 2026"
        try:
            y, m = period.split("M")
            return f"{names[int(m) - 1]} {y}"
        except (ValueError, IndexError, AttributeError):
            return period

    fuel, elec = prices.get("petrol", {}), prices.get("electricity", {})
    fallback_url = prices.get("source", {}).get("url", "")

    def a(item, text):
        url = item.get("url") or fallback_url
        return f'<a href="{url}" target="_blank" rel="noopener">{text}</a>'

    if fuel.get("period") and elec.get("period") and fallback_url:
        fi = (f'Oletushinnat Tilastokeskukselta: polttoaineet '
              f'{a(fuel, month_name(fuel["period"], MONTHS_FI))}, sähkö '
              f'{a(elec, month_name(elec["period"], MONTHS_FI))}. '
              f'Vaihda omiin hintoihisi, jos ne poikkeavat.')
        en = (f'Default prices from Statistics Finland: fuel '
              f'{a(fuel, month_name(fuel["period"], MONTHS_EN))}, electricity '
              f'{a(elec, month_name(elec["period"], MONTHS_EN))}. '
              f'Change them to your own if they differ.')
    else:
        fi = "Oletushinnat ovat arvioita. Vaihda omiin hintoihisi."
        en = "Default prices are estimates. Change them to your own."

    for token, key in (("__P_PETROL__", "petrol"), ("__P_DIESEL__", "diesel"),
                       ("__P_ELEC__", "electricity")):
        page = page.replace(token, str(prices[key]["value"]))
    # month and source of each default price, shown next to the price on the result cards
    src = {k: {"period": prices[k].get("period", ""), "url": prices[k].get("url") or fallback_url}
           for k in ("petrol", "diesel", "electricity") if k in prices}
    page = page.replace("__PRICE_SRC__", json.dumps(src, separators=(",", ":")))
    return page.replace("__PRICES_NOTE_FI__", fi).replace("__PRICES_NOTE_EN__", en)


def inspection_for_page(catalog, root):
    """Link each catalogue row to a Traficom inspection model series.

    data/inspection.json comes from tools/update_inspection.py. Traficom groups
    cars by model series ("Toyota COROLLA", "BMW 3-sarja", "Mercedes-Benz C"),
    all powertrains together; the catalogue has commercial names ("320D",
    "C 300 E", "ID.3 PRO 150 KW"). A row matches the longest series name that
    its model name starts with, at a word or number boundary.
    """
    path = root / "data" / "inspection.json"
    if not path.exists():
        return None
    doc = json.loads(path.read_text(encoding="utf-8"))
    brand_key = lambda b: {"bmw i": "bmw", "tesla motors": "tesla", "ford-cng-technik": "ford"}.get(b.lower(), b.lower())
    by_brand = {}
    for name in doc["models"]:
        for b in sorted({r[0] for r in catalog} | {"BMW", "Tesla", "Ford"}, key=len, reverse=True):
            if name.lower().startswith(b.lower() + " "):
                by_brand.setdefault(brand_key(b), []).append((name[len(b) + 1:].upper(), name))
                break
    for v in by_brand.values():
        v.sort(key=lambda s: len(s[0]), reverse=True)
    squash = lambda s: re.sub(r"[\s.]+", "", s)

    # New electric models that share a name with an older, different car
    different_car = [("renault", "MEGANE E-TECH"), ("renault", "SCENIC E-TECH"),
                     ("porsche", "MACAN 4"), ("ford", "EXPLORER")]

    def match(brand, model, pt):
        m = re.sub(r"^MAZDA(?=\d)", "", model.upper().replace("-KLASSE", ""))
        if any(brand_key(brand) == b and m.startswith(p) for b, p in different_car):
            return None
        if brand_key(brand) == "bmw" and m[:1].isdigit():
            m = m[0] + "-SARJA"
        first = m.split(" ")[0]
        for s, name in by_brand.get(brand_key(brand), []):
            if m == s or m.startswith(s + " "):
                return name
            ms, ss = squash(m), squash(s)
            # "C 300 E" -> C, "NX300H" -> NX, but "IX1" is not IX and "IONIQ6" is not IONIQ
            if ms.startswith(ss) and (len(ms) == len(ss) or not ms[len(ss)].isalpha()) \
                    and not re.fullmatch(re.escape(s) + r"\d", first):
                return name
        return None

    idx = [match(r[0], r[1], r[2]) for r in catalog]
    used = sorted({n for n in idx if n})
    return {"y": doc["year"], "ys": doc["years"], "url": doc["url"], "all": doc["all"],
            "m": {n: doc["models"][n] for n in used}, "idx": idx}


# --- electric range -----------------------------------------------------------

EV_MIN_2025 = 50  # cars; a smaller 2025 group gives way to a larger 2020-2024 one


def ev_range_for_page(catalog, root):
    """Official WLTP electric range (km) per catalogue row, 0 when unknown.

    data/eea_ev_range_fi.csv comes from tools/ev_range.py (EEA register, Finland): the
    2025 figure, or the 2020-2024 one for models no longer sold new (register years ending
    before 2025, or missing from 2025). A 2025 group of fewer than EV_MIN_2025 cars that the
    2020-2024 register beats in numbers gives way to the older figure (user report 17.12.2026:
    Enyaq 60 had 15 cars in 2025 with 311 km and 21.0 kWh/100 km, 927 cars in 2020-2024 with
    372 km and 17.6). Matching follows add_electricity(): same make and powertrain, model
    equal to or starting with the catalogue name, else the model family ("ID.4 PRO" ->
    "ID.4") when at least 5 cars match. Several matches give the car-weighted median.

    Returns (ranges, kwh): kwh maps a row index to the older period's WLTP kWh/100 km and its
    car count whenever that period was chosen (Outlander plug-in 2017-2024 had 45 km but the 2025
    model's 23.4 kWh, now 16.9; XC40 had 422 km but 25.1 kWh from 2020-2022, now 18.7; user feedback
    18.12.2026), so the page's consumption follows the same cars as the range (applied to the page's catalogue only; data/catalog.json keeps
    the 2025 register figure)."""
    path = root / "data" / "eea_ev_range_fi.csv"
    if not path.exists():
        return [0] * len(catalog)
    tables = {}
    for line in path.read_text(encoding="utf-8").splitlines():
        if line.startswith("#") or line.startswith("period|") or not line.strip():
            continue
        per, b, m, p, km, n, *rest = line.split("|")
        kwh = float(rest[0]) if rest and rest[0] else None
        tables.setdefault(per, {}).setdefault((b, p), []).append((m, int(km), int(n), kwh))

    def wmedian(hits):
        vals = sorted(hits, key=lambda h: h[1])
        half, acc = sum(h[2] for h in vals) / 2, 0
        for h in vals:
            acc += h[2]
            if acc >= half:
                return h[1]
        return 0

    def wmedian_kwh(hits):
        vals = sorted((h for h in hits if h[3]), key=lambda h: h[3])
        half, acc = sum(h[2] for h in vals) / 2, 0
        for h in vals:
            acc += h[2]
            if acc >= half:
                return h[3]
        return None

    def match(table, brand, model, pt):
        same = table.get((brand, pt), [])
        hits = [h for h in same if h[0] == model or h[0].startswith(model + " ")]
        if not hits:
            family = model.split(" ")[0]
            wider = [h for h in same if len(family) >= 2 and (h[0] == family or h[0].startswith(family + " "))]
            hits = wider if sum(h[2] for h in wider) >= 5 else []
        return (wmedian(hits), sum(h[2] for h in hits), wmedian_kwh(hits)) if hits else (0, 0, None)

    out, older, small, kwh_over = [], 0, 0, {}
    for r in catalog:
        if r[2] not in "EP":
            out.append(0)
            continue
        brand, model = EEA_BRAND_ALIASES.get(norm(r[0]), norm(r[0])), norm(r[1])
        # a model whose register years end before 2025 takes the older figure first ("GOLF" plug-in
        # hybrid 2018-2024: 65 km, not the 2025 eHybrid's 128 km)
        try:
            ended = int(str(r[5]).split("–")[-1]) < 2025
        except ValueError:
            ended = False
        new = match(tables.get("2025", {}), brand, model, r[2])
        old = match(tables.get("2020-2024", {}), brand, model, r[2])
        if str(r[5])[:4] >= "2025":  # a new model must not take its predecessor's figures (iX3 50: 2026)
            old = (0, 0, None)
        if ended:
            pick = old if old[0] else new
        elif new[0] and new[1] < EV_MIN_2025 and old[0] and old[1] > new[1]:
            pick = old
            small += 1
        else:
            pick = new if new[0] else old
        older += bool(pick[0]) and pick is old
        if pick is old and old[0] and old[2]:  # the kWh from the same cars as the range, never another period's
            kwh_over[len(out)] = (old[2], old[1])
        out.append(pick[0])
    print(f"   of which {older} from the 2020-2024 register ({small} because the 2025 group was small)", file=sys.stderr)
    return out, kwh_over


EV_MIN_YEAR = 20  # cars; a registration year with fewer is left out and the nearest other year is used


def ev_years_for_page(catalog, root):
    """WLTP range and consumption per registration year and catalogue row: [[year, km, kWh/100 km], ...] or 0.

    data/eea_ev_years_fi.csv (tools/ev_range.py, EEA register, Finland 2020-2025). The page gives a used car
    the figures of the year nearest to its model year, so a 2021 Tiguan plug-in no longer shows the 2025
    generation's range. Matching as in ev_range_for_page: make, powertrain and model name; the model family
    only when the name is found in no year. Years outside the row's register years are another generation.
    A year needs EV_MIN_YEAR cars (EV_MIN_2025 for the provisional 2025, unless it is the only year)."""
    path = root / "data" / "eea_ev_years_fi.csv"
    if not path.exists():
        return [0] * len(catalog)
    table = {}
    for line in path.read_text(encoding="utf-8").splitlines():
        if line.startswith("#") or line.startswith("year|") or not line.strip():
            continue
        y, b, m, p, km, n, kwh = line.split("|")
        if kwh:
            table.setdefault((b, p), []).append((int(y), m, int(km), int(n), float(kwh)))

    def wmedian(hits, k):
        vals = sorted(hits, key=lambda h: h[k])
        half, acc = sum(h[3] for h in vals) / 2, 0
        for h in vals:
            acc += h[3]
            if acc >= half:
                return h[k]

    out = []
    for r in catalog:
        if r[2] not in "EP":
            out.append(0)
            continue
        brand, model = EEA_BRAND_ALIASES.get(norm(r[0]), norm(r[0])), norm(r[1])
        same = table.get((brand, r[2]), [])
        hits = [h for h in same if h[1] == model or h[1].startswith(model + " ")]
        if not hits:
            family = model.split(" ")[0]
            hits = [h for h in same if len(family) >= 2 and (h[1] == family or h[1].startswith(family + " "))]
        span = [int(x) for x in str(r[5]).split("–") if x.strip().isdigit()]
        lo, hi = (span[0], span[-1]) if span else (0, 9999)
        rows = []
        for y in range(max(lo, 2020), min(hi, 2025) + 1):
            hy = [h for h in hits if h[0] == y]
            n = sum(h[3] for h in hy)
            if n >= EV_MIN_YEAR:
                rows.append([y, wmedian(hy, 2), wmedian(hy, 4), n])
        if len(rows) > 1 and rows[-1][0] == 2025 and rows[-1][3] < EV_MIN_2025:
            rows.pop()
        out.append([x[:3] for x in rows] or 0)
    return out


# --- older share links --------------------------------------------------------

def link_rows_for_page(catalog, root):
    """Where the rows of older share links are now: per list of data/link_rows.json, its row numbers -> today's (-1 = gone), or 0
    when the order is the same. Until 1.46 a link named a car by its row number, and the catalogue of 17.12.2026 moved the rows."""
    now = {row_name(r): i for i, r in enumerate(catalog)}
    if len(now) != len(catalog):
        sys.exit("two catalogue rows have the same name: share links could not tell them apart")
    out = []
    for part in json.loads((root / "data" / "link_rows.json").read_text(encoding="utf-8"))["lists"]:
        rows = [now.get(name, -1) for name in part["rows"]]
        gone = [name for name, i in zip(part["rows"], rows) if i < 0]
        if gone:
            print(f"   WARNING: {len(gone)} models of older share links are no longer in the catalogue, so those links lose the car: "
                  + ", ".join(gone[:10]), file=sys.stderr)
        out.append(0 if rows == list(range(len(rows))) else rows)
    return out


# --- page version -------------------------------------------------------------

def page_version(root, release=False, patch=False):
    """Version number and date shown in the page header (data/version.json).

    `--release` (a change in what the page does) raises the number by one, e.g.
    0.83 -> 0.84, and resets the patch; `--patch` (a cosmetic fix: wording, links,
    layout) raises the third decimal, 0.83 -> 0.831 -> 0.832 (owner 2026-11-19).
    Both set today's date. A plain build only reads the file, so rebuilding the same
    commit (as the GitHub test does) gives the same page."""
    path = root / "data" / "version.json"
    v = json.loads(path.read_text(encoding="utf-8")) if path.exists() else {"version": 0, "date": ""}
    if release or patch:
        import datetime
        ver, pat = int(v.get("version", 0)), int(v.get("patch", 0))
        ver, pat = (ver + 1, 0) if release else (ver, pat + 1)
        v = {"version": ver, "patch": pat, "date": datetime.date.today().isoformat(),
             "note": v.get("note", "")}
        path.write_text(json.dumps(v, ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n")
    return v


def version_text(v):
    """0.83, or 0.831 with cosmetic patch 1; from version 100 on 1.00, 1.01 ... (1.001 with a patch)."""
    pat, n = int(v.get("patch", 0)), int(v.get("version", 0))
    return f"{n // 100}.{n % 100:02d}{pat if pat else ''}"


def apply_version(page, v):
    y, m, d = (str(v.get("date", "")).split("-") + ["", "", ""])[:3]
    fi = f"{int(d)}.{int(m)}.{y}" if d else ""
    en = f"{int(d)} {MONTHS_EN[int(m) - 1]} {y}" if d else ""
    page = page.replace("__VERSION__", version_text(v))
    return page.replace("__UPDATED_FI__", fi).replace("__UPDATED_EN__", en)


# --- step 3: assemble the page ----------------------------------------------

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--root", default=pathlib.Path(__file__).resolve().parent.parent)
    ap.add_argument("--sources", default=None, help="folder holding the large source CSVs")
    ap.add_argument("--release", action="store_true",
                    help="raise the version number (0.83 -> 0.84) in data/version.json and set today's date")
    ap.add_argument("--patch", action="store_true",
                    help="cosmetic fix: raise the third decimal (0.83 -> 0.831) and set today's date")
    args = ap.parse_args()
    root = pathlib.Path(args.root)
    sources = pathlib.Path(args.sources) if args.sources else root / "sources"

    print("1. real-world consumption", file=sys.stderr)
    realworld = build_realworld(root)

    print("2. model catalogue", file=sys.stderr)
    catalog = None
    built = build_catalog(sources) if sources.is_dir() else None
    if built is not None:
        catalog, nedc, fuel = built
        catalog, ev_default, phev_default = add_electricity(catalog, sources)
        realworld["evMedian"], realworld["phevMedian"] = ev_default, phev_default
        catalog, filled = fill_old_electricity(catalog, root)
        catalog = attach_nedc_and_fuel(attach_model_realworld(catalog, root, fuel), nedc, fuel)
    else:
        print("   no source CSVs found, keeping data/catalog.json", file=sys.stderr)
        catalog = json.loads((root / "data" / "catalog.json").read_text(encoding="utf-8"))
        nedc, fuel = [r[11] for r in catalog], [r[12] if len(r) > 12 else None for r in catalog]
        catalog, filled = fill_old_electricity([r[:9] for r in catalog], root)
        catalog = attach_nedc_and_fuel(attach_model_realworld(catalog, root, fuel), nedc, fuel)
        old = json.loads((root / "data" / "realworld.json").read_text(encoding="utf-8"))
        realworld["evMedian"], realworld["phevMedian"] = old["evMedian"], old["phevMedian"]
    print(f"   electricity from the 2020-2022 register for {filled} older models", file=sys.stderr)
    print(f"   {sum(map(burns_diesel, catalog))} diesel hybrids and diesel plug-in hybrids", file=sys.stderr)
    print(f"   NEDC figures for {sum(1 for r in catalog if r[11])} models", file=sys.stderr)

    # Explicit UTF-8 and LF, so a build on Windows gives the same files as on Linux.
    (root / "data" / "catalog.json").write_text(
        json.dumps(catalog, ensure_ascii=False, indent=1), encoding="utf-8", newline="\n")
    (root / "data" / "realworld.json").write_text(
        json.dumps(realworld, ensure_ascii=False, indent=1), encoding="utf-8", newline="\n")

    print("3. index.html", file=sys.stderr)
    page = (root / "tools" / "template.html").read_text(encoding="utf-8")
    page = apply_prices(page, root)
    version = page_version(root, args.release, args.patch)
    page = apply_version(page, version)
    print(f"   version {version_text(version)} ({version['date']})", file=sys.stderr)
    evr, kwh_over = ev_range_for_page(catalog, root)
    page_cat = [list(r) for r in catalog]
    for i, (kwh, n) in kwh_over.items():  # consumption from the same register cars as the range (see ev_range_for_page)
        page_cat[i][7], page_cat[i][8] = kwh, n
    page = page.replace("__CATALOG__", json.dumps(page_cat, ensure_ascii=False, separators=(",", ":")))
    page = page.replace("__RW__", json.dumps(realworld, ensure_ascii=False, separators=(",", ":")))
    # Vehicle tax tables, fetched by tools/vehicle_tax.py from Finlex
    vtax = json.loads((root / "data" / "vehicle_tax.json").read_text(encoding="utf-8"))
    vtax = {k: vtax[k] for k in ("t1", "t1a", "ev_new_add", "propulsion_per_100kg")}
    page = page.replace("__VTAX__", json.dumps(vtax, separators=(",", ":")))
    # Energy price ranges (15 years, 12-month averages in today's money), from tools/update_prices.py
    prices = json.loads((root / "data" / "prices.json").read_text(encoding="utf-8"))
    page = page.replace("__PRANGE__", json.dumps(prices.get("ranges"), separators=(",", ":")))
    # Public transport prices by region, train price, e-bike cost and emissions for the car-free section (data/transit.json)
    tr = json.loads((root / "data" / "transit.json").read_text(encoding="utf-8"))
    page = page.replace("__TRANSIT__", json.dumps(
        {"read": tr["read"], "regions": [r[:3] for r in tr["regions"]], "train": tr["train"]["eur_km"],
         "ebike": tr["ebike"]["eur_year"], "em": tr["em_g_km"]}, ensure_ascii=False, separators=(",", ":")))
    # Median total mass per catalogue row for the propulsion tax (tools/car_mass.py, Traficom register), 0 = unknown
    # A sixth field marks a diesel hybrid, which may share its name with a petrol one.
    mass = {(*r[:3], len(r) > 5): r[3] for r in json.loads((root / "data" / "car_mass.json").read_text(encoding="utf-8"))["rows"]}
    page = page.replace("__CAR_MASS__", json.dumps([mass.get((*r[:3], burns_diesel(r)), 0) for r in catalog], separators=(",", ":")))
    # Length of the cars per row, cm: [10th percentile, median, 90th percentile], 0 = unknown (tools/car_size.py, Traficom register)
    size = json.loads((root / "data" / "car_size.json").read_text(encoding="utf-8"))["rows"]
    page = page.replace("__CAR_SIZE__", json.dumps([size.get(row_name(r), 0) for r in catalog], separators=(",", ":")))
    # Official consumption by engine for the rows where it matters, 0 = no choice (tools/car_engines.py, Traficom register)
    engines = json.loads((root / "data" / "car_engines.json").read_text(encoding="utf-8"))["rows"]
    lost = set(engines) - {row_name(r) for r in catalog}
    if lost:
        print(f"   engine data for rows that are not in the catalogue, rerun tools/car_engines.py: {sorted(lost)[:5]}", file=sys.stderr)
    page = page.replace("__ENGINES__", json.dumps([[[*e[:2], *e[3:]] for e in engines[row_name(r)]] if row_name(r) in engines else 0
                                                   for r in catalog], separators=(",", ":")))
    page = page.replace("__ENG_N__", str(len(engines)))
    page = page.replace("__PHIST__", json.dumps(prices.get("history"), separators=(",", ":")))
    # Periodic inspections and model lifetime, fetched by tools/update_inspection.py
    insp = inspection_for_page(catalog, root)
    if insp:
        print(f"   inspection data for {sum(1 for n in insp['idx'] if n)} of {len(catalog)} models "
              f"({len(insp['m'])} model series, {insp['y']})", file=sys.stderr)
    page = page.replace("__INSP__", json.dumps(insp, ensure_ascii=False, separators=(",", ":")))
    # Example-car candidates: [slot, make, model, label, v0, last model year, register powertrain]
    bc = json.loads((root / "data" / "budget_cars.json").read_text(encoding="utf-8"))["candidates"]
    page = page.replace("__BUDGET_CARS__", json.dumps(
        [[c["slot"], c["make"], c["model"], c["label"], c["v0"], c.get("last_model_year"), c.get("register_pt")]
         for c in bc], ensure_ascii=False, separators=(",", ":")))
    # City/highway consumption ratios from WLTP phases (tools/city_ratio.py): powertrain medians and per row
    crp = root / "data" / "city_ratio.json"
    cr = json.loads(crp.read_text(encoding="utf-8")) if crp.exists() else {}
    cr_ratios = cr.get("ratios") or {"B": 1.14, "D": 1.16, "H": 0.81, "P": 1.01, "E": 0.68}
    cr_model = cr.get("model") or []
    if len(cr_model) != len(catalog):
        cr_model = [0] * len(catalog)  # catalogue changed: rerun tools/city_ratio.py --write
    page = page.replace("__CITY_R__", json.dumps(cr_ratios, separators=(",", ":")))
    # Spread of a single car's resale value around its model's typical value (tools/resale_spread.py)
    rsp = root / "data" / "resale_spread.json"
    rs = json.loads(rsp.read_text(encoding="utf-8")).get("percentiles") if rsp.exists() else None
    page = page.replace("__RESALE__", json.dumps(rs or {}, separators=(",", ":")))
    # Tyre cost model: prices by rim size, lifetime, EV wear (data/tyres.json)
    page = page.replace("__TYRES__", (root / "data" / "tyres.json").read_text(encoding="utf-8").strip())
    # Example prices of motor insurance, information only (data/insurance_examples.json), read by hand from the articles
    ins_ex = json.loads((root / "data" / "insurance_examples.json").read_text(encoding="utf-8"))["groups"]
    page = page.replace("__INS_EX__", json.dumps([{k: g[k] for k in ("id", "url", "rows")} for g in ins_ex], ensure_ascii=False, separators=(",", ":")))
    # Private leasing options and example offers (data/leasing.json), checked by hand at least once a year
    leasing = json.loads((root / "data" / "leasing.json").read_text(encoding="utf-8"))
    import datetime as _dt
    if (_dt.date.today() - _dt.date.fromisoformat(leasing["read"])).days > 365:
        print(f"   WARNING: data/leasing.json was last checked {leasing['read']}: check the terms and prices", file=sys.stderr)
    page = page.replace("__LEASING__", json.dumps({k: leasing[k] for k in ("read", "options")}, ensure_ascii=False, separators=(",", ":")))
    page = page.replace("__CITY_M__", json.dumps(cr_model, separators=(",", ":")))
    # Estimated value when new for every catalogue row (tools/budget_values.py), for prices when a model is picked
    mvp = root / "data" / "model_values.json"
    values = json.loads(mvp.read_text(encoding="utf-8")) if mvp.exists() else {}
    mv0 = values.get("v0", [])
    if len(mv0) != len(catalog):
        mv0 = [0] * len(catalog)  # catalogue changed: rerun tools/budget_values.py --write
    page = page.replace("__LIST_ROWS__", json.dumps(values.get("list_price_rows", []) if any(mv0) else [], separators=(",", ":")))
    page = page.replace("__MODEL_V0__", json.dumps(mv0, separators=(",", ":")))
    print(f"   WLTP electric range for {sum(1 for x in evr if x)} of "
          f"{sum(1 for r in catalog if r[2] in 'EP')} electric and plug-in models", file=sys.stderr)
    page = page.replace("__EVRANGE__", json.dumps(evr, separators=(",", ":")))
    evy = ev_years_for_page(catalog, root)
    print(f"   yearly range and consumption for {sum(1 for x in evy if x)} of them", file=sys.stderr)
    page = page.replace("__LINK_ROWS__", json.dumps(link_rows_for_page(catalog, root), separators=(",", ":")))
    page = page.replace("__EVYEARS__", json.dumps(evy, separators=(",", ":")))
    # 'What's new' list (data/changelog.json): changes, marked when made from user feedback
    clp = root / "data" / "changelog.json"
    cl = json.loads(clp.read_text(encoding="utf-8"))["items"] if clp.exists() else []
    page = page.replace("__CHANGELOG__", json.dumps(cl, ensure_ascii=False, separators=(",", ":")))
    # Version id = hash of the page; the page compares it with the server copy to escape stale caches
    page = page.replace("__BUILD__", hashlib.sha256(page.encode("utf-8")).hexdigest()[:12])
    (root / "index.html").write_text(page, encoding="utf-8", newline="\n")
    print(f"   {len(catalog)} models, {len(realworld['brand'])} brands, "
          f"{len(page) // 1024} KiB", file=sys.stderr)


if __name__ == "__main__":
    main()
