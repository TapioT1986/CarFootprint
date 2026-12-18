#!/usr/bin/env python3
"""Van depreciation by age (ROADMAP 11), from the Tax Administration's van taxation values, same method as
data/depreciation.json: log(value) ~ piecewise-linear age (knots 3, 6, 10, 15, 20) + decision-year dummy, fixed
effect per make + model + fuel + power class (10 kW); groups >= 5 decisions and >= 2 years of age spread.
Save sources/pakettiautojen-sovelletut-verotusarvot-<year>.xls from vero.fi (not committed). Needs xlrd, numpy.

    py tools/van_depreciation.py sources
"""
import datetime as dt, sys, glob, collections
import numpy as np, xlrd

def day(s):
    s = str(s).split(".")[0]
    return dt.date(int(s[:4]), int(s[4:6]), int(s[6:8]))

rows = []
for f in sorted(glob.glob(sys.argv[1] + "/pakettiautojen-sovelletut-verotusarvot-*.xls")):
    b = xlrd.open_workbook(f, on_demand=True)
    for n in b.sheet_names()[1:]:
        sh = b.sheet_by_name(n)
        if sh.nrows < 2: continue
        col = {h: i for i, h in enumerate(sh.row_values(0))}
        for r in range(1, sh.nrows):
            v = sh.row_values(r)
            try:
                dec, reg = day(v[col["Päätöspäivä"]]), day(v[col["Ensirekisteröintipäivä"]])
                val = float(v[col["Verotusarvo"]])
                if val <= 0: continue
                rows.append(dict(make=str(v[col["Merkki"]]).upper().strip(), model=str(v[col["Malli"]]).upper().strip(),
                                 fuel=str(v[col["Käyttövoima"]]).strip(), kw=float(v[col["Kw"]] or 0),
                                 km=float(v[col["Ajokm/1000"]] or 0), mass=float(v[col["Kokonaismassa"]] or 0),
                                 val=val, age=(dec - reg).days / 365.25, dy=dec.year))
            except (ValueError, KeyError, TypeError):
                continue
print("decisions", len(rows))
print("fuel", collections.Counter(r["fuel"] for r in rows).most_common(6))
print("top models", collections.Counter((r["make"], r["model"].split()[0] if r["model"] else "") for r in rows).most_common(10))
ages = np.array([r["age"] for r in rows]); kms = np.array([r["km"] for r in rows])
for a0, a1 in [(0, 3), (3, 6), (6, 10), (10, 15), (15, 40)]:
    m = (ages >= a0) & (ages < a1)
    print(f"age {a0}-{a1}: n {m.sum()}, median km {np.median(kms[m])*1000 if m.any() else 0:.0f}")

def fit(sel, label, knots=(3, 6, 10, 15, 20)):
    rs = [r for r in rows if sel(r) and 0 <= r["age"] < 40]
    g = collections.defaultdict(list)
    for r in rs: g[(r["make"], r["model"], r["fuel"], int(r["kw"] // 10))].append(r)
    keep = [v for v in g.values() if len(v) >= 5 and max(x["age"] for x in v) - min(x["age"] for x in v) >= 2]
    rs = [r for v in keep for r in v]
    if len(rs) < 50: print(label, "too few", len(rs)); return
    edges = (0,) + knots
    def basis(a):
        return [min(max(a - lo, 0), hi - lo) for lo, hi in zip(edges, edges[1:] + (99,))]
    years = sorted({r["dy"] for r in rs})[1:]
    X = np.array([basis(r["age"]) + [1.0 if r["dy"] == y else 0.0 for y in years] for r in rs])
    y = np.log([r["val"] for r in rs])
    gid = np.concatenate([[i] * len(v) for i, v in enumerate(keep)])
    for k in range(len(keep)):  # within transformation
        m = gid == k
        X[m] -= X[m].mean(0); y[m] -= y[m].mean()
    beta, *_ = np.linalg.lstsq(X, y, rcond=None)
    rates = [round((1 - np.exp(b)) * 100, 1) for b in beta[:len(edges)]]
    names = [f"{lo}-{hi}" for lo, hi in zip(edges, edges[1:])] + [f"{edges[-1]}+"]
    ra = np.array([r["age"] for r in rs]); cnt = [int((ra >= lo).sum()) for lo in edges]
    print(label, "decisions", len(rs), "groups", len(keep), dict(zip(names, rates)), "n at/above knot", cnt)

fit(lambda r: r["fuel"] == "Diesel", "diesel")
fit(lambda r: r["fuel"] in ("Diesel", "Bensiini"), "petrol+diesel")
fit(lambda r: r["fuel"] == "Sähkö", "electric", knots=(2, 4, 6))
