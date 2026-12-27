# AutonKulut.fi (repository CarFootprint) – notes for Claude

## What this is

Name (owner 2026-12-17): the site is called **AutonKulut.fi** everywhere users see it (FI and EN). "CarFootprint" stays only
as the working name in technical identifiers: the repository, localStorage/sessionStorage keys (`carfootprint.v1` etc., must
not change or saves are lost), the feedback worker and its repo/subdomain, and the AGPL notice's "formerly".

A single-page calculator (index.html) that compares what cars really cost per year and how much
CO₂ they emit, at the user's own annual mileage. New and used cars; petrol, diesel, hybrid,
plug-in hybrid and electric. Prices, taxes, grid emissions and the model list describe Finland.

- Live site: https://autonkulut.fi/ (own domain since 12/2026, bought at Nordweb, DNS there: A/AAAA to GitHub Pages,
  www CNAME tapiot1986.github.io; CNAME file in the root). Old address https://tapiot1986.github.io/CarFootprint/ redirects.
  GitHub Pages, branch `main`, root.
- Repository: https://github.com/TapioT1986/CarFootprint
- Owner: Tapio (GitHub TapioT1986). A hobby and climate-activism project: no ads, no sponsors,
  no tracking.

## Working with the owner

- He writes in Finnish; answer in Finnish. Code comments in the page are Finnish, README and
  build scripts are English. The page itself is bilingual (FI/EN).
- He is new to Git and coding. Explain in plain language, keep answers short, and say what he
  needs to do (if anything) at the end.
- He prefers that Claude commits and pushes for him. Standing permission (owner 2026-11-18): push automatically
  after testing; ask first only for especially large or radical changes (a short summary is enough). A push that
  changes the page itself raises the version number (see below); docs/tests/tools-only pushes do not (owner 2026-11-19). Commit messages: short English summary line, optional body.

## Values that decide design questions

- **Licence AGPL-3.0, on purpose.** Keeping everything open fits his values; commercial
  companies can build their own calculators. Do not suggest relicensing.
- **Real, open, authoritative data** wherever possible (Traficom, EEA, Statistics Finland,
  Bank of Finland, Finnish Tax Administration, ICCT). Prefer reading data directly from the
  source over shipping big files.
- **Sources and links visibly on the page**, without hurting usability (the "Näin laskenta
  toimii" section, hints under inputs). Every new number needs a source or is labelled an
  assumption.
- Be honest about uncertainty and about results that do not favour electric cars.
- **Direct links to the exact source.** Every claim, assumption and average on the page links as directly as possible
  to the reliable source it comes from: the specific release, table, PDF or page that states the number (e.g. the Bank
  of Finland release of 30.6.2026 for the vehicle-loan rate), not a site's front page or a statistics index. Give the
  date of the figure and, where the source offers alternatives, name them ("new loans 4.08 %").
- **Keep the information on the page, fold it away (owner 2026-11-19).** Details, explanations and source references stay
  on the page as text (names, dates, table ids), so they still help if a link breaks; tidy the view for casual users by
  putting them behind "Lisätietoja"/details toggles, not by deleting them.
- **Pessimistic default when choosing.** When sources give several defensible values, use by default the one less
  favourable to the car (higher cost or emissions), say so on the page and show the other value. Example: loan rate
  4.40 % (stock of vehicle loans) rather than 4.08 % (new loans); return on own money 2.48 % (new term deposits)
  rather than 0.82 % (all deposits), because a higher return makes tied-up money cost more.

## Layout

```
index.html            BUILT FILE – never edit by hand; run tools/build.py
tools/template.html   the page source: HTML, CSS, JS, FI/EN texts (I18N), placeholders
tools/build.py        builds data/*.json and index.html (plain Python; pandas only with --sources)
tools/city_ratio.py   city/highway consumption ratios from UK VCA WLTP phase data (sources/, ~0.1 MB)
tools/update_prices.py  fuel and electricity prices from StatFin (khi/11xx, ehi/13rb) + 15-year ranges (CPI khi/11xs)
.github/workflows/update-prices.yml  runs update_prices + build on the 5th of each month
.github/workflows/update-inspection.yml  runs update_inspection + build on 20 May/June/July (Traficom's spring release)
data/catalog.json     874 models (register 30.9.2026; last 69 = models that ended before 2008, before them 8 = rarer fuel of same-named hybrids, before them the NEDC-only ones): [brand, model, pt, WLTP l/100km, count, "years", km/yr,
                      kWh/100km, kWh n, model real-world factor, its n, [[year, NEDC l/100km]...]]
data/realworld.json   brand/fleet real-world factors (EEA OBFCM)
data/prices.json      default prices; the page shows their month
data/car_size.json    length per catalogue row (Traficom register), from tools/car_size.py
data/car_engines.json official consumption by engine for the 392 rows where it matters, from tools/car_engines.py
data/list_prices.json   value when new of 10 hybrids from Finnish list prices, with sources; by hand, check about once a year
data/insurance_examples.json  example insurance prices per car model and driver's age (three articles, by hand, check about once a year)
data/link_rows.json   row orders of the older share links (frozen, do not edit)
data/changelog.json   'What's new' list on the page (newest first; fb = from user feedback)
data/version.json     page version number and date (header); raised by build.py --release (0.01) or --patch (0.001)
data/depreciation.json  depreciation by age from Tax Administration values, with method
data/budget_cars.json   example-car candidates and value-when-new (v0)
data/vehicle_tax.json   vehicle tax tables 1 / 1 A (c/day per g CO2) + propulsion rates;
                      from tools/vehicle_tax.py (Finlex open data, act 814/2024). Re-run when the law changes.
data/eea_ev_range_fi.csv  WLTP electric range per model (EEA, Finland 2025 and 2020-2024), from tools/ev_range.py
data/inspection.json  Traficom periodic inspections per model series: failure % by age (latest year), fault
                      areas, survival from age 10; from tools/update_inspection.py (PxWeb API, stdlib). Yearly.
data/eea_*.csv        source tables with provenance headers
ROADMAP.md            open work only (order, metrics, yearly calendar); item numbers are permanent ids, never renumber
docs/roadmap-arkisto.md  finished items with their original texts; move an item here when it is done
docs/selvitykset.md   background research for open items (vans, gas cars, car-free option, recalls, other calculators)
```

Build: `python tools/build.py` (rebuilds index.html from data/). Catalogue refresh (done 2026-12-17 with the 30.9.2026 extract): download
Ajoneuvorekisteri.zip (opendata.traficom.fi/Content/Ajoneuvorekisteri.zip, ~206 MB), extract the CSV as
TieliikenneAvoinData_<date>.csv into a folder with only it and eea_fi_2025*range*.csv (add_electricity takes the first
eea_fi_* file, so the 2020-2024 range files must not sit beside it), set REGISTER_DATE in build.py to the extract date,
run `py tools/build.py --sources <folder>`, then `py tools/budget_values.py --write`, `py tools/city_ratio.py --write`, `py tools/car_mass.py <register csv>`, `py tools/car_size.py <register csv>`, `py tools/car_engines.py <register csv>` and a
plain build (look for the warning about models lost from older share links); update register counts and dates in the notes (m-ex, m-src). The mileage shortcut chips (12 600 / 15 300 / 20 800)
are the medians B / all / D of the same km per year (build.py prints 'typical B' etc.; all = median of every car): update them with a new extract. With the large source CSVs in
`sources/` (not committed): `python tools/build.py --sources sources`.

## How the calculation works (keep README and the page notes in sync when changing it)

- Depreciation: AGE_DEP applied year by year from the car's age to age + years (depSpan(), fractions included; 1.09 - before
  that one rate by average age, which put a step in the ownership-period chart), from Tax Administration values
  (within-model comparison, data/depreciation.json); extra mileage over 15 000 km/yr lowers value.
- Financing: loan = price − own money (incl. trade-in); annuity loan, interest + monthly fees
  over the ownership period; own money tied up earns the "return on own money" rate.
- Real-world consumption: WLTP × EEA OBFCM factor (model, else brand, else fleet).
  Cars of model year ≤ 2017 use their own NEDC figure × (1 + ICCT gap by year).
- NEDC-only models (1.43, user feedback 20.12.2026: no Toyota Avensis): until then build_catalog() dropped every B/D/H model without a WLTP figure (200 models,
  303 000 cars). They are now rows with r[3] = null at the END of the catalogue, so that row numbers in share links stayed (since 1.47 links do not depend on the order).
  Page: nedcOnly(c) makes isNedc() true for all their model years (consumption, gap, tax table 1). ALWAYS_HYBRID moves old Priuses and Insights without a hybrid class
  from petrol to H. estPrice() = valueNew(r) x depreciation: MV0, else for H the v0 of the
  same model as P, else B (sisterPt(); 1.47, owner 2026-12-21; P within 15 % of the hybrid's own estimate for 13 of 13 models, B for 20 of 27; EX_VERSION 18 moves automatic prices in saves), else
  roughV0(r) = makeV0(r) for petrol cars (median of the make's petrol models, at least 3; typical error 28 % against 37 % with all makes; the make does not help other
  powertrains; 1.48) or the median v0 of the powertrain. priceSrc() gives the text (price_rough, _b, _p, _m, price_list); the finder still needs an own MV0.
- List prices (1.48, owner 2026-12-21): data/list_prices.json = middle of the Finnish list prices for hybrids with fewer than 5 tax decisions, all within 10 % of the 2-4 decisions
  there are. budget_values.py writes them into v0 and lists the rows in list_price_rows -> LIST_ROWS on the page. SAME_CAR maps S-Cross -> SX4 and the FORD-CNG-TECHNIK Mondeo -> Ford.
  EX_VERSION 19 recalculates every automatic price in older saves.
- Models that ended before 2008 (1.48, user feedback: no Nissan Almera): build_catalog() adds from cars registered since OLD_FIRST_YEAR 2001 the B/D/H models that are not
  otherwise in the catalogue and whose last model year is <= 2017, NEDC figures only, at the very end. Other rows still come from cars registered since 2008 only. Models that
  ended before 2001 have no CO2 figure and stay out. car_mass.py uses the pre-2008 cars only for rows with fewer than 20 newer ones.
  Rows named 'NAN' (no model name in the register) are left out of the search. Smoke check 37.
- Diesel hybrids (1.45, owner 2026-12-20): r[12] = 1 on H and P rows that burn diesel (register fuel code 02 or 44, build.DIESEL_CODES; 9 H and 7 P rows). Until then they were
  petrol hybrids. A hybrid row holds only the cars of its majority fuel. Page: burnsD(c) decides fuel price, emission factor, CO2 per litre, EEA 'd' / 'de' factor (no model figure for P:
  RW.fleet.DE 5.72 l), city ratio and propulsion tax (H = D rate, P = VTAX 'PD' 3.6 c); never test c.pt === 'D' for the fuel. defOf(pt, r) = PT_DEF with the diesel servicing
  level. Names: ptLabel / rowPt use T('ptd'); T('pt') stays the list of powertrains in the card's select. EX_VERSION 17 moves old saves. The helper tools (car_mass, city_ratio,
  budget_values: own fuel needs >= 20 decisions, else both) use build.burns_diesel(row). New catalogue rows: diesel ones after the other NEDC-only rows. Cases 35-36, smoke check 38.
- Rarer fuel of a hybrid (1.46, owner 2026-12-21: petrol V60 Cross Country was missing): brand + model + powertrain no longer identifies a hybrid row. The main row has
  the more common fuel; the other fuel (>= MIN_CARS_OTHER_FUEL 30 cars) has a row in a block of its own near the end of the catalogue, with r[12] = 1 (diesel) or 0 (petrol, main
  row is diesel). build.py keeps catalogue, NEDC lists and fuel flags as parallel lists; car_mass.json rows have a 6th field 1 for diesel hybrids. Page: findRow(p) compares
  p[12] and falls back to the main row (older saves, 3-field picks), so pass the row itself (pick:r), never [r[0], r[1], r[2]].
  roughV0() leaves out every row with r[12], so extra rows do not move the rough prices. Smoke check 39.
- Model years and km/yr in the catalogue (1.44, owner 2026-12-20): year = kayttoonottopvm (first use anywhere; until then ensirekisterointipvm = first registration
  in Finland, which made used imports look new). Range = 5th percentile to the last year with >= 1 % of the cars (and 5). km/yr = odometer / age when it was read:
  last inspection (4, 6, 8, 10 years, then yearly) or import; under-4-year-olds without an import have a reading in 3-5 % of cases only (mostly taxis, 45 000 km/yr) and are
  ignored; < MIN_ODOMETERS (30) readings -> powertrain median. Check after a refresh: km/yr must be flat over age classes. stillSold() compares with REG_YEAR (newest
  year in the catalogue), not the calendar, so models do not vanish in January.
- Electric: WLTP kWh from the EEA register (2025, or 2020–2022 for discontinued models) × 1.20.
  WLTP consumption is measured at the socket, so it already includes normal charging losses; the `loss` field (10 %)
  is an extra for household-socket charging (ADAC 8/2026: socket ~15 %, wallbox < 7 %), labelled as such on the page.
- Without a current car the example cars follow the maximum price (budget): Golf petrol, Toyota hybrid, most common EV that fits.
  If none of a slot's candidates fits (e.g. 5 000 EUR), commonCar() takes the most common catalogue model of the powertrain that does, and if there is none the example is left
  out (petrol always stays); redoExamples() brings it back when the budget allows (exGone). exampleCar() can return null.
  Petrol slot: petrol Golf (register ends at 2020) or Golf eTSI (BUDGET_CARS 7th field = register pt 'H'),
  youngest that fits, petrol Golf on a tie; name gets "(kevythybridi)".
- Example-car values when new (v0): tools/budget_values.py (xlrd, pure Python) reads the Tax Administration's
  taxation-value files in sources/ and each candidate's "vero" filter in data/budget_cars.json (Golf ≤ 110 kW, Corolla
  without Corolla Cross, Leaf 110 kW = 40 kWh, Golf eTSI = 'Bensiini ja sähkö' with tax rate ≥ 6 %), writes v0 with
  --write and prints real median value per model year vs the page's estimate. build.py injects BUDGET_CARS from the
  JSON (`__BUDGET_CARS__`); do not hard-code values in the template.
- Picking a model (autoPriceAge): fills age (youngest model year whose estimate fits the budget), price (MV0 = v0 per
  catalogue row from data/model_values.json, made by tools/budget_values.py --write with name matching incl. BMW
  "320D" -> "320", "I 30" = "I30"; >= 5 decisions, else 0) and odometer (age x the model's median km/yr), unless the
  user typed them (car.own.{price,age,odo}). c.priceAuto marks an estimate (unit text says so); age edits move an
  auto price and an auto odometer. Rerun budget_values.py --write when the catalogue changes (build zeroes a
  length mismatch).
  Each candidate also has `list_price` (importer price list, cheapest version, source and date) as a cross-check only;
  check by hand about once a year (Toyota PDFs use obfuscated fonts, VW lists are on api.k-auto.fi, Tesla's configurator
  needs JS).
- Vehicle tax (`vehicleTax()`): base tax from CO2 = official l/100km × 23.3 (petrol) / 26.4 (diesel),
  table 1 if NEDC (model year ≤ 2017) else 1 A; EV model year ≥ 2022 + 17.80 c/day; PHEV lowest band.
  Propulsion tax D 5.5 / E 1.9 / P 0.95 c/day per started 100 kg of total mass; mass is the model's register
  median since 1.35 (c.mass, editable). Car field `tax` empty = automatic. "Other costs" no longer include tax
  (EX_VERSION 5 subtracts the old tax default from older saves).
- Manufacturing (car fields `make` = car without battery, `batt` = kWh for E/P): ICCT 2025 Table 1 (8.2 t
  B/D/H, 8.6 t P, 7.5 t E) + batt × 72.8 kg/kWh; default batt = battDef(row, pt): kWh in the model name (battFromName),
  else for E battEst = EVR km x row kWh/100 (EEA WLTP; 5-20 % above real gross, pessimistic), for P max(battEst, 13.3);
  no figures: 53.4 / 13.3. EX_VERSION 10 moves saved E/P cars whose batt equals the old PT default to battDef. Spread over `life` years. EX_VERSION 7 replaces old defaults (7/8/8/10/12 t) and keeps
  custom values (batt 0).
- Servicing and repairs (car field `serv`, level below 80 000 km): × servFactor() = average over the
  ownership km [odo, odo + km·years] of Consumer Reports 2020 band factors: ICE/hybrids 1 / 2.14 / 2.82,
  EV 1 / 2.33 / 3.58 (bands 0–80 467, –160 934, beyond). "Other costs" (`other`) = tyres and other
  (EX_VERSION 6 subtracts the servicing default from older saves). Battery wear adds no cost.
- Insurance: car fields `traf` (motor liability) and `kasko` (comprehensive), added to other costs in calc(). Defaults
  INS_DEF = Taloustaito comparisons 24.9.2026 and 20.10.2022, the higher average of the two: traf 200 (E 205), kasko
  B/D/H 520, P 700, E 835. PT_DEF.ins is the old combined default, kept only for splitIns(). EX_VERSION 8: splitIns()
  splits an old default `other` and leaves a custom one whole with traf = kasko = 0; y-links before v8 with X get the
  same in carFromShare(). EX_VERSION 9: untouched old defaults (traf 200, kasko = OLD_KASKO) move to INS_DEF.
  Share letters Y = traf, Z = kasko.
- Example prices of insurance (1.53, user feedback 27.12.2026): INS_EX from data/insurance_examples.json = mean, lowest and highest yearly price (liability + widest cover) of
  22 cars and three driver's ages. insExHtml(pt) = a fold on the insurance row of `#myDet` (own powertrain; B, D and H together) and, with '', all of them in `#insEx` (More
  settings, Insurance). Information only: INS_DEF stays, because the newest comparison is Taloustaito's; Moottori's new cars cost almost twice as much with lower bonuses and
  every extra. The page says that the default may be too low without full bonus. Smoke check 48.
- Insurance choice (global `insKind`, last in GIDS so old link letters stay): full / partial / none / auto (index 3, the default since 1.50), in
  More settings above Financing with visible sources (ins_src). kaskoDef(pt) = INS_DEF kasko, x 0.37 for partial
  (Taloustaito 26.9.2025: partial 86 vs full 231 EUR/yr, 4 insurers; ratio chosen as the pessimistic option), 0 for none.
  The cost table shows the chosen cover and a source link (or 'assumption, no source') on every row.
  By value (1.50, owner 2026-12-21, limits CHEAP 3 000 and DEAR 10 000 EUR are an assumption; no statistics on cover by age were found): kindOf(c) = none below 3 000,
  partial up to 10 000, full above, full for leased and company cars. c.kasko is '' (automatic) or the user's own figure; always read it with kaskoOf(c). EX_VERSION 20:
  an untouched old default becomes '', links before y20 without insKind get full cover, so they show the sender's figures.
- Servicing level (1.50): servLevel(c, G) multiplies servicing. c.servK 'd' the owner does it (0.21, parts only, assumption) / 'l' thrifty (0.42 = LVL.servLvl.b) / 'w' garage (1), share
  letter s; '' = for the current car 0.42 up to 3 000 EUR rising evenly to 1 at 10 000 EUR (no step at a limit), 1 for all others, because the condition of a car you buy is not
  known. The automatic level applies only while serv and servLvl are untouched. Why: a pessimistic default for the current car makes switching look too good. Cases 38-41,
  smoke check 42 (also examples, no loan and length).
- Engine choice (1.51, user feedback 21.-22.12.2026, owner 'Lisää'): a row's consumption is the median of all its engines (Almera 2002 6.9 l; 1.5 = 6.9, 1.8 = 7.9).
  tools/car_engines.py -> ENGINES[row] = [[size, kW or 0, NEDC series or 0, WLTP or 0]]; one size is split by power only when the figures differ > 5 %; only rows where some
  model year has a choice with > 5 % effect. c.eng ('' = all engines, '1.8' or '1.6-85'; share letter e; cleared by a new model or powertrain). fromRow() puts the engine's official
  figure for the model year into c.fuel (tax and CO2 follow) and keeps the model's real-world factor (NEDC: ICCT gap); no price, servicing or insurance effect. engFill() keeps the
  select (Fine-tune, `#eng<i>`) in step with the age without redrawing; engLink() = button from the consumption line and the current car's fuel row, not on untouched examples or
  with a typed consumption (setEng() keeps the typed one). ptLabel() adds the size. No EX_VERSION change: without a choice nothing changes. Notes m-eng, smoke check 43.
- Plug-in averages and electric share (1.52, user feedback 26.12.2026, owner: + slider): c.share defaults to PHEV_SHARE 38 for every plug-in
  (measured in Finland 2021-2023, Traficom 5.1.2026; owner: the same for all, because the same driver is compared); c.fuel = EEA average / (1 - PHEV_EEA 30 %, the EU share in the same source).
  45 % (ICCT 6/2022, private cars) was considered and dropped: newer data of 0.9-1.8 M cars give 27-31 % in the EU. Until 1.51 both were 25 %: EX_VERSION 21
  moves saves, links before y21 keep the old share and c.fuel. phBox() = slider
  [data-ph=s] + averages [data-ph=l/k] over all km as on the car's display, on the card (fold e, whose heading shows the share) and in the fuel row of the cost breakdown; phSync() fills both.
  setAvg() never stores the typed figures: it sets c.share and c.real (own driving against the model's estimate, the same factor for both energies) so that calc() gives exactly them;
  c.fuel / c.kwh (when on fuel / when on electricity) stay and are fields under Fine-tune > More. c.avg = 'l', 'k' or 'lk' tells which are typed (after a link: avgOwn() = both when U).
  The display leaves out the charging loss, so it is added. #myConsE = the same for an own electric car. Notes m-phev, smoke check 44.
- Examples like the current car (1.52, user feedback 26.12.2026): with a current car of at most SIM_MAX_AGE 15 years exFor(slot) = simExample(): most common model of the slot's powertrain
  within SIM_TIERS [value when new, length, age] of it, FULL_H makes only in the H slot, age / mileage / new-only limits win; none found -> exampleCar() by maximum price. Global `exMode`
  (hidden, last in GIDS): '' similar, 'b' maximum price; [data-exm] above the cards; a price edit in step 1 sets 'b' (toBudget()), one in the finder does not (rngFind). c.ex.sim = 1, link
  base 's' + slot + row id + age. followOwn() redraws only the example cards while the own age is typed. Links before y21 with a current car open with 'b'; saves before 21 get similar
  examples unless the price range was changed. examples() (start, reset) is always by maximum price. The number of cars stays 3, so the finder can still add one. The finder itself was not
  touched (owner: change it only with care). Notes m-ex, smoke check 45.
- Car length (1.50): data/car_size.json from tools/car_size.py (stdlib, register extract; run it with car_mass.py after a catalogue refresh) = 10th percentile, median, 90th
  percentile in cm, three more for cars registered 2001-2007. sizeOf(c), sizeText(c) on the card (`#sz<i>`), global `bigger` (last in GIDS) = finder limit 'at least as long as my
  current car' (the 90th percentile of the model against the median of the current one, 5 cm to spare). The register's body type (korityyppi) is NOT usable: VW marks the ID.3 as
  an estate. No boot volume. Notes m-size.
- Tipping points (`tipping()`, `#sens`): winnerOf(totals) is the cheapest car; for km, pB/pD/pE (only if some car uses it),
  years and a common depreciation factor, tipSearch() scans 48 steps (years: whole years) from the current value each way
  and bisects the first change; the two nearest (relative distance) are shown, rounded towards the tipping side (finer when
  within 5 %; "nearly even" under 2 %). Search limits are labelled as limits, not ranges. Ranges (e.g. 4 200–5 100 €/yr)
  only with a sourced basis for each bound.
- Electric range (`evRangeText()`, `#evr<i>`): EVR[catalogue index] = WLTP km from data/eea_ev_range_fi.csv
  (tools/ev_range.py, stdlib, from the EEA data viewer CSVs for FI saved in sources/: 2025 provisional and 2020-2024
  final, `eea_fi_<year><F|P>*range*.csv`, 17-21 MB each; filter Status + year + Country FI and use "Download search
  results (CSV)"). build.py ev_range_for_page() matches like add_electricity and takes the 2025 figure, or 2020-2024
  first for rows whose register years end before 2025 (Golf PHEV 65 km, not the 2025 eHybrid's 128). 1.16 (user report, Enyaq 60): a 2025
  group under EV_MIN_2025 = 50 cars gives way to a larger 2020-2024 group, and then the page catalogue's kWh (r[7], r[8]) comes from the
  same older cars (eea_ev_range_fi.csv now has a kwh column; data/catalog.json keeps the 2025 figure); 51 rows. 1.19/1.20 (user feedback, Outlander plug-in): every row whose range is
  from 2020-2024 takes its kWh from the same cars; rows whose register years start in 2025 or later never take the older period
  (iX3 50). 1.21: figures by
  model year. ev_range.py also writes data/eea_ev_years_fi.csv; build.ev_years_for_page() -> EVY[row] = [[year, km, kWh], ...] (>= 20 cars,
  2025 >= 50, only the row's register years). Page: evFig(r, year) = nearest year, else EVR / r[7]; c.evY = model year the car's kWh and
  battery were filled for; pre-2020 cars get no range (evKnown(), text evr_unk) unless the battery size is in the model name; refreshEv() (from refreshStd) moves untouched kWh/batt when the age changes. EX_VERSION 14 moves saves.
  1.32 (user feedback): for P the EEA kWh is utility-factor weighted; evFig() divides it by wltpUF(range) (raw kept in .raw; at most PHEV_MAX 35) and evKwh() adds the
  1.20 real-driving factor, so c.kwh of a plug-in = real kWh/100 km on electricity (typed values are used as such). PT_DEF.P.kwh 26. EX_VERSION 15. 213/223 rows (30.9.2026 catalogue). Winter = NAF El Prix averages: mild −18 % (2025, −6…+8 °C), hard frost −38 % (2026,
  −7…−32 °C). Discodata's firewall blocks filtered SQL; use the data viewer's CSV download instead.
  build_catalog() checks for the Traficom file before importing pandas, so a sources/ folder with only small
  extracts keeps the plain build working.
- Resale range (`rsr` in update(), G.residK in calc()): RESALE = data/resale_spread.json from tools/resale_spread.py (Vero
  decisions grouped by make/model/fuel, >= 20 each, values moved to 'when new' with the page's curve; ratio to group median,
  p25 0.926 / p75 1.074). The result card shows the yearly total with the residual value at p75 and p25. Test case 12.
- Energy price range (`energyRange()`, `#rangeInfo`): PRANGE = prices.json `ranges` from update_prices.py: min/max of
  12-month average prices over 15 years in today's money (CPI khi/11xs ip_0_2005; the 2015 base starts only in 2015).
  Low/high = all energies at their extremes at once, widened to include the current price; totals rounded to 10 €.
  If the range fetch fails, update_prices keeps the old ranges and still updates prices.
- Inspections and lifetime (`inspText()`, information only, not in the calculation): build.py links catalogue
  rows to Traficom model series (`inspection_for_page`, longest name prefix; BMW 320D -> 3-sarja; new EVs sharing
  an old name excluded). Survival = pooled year-to-year inspection-count ratios from age 10 (annual inspections);
  median beyond the data = linear drop-out-rate extrapolation (ages 10-19), shown as an estimate, "over 25" above 25.
  Models with counts rising > 5 % (used imports) get no lifetime. The `life` field is still the flat assumption.
- €/km on the result card = driving energy (r.energy / km). Total cost per km and the yearly breakdown sit in the card's
  `details.sumd`. Owner's plan: switch to the cost of an extra km (energy + servicing rise + mileage depreciation) once
  those parts have good sources (the 0.2 % per 1 000 km depreciation adjustment has none yet).
- Result unit (ROADMAP 7.3, 1.05): `[data-uv]` buttons above #sums set the hidden global `unitView` ('' € / yr, 'm' € / month =
  yearly / 12, 'k' € / km = yearly / mileage); uFmt() formats the result-card total, dock and the yearly € rows of the cost
  table (not energy per 100 km or the whole-period total); the table lead's first sentence follows the unit (ct.lead_u).
- Mileage allowance (ROADMAP 7.1, 1.05): global `workKm` (Ownership section of More settings, '' = none, capped at km) -> g().work.
  KM_ALLOW 0.58 €/km (Vero decision VH/5639/00.01.00/2026 for 2027; 55 c in 2026). extraKm(c, G) = calc total at km + 1000 minus
  at km, / 1000 (energy, tyres, servicing rise, the unsourced 0.2 %/1000 km depreciation adjustment). workText() on the card:
  allowance, extra-km price, surplus or shortfall, yearly cost after the allowance. Notes m-work.
- Monthly figures on the result card (`.mos`): "true cost" = total/12 (incl. depreciation) and "paid out" = cash flow =
  loan payment incl. fees + (energy + other)/12 while the loan runs (r.cash; r.cashAfter after a shorter loan);
  depreciation and return on own money are not cash. Always shown; below them the cash-purchase sum (loan 0) or own money
  + loan. Monthly budget (optional, field `monthly`) only adds the over-budget flag.
- Current car (c.mine, one car at most, share token C): toggle button `data-mine` on the card. Fields debt (share G) and
  debtYears (J, '' = loanYears): calc() gives it only that remaining loan. Global `tradeIn` (yes/no, last in GIDS): g().trade =
  value - debt of the current car, added to own money for the other cars (negative equity raises their loan). Result cards
  show the yearly and whole-period difference. Before 0.67 the current car had no loan at all (its value is own money tied up), labels say current value / age now / km now, it is never replaced by budget
  examples, and the other result cards show the difference to it (€/yr, t CO2e/yr). Data stays in localStorage.
- Switching-decision emissions (calc() swMake/swEm, whole ownership period, kg): current car 0 + driving; other cars: age < 1 = all of makeT,
  else makeT x years / max(years, life - age) (owner chose this pessimistic option B 2026-11-19; option A = 0 is named on the page).
  Shown on result cards only when a current car is marked (sw_keep / sw_vs). Test case 13 (new car).
- Battery health (car field `soh`, share letter H, string like dep/tax: '' = estimate): electric cars only, visible on the
  card (since 13.1 the figure in the heading of the battery fold, the field inside it). sohAuto = 100 - 2.3 x age (Geotab 28.4.2026, 22,700 EVs; earlier study 1.8 %/yr, pessimistic choice), floor 50.
  Range = WLTP x SOH, winter factors on top. Information only, not in the costs.
- Battery size on electric cars is next to SOH in the card's battery fold (plug-in hybrids keep it under Fine-tune). Range also scales by
  c.batt / battRef(c), where battRef = kWh in the model name (LEAF 40KWH) or battEst; battSrc() picks the unit text (batt_u_ref / batt_u_est /
  batt_u_noref when neither exists).
- Car card head: one field for name and model (`#pick<i>`, value = c.name). Focus selects the text (setTimeout for touch),
  typing searches, picking a model renames the car; leaving without a pick (blur, Escape) restores pickText(c).
  Free name: the pencil button (`data-ren`, `renaming`) edits c.name and sets c.ownName; the head then shows the name and
  the search field the model (pickText). An empty name returns to the model name. A share-link N token that differs
  from the model name restores ownName. newCar() keeps own/priceAuto/ownName/mine from saves.
- Estimates vs typed values: isEst(c,k) marks price/age/odo filled by the calculator (model pick or example car) with class
  `est` (dashed border + 'arvio' chip, explained in req_hint); typing sets c.own[k] and removes it. Share-link tokens P/A/O
  count as own values. The model search hint (`pickh0`) is shown on the first card only.
- Costs itemised (`costTable()`, `#costs`, below the result cards): energy per 100 km and per year, motor liability, comprehensive,
  vehicle tax, servicing, tyres and other, running costs total, then depreciation, financing and the total. On phones each
  row name sits on its own line above the car columns (CSS grid, --n = number of cars). Result cards also show the energy
  price used and its StatFin month (`priceText()`, PRICE_SRC injected by build.py).
- Consumption data quality (`qualText()`, `#q<i>`, visible on the car card): model measurement (n) / brand average /
  powertrain average / NEDC + ICCT gap / EV WLTP register / default / own figure (autoFuel false or kwh differs from the
  row's or PT default).
- Input validation: LIM (key = car field data-k or global id) gives sanity limits, LIM_OPT the fields that may be empty.
  markField() shows the error under the field (aria-invalid, `.errmsg`); an invalid car value is not stored, globals go
  through gv() (last valid value, else HTML default), and saves/links through gRaw(). New numeric fields need a LIM entry.
- City/highway share (global `city`, range 0-100 in step 1, last in GIDS): default 39 % = streets and private roads +
  public roads <= 60 km/h (Statistics Finland 12jx and 12k1, 2025). cityMix(s, r) scales fuel and electricity relative
  to the default, r = city/highway consumption from WLTP phases (city = Low + Medium, highway = High + Extra High,
  distance-weighted; EVs from city vs combined electric range): UK VCA type-approval data, tools/city_ratio.py over
  sources/vca_euro6_latest_<date>.zip, medians B 1.14, D 1.16, H 0.81 (full hybrids), P fuel 1.01, E 0.68, written with
  per-row model ratios (same make + first model word, >= 3 versions; 177 rows) to data/city_ratio.json, injected as
  CITY_R / CITY_M; cityRatio(c, fuel) picks the model figure first. VCA's MHEV/HEV labels are not trusted. Replaced
  the earlier US EPA ratios (owner asked for European WLTP data). At 39 % the measured consumption is unchanged.
- Mileage limits: typed field 1 000-300 000 km (LIM), slider to 100 000 (taxis averaged 61,725 km in 2018,
  Statistics Finland 22.3.2019). Tipping search goes to max(100 000, 2 x km); the break-even chart's axis stretches to
  1.2 x km above 45 000 (kmax, kstep) and its 'cheapest across' title takes the range from cross.range.
- Annual mileage: `#km` is a number field (the saved GIDS value, any typed value; spinner step 500); `#kmSlider` (step 500,
  owner's choice: 100 was too fiddly) shows the nearest step. Shortcut chips set #km exactly (smoke check 9).

## Gotchas learned the hard way

- Browsers restore form values on reload by field position. The page resets every input to its
  HTML default (`defaultInputs()`) before applying saved settings. Keep it that way.
- Shared links: `#s=y<EX_VERSION>~<globals>~<car>~<car>...` (readable, no compression). Globals: changed GIDS only,
  letter = GIDS index + value, `_`-separated. Car: base `eB/eE/eH` (untouched example, rebuilt from budget), `xB..`
  (edited example), `sB..` (1.52, untouched example like the current car), `q<5-char id>` (register model, 1.47: rowId() = hash of build.row_name() 'BRAND|MODEL|pt[|D]', independent of the row order; build.py stops if two
  rows share a name, smoke check 40 if two share an id), `nB..` (own car), then only fields that differ
  from that base (SHARE_F letters; `U` = consumption edited). Derived fields are recalculated, never stored.
  Links until 1.46 have `p<row base36><2-char checksum>`: rowFromOldKey() reads the row through LINK_ROWS = data/link_rows.json (frozen row orders of before 17.12.2026 and
  of 1.46; never edit) and never guesses by checksum. Do not rename or drop catalogue models without checking build.py's warning about lost links.
  A new user-editable car field needs a SHARE_F letter. Old 'z'/'j' links (base64url JSON, migrateCars()) must keep
  opening: tests/old_share_links.json + smoke_checks.js check it; tests/share_states.js builds test states.
  Opening a link backs up the opener's save to `carfootprint.v1.prev` and offers a restore button.
- Saved state lives in localStorage `carfootprint.v1`. When defaults or examples change in a
  way old saves would break, bump `EX_VERSION` and handle older saves explicitly.
- Default prices are tracked separately (PRICE_DEF) so untouched defaults update.
- Changed rate defaults: OLD_RATE_DEFS lists old default loanRate/ownRate values; a save holding one gets the new default.
- Line endings are LF (.gitattributes). Keep files UTF-8, LF.
- index.html julkaistaan GitHub Pagesissa sellaisenaan – doctype, charset ja viewport-meta on oltava
  templatessa itsessään.
- On the owner's Windows PC Python runs as `py` (Python install manager), and Smart App Control
  blocks pandas DLLs. So the default build must stay free of third-party packages; do not ask him
  to turn Smart App Control off.
- Phones show stale cached pages (restored tabs), while GitHub Pages only sends max-age=600. build.py puts a
  hash of the page into `const BUILD`; checkFresh() fetches the page with cache:'reload' on load and when the tab
  becomes visible, and reloads once (sessionStorage guard) if the BUILD differs. Keep the `const BUILD = '...'` form.
- The header says "Beta 0.N – updated <date>" from data/version.json (from version 100 on it reads 1.00, 1.01 ...: version_text
  in build.py; owner 2026-12-17: keep 'Beta' in the header at 1.00 and after). Before each push that changes the page
  (index.html), run `py tools/build.py --release` once for a change in what the page does (raises N by one, 0.83 -> 0.84),
  or `--patch` for a cosmetic fix such as wording, links or layout (third decimal, 0.83 -> 0.831; owner 2026-11-19); both set today's date and include version.json in the last
  commit. A plain build only reads the file, so CI's rebuild check stays deterministic; the monthly price workflow
  does not bump it (the price note shows the price month). <title> and the meta
  description follow the language (applyLang). Feedback: the on-page channel below, or GitHub issues (no e-mail address on the page).
- Fonts are self-hosted in fonts/ (woff2, latin + latin-ext, OFL licences there), @font-face at the top of <style>: no
  Google Fonts, so no visitor IP goes to Google. The page must load nothing from other hosts (smoke check 13).
- Feedback channel (`#fb`, right after the result cards and before the cost table since 1.263, owner 2026-12-18: ask when the result has just been
  seen; one row `.fbtop` = question, thumbs, bug button; done 2026-11-19): 👍/👎 sends at once, then optional text + "attach my comparison"
  (share link) as a comment on the same issue. FEEDBACK_URL in the template ('' hides the section) points to the Cloudflare
  Worker carfootprint-palaute.carfootprint.workers.dev (owner's account; subdomain chosen without his surname). Code in
  tools/feedback-worker/worker.js: the owner pastes it in the dashboard (Edit code -> Deploy) after changes; no GitHub link
  to Cloudflare. It creates issues in the private repo TapioT1986/CarFootprint-palaute with a fine-grained token (secret
  GITHUB_TOKEN, Issues read/write on that repo only, expires 19.11.2027, reminder task carfootprint-palauteavain), text var
  REPO. Stores no IP/cookies/device data; Workers Logs turned off in the dashboard; spam: origin check, honeypot `website`,
  length limits, in-memory rate limit 6/10 min. Testing from the page creates real issues (127.0.0.1:8765 is an allowed origin).
  Bug reports (0.93): `#bugOpen`/`#bugForm` (kind bug/num/idea, text, optional share link, envInfo() = browser + major
  version, OS, window width) -> issue titled with the kind. Automatic error reports: listener at the top of the script
  (FEEDBACK_URL and PAGE_VER live there), only on ERR_HOSTS (the live host), own-code errors only, page URL and share
  hash stripped from the stack, max 3 per visit; the worker keeps one open issue per fingerprint [hash of message + place].
  autonkulut.fi is in ERR_HOSTS, the worker's ORIGINS and LINK_PREFIXES (old github.io address kept in all three).
  Labels (12/2026): newIssue() gives each new issue a kind label (LABELS: peukku ylös / peukku alas / palaute / vika / outo luku /
  idea / automaattinen virhe); ensureLabels() creates missing ones once per instance (422 = exists); labelling failures never block.
- Anonymous usage count (ROADMAP 4.5, 1.14, owner 2026-12-17): useEv(k) for k in USE_EVENTS (open, km, pick, find, share, mine) marks
  an event once per visit in sessionStorage `carfootprint.use`; useSend() on visibilitychange hidden / pagehide posts only the new
  names + lang as text/plain (no preflight) to FEEDBACK_URL. Only on USE_HOSTS (live host); off with the notes checkbox #noCount
  (localStorage `carfootprint.nocount`), GPC or DNT. km = g().km differs from kmLoad (set after the first applyLang). Worker:
  {count:[...]} before the GitHub checks, own spam limit 20/10 min, D1 binding DB, table usage(day Helsinki, ev, n) upsert,
  'lang:fi/en' too; GET /?stats=<STATS_KEY secret> shows a 90-day table and above it
  feedback totals by kind (thumbs etc., 30 days / all) counted from the feedback repo's issue titles. ResizeObserver loop notices are dropped.
  Thumb counts (1.24, owner): the reply to a vote carries votes {up, down} (issue titles, 10 min in memory, own thumb included); the page
  shows them beside the buttons ([data-votes]) only after the visitor's own thumb, so they do not steer voting. Without DB the counts are dropped. Notes m-usage.
- What's new (ROADMAP 4.6, 1.17, owner 2026-12-17): `#news` <details> under the header meta; data/changelog.json items {date, ver,
  fb, fi, en} newest first, injected as CHANGELOG (`__CHANGELOG__`), rendered in applyLang; fb = made from user feedback (tag
  news_fb). Feedback is anonymous and the feedback repo private, so this is the only reply users see: add a row whenever a change
  made from feedback is published (no names, no feedback text). fb_thanks points to it.
- Limitations (`m-lim`, first notes item FI/EN, owner 2026-12-18: keep it up to date): what the calculator does not cover
  (passenger cars only, powertrains, Finland only, private person, model averages (engine choosable for some), length but no boot volume or body type, cars as alternatives, no
  separate big repairs). Whenever a release adds or removes such a limit (vans, entrepreneurs, gas cars, households...), update
  the item and its "päivitetty / updated" date in the same push.
- Search engines: <head> has canonical and schema.org WebApplication JSON-LD; <body> starts with a <noscript> summary
  (FI + EN); sitemap.xml in the root. No analytics or verification tags.
- First user test (19.12.2026, 1.37): ptLabel(c) = powertrain in words (`ptl`; mild hybrid only when the name says so) on result cards, dock, car-card
  heads, cost table, bar charts; carKey() = the line charts' key (#beKey, #yrKey). 111 catalogue names exist with several powertrains, so never show
  a bare model name as the only identification. Sliders `.one` on (pointer:coarse): only the 30 px thumb reacts (--p from sliderFill()), and a touch
  ending in pointercancel (scrolling) restores the GIDS values. Smoke check 30.
- Own car first (ROADMAP 13.1 part 2): `#pickown` at the top of step 1 uses the same search handlers as the cards (data-pick="own");
  setOwnCar(r) puts the car first with mine = true, replacing the earlier own car or an untouched example of the same slot (ex.slot, not pt: Golf eTSI
  is H in the petrol slot), never a car the user picked (then o1_full). Own-car estimates get `.req`; loan fields come after value, age and km.
  `#plain` (plainResult()) = plain-language result at the top of step 3, before the charts: an agreed exception to the chart rule. `#exLead` shows while an
  untouched example is left. Any [data-dock] opens that car's result card. Smoke check 31.
- The current car's costs first (1.49, user feedback 21.12.2026; the owner saw pictures and asked for the fold): `#myCost` in step 1 between the mileage and the price
  range, only with a current car: total visible, breakdown in the closed `#myDet` (rows .myrow, each with its basis on the row, explanation and own figures inside).
  myCost(R, G) rebuilds the rows only when the car, language or set of rows changes (myKey), otherwise it updates texts, so a field being typed in keeps the focus.
  myEdit(): myServ -> c.serv (divided by the mileage factor), myTyre -> c.tyreY (yearly EUR, '' = estimate, share letter r; used as such, without tyreLvl and swap),
  myIns -> c.traf + c.kasko in the old proportion, myCons -> c.real (never c.fuel, which decides the CO2 tax), myPrice / myEl -> the global price field. Chips [data-mykind]
  change the cover of this car only. `#swapBox` tells the saving against the cheapest other car. Case 37, smoke check 41.
- `button` elements with display:flex need an explicit align-items: older Chrome defaults to flex-start, and long text then overflows (1.371).
  The CI browser is older than the owner's; when it fails, read the problems without signing in from check-runs/<job id>/annotations.
- Phone layout (≤ 900 px): `#dock` is a fixed summary bar filled in update(), one button per car ([data-dock] -> its result card, highlighted), hidden (class `off`) by an
  IntersectionObserver while `#sums` is on screen; its height goes to `--dockh` (body padding, scroll-padding).
  `#more` (<details>) holds the financing and energy panels: closed on phones, opened by JS above 900 px;
  moreCount() counts GIDS inside it that differ from their HTML defaults. Closed by default on every screen size.
- Simple default view: `.req` marks the only fields users need to fill: annual mileage and the model search (blue border +
  dot, explained by `req_hint`); maximum price, payment, price, age and odometer are ready defaults or estimates; steps 1-3 are
  `.stepn` headings. Car cards show model search, price, age and odometer; the rest is in `details.carmore` (`cm<i>`),
  whose open state survives re-renders in `carOpen` (indices shifted on delete). carChanged() counts carToShare() tokens
  other than N/P/A/O/U, i.e. fields that differ from the model's defaults.
- Simplified start (ROADMAP 13.1, owner 2026-12-19: hide behind folds, remove nothing without careful thought): `details.sect`
  `#driveMore` in step 1 holds city share, new cars only, age and mileage ranges; each part of More settings is its own `details.morepart`
  (`#mp-own/-ins/-oc/-fin/-energy`). `[data-cnt]` in a heading shows how many GIDS inside differ from the defaults (moreCount()), so a hidden
  setting never works unseen. On the car card `details.carmore[data-fold]`: e = battery and range (heading evShort() gives the range, hard
  frost and battery health without opening), a = leasing / company car (forced open while chosen, because the price field is replaced),
  m = fine-tune. Open folds live in `carOpen` as fold letter + car index. Price carries the one m-pick link for price, age and odometer.
  New rarely needed settings go into one of these folds, not into the default view. Smoke check 29.
- Guide (ROADMAP 13.3, 1.40): `#s-guide` <details> between the section bar and the grid, closed by default; texts g_h, g_steps, g_topics (topics =
  li#g-* with details.nd). The section bar's [data-help] button opens it and is left out of the scroll spy. Links `a.why` to `#g-*` open every parent
  details. Names of buttons and fields in the guide are `<i class="ui">` and must match the page (smoke check 34), so renaming a control means
  updating the guide. Under 400 Finnish words; how figures are calculated belongs in the notes.
- Summary bar on desktop too (1.41, owner 2026-12-19): `#dock` holds `#dockCars` (one .dc per car, same on both) and `.dside` (desktop only: `#dockShare`,
  confirmation bubble `#dockMsg`). Desktop cells also show .dd = difference to the cheapest, or to the current car when one is marked, in the chosen
  unit and rounded like the shown figures. doShare(msg) serves both share buttons. Keep the bar to results and sharing, about 70 px high. Hidden while
  #sums is on screen. Smoke check 35.
- Arrows of number fields (1.42, owner's bug report 2026-12-19): a field that is empty and shows its estimate as a placeholder (soh, tax, dep, listP, endYears,
  debtYears, trip counts, upper limits with ∞, hYear) needs the estimate in data-auto: setAuto(id, value) in update(), or the attribute in the template.
  stepBegin() writes it into the field just before the browser's own step, otherwise the browser starts from 0 or `min` (battery health jumped 89 -> 30); a step stays
  within LIM and the field keeps its place on the screen. `min` must be a multiple of `step` (min 1 with step 500 gave 501). The wheel over a selected
  number field scrolls the page instead of changing the value. Never redraw the cards on a field's own input/change (the next press then misses). Smoke check 36.
- Language: Finnish for everyone by default, also crawlers and previews (owner 2026-12-19); English via the button or `?lang=en` (hreflang, sitemap,
  canonical and share links follow langQ()). The choice is stored in `carfootprint.langpick`; the old key `carfootprint.lang` also held the browser's
  language and is ignored. Keep the word "laskuri" in the title and description (ROADMAP 15.4).
- Search: suggest() reads a year that is not part of a model name ("octavia 2014") into pickYear -> age. Smoke check 32.
- Payment choice (`[data-pay]`, payState/setPay/renderPay) is derived from `own` vs `budget` (0 = loan, ≥ budget = cash,
  else part) and is not stored: saves and links keep only `own`. Cash follows budget changes (listener before update).
  `own` counts as changed in moreCount() only in the 'part' state.
  The 'cash' choice reads "Ilman lainaa / No loan" and since 1.50 means it: g().noLoan leaves every car but the current one without a loan, also above the budget or with a charger.
  Loan terms (1.53, user feedback 27.12.2026): `#payLoan` under the choice holds copies [data-pl] (own2, loanRate2, loanYears2; not in GIDS) of own, loanRate and loanYears in
  Financing; hidden with 'cash', own2 only in 'part'. renderPay(G) keeps them in step but never hides or rewrites a field while the focus is in the box. #payNote names the value
  of the current car taken off the loan (G.trade) and links to #mp-fin (`a.why` works for any id, not only notes). Smoke check 47.
- Long hints fold: an I18N string with '¦' shows the part before it and puts the rest (sources included) in
  `details.fold` ("Perustelut ja lähteet"; '¦¦' = user guidance, old name "Lisätietoja ja lähteet", fold_i) via fold(); applyLang and the card/cost-table renders call it. Owner's rule: keep
  information and sources on the page, fold them away. Result card shows total, monthly, financing, emissions; energy price
  and both ranges are in its `details.sumd`. User test guide: docs/kayttajatestit.md.
- Tyres (car field `rim`, share letter Q, 15-20 or 0 = included in "other"; default 17): tyreCost() from data/tyres.json
  (injected as TYRES): 4 x (summer + winter price at 16") x rim ratio x max(km/2 / 30 000 km x 1.2 for EV, 1/6 yr). Prices:
  Rengas Online 10.11.2026 via Easy Garage comparison (dearer shop), rim ratios from Rengas365 Hakkapeliitta R5 medians
  19.11.2026. Field `other` is now "Other costs" (washing etc.), default TYRES.misc_eur 250 (ADAC). EX_VERSION 11: an untouched
  old "tyres and other" default (PT_DEF.tyre) becomes the new default; a custom value keeps its sum with rim 0; old links with X
  get rim 0. Cross-check in the notes: Statistics Finland household survey 14pg (per car 2022: tyres 47, parts 98, servicing
  ~380 EUR; 2016: ~80, 135, ~1 000). Recheck prices about once a year. Test cases 15-17.
- Private leasing (1.27, owner 2026-12-18, ROADMAP 8.5): car fields lease ('1'), leaseMo (string, required), leaseUp, leaseTerm (months), leaseKm
  (per year), leaseOver (EUR/km), leaseInc (letters s servicing, t tyres, i insurance, v vehicle tax); share letters l m u t k o i. leaseOf(c)
  is null until a payment is typed (then the car counts as bought). calc(): price 0, lease = 12 x mo + up / years + extra km, included costs 0,
  servicing by contract length. Defaults LEASE = K-Auto example contracts (read 18.12.2026; highest extra-km price). Toggling on sets age and
  odometer 0 (c.leaseBack restores). Cases 21-23, smoke check 21, notes m-lease.
  Options (1.28): data/leasing.json -> LEASING; select [data-lopt] sets c.leaseOpt ('provider' or 'provider.offer', share letter p) and fills terms
  and price; 'unstated' terms are named on the card. Check the file by hand at least once a year (owner): build.py warns after 365 days, the page
  marks expired offers and old data. No partnership with providers. Smoke check 22.
- Sole trader (1.29, owner 2026-12-18, ROADMAP phase 12; published openly, licence stays AGPL): globals `owner` ('' / 't', hidden input, [data-owner])
  and `taxRate` (default 30 %, assumption), last in GIDS; business km = workKm (the employer allowance is then off). calc(): total = gross - taxSave;
  deductible = leased: actual costs x share; share > 50 %: (running + loan costs + depreciation) x share; else km x KM_ALLOW; x (1 - ENTR_DED 5.5 %)
  x tax rate. Limited company (1.30): owner 'y'; total = min(oyCo, oyOwn) from the owner's pocket: oyCo = gross - out x (gross - return on own money)
  + carBenefit() x (tax + SAVA x (1 - out)); oyOwn = gross - out x km x KM_ALLOW; out = tax on taking the money out otherwise (`payWay`: '' dividends
  24.15 %, 's' salary = tax rate). BENEFIT = decision 1037/2026 for 2027; car field listP (share letter n, '' = MV0 estimate). Cases 27-29, smoke 24.
  The cost bars are before tax. Each January check KM_ALLOW, ENTR_DED, BENEFIT, SAVA, CORP and DIVID. Cases 24-26, smoke check 23, notes m-biz.
- Company car for an employee (1.31, owner 2026-12-18): car fields ben ('f' unlimited, 'u' limited; share letter b) and benCut (gross salary cut per
  month, c); benOf(c) is null with a lease or an entrepreneur ownership. Cost = carBenefit(c, km, work km, use) x tax rate + cut x (1 - rate); 'u' also
  pays energy for private km and washing. G.netWork (some car has ben): other cars get KM_ALLOW x work km subtracted (r.allow). Shares taxRate
  ([data-bent] on the card). Cases 30-32, smoke check 25, notes m-ben.
- Other-costs levels (globals `tyreLvl` 30-150, `servLvl` 30-200, % of default, last in GIDS = share letters u, v): `#more` section
  'Muut kulut' with sliders + chips `[data-set]` b/m/p from LVL (tyres: data/tyres.json `levels`, Rengas365 205/55 R16 19.11.2026:
  median 83 %; budget 63 % = lower quartile at giga-rengas.fi 18.12.2026, highest of three sources, `levels.compare`; Premium 100 % = the Nokian anchor, which is the default; servicing: 42 % = Statistics Finland
  14pg 2022 vs 2016, 100 % default, 110 % = dealer ~10 % dearer, Ford/Promira via Taloustaito 31.5.2019) and Leave out chips that
  share `excl` with the cost-table buttons (setExcl); moving a slider re-includes. calc(): serv x G.servL, tyres x G.tyreL. Test case 18.
- 'perustelut' links (`why(k)`, class `why`): each 'Näin laskenta toimii' <li> has id `m-<key>` (dep, ex, fin, city, mine, month,
  km, real, old, phev, ev, serv, tyre, excl, elem, fuelem, src, tax, insp, make, share, range, ekm, loss, pick, var, tip, ins;
  EN also fi). One source list (owner 2026-11-20): sources and reasoning live in the notes items; hints in the calculator
  keep a short sentence + why link. Folds (¦) remain only for user guidance (req_hint, mine_hint, '¦¦'); the cost table
  keeps its short per-row source links and the energy-range panel its own sources.
  Car-field units, cost-table rows and some settings link there; the click handler scrolls, highlights (`.hl`) and adds a
  '← takaisin' link (`.whyback`) back to the field. No hash change (the hash carries share links). New notes items need an id.
- Section bar (`#secnav`, owner 2026-11-20): sticky, buttons [data-go] scroll to s-drive / s-cars / resultsH / s-notes without a
  hash change; scroll spy sets aria-current; on phones (<= 900 px) it hides while scrolling down and returns on scroll up
  (setTimeout throttle: the preview pane runs as a background page, so rAF and scroll events stall there; dispatch
  scroll events by hand when testing). html scroll-padding-top 64px keeps targets clear of it. The notes are headings to open
  (foldNotes(): first bold text of each item = summary; a bold that starts a sentence also stays in the text). A why link opens its item, `#notesAll`
  opens all, noteOpen survives a language change; the old topic list `#ntoc` is gone because the headings are the list. Smoke check 33.
- Compact example cards on phones (<= 900 px, cardMq): an untouched example (c.exAuto) shows the search field, powertrain and one row
  (ex_sum) that opens the rest (data-fold x). Any edit, own car or swap makes it a full card at the next render.
- Find the cheapest (`#finder` <details> at the top of <main>, right above step 2, since 0.882, ROADMAP 6.1, 0.86): findCheapest(G, pt) runs carFromRow() (same as a
  model pick: autoPriceAge + fromRow + battDef) over catalogue rows with MV0 and >= FIND_MIN (200) register cars, drops
  those over budget, calc() with the current globals, keeps the cheapest version per make + first model word + pt, sorted.
  renderFinder() only when open (also from update()); [data-find] adds the car (max 4).
  Mode (global `findMode`, hidden text input, last in GIDS, 1.18, owner 2026-12-18): '' (default) = for each row every age within the
  model years, capFor/loFor and the price range (estPrice, budget, minPrice) is calculated and the lowest yearly total wins (younger on
  a tie), so a higher budget never makes the cheapest dearer; 'y' = the old youngest-that-fits pick. `[data-fm]` seg in the finder.
  In the default mode the found age goes to the car as c.own.age (carFromRow(r, age), data-age on [data-find]), so budget edits do
  not move it. Smoke check 15 also doubles the budget and expects the cheapest not to rise. Notes item m-find. Smoke check 15.
  Minimum electric range (1.22, ROADMAP 6.4): globals `minRange` (km, '' = none) and `rangeMode` ('' = hard frost, default; 's' = summer),
  last in GIDS; rangeOk(c, min) compares evKm(c).cold / .now (same figures as the card); electric cars only, per model year. Smoke check 18.
  With a current car (c.mine) it shows its yearly cost as a reference and each result's difference; #findRepl
  (replaceWithCheapest, confirm) keeps the current car and fills the rest of the four slots with the cheapest results.
- New cars only (global `newOnly`, hidden text input '' / '1', last in GIDS; owner 2026-12-17, 0.95): checkboxes
  `[data-newonly]` in `#driveMore` (step 1) and in the finder, synced in update(). stillSold(r) = register years reach
  CUR_YEAR - 1. On: example cars use fitBudget(..., true) (age 0, price = v0, over-budget flagged; slot falls back to used if
  no new candidate), autoPriceAge sets age 0 for still-sold models, findCheapest skips the rest (find_none_new names the
  cheapest new price). Toggling re-runs autoPriceAge only for still-sold picked cars that are not the current car. Notes m-new.
  Age limit (global `maxAge`, number, '' = none, last in GIDS, 0.96): `#maxAge` in the sidebar, mirror `#maxAge2` in the
  finder (not in GIDS, synced in update(); both disabled while newOnly). ageCap() = 0 with newOnly, else the limit or Infinity.
  fitBudget/autoPriceAge search ages up to the cap (a model older than the cap keeps its own minimum age); findCheapest
  drops cars over the cap (find_none_lim). Edits re-run reapplyAge(true) after 300 ms for all picked non-current cars.
  Mileage limit (global `maxOdo`, km, '' = none, last in GIDS, 0.97; mirror `#maxOdo2`): capFor(r) = min(ageCap(), largest age
  whose odometer estimate round(age x r[6] km/yr) fits the limit), used by fitBudget(..., limited), autoPriceAge and the finder.
  Price range (global `minPrice`, €, '' = 0, last in GIDS, 0.98; mirror `#minPrice2`, stays enabled with newOnly): the finder
  drops cars below it (count text shows min–max), pickExample prefers candidates within the range; model picks are unchanged.
  Age and mileage ranges (0.99): labels "Käytetyt iältään" / "Käytetyt ajettu"; each `[data-rngbox]` has typed lo/hi fields and
  a two-ended slider (two overlapping range inputs, pointer-events only on thumbs; slider end = no limit, thumbs cannot cross).
  Settings = sidebar fields minAge/maxAge, minOdo/maxOdo (GIDS; finder copies id+'2'); syncRng() in update() keeps copies,
  sliders, fill and the summary text in step. loFor(r) = lower age (minOdo -> per-model age like capFor). findPt is in GIDS
  too (saved and shared; it only affects the finder, the example cars compare powertrains on purpose).
  Share-link global keys: a–z = GIDS 0–25, then A–Z (gKey/gIdx), so links carry no special characters.
  Price range (1.00): the same two-ended control, lo = minPrice, hi = budget (the maximum price; never empty, keepHi; slider
  0–100 000, typed values beyond). A slider or the finder copy (#budget2) dispatches 'input' on #budget so its own listeners
  (example cars, cash payment) run; price changes do not re-run model picks (lower end: reapplyAge(false)).
- No car of your own (`#nocar` <details> after the charts, ROADMAP 6.2, 0.89): global NC {book, rent, rentKm, share, shareKm,
  pt, rows[{name, n, km, m}]} saved in localStorage (save() field nc; var NC is set right after load() so an early save never
  drops it), not in share links; reset restores ncDefault(). ncCost(G, k): rows with n = '' take the rest of the mileage at
  their trip length (default one row of 19.5 km = HLT 2021 car-driver trip), scaled by k / G.km; taxi = km/10 x NC_TAXI10
  (app 20 = top of Traficom 13-20 EUR, call 34.92 = Taksiliitto median 30.77 + VAT 13.5 %), rental/share user prices (empty =
  missing), season ticket 12 x pt once, walk 0. ncUpdate() draws #ncChart and the crossing km per car. Notes m-nocar. Smoke 16.
- Public charging, total mass, tyre changes (1.35, owner 2026-12-19): globals pubShare (default 22 %), pPub (0.32 EUR/kWh) and swap ('' / w 84 / h 158
  EUR, SWAP), last in GIDS. calc(): only for E, kwhPub = share without the extra socket loss, kwhHome with it. Source: Traficom market review 2025
  (223 GWh public, 786 home, EUR 71 M incl. VAT). CAR_MASS = data/car_mass.json from tools/car_mass.py (stdlib; median total mass per D/E/P row, rerun with a
  new register extract and when the catalogue changes); massDef(r), PT_DEF.mass = powertrain medians; EX_VERSION 16 moves untouched old masses.
  Notes m-pub, m-tax, m-tyre. Cases 33-34, smoke 28. Comparing versions by script: make sure it reads the file given, not index.html.
- Car-free version 2 (1.34, owner 2026-12-19, ROADMAP 6.2.1): data/transit.json -> TRANSIT (regions [name, 30-day ticket, single], train EUR/km, e-bike
  EUR/yr, em g/km; check each January). New NC fields single, city, trainKm, bike and ways train / ebike; public transport = min(12 x season ticket,
  trips x single). ncCost(G, k, P) also returns em (kg; taxi and rental = average petrol car incl. manufacture, ncCarEm()). ncExample(G) = 10 % taxi, rest of
  city share by public transport, rest by train (assumptions). Suggestion `#ncHint` after #sens (ncHint()): only with an untouched profile, private
  ownership, km <= 8 000 or city >= 70 %, and >= 500 EUR cheaper; dismissed with localStorage `carfootprint.nchint` = '0'. Smoke 27.
- Past and future (`#hist` <details> before #nocar, 1.33, owner 2026-12-19, ROADMAP 3.1.1): actual cost of the current car since purchase vs. every
  car over the next equally many years at the same km/yr. Inputs in c.hist {y, m, price, odo, serv, loan} (saved with the car, not in share links, not
  GIDS). histCalc(c, G, now) reuses calc() for litres, kWh, tax etc. (keeps the present age, so tax table and consumption follow the model year) and
  replaces depreciation (price paid in today's money - present value), energy (PHIST = prices.json `history`: yearly averages and CPI from 2009,
  update_prices.py fetch_history(), monthly), servicing and loan costs if typed, else own money tied up. Tax, insurance and tyres at today's level.
  Private view (biz/netWork off, toEnd off). Its chart stays in the section because it needs its own inputs (like #ncChart). Notes m-hist. Smoke 26.
- Electricity contract (1.02, owner 2026-12-17): E and P cards show `[data-elsrc]` (Fine-tune, below the powertrain), a copy
  of the global #elSrc ("Sähkön alkuperä", More settings); default grid average (location-based, GHG Protocol Scope 2),
  contract source = market-based. update() syncs the copies; the #cars input handler ignores them.
- Ownership-period chart (`#yrChart`, yearsChart(), ROADMAP 8.1, 1.01; 1.09: both charts share an x axis from 0 so the years line up): average yearly cost for 1–max(15, years) years from
  calc() with G.years changed; filled circle = interior minimum, white circles = order changes; notes m-yrs; smoke check 1.
  View toggles (1.03, 1.10): `[data-yrv]` on/off buttons c / k / e set the hidden global `yrView` (letters in 'cke' order: yearly cost,
  cumulative cost = calc total x years from 0, cumulative emissions; '' = c only, old 'b' = ce; yrSet() normalises; at least one stays on).
  The block is the last of the chart group (owner 2026-12-18).
  Emissions x axis (1.13, owner): hidden global `emAxis` ('' = km driven, default; 'y' = years), `[data-emx]` seg rendered above the
  emissions svg; same x positions (km = years x annual km), round km ticks, title yr_x_em_km.
  yrSvg(G, kind): emissions use calc swEm (switching-decision method: new car's manufacturing at purchase, y = 0 point; used
  car's share by years owned; current car 0) in t CO2e. Title/heading follow the first chart shown.
- The break-even line chart (`#beChart`, `.charts.befirst`) is the first thing in the results section (owner 2026-11-19).
  **Rule (owner 2026-12-18): keep the charts together at the top of the results section**, before the result cards: #beChart, then #costChart and
  #emChart side by side, then #yrChart. New charts of the comparison go into this group; do something else only for a good reason, told to the
  owner first. Exceptions: #ncChart (no car of your own) and #hChart (past and future) belong to their own folded sections. Smoke check 20.
- Home charger (car field `chg` = one-off EUR, share letter I; owner 2026-11-20/21): default chgDef(pt) = 1200 for E and P
  (Elisa device 699 + installation from 499; Nettiauto 1 037-1 395). calc(): bought with the car (buy = price + chg, financed like
  the car: loan and own money tied), value wears out over CHARGER.years 10 (assumption) -> r.chg = wear per year, rest of the value
  serves the next car; none for the current car. Up-front texts say "incl. home charger". EX_VERSION 12 and links before y12
  multiply the 0.91 EUR/yr value by 10. calc_reference mirrors it.
- Leaving costs out (global `excl`, last in GIDS, share letter t; a hidden text input, because type=hidden keeps no
  defaultValue): "s" servicing, "t" tyres, "o" other costs, "c" home charger (1.06, user feedback: charger already owned);
  buttons `[data-excl]` in the cost table, `#exclNote` under the results, calc() zeroes serv / tyre (r.tyre) / chgI. Applies to all
  cars. Test cases 14, 19. (1.06 also had "d" = leave depreciation out; 1.07 replaced it with toEnd, a stray "d" is ignored.)
- Sale method (global `saleWay` select, option 0 '' = private sale, option 1 'd' = dealer trade-in = default since 1.12 (pessimistic,
  owner 2026-12-17; EX_VERSION 13: saves before 13 holding index 0 and links before y13 without the key -> private), last in GIDS; 1.11):
  g().saleK = SALE_DEALER 0.105 (Kamux financial statements bulletin 2025, Finland gross profit 68.8 / revenue 654.2 MEUR; real gap
  probably larger: reconditioning, VAT on the margin; dealer guides 10-20 %) -> calc() resid x (1 - saleK). Taxation values are
  retail values, so private sale = no discount. Cumulative cost chart y = 0 = price x saleK (not for the current car or toEnd).
  The current car's typed value (trade-in now) is not changed. Notes m-sale. Test case 20.
- Driven until scrapped (global `toEnd`, hidden text input '' / '1', last in GIDS, checkbox #toEndChk in More settings > Ownership;
  1.07, user feedback 17.12.2026): calc() resid = 0, so dep = price / years (like company depreciation; no scrap value subtracted);
  the cost-table row reads ct.dep_end; the depreciation tipping point and the resale range are skipped. Notes m-dep. Test case 19.
  1.08: `#toEndInfo` (toEndInfo() in update()) lists each car's lifeLeft(c) = inspection median lifetime of its model series (medx
  above 25 -> 25; imports or no series -> INSP.all.med, starred) minus age, clamped 1-20 (the years LIM); chips [data-life] set
  #years; a warning when the spread is >= 5 years. Per-car periods (1.26, owner, ROADMAP 8.4): g().perCar = toEnd;
  carYears(c, G) = c.endYears (card field, share letter E, '' = estimate) or lifeLeft(c).left (1-25), else G.years; calc() returns n. #years is
  disabled, totals are per car (no total differences), switching emissions per year, the years tipping point is skipped, charts pass
  perCar:false and mark each car's end with a square. calc_reference has no perCar (it only chooses n). The finder shows the life only then (owner: nothing changes when toEnd is off).
  Smoke check 19.
- Phone touch targets >= 44 px and small text >= 13 px (CSS block at the end of <style>; smoke check 11).
- Readability (owner 2026-11-20, Samsung dark/night mode): notes text in --ink at 15 px (16 px on phones), hints 13.5 px
  (15 px on phones), dark --muted #aeb9c3. Rotation keeps the reading place: the block at the top of the screen and the
  fraction within it are remembered on scroll and restored when innerWidth changes (anchor IIFE before buildToc).
- Calculation tests: tests/calc_reference.py is a separate Python implementation of the method; tests/calc_cases.json holds
  41 cases with explicit inputs and its expected figures. CI runs the reference check, and smoke_checks.js (check 12)
  compares the page's calc() with them (0.5 EUR). When the method changes on purpose, change calc_reference.py the same
  way and run `py tests/calc_reference.py --write`; `--explain` prints case 1 step by step.
- tests/smoke.py runs on GitHub after every push (.github/workflows/test.yml): build check + tests/smoke_checks.js
  in headless Chromium. The same checks can be run in the built-in browser by evaluating smoke_checks.js.
- Test in a real browser (FI and EN, phone width 390 px) and check the numbers by hand for at
  least one car before committing.

## Open ideas (not started)

The prioritised plan is in ROADMAP.md (Finnish, rewritten 2026-12-19). Simplify the first view (13.1) and get the quick user test
done (4.2) before new features; a new setting needs a real user question, and look for something to hide or remove at the same time.
ROADMAP.md is public: no names of possible partners or the owner's private matters there. The scheduled tasks read item 4.2 (they stop when
its heading says it is done), phases 11 and 12 and the Ylläpitokalenteri, so keep those headings.

- A "what the same yearly money buys" view, once the above exist.

