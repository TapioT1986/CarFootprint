# AutonKulut.fi

https://autonkulut.fi/ · formerly called CarFootprint (the repository keeps that name)

Compare what cars really cost per year and how much CO₂ they emit, at your own annual mileage.

AutonKulut.fi is a single-page calculator for people choosing between cars: new or used, petrol, diesel, hybrid, plug-in hybrid or electric. It is a hobby and climate project with no ads and no sponsors. The interface is available in Finnish and English.

**Status:** first working version. Prices, taxes, grid emissions and the model list describe Finland. The method works for any EU country once those inputs are changed.

## What it calculates

For up to four cars side by side:

- **Annual cost** (€/year, €/month; €/km on the result card is the driving energy only, fuel or electricity per km, and all costs per km are under More details): depreciation, financing, energy, and vehicle tax, servicing and repairs, insurance (compulsory motor liability and optional comprehensive cover, shown separately) and other costs (tyres).
- **Tyres** by rim size (default 17″, editable): summer and winter set, each covering half the kilometres, replaced at 30,000 km (electric cars wear 20% faster) or after 6 years, at Finnish shop prices (sources on the page). Other costs default to ADAC's €250/yr for washing and care. Servicing and tyre figures are cross-checked against the Statistics Finland household budget survey.
- **Leaving costs out:** servicing, tyres and other costs can be left out of the comparison (for all cars) with buttons in the cost table, for people who service their car themselves or buy used tyres.
- **Annual emissions** (kg CO₂e/year, g/km): driving emissions plus manufacturing emissions spread over the car's lifetime.
- **Switching-decision emissions** (shown when a current car is marked, over the whole ownership period): keeping the current car counts driving only, since it is already built; a new car (under a year old) counts its whole manufacturing; a used car counts manufacturing × ownership years ÷ its remaining lifetime (lifetime − age, at least the ownership period). The used-car allocation is a deliberately pessimistic assumption; counting 0 for a used car is the other defensible choice and is mentioned on the page.
- **Break-even mileage:** the annual mileage at which one car becomes cheaper than another.

Every assumption is visible and editable.

## How it works

- **Depreciation:** residual value = price × (1 − rate)^years. If no rate is given, the value falls year by year with the car's age: 17% a year under 3 years, 10–12% from 3 to 19 years, 10% after that. The rates are estimated from the Finnish Tax Administration's taxation values of 114,000 used cars imported in 2024–2026, comparing cars of the same model at different ages (method in `data/depreciation.json`). Above-average mileage lowers the residual value further.
- **Sale at the end:** the taxation values are retail values. By default the car is traded in at a dealer, which gets 10.5% less (Kamux's gross margin in Finland in 2025, from its financial statements bulletin; the real gap is probably larger). Private sale and driving the car until it is scrapped (residual value 0) can be chosen instead.
- **Real-world consumption:** the WLTP figure is multiplied by a factor measured from cars' on-board fuel consumption meters (EEA data, cars registered in the EU 2021–2024). The factor is model-specific for 377 of the 874 models; the rest fall back to a brand or powertrain average, and the page says which one it used. On average petrol cars use 20% and diesels 18% more than WLTP, but individual models range from about 5% to over 40%.
- **Financing:** the part of the price not covered by your own money and trade-in is an annuity loan. Its cost is the interest and monthly fees paid during ownership; a loan still running when the car is sold is repaid from the sale. Own money tied up in the car is charged the return it would earn elsewhere. Defaults, taking the figure less favourable to the car where there is a choice: 4.40% loan interest (average on the stock of vehicle loans, end of May 2026; new loans 4.08%) and 2.48% return on own money (new term deposits, May 2026; all deposits 0.82%), both from the [Bank of Finland release of 30 June 2026](https://www.suomenpankki.fi/fi/tilastot/tilastotiedotteet/rahalaitosten-tase/2026/kotitalouslainojen-korot-nousivat-toukokuussa-2026/); €12.50/month in fees ([Nordea's car loan example](https://www.nordea.fi/henkiloasiakkaat/palvelumme/lainat/kulutusluotot/autolaina.html)). Cars above your maximum price are flagged.
- **Vehicle tax:** the 2026 tables of the Vehicle Tax Act (amendment 814/2024, fetched from Finlex open data by `tools/vehicle_tax.py`). The base tax follows the official CO₂ figure, worked out from the model's official consumption: NEDC table 1 for model years up to 2017, WLTP table 1 A after that. Electric cars from model year 2022 on are treated as first registered after 1 October 2021 and pay the higher EV base tax; plug-in hybrids pay the lowest band. Diesel, electric and plug-in hybrid cars also pay the propulsion tax per started 100 kg of total mass. A diesel hybrid that cannot be plugged in pays the diesel rate and a diesel plug-in 3.6 cents. Total mass is the model's median in the register, or the powertrain's without a model, and can be edited.
- **Servicing and repairs rise with mileage:** the car's value is the level below 80,000 km (a rough assumption). Per kilometre it is multiplied by 2.1 between 80,000 and 160,000 km and 2.8 beyond for combustion cars and hybrids, and by 2.3 and 3.6 for electric cars (from a lower starting level), averaged over the distance driven during ownership. The factors come from Consumer Reports owner surveys (US, 2020); only the rise is taken from them, not the dollar amounts.
- **Inspections and lifetime (information only):** each car card shows the model's periodic-inspection failure rate at the car's age (latest year, Traficom), the fault areas that most often caused failures, and how many of the cars inspected at 10 years were still inspected at 20. From 10 years on, cars are inspected every year, so a model year's inspection count tracks how many are still on the road; ratios from year to year are pooled over all model years (inspections 2017–2025). When more than half are still on the road at 20, the age at which half have left is an estimate: the yearly drop-out rate is extended as a straight line fitted over ages 10–19. Traficom groups models by series (all powertrains together); cars imported used raise the counts, and models whose counts rise more than 5% get no lifetime. The Lifetime field used for manufacturing emissions is unchanged.
- **Two monthly figures:** each result card shows the true cost per month (annual cost / 12, including depreciation) next to what is paid out of your account each month while the loan runs: the loan payment with fees, plus energy and other costs spread over the months. Depreciation and the lost return on own money are not monthly bills, so the amount paid out differs from the true cost. If the loan is shorter than the ownership period, the card also shows the amount after it. A cash purchase shows the sum needed at once; part financing shows own money and loan. An optional monthly budget flags cars over it.
- **Example cars are similar to your current car** once you have picked it: for each powertrain the most common register model of the same age, within 30% of its value when new and 30 cm of its length (the limits widen in steps to 45%, 45 cm and three years). A switch above the cars, a changed price range or a car over 15 years old uses the maximum price instead.
- **Without a car of your own the example cars follow the maximum price:** a Golf (Finland's typical car; from model year 2020 the Golf eTSI mild hybrid, which Traficom classes as a hybrid, so a large budget gets a new Golf instead of a 2020 one), a Toyota full hybrid and the most common electric model that fits the budget, each the youngest model year whose estimated price fits. Prices are estimated from the Tax Administration's taxation values (`data/budget_cars.json`, computed by `tools/budget_values.py`, which also prints each model year's real median taxation value next to the page's estimate; most agree within 10%).
- **Older cars:** cars first registered up to 2017 were rated on the old NEDC test. For them the page uses the model's own NEDC figure for that year from the Finnish register, and adds the NEDC-to-real-world gap measured by the ICCT (8% for 2001 cars, 38% for 2014, 40% for 2016, linear in between). Models that ended before WLTP testing (197 rows, such as the Toyota Avensis and Volvo V70) only have NEDC figures, which are used for all their model years, with NEDC tax table 1.
- **Model years and mileage:** a car's age counts from its first use anywhere, not from its first registration in Finland, so used imports do not look too new. The annual mileage used for the odometer estimate is the register's odometer reading divided by the car's age at its last periodic inspection (4, 6, 8 and 10 years, then yearly) or at import. Models with fewer than 30 readings get the median of their powertrain.
- **Diesel hybrids** (15 hybrid rows, mostly mild hybrids such as the BMW 520d from 2020, and 7 plug-in rows) are marked in the catalogue from the register's fuel code and use the diesel price, emission factor, measured consumption and tax. A row holds cars of one fuel only. When a hybrid of the same name exists with both fuels (Volvo V60 Cross Country), each has its own row, the rarer one if it has at least 30 cars.
- **Plug-in hybrids:** default consumption is based on the measured model or brand average (6.0 l/100 km across the EU, against a WLTP figure of 1.4), which includes about 30% electric driving. The default share of electric driving is 38% for every plug-in, the share measured in Finland in 2021–2023 ([Traficom, 5 Jan 2026](https://traficom.fi/fi/uutiset/suomi-euroopan-maista-karkipaikoilla-sahkokayttoisten-henkiloautojen-ensirekisteroinneissa): Finland 38%, EU 30%), which turns the EU average into 5.3 l/100 km. A slider sets the share, or you can enter the average litres and kWh per 100 km from the car's own display; the costs then come straight from those figures.
- **Engines:** one catalogue row holds all the engines of a model, so its consumption is their median. For 392 models where the engine matters (over 5 % in some model year) the car card has an optional engine choice with the official figure of that engine for the car's model year (`data/car_engines.json` from `tools/car_engines.py`, Traficom register). The real-world factor stays the model's, because consumption is not measured per engine.
- **Electric cars:** WLTP electricity consumption per model from the EEA register (Finnish registrations 2025; 2020–2022 for models no longer sold new). Measured consumption is not collected from battery-electric cars, so the real-world factor of 1.20 is an assumption. Battery wear is not modelled; the page reminds users to check the battery of an older car.
- **Manufacturing emissions** follow the ICCT's 2025 EU life-cycle study for a medium-size car: making and recycling the car without its battery is 8.2 t CO₂e for petrol, diesel and hybrid cars, 8.6 t for plug-in hybrids and 7.5 t for electric cars. The battery adds 72.8 kg CO₂e per kWh (NMC622 cells weighted by where they are made). The register has no battery size: the size in the model name is used where there is one (e.g. Nissan Leaf 40 kWh); otherwise an electric car's battery is estimated as WLTP range × WLTP electricity consumption from the EEA register (usually 5–20% above the real size, a deliberately pessimistic choice). Plug-in hybrids use the larger of that estimate and the EU 2023 average for medium-size cars (13.3 kWh); without register figures the defaults are 53.4 kWh (electric) and 13.3 kWh. Users can change it.
- **Electricity:** no source counts as zero-emission. Lifecycle values per generation type follow IPCC and UNECE.
- **Insurance** is split into compulsory motor liability insurance and optional comprehensive cover. No open statistics give a premium per car, so the defaults are averages from Taloustaito's price comparisons ([24 Sept 2026](https://www.taloustaito.fi/vapaalla/2026/taloustaito-vertaili-huimat-erot-autovakuutusten-hinnoissa/), four insurers, 12 three-year-old cars; [20 Oct 2022](https://www.taloustaito.fi/vapaalla/sahkoautoilija-nain-paljon-autosi-kayttovoima-korottaa-vakuutusmaksuja/), Kia Niro), taking the higher one: motor liability €200/yr (electric €205), comprehensive €520 (petrol, diesel, hybrid), €700 (plug-in hybrid), €835 (electric). The comparisons used a 59-year-old with full bonus, so many people pay more; users should enter their own quotes. By default the cover follows the car's value (the calculator's own limits): motor liability only under €3,000, partial cover (37% of the full price) from €3,000 to €10,000, full cover above that.
- **Find the cheapest** goes through every model with a price estimate and at least 200 registered cars and, for each, calculates every model year whose estimated price, age and estimated odometer fall within your limits, keeping the one with the lowest yearly cost. Raising the maximum price can therefore only add options. Optionally it takes the youngest model year that fits the price instead, as picking a model does.
- **Picking a model** fills in price, age and odometer unless you typed them: the youngest model year whose estimated price fits the maximum price, a price from the model's value when new (Tax Administration values, about 80% of models; `data/model_values.json` from `tools/budget_values.py`) times the depreciation factor, and the model's median annual mileage from Traficom. The price is marked as an estimate.
- **Electric range:** electric and plug-in hybrid cars picked from the register show the official WLTP electric range (median of the same model registered in Finland in 2025, or in 2020–2024 for models no longer sold new; EEA register, `data/eea_ev_range_fi.csv` from `tools/ev_range.py`) and two winter estimates from the Norwegian Automobile Federation's El Prix winter tests: 18% shorter in a mild winter (−6…+8 °C, 2025) and 38% shorter in hard frost (−7…−32 °C, 2026). Older model years are flagged: their range is often shorter than the registered figures.
- **Energy price range:** each result card also shows the yearly cost at the cheapest and dearest energy prices of the last 15 years: the lowest and highest 12-month average price of petrol, diesel and home electricity (Statistics Finland khi/11xx and ehi/13rb), converted into today's money with the consumer price index (khi/11xs, 2005=100). `tools/update_prices.py` computes them monthly into `data/prices.json` (`ranges`). The low end puts every energy at its cheapest at once and the high end at its dearest; a current price outside the range widens it. Other costs have no sourced range yet, so they are not varied. "More about the ranges" under the results lists the figures, periods, sources and assumptions.
- **Old, cheap current cars:** servicing of the current car is at 42% of the base level (Statistics Finland 2022) up to €3,000 and at 100% from €10,000; the owner can also choose "I service it" (parts only, an assumption) or enter a sum.
- **Length:** the card tells the car's length from Traficom's register and compares it with the current car, and Find the cheapest can be limited to cars at least as long.
- **Your current car first:** once you pick your own car, its yearly cost shows before the price range, with a breakdown behind a fold: every row tells its basis (litres × price, what servicing includes, when tyres are replaced) and takes your own figure instead of the estimate.
- **Past and future:** what the current car has actually cost since it was bought, compared with every car over the next equally many years at the same yearly mileage. Depreciation is the price paid minus the present value; energy uses each year's average price (Statistics Finland khi/11xx, ehi/13rb, from 2009) and everything is converted into today's money with the consumer price index (khi/11xs). Vehicle tax, insurance and tyres are at today's level. Yearly averages are in `data/prices.json` (`history`).
- **How firm is the ranking:** under the results the page changes one input at a time and finds the nearest value at which the cheapest car changes (bisection), showing the two nearest, e.g. "the cheapest changes if electricity costs over €0.35/kWh". Searched: mileage 2,000–50,000 km, fuel and electricity prices from half to double, ownership 1–20 years, depreciation from half to double (one factor for all cars). These are search limits, not forecasts; no ranges are shown, because there is no sourced basis for other costs yet.
- **Shareable link:** "Share comparison" puts the changed settings and the cars into the part of the link after `#`, in a short readable form (`y18~a22000~eB~qwl4fs_P17500_A6`): untouched example cars are just their slot (or slot, model id and age when they follow the current car), register models are a short id made from the model's name and powertrain (until version 1.46 a row number with a checksum; those links still open through `data/link_rows.json`), and only values the user changed are stored; everything derived (real-world consumption, NEDC data) is recalculated. A typical link is 15–100 characters. Older compressed links (`z`/`j`) still open. Browsers never send that part to the server, and the page collects nothing. Opening a shared link keeps the opener's own saved cars so they can be restored.
- **On phones:** a summary bar at the bottom shows each car's yearly cost (and which is cheapest and lowest-emission) until the result cards are on screen; tapping it scrolls to them. Financing and energy settings sit in one collapsed "More settings" section, whose heading says how many values differ from the defaults.
- **Simple default view:** the page is laid out as steps 1 (your driving), 2 (cars to compare) and 3 (result). Fields worth filling in yourself are marked in blue with a dot (mileage, maximum price, payment; each car's model, price, age and odometer). Everything else on a car card (powertrain, consumption, costs, emissions, inspection data) is under "Fine-tune", whose heading counts values that differ from the model's defaults. About 20 controls show by default instead of 60.
- **Costs itemised:** a table under the result cards lists each cost per car and year: energy (also per 100 km), compulsory motor liability insurance, comprehensive cover, vehicle tax, servicing and repairs, tyres and other, the running-cost total, then depreciation, financing and the grand total. The result cards also show the energy price used and its Statistics Finland month.
- **Consumption data quality:** each car card says where its consumption comes from: a model-specific measurement (with the number of cars), the brand average, the powertrain average, an old NEDC figure corrected by the ICCT gap, an electric car's official WLTP figure, a default, or your own figure.
- **Input checks:** negative or impossible values (price, age, odometer, consumption, rates and so on) are shown as an error under the field with the allowed range, and the calculation keeps the last valid value.
- **Simple start:** "Your driving" asks only for annual mileage (slider, shortcuts or typed), maximum price and payment: cash (own money = maximum price), partly on loan (the default €6,000) or fully on loan (0). The choice only sets the own-money field, so it is worked out from that field and needs no saved value of its own; ownership period, monthly budget and the exact amount are under More settings.

Tests: after every push GitHub checks that `index.html` is built from the template, that the calculation test cases in `tests/calc_cases.json` match an independent reference implementation (`tests/calc_reference.py`), and opens the page in a headless browser at phone and desktop width in both languages (`tests/smoke.py`), where the page's own calculation is compared with the same cases.

Feedback and bug reports: [GitHub issues](https://github.com/TapioT1986/CarFootprint/issues/new). The page is a beta; its header shows the version number and the date of the latest release (`data/version.json`, raised by `python tools/build.py --release`).

## Known limitations

- Real-world factors are EU-wide and do not account for Finnish winters.
- Model-level consumption comes from a 13.7% sample of the 2.1 GB per-vehicle file (12 evenly spaced slices), not the whole of it. Models below 50 sampled vehicles fall back to a brand average.
- The EEA measurements cover cars registered 2021–2024. WLTP cars from 2018–2020 get the same factor; NEDC cars get the ICCT gap instead, which is an EU average, not model-specific.
- Manufacturing emissions are for a medium-size car; small cars take less to make and large ones more. Insurance and the starting level of servicing costs are rough assumptions.
- The mileage factors for servicing and repairs come from US data. Battery wear adds no cost: it shortens the range but barely raises consumption.
- Total mass for the propulsion tax is the median of the model in the Traficom register (tools/car_mass.py); versions of a model differ. Electric cars are assumed to take 22 % of their electricity from public chargers at 0.32 EUR/kWh (Traficom market review 2025); both can be changed. Pending government proposal HE 173/2026 (about €6 a year less base tax for combustion cars over 10 years old) is not included.
- Depreciation is calibrated on imported used cars, which tend to be in better condition than the average car sold in Finland. It is one rate for all models.
- 10 of the 216 electric and plug-in models have no model-specific electricity figure and fall back to a default.
- The example cars' prices are estimates from the Tax Administration's taxation values of imported used cars, not live market prices.
- This is a draft, not a verified comparison.

## Data sources

| Data | Source | Licence |
| --- | --- | --- |
| Model list, CO₂ values, actual mileages | [Traficom open vehicle data](https://avoindata.suomi.fi/data/fi/dataset/ajoneuvojen-avoin-data), 30 September 2026 (mileage shortcuts: 30 June 2026) | CC BY 4.0 |
| Measured real-world fuel consumption, per brand and per model | [EEA, Real-world CO₂ emissions from new cars and vans](https://climate-energy.eea.europa.eu/topics/transport/real-world-emissions/additional_information), reporting year 2024 | CC BY 4.0 |
| Electricity consumption of EVs and plug-in hybrids | [EEA, CO₂ emissions from new passenger cars](https://co2cars.apps.eea.europa.eu/), Finland 2025, and 2020–2022 via [Discodata](https://discodata.eea.europa.eu/) | CC BY 4.0 |
| Vehicle tax tables (2026) | [Vehicle Tax Act 1281/2003, amendment 814/2024 (Finlex)](https://www.finlex.fi/fi/lainsaadanto/saadoskokoelma/2024/814) |
| Periodic inspections by model and age, fault areas, lifetime estimate | [Traficom, Katsastuksen vikatilastot (PxWeb)](https://trafi2.stat.fi/PXWeb/pxweb/fi/TraFi/TraFi__Katsastuksen_vikatilastot/), inspections 2017–2025 | CC BY 4.0 |
| Rise of servicing and repair costs with mileage | [Consumer Reports, EV ownership cost, chapter 2 (2020)](https://advocacy.consumerreports.org/wp-content/uploads/2020/10/TCO-Fact-Sheet-Chapter-2-FINAL.pdf) |
| Depreciation by age, example-car values | Finnish Tax Administration, applied taxation values of passenger cars: [2024](https://www.vero.fi/contentassets/f3326d05d3954bed9c1686a17917754d/henkiloautojen-sovelletut-verotusarvot-2024.xls), [2025](https://www.vero.fi/contentassets/f3326d05d3954bed9c1686a17917754d/henkiloautojen-sovelletut-verotusarvot-2025.xls), [2026](https://www.vero.fi/contentassets/f3326d05d3954bed9c1686a17917754d/henkiloautojen-sovelletut-verotusarvot-2026.xls) | |
| Manufacturing and battery emissions | [ICCT, Life-cycle GHG emissions from passenger cars in the EU, 2025 update](https://theicct.org/publication/electric-cars-life-cycle-analysis-emissions-europe-jul25/) | |
| NEDC-to-real-world gap | [ICCT, From laboratory to road: a 2018 update](https://theicct.org/publication/from-laboratory-to-road-a-2018-update/) | |
| Fuel prices | [Statistics Finland, StatFin table 11xx](https://pxdata.stat.fi/PxWeb/pxweb/fi/StatFin/StatFin__khi/11xx.px/), monthly | CC BY 4.0 |
| Electricity prices | [Statistics Finland, StatFin table 13rb](https://pxdata.stat.fi/PxWeb/pxweb/fi/StatFin/StatFin__ehi/13rb.px/), monthly | CC BY 4.0 |
| Grid emission factor | 26 g/kWh direct: [Finnish Energy, Electricity year 2025](https://energia.fi/wp-content/uploads/2026/01/Sahkovuosi-2025_v1.pdf) and [Fingrid](https://fingridlehti.fi/sahkon-paastojen-lasku-jatkuu/); 16 g/kWh supply chain: [Moro & Lonza 2018](https://doi.org/10.1016/j.trd.2017.07.012) (checked via a secondary source only) | |
| Lifecycle emissions by generation type | Medians of [IPCC AR5 Annex III](https://www.ipcc.ch/site/assets/uploads/2018/02/ipcc_wg3_ar5_annex-iii.pdf); [UNECE 2021](https://unece.org/sed/documents/2021/10/reports/life-cycle-assessment-electricity-generation-options) gives lower values | |
| Fuel emission factors (well-to-wheel) | [UK DESNZ conversion factors 2025](https://www.gov.uk/government/publications/greenhouse-gas-reporting-conversion-factors-2025), average biofuel blend, incl. biogenic tailpipe CO₂ (2.78 / 3.32 kg/l) | OGL |
| Loan and deposit rates | [Bank of Finland release, 30 June 2026](https://www.suomenpankki.fi/fi/tilastot/tilastotiedotteet/rahalaitosten-tase/2026/kotitalouslainojen-korot-nousivat-toukokuussa-2026/) | |

## Running it

Open `index.html` in a browser. No build step, no server, no tracking: fonts are served from `fonts/` (SIL Open Font License), and the page loads nothing from other sites. Feedback sent from the page (thumb, optional text and comparison link) goes through a small Cloudflare Worker (`tools/feedback-worker/worker.js`) to a private GitHub repository; no IP address, cookies or device data are stored. On the live site the page also counts anonymously how often its features are used (page opened, mileage changed, model picked, "Find the cheapest" opened, share link made, current car marked; each at most once per visit): only the event names and the language are sent, and the worker keeps daily totals. Nothing is counted if you tick "Do not count my use" in the notes or your browser sends Global Privacy Control / Do Not Track. Your inputs are stored in your own browser only.

## Repository layout

```
index.html                           the whole app, data included
og-image.png                         social preview image
LICENSE                              GNU AGPL-3.0
tools/template.html                  the page with __CATALOG__ / __RW__ / __VTAX__ placeholders
tools/build.py                       rebuilds index.html from the data
tools/update_prices.py               fetches prices from Statistics Finland
tools/vehicle_tax.py                 fetches the vehicle tax tables from Finlex (run when the law changes)
tools/update_inspection.py           fetches Traficom inspection statistics (GitHub runs it each spring)
tools/og-image.html                  source for the preview image
tools/render_og.py                   renders og-image.png (needs playwright)
.github/workflows/update-prices.yml  monthly price refresh
data/catalog.json                    874 car models
data/prices.json                     latest fuel and electricity prices
data/version.json                    page version number and release date
data/eea_obfcm_2024_models.csv       measured consumption per model
data/realworld.json                  measured consumption per brand
data/eea_obfcm_2024_aggregated.csv   EEA measured-consumption table (source data)
data/eea_ev_consumption_fi_2020_2022.csv  electricity use of models no longer sold new
data/eea_ev_years_fi.csv  WLTP range and consumption per model and registration year (2020-2025), used by model year
data/depreciation.json               depreciation rates by age, with method and caveats
data/budget_cars.json                example-car candidates and their estimated value when new
tools/budget_values.py               example cars' value when new from Tax Administration files in sources/ (needs xlrd)
tools/car_engines.py                 official consumption by engine per model from the Traficom register -> data/car_engines.json
tools/ev_range.py                    WLTP electric range per model from the EEA data viewer CSV in sources/
data/vehicle_tax.json                vehicle tax tables 1 and 1 A and propulsion tax rates, with source
data/inspection.json                 inspection failure rates, fault areas and survival by model series
```

## Price updates

`tools/update_prices.py` pulls the current consumer prices of petrol, diesel and household
electricity from Statistics Finland's StatFin API into `data/prices.json`, and
`tools/build.py` bakes them into the page as its default values. A GitHub Action runs both
on the 5th of each month and commits the result if anything changed.

- **Fuel:** [table 11xx](https://pxdata.stat.fi/PxWeb/pxweb/fi/StatFin/StatFin__khi/11xx.px/),
  average prices of 95 E10 petrol and diesel, published with the monthly consumer price
  index, a few weeks after the month ends.
- **Electricity:** [table 13rb](https://pxdata.stat.fi/PxWeb/pxweb/fi/StatFin/StatFin__ehi/13rb.px/),
  the total price including network charges and taxes for a household using
  5 000-15 000 kWh a year. Updated quarterly, so it runs a few months behind.

The page shows which month each price describes.

## Rebuilding the data

`python3 tools/build.py` rebuilds `index.html` from the JSON files in `data/` and needs only Python 3.10+, no extra packages.

To rebuild the model list from the original registers, download the two large source files into `sources/` and run `python3 tools/build.py --sources sources` (this needs pandas):

- `TieliikenneAvoinData_*.csv` — the Finnish vehicle register, from [Traficom](https://avoindata.suomi.fi/data/fi/dataset/ajoneuvojen-avoin-data) (about 200 MB zipped).
- `eea_fi_*.csv` — [EEA new-car data](https://co2cars.apps.eea.europa.eu/) filtered to Country = FI. It carries the WLTP electricity consumption that the Finnish register does not record.

Both are too large to keep in the repository, so `sources/` is not committed.

Inspection statistics come straight from Traficom's statistics API, no download needed: `python3 tools/update_inspection.py` (standard library only) writes `data/inspection.json`; then rebuild. Traficom publishes a new year each spring; `.github/workflows/update-inspection.yml` does this automatically on 20 May, June and July and commits only if the figures changed.

## Licence

[GNU AGPL-3.0](LICENSE). You may use, study, change and share this freely. If you run a
modified version as a public service, you must publish your changes under the same licence.
The aim is that improvements to the calculation stay open to everyone.

## Suomeksi

AutonKulut.fi vertaa, mitä autot oikeasti maksavat vuodessa ja paljonko ne päästävät omalla ajomäärälläsi. Mukana ovat uudet ja käytetyt autot, arvonalenema ja autojen omista mittareista mitattu todellinen kulutus. Avaa `index.html` selaimessa ja valitse kieleksi suomi.
