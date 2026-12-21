#!/usr/bin/env python3
"""Reference calculation for AutonKulut.fi (CarFootprint), written separately from the page's JavaScript.

The cases in tests/calc_cases.json describe cars and settings with every input given explicitly
(no catalogue lookups). This script computes the expected yearly figures from the documented
method (README "How the calculation works"), and tests/smoke_checks.js checks that the page's
calc() gives the same numbers. If either side changes the method, the check fails.

    py tests/calc_reference.py           # check that calc_cases.json matches this reference
    py tests/calc_reference.py --write   # recompute "expected" in calc_cases.json after an intended change
    py tests/calc_reference.py --explain # print case 1 step by step (the hand calculation)

Plain Python, no packages. Units: euros, km, litres, kWh, kg CO2e, all per year unless noted.
"""
import datetime as dt
import json
import math
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
CASES = ROOT / "tests" / "calc_cases.json"

# Method constants (README; tools/template.html has the same values with their sources)
AGE_DEP = [(0, .17), (3, .10), (6, .11), (10, .12), (20, .10)]   # depreciation by age band (applied year by year), Tax Administration
KM_ADJ = 0.002              # residual value -0.2 % per 1 000 km/yr above 15 000 km, per year (assumption)
SERV_KM = [80467, 160934]   # Consumer Reports bands, 50 000 and 100 000 miles
SERV_F = {"ice": [1, .060 / .028, .079 / .028], "ev": [1, .028 / .012, .043 / .012]}
CO2_PER_L = {"B": 23.3, "H": 23.3, "D": 26.4}
BATT_T_PER_KWH = 0.0728
CITY0 = 0.39
TYRES = json.loads((ROOT / "data" / "tyres.json").read_text(encoding="utf-8"))
CITY_R = json.loads((ROOT / "data" / "city_ratio.json").read_text(encoding="utf-8"))["ratios"]  # powertrain medians
LAST_NEDC = 2017
TOL = 0.5                   # euros or kg: rounding noise allowed between the two implementations


def dep_keep(age, years, dep):
    """Share of the value left after the ownership period: an own rate, or the age curve applied year by year
    (each age band's rate for the part of the period that falls in it, fractions included)."""
    if dep not in ("", None):
        return (1 - float(dep) / 100) ** years
    a0, a1, keep = max(0, age), max(0, age) + years, 1.0
    for k, (x, q) in enumerate(AGE_DEP):
        nx = AGE_DEP[k + 1][0] if k + 1 < len(AGE_DEP) else float("inf")
        o = min(a1, nx) - max(a0, x)
        if o > 0:
            keep *= (1 - q) ** o
    return keep


def loan_cost(principal, rate, fee, loan_years, own_years):
    """Annuity loan: interest and fees per ownership year, average balance, monthly payment incl. fee."""
    if principal <= 0:
        return 0.0, 0.0, 0.0
    n, m, i = round(loan_years * 12), round(own_years * 12), rate / 12
    pay = principal * i / (1 - (1 + i) ** -n) if i > 0 else principal / n
    bal, interest, fees, bal_sum = principal, 0.0, 0.0, 0.0
    for _ in range(m):
        bal_sum += bal
        if bal <= 0:
            continue
        it = bal * i
        interest += it
        fees += fee
        bal = max(0.0, bal - (pay - it))
    return (interest + fees) / own_years, bal_sum / m, pay + fee


def serv_factor(pt, a, b):
    f, edges = SERV_F["ev" if pt == "E" else "ice"], [0, *SERV_KM, math.inf]
    total = sum(max(0, min(b, edges[k + 1]) - max(a, edges[k])) * f[k] for k in range(len(f)))
    return total / (b - a)


def burns_diesel(car):
    """Diesels, and hybrids marked "diesel": true (H = not chargeable, P = plug-in)."""
    return car["pt"] == "D" or bool(car.get("diesel"))


def vehicle_tax(car, vtax, cur_year):
    pt, g = car["pt"], 0
    reg_year = cur_year - round(car["age"])
    table = vtax["t1a"]
    if pt in "BDH":
        g = round(car["fuel"] * CO2_PER_L["D" if burns_diesel(car) else pt])
        if reg_year <= LAST_NEDC:
            table = vtax["t1"]
    base = table[max(0, min(400, g))]
    if pt == "E" and reg_year >= 2022:
        base += vtax["ev_new_add"]
    # a diesel hybrid that cannot be plugged in pays the diesel rate, a diesel plug-in a rate of its own
    rate = {"H": "D", "P": "PD"}.get(pt, pt) if burns_diesel(car) else pt
    prop = vtax["propulsion_per_100kg"].get(rate, 0) * math.ceil(max(0, car["mass"]) / 100)
    return (base + prop) * 3.65   # cents per day -> euros per year


# Comprehensive cover by the car's value (EUR/yr, full cover by powertrain) and the servicing level of the current car (1.50)
FULL_COVER = {"B": 520, "D": 520, "H": 520, "P": 700, "E": 835}
CHEAP, DEAR = 3000, 10000
SERVICE_DEFAULT = {"B": 400, "D": 550, "H": 400, "P": 450, "E": 250}


def cover(c):
    """The typed premium, or by value: under 3 000 none, up to 10 000 partial (37 % of full, to the nearest 5 EUR), then full."""
    if c["kasko"] != "":
        return c["kasko"]
    full = FULL_COVER[c["pt"]]
    return 0 if c["price"] < CHEAP else round(full * 0.37 / 5) * 5 if c["price"] <= DEAR else full


def service_level(c, G):
    chosen = {"d": 0.21, "l": 0.42, "w": 1.0}.get(c.get("servK", ""))
    if chosen:
        return chosen
    if not c.get("mine") or c.get("lease") or c.get("ben") or G.get("servL", 1) != 1 or c["serv"] != SERVICE_DEFAULT[c["pt"]]:
        return 1.0
    return 0.42 + 0.58 * min(1, max(0, (c["price"] - CHEAP) / (DEAR - CHEAP)))


def tyre_cost(c, km):
    """Summer + winter set at the rim size; each set covers half the km; replaced when worn out or at max age."""
    rim = c.get("rim", TYRES["default_rim"])
    if not rim:
        return 0.0
    ratio = TYRES["rim_ratio"][str(min(20, max(15, round(rim))))]
    wear = km / 2 / TYRES["life_km"] * (TYRES["ev_factor"] if c["pt"] == "E" else 1)
    return 4 * (TYRES["anchor"]["summer_eur"] + TYRES["anchor"]["winter_eur"]) * ratio * max(wear, 1 / TYRES["max_age_years"])


def city_mix(share, r):
    return (share * r + 1 - share) / (CITY0 * r + 1 - CITY0)


def compute(case, vtax, cur_year):
    G, c = case["g"], case["car"]
    km, n, pt = G["km"], G["years"], c["pt"]
    el = 1.0 if pt == "E" else min(1, max(0, c["share"] / 100)) if pt == "P" else 0.0
    keep = dep_keep(c["age"], n, c.get("dep", ""))
    km_adj = max(0, 1 - KM_ADJ * max(0, km - 15000) / 1000 * n)
    # driven until scrapped (toEnd): no sale, residual value 0
    resid = 0 if G.get("toEnd") else max(0, c["price"] * keep * km_adj * G.get("residK", 1) * (1 - G.get("saleK", 0)))  # saleK: dealer trade-in margin (Kamux 2025: 10.5 %)
    # left out of the comparison by the user: "s" servicing, "t" tyres, "o" other, "c" home charger
    ex = G.get("excl", "")
    # private leasing: no purchase, no depreciation, no loan for the car; payments + first payment over the contract + extra km
    le, inc = c.get("lease") == "1" and float(c.get("leaseMo") or 0) > 0, ""
    price, lease, lease_over, lease_years = c["price"], 0, 0, n
    if le:
        price, resid, inc, lease_years = 0, 0, c.get("leaseInc", "st"), c.get("leaseTerm", 48) / 12
        lease_over = max(0, km - c.get("leaseKm", 10000)) * c.get("leaseOver", 0.30)
        lease = 12 * float(c["leaseMo"]) + c.get("leaseUp", 0) / lease_years + lease_over
    # employee's company car: the employer owns the car and pays its costs
    be = c.get("ben") if not le and not G.get("biz") else None
    if be:
        price, resid, inc = 0, 0, "stiv"
    dep = (price - resid) / n
    # home charger: one-off investment with the purchase (default 1200 EUR for E and P, none for the current car),
    # financed like the car, value wearing out evenly over 10 years
    chg_i = 0 if c.get("mine") or "c" in ex else max(0, c.get("chg", 1200 if pt in "EP" else 0))
    chg_resid = chg_i * max(0, 1 - n / 10)
    chg = (chg_i - chg_resid) / n
    buy = price + chg_i
    # current car: its own remaining loan; other cars: own money + current car's net value (trade-in)
    if c.get("mine"):
        loan, loan_years = max(0, c.get("debt", 0)), (float(c.get("debtYears") or 0) or G["loanYears"])
    else:
        loan, loan_years = max(0, buy - max(0, G["own"] + G.get("trade", 0))), G["loanYears"]
    per_year, avg_bal, pay = loan_cost(loan, G["loanRate"], G["loanFee"], loan_years, n)
    own_tied = max(0, (buy + resid + chg_resid) / 2 - avg_bal)
    cap = per_year + own_tied * G["rate"]
    fuel_r = CITY_R["B" if pt == "E" else "D" if pt == "H" and burns_diesel(c) else pt]
    litres = km / 100 * c["fuel"] * c["real"] * (1 - el) * city_mix(G["city"], fuel_r)
    # public charging of an electric car: share pubS at price pP, without the extra loss of a household socket
    used, ps = km / 100 * c["kwh"] * c["real"] * el * city_mix(G["city"], CITY_R["E"]), G.get("pubS", 0) if pt == "E" else 0
    home, public = used * (1 - ps) * (1 + G["loss"]), used * ps
    kwh = home + public
    energy = litres * (G["pD"] if burns_diesel(c) else G["pB"]) + home * G["pE"] + public * G.get("pP", 0)
    ben_w = min(G.get("workKm", 0), km)
    if be:
        energy *= (km - ben_w) / km if be == "u" else 0
    tax = 0 if "v" in inc else vehicle_tax(c, vtax, cur_year) if c["tax"] in ("", None) else float(c["tax"])
    # price levels from the "Other costs" settings (share of the default; 1 = default)
    serv = 0 if "s" in ex or "s" in inc else c["serv"] * serv_factor(pt, c["odo"], c["odo"] + km * lease_years) * G.get("servL", 1) * service_level(c, G)
    tyres = tyre_cost(c, km) * G.get("tyreL", 1) + G.get("swap", 0)  # swap: tyre changes at a shop
    if c.get("tyreY") not in (None, ""):
        tyres = c["tyreY"]  # the user's own yearly figure
    if "t" in ex or "t" in inc:
        tyres = 0
    other = tyres + (0 if "o" in ex or be == "f" else c["other"]) + chg + (0 if "i" in inc else c["traf"] + cover(c)) + tax + serv
    ben_v = ben_c = 0
    if be:
        y, u = cur_year - round(c["age"]), be == "u"
        pct, fix, per = (0.015, 105 if u else 330, 0.07 if u else 0.22) if y >= 2025 else \
            (0.012, 120 if u else 345, 0.08 if u else 0.23) if y >= 2022 else (0.009, 135 if u else 360, 0.09 if u else 0.24)
        base = math.floor((c["listP"] - 3400) * pct / 10 + 1e-9) * 10 * (0.8 if ben_w > 30000 else 1)
        e_km, e_mo = (0, 0) if u else {"E": (0.10, 150), "P": (0.04, 60)}.get(pt, (0, 0))
        ben_v = max(0, 12 * base + min(12 * (fix - e_mo), (km - ben_w) * (per - e_km)) - (12 * 170 if pt == "E" else 0))
        ben_c = ben_v * G["tr"] + 12 * c.get("benCut", 0) * (1 - G["tr"])
    total = dep + cap + lease + ben_c + energy + other
    if G.get("netWork") and not be:
        total -= ben_w * 0.58
    # sole trader: deductible costs x (1 - 5.5 % entrepreneur deduction) x marginal tax. Leased: actual costs for the business
    # share; over half business driving: actual costs, loan costs and depreciation for the share; otherwise 0.58 EUR/km
    tax_save = 0
    # limited company: the cheaper of a company car (costs deducted by the company, car benefit taxed) and an own car with allowance
    if G.get("biz") == "y":
        w, y = min(G.get("bizKm", 0), km), cur_year - round(c["age"])
        pct, fix, per = (0.015, 330, 0.22) if y >= 2025 else (0.012, 345, 0.23) if y >= 2022 else (0.009, 360, 0.24)
        base = math.floor((c["listP"] - 3400) * pct / 10 + 1e-9) * 10 * (0.8 if w > 30000 else 1)
        e_km, e_mo, co2 = {"E": (0.10, 150, 170), "P": (0.04, 60, 0)}.get(pt, (0, 0, 0))
        ben = max(0, 12 * base + min(12 * (fix - e_mo), (km - w) * (per - e_km)) - 12 * co2)
        own_return = own_tied * G["rate"]
        company = total - G["out"] * (total - own_return) + ben * (G["tr"] + 0.0187 * (1 - G["out"]))
        own_car = total - G["out"] * w * 0.58
        tax_save = total - min(company, own_car)
        total -= tax_save
    elif G.get("biz") and G.get("bizKm"):
        w = min(G["bizKm"], km)
        share = w / km
        if le:
            ded = share * (lease + energy + other + per_year)
        elif share > 0.5:
            ded = share * (dep + per_year + energy + other)
        else:
            ded = w * 0.58
        tax_save = ded * 0.945 * G["tr"]
        total -= tax_save
    drive = litres * (G["eD"] if burns_diesel(c) else G["eB"]) + kwh * G["eEl"]
    batt = c["batt"] if pt in "EP" else 0
    make_t = (c["make"] + batt * BATT_T_PER_KWH) * 1000
    make = make_t / c["life"]
    # switching decision over the whole ownership: current car 0, new car (age < 1) all, used car years / remaining life
    sw_make = 0 if c.get("mine") else make_t if c["age"] < 1 else make_t * n / max(n, c["life"] - c["age"])
    cash = pay + (energy + other) / 12 + ((float(c["leaseMo"]) + lease_over / 12) if le else 0)
    r = dict(dep=dep, resid=resid, cap=cap, energy=energy, tax=tax, serv=serv, tyres=tyres, other=other, total=total,
             drive=drive, make=make, em=drive + make, swMake=sw_make, swEm=drive * n + sw_make, pay=pay, cash=cash)
    if le:
        r["lease"] = lease
    if be:
        r.update(benV=ben_v, benC=ben_c, cash=cash + ben_c / 12)
    if G.get("biz"):
        r["taxSave"] = tax_save
    if G.get("biz") == "y":
        r.update(benefit=ben, oyCo=company, oyOwn=own_car)
    return {k: round(v, 2) for k, v in r.items()}


def explain(case, vtax, cur_year):
    G, c = case["g"], case["car"]
    n = G["years"]
    keep = dep_keep(c["age"], n, c.get("dep", ""))
    print(f"Case: {case['name']}")
    print(f"Value kept from age {c['age']} to {c['age'] + n} (age curve year by year) = {keep:.4f}")
    resid = c["price"] * keep
    print(f"Residual value {c['price']} x {keep:.4f} = {resid:.2f}; depreciation ({c['price']} - {resid:.2f}) / {n} = {(c['price'] - resid) / n:.2f} /yr")
    print(f"No loan (own money {G['own']} >= price): own money tied up on average ({c['price']} + {resid:.2f}) / 2 = {(c['price'] + resid) / 2:.2f},"
          f" lost return x {G['rate']} = {(c['price'] + resid) / 2 * G['rate']:.2f} /yr")
    litres = G["km"] / 100 * c["fuel"] * c["real"]
    print(f"Fuel {G['km']} / 100 x {c['fuel']} x {c['real']} = {litres:.1f} l x {G['pB']} = {litres * G['pB']:.2f} /yr (city share = default, factor 1)")
    sf = serv_factor(c["pt"], c["odo"], c["odo"] + G["km"] * n)
    print(f"Servicing {c['serv']} x band factor {sf:.4f} (odometer {c['odo']}-{c['odo'] + G['km'] * n} km) = {c['serv'] * sf:.2f} /yr")
    print(f"Other: tyres {c['other']} + motor liability {c['traf']} + comprehensive {c['kasko']} + tax {c['tax']} + servicing")
    print(f"Driving CO2e {litres:.1f} l x {G['eB']} = {litres * G['eB']:.1f} kg; manufacturing {c['make']} t / {c['life']} yr = {c['make'] * 1000 / c['life']:.1f} kg")
    print(json.dumps(compute(case, vtax, cur_year), indent=1))


def main():
    vtax = json.loads((ROOT / "data" / "vehicle_tax.json").read_text(encoding="utf-8"))
    data = json.loads(CASES.read_text(encoding="utf-8"))
    cur_year = dt.date.today().year
    if "--explain" in sys.argv:
        explain(data["cases"][0], vtax, cur_year)
        return 0
    bad = []
    for case in data["cases"]:
        got = compute(case, vtax, cur_year)
        if "--write" in sys.argv:
            case["expected"] = got
            continue
        for k, v in case.get("expected", {}).items():
            if abs(got[k] - v) > TOL:
                bad.append(f"{case['name']}: {k} expected {v}, reference gives {got[k]}")
    if "--write" in sys.argv:
        CASES.write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n")
        print(f"wrote {len(data['cases'])} cases to {CASES.relative_to(ROOT)}")
        return 0
    for b in bad:
        print(b)
    print(f"{len(data['cases'])} cases, {'OK' if not bad else f'{len(bad)} problem(s)'}")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
