#!/usr/bin/env python3
"""Value when new (v0) of the example cars, from the Finnish Tax Administration's taxation values.

Source: Verohallinto, "Ajoneuvojen sovellettuja verotusarvoja" (vero.fi): every car tax decision for a
passenger car imported into Finland, with the taxation value = the car's general retail value in Finland.
Save the yearly files as sources/henkiloautojen-sovelletut-verotusarvot-<year>.xls (2025: 10 MB,
2026: 9 MB; not committed). Needs xlrd (pure Python): py -m pip install xlrd

Method: for each tax decision of the model (filter in data/budget_cars.json, "vero"),
v0 = taxation value / depreciation(age), where depreciation is the page's AGE_DEP curve
(data/depreciation.json) and age = decision date - first registration in years, fractional
years using that year's rate. v0 = median, rounded to 100 euros. The script also prints, for each
model year with at least 5 decisions, the real median taxation value next to the page's estimate
v0 x depreciation(median age), as a check.

    py tools/budget_values.py            # print the results
    py tools/budget_values.py --write    # also write v0 and decisions into data/budget_cars.json

The same run also estimates v0 for every model in data/catalog.json (data/model_values.json), so that
picking any model on the page can fill in an estimated price: same make, powertrain from the fuel
("Bensiini", "Diesel", "Sähkö"; "Bensiini ja sähkö" with a tax rate of 6 % or more = hybrid incl. mild
hybrids, under 6 % = plug-in hybrid; "Diesel ja sähkö" for the catalogue's diesel hybrids), and the Tax
Administration's model name equal to the catalogue name, else sharing its first word (the model family:
"ID.3 PRO 150 KW" -> "ID.3"). At least 5 decisions, or no estimate. A hybrid with fewer than 20 decisions of its
own fuel takes petrol and diesel hybrids together (Volvo V60 plug-in, Mercedes C 180). Hybrids that still have none take the
middle of the importer's list prices (data/list_prices.json, by hand); their rows are listed in "list_price_rows".
"""
import datetime as dt
import json
import pathlib
import statistics
import sys

import xlrd

ROOT = pathlib.Path(__file__).resolve().parent.parent


def age_dep():
    d = json.loads((ROOT / "data" / "depreciation.json").read_text(encoding="utf-8"))
    return [tuple(x) for x in d["used_by_page"]]


AGE_DEP = age_dep()


def rate_at(a):
    r = AGE_DEP[0][1]
    for x, q in AGE_DEP:
        if a >= x:
            r = q
    return r


def dep_factor(age):
    d, t = 1.0, 0
    while t + 1 <= age:
        d *= 1 - rate_at(t)
        t += 1
    return d * (1 - rate_at(t)) ** (age - t)


def day(s):
    s = str(s).split(".")[0]
    return dt.date(int(s[:4]), int(s[4:6]), int(s[6:8]))


def decisions():
    files = sorted((ROOT / "sources").glob("henkiloautojen-sovelletut-verotusarvot-*.xls"))
    if not files:
        sys.exit("no sources/henkiloautojen-sovelletut-verotusarvot-*.xls")
    out = []
    for f in files:
        book = xlrd.open_workbook(str(f), on_demand=True)
        for name in book.sheet_names()[1:]:  # first sheet is the cover page
            sh = book.sheet_by_name(name)
            if sh.nrows < 2:
                continue
            col = {h: i for i, h in enumerate(sh.row_values(0))}
            for r in range(1, sh.nrows):
                v = sh.row_values(r)
                try:
                    dec, reg = day(v[col["Päätöspäivä"]]), day(v[col["Ensirekisteröintipäivä"]])
                    out.append({"make": str(v[col["Merkki"]]).upper().strip(),
                                "model": str(v[col["Malli"]]).upper().strip(),
                                "fuel": str(v[col["Käyttövoima"]]).strip(),
                                "kw": float(v[col["Kw"]] or 0), "pct": float(v[col["Veroprosentti"]] or 0),
                                "value": float(v[col["Verotusarvo"]]), "reg": reg,
                                "age": (dec - reg).days / 365.25})
                except (ValueError, KeyError, TypeError):
                    continue
    return files, out


def match(r, f):
    if r["make"] != f["make"] or r["fuel"] != f["fuel"] or r["value"] <= 0 or r["age"] < 0:
        return False
    if r["model"] not in f["models"] and not any(r["model"].startswith(m + " ") for m in f.get("model_prefixes", [])):
        return False
    if "kw_max" in f and r["kw"] > f["kw_max"]:
        return False
    if "kw" in f and r["kw"] not in f["kw"]:
        return False
    if "pct_min" in f and r["pct"] < f["pct_min"]:
        return False
    if "reg_from" in f and r["reg"].year < f["reg_from"]:
        return False
    return True


def norm_name(t):
    return " ".join(str(t).upper().replace("-", " ").split())


MIXED = ("Bensiini ja sähkö", "Diesel ja sähkö")  # hybrids: petrol, diesel
MIN_OWN_FUEL = 20  # decisions; a hybrid with fewer of its own fuel takes both fuels
# catalogue name -> the Tax Administration's name for the same car (S-Cross is the SX4 S-Cross; Mondeo hybrids are registered under a
# subsidiary's name)
SAME_CAR = {("SUZUKI", "S-CROSS"): ("SUZUKI", "SX4"), ("FORD-CNG-TECHNIK", "MONDEO"): ("FORD", "MONDEO")}


def fuel_ok(r, pt, mixed=MIXED):
    f = r["fuel"]
    if pt == "B":
        return f == "Bensiini"
    if pt == "D":
        return f == "Diesel"
    if pt == "E":
        return f == "Sähkö"
    if pt == "H":
        return f in mixed and r["pct"] >= 6
    if pt == "P":
        return f in mixed and 0 < r["pct"] < 6
    return False


def model_values(rows):
    """v0 and number of decisions for every catalogue row (0 = no estimate), and the rows whose v0 is a list price."""
    sys.path.insert(0, str(ROOT / "tools"))
    from build import EEA_BRAND_ALIASES, burns_diesel, norm  # noqa: E402
    catalog = json.loads((ROOT / "data" / "catalog.json").read_text(encoding="utf-8"))
    by_make = {}
    for r in rows:
        if r["value"] > 0 and r["age"] >= 0:
            by_make.setdefault(norm(r["make"]), []).append(r)
    lists = {(r["brand"], r["model"], r["pt"]): round((r["low"] + r["high"]) / 200) * 100
             for r in json.loads((ROOT / "data" / "list_prices.json").read_text(encoding="utf-8"))["rows"]}
    v0s, ns, from_list = [], [], []
    for c in catalog:
        make, model = SAME_CAR.get((norm(c[0]), norm(c[1])), (norm(c[0]), norm(c[1])))
        make = EEA_BRAND_ALIASES.get(make, make)
        name = norm_name(model)
        if name.startswith(make + " ") or (name.startswith(make) and name[len(make):].isdigit()):
            name = name[len(make):].strip() or name  # "MAZDA6" -> "6"
        nospace = name.replace(" ", "")
        first = name.split(" ")[0]
        fams = {first, nospace}
        if len(first) > 3 and first[:-1].isdigit() and first[-1] in "IDE":
            fams.add(first[:-1])  # BMW "320D", "118I" -> "320", "118"

        def decisions_for(mixed):
            cand = [r for r in by_make.get(make, []) if fuel_ok(r, c[2], mixed)]
            exact = [r for r in cand if norm_name(r["model"]).replace(" ", "") == nospace]  # "I 30" = "I30"
            family = [r for r in cand if norm_name(r["model"]).split(" ")[0] in fams]
            return exact if len(exact) >= 5 else family if len(family) >= 5 else []

        sel = decisions_for(MIXED[1:] if burns_diesel(c) else MIXED[:1])
        if c[2] in "HP" and len(sel) < MIN_OWN_FUEL:
            sel = decisions_for(MIXED)
        if sel:
            v0s.append(round(statistics.median(r["value"] / dep_factor(r["age"]) for r in sel) / 100) * 100)
            ns.append(len(sel))
        else:
            v0 = lists.get(tuple(c[:3]), 0) if not burns_diesel(c) else 0
            if v0:
                from_list.append(len(v0s))
            v0s.append(v0)
            ns.append(0)
    return catalog, v0s, ns, from_list


def main():
    path = ROOT / "data" / "budget_cars.json"
    data = json.loads(path.read_text(encoding="utf-8"))
    files, rows = decisions()
    print(f"{len(rows)} tax decisions from {', '.join(f.name for f in files)}")
    for c in data["candidates"]:
        sel = [r for r in rows if match(r, c["vero"])]
        if not sel:
            print(f"\n{c['label']}: no decisions")
            continue
        v0 = round(statistics.median(r["value"] / dep_factor(r["age"]) for r in sel) / 100) * 100
        print(f"\n{c['label']}: {len(sel)} decisions, v0 {v0} (was {c['v0']})")
        by = {}
        for r in sel:
            by.setdefault(r["reg"].year, []).append(r)
        for y in sorted(by):
            L = by[y]
            if len(L) < 5:
                continue
            real = statistics.median(r["value"] for r in L)
            a = statistics.median(r["age"] for r in L)
            est = v0 * dep_factor(a)
            print(f"  {y}: n={len(L):4d}  real median {real:7.0f}  page estimate {est:7.0f} at {a:4.1f} yr  {100 * (est / real - 1):+4.0f} %")
        c["v0"], c["decisions"] = v0, len(sel)
    if "--write" in sys.argv:
        data["source"]["files"] = [f.name for f in files]
        data["source"]["read"] = dt.date.today().isoformat()
        data["method"] = ("v0 = median over the model's tax decisions (filter 'vero') of taxation value / depreciation(age), "
                          "age = decision date - first registration, depreciation = the page's AGE_DEP curve; rounded to 100. "
                          "Computed by tools/budget_values.py. Model years available come from the Traficom register "
                          "(catalogue field 'years', by the date of first use: 5th percentile to the last year with 1 % of the cars); "
                          "a discontinued model's last model year (e-Golf 2020, Auris 2019) is kept as a cross-check.")
        path.write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n")
        print(f"\nwrote {path.relative_to(ROOT)}")
    catalog, v0s, ns, from_list = model_values(rows)
    print(f"\nestimated v0 for {sum(1 for v in v0s if v)} of {len(catalog)} catalogue models, {len(from_list)} of them from list prices")
    if "--write" in sys.argv:
        mv = ROOT / "data" / "model_values.json"
        mv.write_text(json.dumps({
            "description": "Estimated value when new (v0, EUR) for each row of data/catalog.json, same order; 0 = fewer than 5 matching tax decisions. list_price_rows = rows whose v0 comes from data/list_prices.json.",
            "source": data["source"], "method": "tools/budget_values.py model_values(); see its docstring.",
            "v0": v0s, "decisions": ns, "list_price_rows": from_list}, ensure_ascii=False) + "\n", encoding="utf-8", newline="\n")
        print(f"wrote {mv.relative_to(ROOT)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
