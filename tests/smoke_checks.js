// Smoke checks for index.html, run inside the page (by tests/smoke.py, or pasted
// into a browser console). Returns a list of problems; an empty list means OK.
async () => {
  const problems = [];
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const $ = id => document.getElementById(id);
  const fire = (el, v) => { el.value = v; el.dispatchEvent(new Event('input', {bubbles: true})); };
  const lang = document.documentElement.lang;

  // 1. Cards, summary cards and the cost chart show the same cars
  function sameCars(when) {
    const cards = [...document.querySelectorAll('#cars .car')].map(e => e.dataset.name.trim());
    const sums = [...document.querySelectorAll('#sums .nm')].map(e => e.innerText.trim());
    if (!cards.length) problems.push(`${lang} ${when}: no car cards`);
    if (JSON.stringify(cards) !== JSON.stringify(sums))
      problems.push(`${lang} ${when}: cards ${JSON.stringify(cards)} but results ${JSON.stringify(sums)}`);
    const bars = document.querySelectorAll('#costChart svg circle').length;
    if (bars !== cards.length) problems.push(`${lang} ${when}: cost chart has ${bars} cars, cards ${cards.length}`);
    const yl = document.querySelectorAll('#yrChart svg:first-of-type polyline').length; // ownership-period chart: one line per car
    if (yl !== cards.length) problems.push(`${lang} ${when}: ownership chart has ${yl} lines, cards ${cards.length}`);
    document.querySelectorAll('#sums .big').forEach((e, i) => {
      const v = parseFloat(e.textContent.replace(/[^\d,.-]/g, '').replace(',', '.'));
      if (!(v > 0)) problems.push(`${lang} ${when}: result ${i + 1} is "${e.textContent}"`);
    });
  }
  // 2. Nothing wider than the screen (the break-even chart scrolls in its own box)
  function fits(when) {
    const vw = document.documentElement.clientWidth;
    if (document.documentElement.scrollWidth > vw + 1)
      problems.push(`${lang} ${when}: page is ${document.documentElement.scrollWidth}px wide on a ${vw}px screen`);
    const wide = [...document.querySelectorAll('body *')]
      .filter(e => !e.closest('#beChart, #ncChart, #yrChart') && !e.closest('[hidden]')) // wide charts scroll inside their own box
      .filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.right > vw + 1; })
      .slice(0, 3).map(e => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (e.className && typeof e.className === 'string' ? '.' + e.className.split(' ')[0] : ''));
    if (wide.length) problems.push(`${lang} ${when}: elements over the right edge: ${wide.join(', ')}`);
  }

  // 6. Summary bar at the bottom: same cars and yearly costs as the result cards, each value fits its cell
  function dockOk(when) {
    const dock = $('dock');
    if (!dock) return;
    if (getComputedStyle(dock).position !== 'fixed') { problems.push(`${lang} ${when}: summary bar is not fixed`); return; }
    const vals = [...dock.querySelectorAll('.dv')].map(e => e.firstChild.textContent.trim());
    const bigs = [...document.querySelectorAll('#sums .big')].map(e => e.textContent.trim());
    if (JSON.stringify(vals) !== JSON.stringify(bigs))
      problems.push(`${lang} ${when}: summary bar shows ${JSON.stringify(vals)}, results ${JSON.stringify(bigs)}`);
    dock.querySelectorAll('.dc').forEach((c, i) => { const v = c.querySelector('.dv');
      if (v.scrollWidth > c.clientWidth + 1) problems.push(`${lang} ${when}: summary bar value ${i + 1} does not fit`); });
  }
  // 7. Tipping points: shown whenever there are two or more cars, and each one really changes the cheapest car
  function tipsOk(when) {
    const sens = $('sens');
    if (!sens || typeof tipping !== 'function') return;
    if (cars.length > 1 && !sens.textContent.trim()) problems.push(`${lang} ${when}: no "how firm is the ranking" line`);
    const G = g(), w0 = winnerOf(cars.map(c => calc(c, G).total)), rates = cars.map(c => calc(c, G).rate);
    for (const t of tipping(G) || []) {
      const x = t.k === 'years' ? t.x : t.x + t.dir * (t.k === 'km' ? 60 : t.k === 'dep' ? 0.004 : 0.002);
      const w = t.k === 'km' ? winnerOf(cars.map(c => calc(c, G, x).total))
        : t.k === 'dep' ? winnerOf(cars.map((c, i) => calc({...c, dep: rates[i] * x * 100}, G).total))
        : winnerOf(cars.map(c => calc(c, {...G, [t.k]: x}).total));
      if (w === w0) problems.push(`${lang} ${when}: tipping point ${t.k} = ${t.x} does not change the cheapest car`);
    }
  }
  // 8. Energy price range: each car's yearly cost lies inside its range (rounded to 10 €)
  function rangeOk(when) {
    if (typeof energyRange !== 'function' || !PRANGE) return;
    const G = g();
    cars.forEach((c, i) => { const r = energyRange(c, G), t = calc(c, G).total;
      if (!r || r[0] > t + 5 || r[1] < t - 5) problems.push(`${lang} ${when}: car ${i + 1} cost ${Math.round(t)} outside its range ${r}`); });
  }
  const _sameCars = sameCars;
  sameCars = when => { _sameCars(when); dockOk(when); tipsOk(when); rangeOk(when); };
  const info = $('rangeInfo'); if (info) info.open = true; // the range table must fit the screen too

  sameCars('on load'); fits('on load');

  // 11. Phone: buttons, shortcuts and section headings are at least 44 px tall to tap
  if (document.documentElement.clientWidth <= 900) {
    const low = [...document.querySelectorAll('button, summary, select, input:not([type=range])')]
      .filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && !e.closest('[hidden]') && r.height < 43.5; })
      .slice(0, 5).map(e => `${e.tagName.toLowerCase()}${e.id ? '#' + e.id : ''} ${Math.round(e.getBoundingClientRect().height)}px`);
    if (low.length) problems.push(`${lang}: touch targets under 44 px: ${low.join(', ')}`);
  }

  // 9. Each mileage shortcut sets exactly its own value in the typed field (the slider, step 500, only shows the nearest step)
  const km0 = g().km;
  document.querySelectorAll('.chip[data-km]').forEach(b => { b.click();
    if (g().km !== +b.dataset.km) problems.push(`${lang}: shortcut ${b.dataset.km} km sets ${g().km} km`);
    const sl = $('kmSlider'); if (sl && Math.abs(+sl.value - g().km) > 250) problems.push(`${lang}: slider shows ${sl.value} km, field ${g().km} km`); });
  // the typed mileage moves the slider, and the slider fills the field
  fire($('km'), '23400'); await wait(30);
  if (g().km !== 23400) problems.push(`${lang}: typed 23400 km but the calculation uses ${g().km} km`);
  if ($('kmSlider') && $('kmSlider').value !== '23500') problems.push(`${lang}: typing 23400 km moves the slider to ${$('kmSlider').value}`);
  if ($('kmSlider')) { fire($('kmSlider'), '31000'); await wait(30);
    if ($('km').value !== '31000') problems.push(`${lang}: slider at 31000 km but the field shows ${$('km').value}`); }
  const kmEl = $('km'); kmEl.value = km0; kmEl.dispatchEvent(new Event('input', {bubbles: true})); await wait(50);

  // 3. Example cars follow the maximum price, and results follow the cards
  const budget = $('budget'), before = budget.value;
  for (const v of ['30000', '6000']) {
    fire(budget, v); await wait(50);
    sameCars(`maximum price ${v}`); fits(`maximum price ${v}`);
  }
  fire(budget, before); await wait(50);

  // 4. Model search shows a visible list and picking a model updates everything
  const pick = $('pick0');
  if (pick) {
    pick.focus(); fire(pick, 'golf'); await wait(50);
    const box = $('sg0'), opt = box && box.querySelector('button');
    if (!box || box.hidden || !opt) problems.push(`${lang}: model search shows no suggestions for "golf"`);
    else {
      const bg = getComputedStyle(box).backgroundColor;
      if (bg === 'transparent' || /rgba\(.*,\s*0\)$/.test(bg)) problems.push(`${lang}: model suggestion list is transparent`);
      const label = opt.textContent; opt.click(); await wait(50);
      const name = $('cars').querySelector('.car').dataset.name;
      if (!label.toUpperCase().includes(name.toUpperCase().split(' ')[1] || '#'))
        problems.push(`${lang}: picked "${label}" but the card is "${name}"`);
      sameCars('after picking a model'); fits('after picking a model');
    }
  }
  // 10. An impossible value shows a field error and does not enter the calculation
  const price0 = $('price0');
  if (price0 && typeof markField === 'function') {
    const tot = $('sums').querySelector('.big').textContent, old = price0.value;
    fire(price0, '-5000'); await wait(30);
    if (price0.getAttribute('aria-invalid') !== 'true') problems.push(`${lang}: price -5000 is not marked as an error`);
    if ($('sums').querySelector('.big').textContent !== tot) problems.push(`${lang}: price -5000 changed the result`);
    fire(price0, old); await wait(30);
    if (price0.getAttribute('aria-invalid') === 'true') problems.push(`${lang}: valid price ${old} still marked as an error`);
  }
  // 12. Calculation: the page's calc() gives the same yearly figures as the independent reference
  //     (tests/calc_reference.py -> tests/calc_cases.json), within 0.5 EUR / 0.5 kg
  if (typeof calc === 'function') {
    const data = await (await fetch('tests/calc_cases.json', {cache: 'reload'})).json();
    for (const cs of data.cases) {
      const car = newCar({...cs.car}); // a diesel hybrid is known from its catalogue row: take one without a city ratio of its own
      if (cs.car.diesel) car.picked = CATALOG.find((x, i) => x[2] === cs.car.pt && dslRow(x) && !CITY_M[i]);
      const r = calc(car, cs.g);
      for (const [k, v] of Object.entries(cs.expected)) {
        if (!(Math.abs(r[k] - v) <= 0.5)) problems.push(`${lang}: calculation "${cs.name}": ${k} is ${r[k]}, reference ${v}`);
      }
    }
  }
  // 5. A shared link brings back the same cars and results
  if (typeof encodeShare === 'function') {
    const names = () => [...document.querySelectorAll('#sums .nm')].map(e => e.innerText.trim());
    const totals = () => [...document.querySelectorAll('#sums .big')].map(e => e.textContent);
    const fields = () => JSON.stringify(cars.map(c => SHARE_KEYS.map(k => typeof c[k] === 'number' ? +c[k].toFixed(6) : c[k])));
    const before = [names(), totals(), fields()];
    const code = await encodeShare(shareState());
    if (code.length > 300) problems.push(`${lang}: shared link is long (${code.length} characters): ${code}`);
    applyShared(await decodeShare(code)); renderCars(); update(); await wait(50);
    const after = [names(), totals(), fields()];
    if (JSON.stringify(before) !== JSON.stringify(after))
      problems.push(`${lang}: shared link ${code} gives ${JSON.stringify(after)} instead of ${JSON.stringify(before)}`);
    sameCars('after opening a shared link');
    // Old links (before the short 'y' format) still open with the same cars
    const old = await (await fetch('tests/old_share_links.json')).json();
    for (const o of old) {
      applyShared(await decodeShare(o.code)); renderCars(); update(); await wait(50);
      if (JSON.stringify(names()) !== JSON.stringify(o.cars))
        problems.push(`${lang}: old link "${o.name}" opens ${JSON.stringify(names())} instead of ${JSON.stringify(o.cars)}`);
      sameCars(`after opening the old link "${o.name}"`);
    }
  }
  // 14. Battery size: the model name wins (LEAF 40KWH -> 40), otherwise WLTP range x consumption; plug-in hybrids never
  //     below the EU average, and every electric estimate is a plausible car battery
  if (typeof battDef === 'function') {
    const leaf = CATALOG.find(r => /LEAF 40KWH/i.test(r[1]) && r[2] === 'E');
    if (leaf && battDef(leaf, 'E') !== 40) problems.push(`${lang}: Leaf 40 kWh battery is ${battDef(leaf, 'E')}`);
    CATALOG.forEach(r => {
      if (r[2] === 'P' && battDef(r, 'P') < PT_DEF.P.batt) problems.push(`${lang}: ${r[1]} plug-in battery ${battDef(r, 'P')} below the average`);
      if (r[2] === 'E' && !(battDef(r, 'E') >= 15 && battDef(r, 'E') <= 160)) problems.push(`${lang}: ${r[1]} battery ${battDef(r, 'E')} kWh is implausible`);
    });
  }
  // 15. Find the cheapest: results fit the maximum price, are sorted by yearly cost, follow the powertrain filter,
  //     and a found car added to the comparison costs the same as the search showed
  if (typeof findCheapest === 'function') {
    const G = g(), all = findCheapest(G, '');
    if (!all.length) problems.push(`${lang}: cheapest search found nothing at budget ${G.budget}`);
    all.forEach((o, i) => {
      if (G.budget > 0 && o.c.price > G.budget) problems.push(`${lang}: search result ${o.r[1]} costs ${o.c.price} over budget ${G.budget}`);
      if (i && all[i - 1].t.total > o.t.total) problems.push(`${lang}: search results not sorted at ${o.r[1]}`);
    });
    if (findCheapest(G, 'E').some(o => o.r[2] !== 'E')) problems.push(`${lang}: powertrain filter E lets other powertrains through`);
    if (all[0]) { const c = carFromRow(all[0].r, typeof findYoung === 'function' && !findYoung() ? all[0].c.age : null), t = calc(c, G).total;
      if (Math.abs(t - all[0].t.total) > 0.5) problems.push(`${lang}: added car costs ${t} but the search showed ${all[0].t.total}`); }
    // default mode = cheapest model year within the limits: a higher maximum price never makes the cheapest dearer
    if (typeof findYoung === 'function' && !findYoung() && all[0]) {
      const top = findCheapest({...G, budget: G.budget * 2}, '')[0];
      if (!top || top.t.total > all[0].t.total + 0.5) problems.push(`${lang}: doubling the maximum price made the cheapest dearer`);
    }
  }
  // 16. No car of your own: the default profile (the whole mileage as app-booked taxi trips) costs mileage / 10 x €20,
  //     a fixed rental-car row adds trips x (day price + km x fuel), and the cost scales with mileage
  if (typeof ncCost === 'function') {
    const keep = NC, G = g();
    NC = ncDefault();
    const a = ncCost(G, G.km).total;
    if (Math.abs(a - G.km / 10 * 20) > 0.5) problems.push(`${lang}: no-car default ${a} instead of ${G.km / 10 * 20}`);
    NC.rows.push({name: '', n: 2, km: 250, m: 'rent'}); NC.rent = 60; NC.rentKm = 0.1;
    const b = ncCost(G, G.km).total, want = (G.km - 500) / 10 * 20 + 2 * (60 + 25);
    if (Math.abs(b - want) > 0.5) problems.push(`${lang}: no-car with rental ${b} instead of ${want}`);
    if (Math.abs(ncCost(G, G.km / 2).total - b / 2) > 0.5) problems.push(`${lang}: no-car cost does not scale with mileage`);
    NC = keep;
  }
  // 17. Electric figures follow the model year: an age change moves untouched consumption and battery, typed values stay,
  //     the figures survive a shared link, and an older save (EX_VERSION 13) is moved to its model year
  if (typeof evFig === 'function') {
    const row = CATALOG.find(r => r[0] === 'Volkswagen' && r[1] === 'Tiguan' && r[2] === 'P'), E = EVY[CATALOG.indexOf(row)];
    const at = y => E.find(x => x[0] === y), c = carFromRow(row, CUR_YEAR - 2021);
    const el = y => evKwh(row, y); // consumption when driving on electricity: the official weighted figure / WLTP electric share x 1.20
    if (!(el(2021) > at(2021)[2] * 1.3 && el(2021) < at(2021)[2] * 2)) problems.push(`${lang}: plug-in electric consumption ${el(2021)} from ${at(2021)[2]}`);
    if (c.kwh !== el(2021) || evFig(row, evYear(c)).km !== at(2021)[1]) problems.push(`${lang}: 2021 Tiguan has ${c.kwh} kWh`);
    if (!evRangeText(c).includes('2021')) problems.push(`${lang}: the range text does not name the year`);
    c.age = CUR_YEAR - 2025; refreshStd(c);
    if (c.kwh !== el(2025) || c.batt !== battDef(row, 'P', 2025)) problems.push(`${lang}: 2025 Tiguan has ${c.kwh} kWh, battery ${c.batt}`);
    c.kwh = 31.5; c.batt = 11; c.age = CUR_YEAR - 2021; refreshStd(c);
    if (c.kwh !== 31.5 || c.batt !== 11) problems.push(`${lang}: a typed consumption or battery changed with the age`);
    const s = carFromShare(carToShare(carFromRow(row, CUR_YEAR - 2021), 0), 0, EX_VERSION);
    if (s.kwh !== el(2021)) problems.push(`${lang}: shared 2021 Tiguan opens with ${s.kwh} kWh`);
    const save = {pt: 'P', age: CUR_YEAR - 2021, kwh: 19.4, batt: PT_DEF.P.batt, picked: [...row].map((v, i) => i === 7 ? 19.4 : v)};
    const [mv] = migrateCars([save], 13), [own] = migrateCars([{...save, kwh: 25, batt: 12}], 13);
    if (mv.kwh !== el(2021) || own.kwh !== 25 || own.batt !== 12) problems.push(`${lang}: old save moved to ${mv.kwh} / ${own.kwh} kWh`);
    const [m14] = migrateCars([{pt: 'P', age: CUR_YEAR - 2021, evY: 2021, kwh: at(2021)[2], batt: PT_DEF.P.batt, picked: [...row]}], 14);
    if (m14.kwh !== el(2021)) problems.push(`${lang}: save of version 14 moved to ${m14.kwh} kWh`);
    CATALOG.forEach((r, i) => { if (EVY[i]) EVY[i].forEach(([y]) => { const b = battDef(r, r[2], y);
      if (!(b >= 10 && b <= 160)) problems.push(`${lang}: ${r[1]} ${y} battery ${b} kWh is implausible`); }); });
  }
  // 18. Minimum electric range: every electric result meets it, hard frost is the stricter default, other powertrains stay,
  //     and a car made before 2020 gets no range estimate unless the battery size is in its name
  if (typeof evKm === 'function') {
    const el = $('minRange'), md = $('rangeMode'), G = {...g(), budget: 40000}, keep = [el.value, md.value];
    el.value = '300'; md.value = '';
    const cold = findCheapest(G, 'E'), mixed = findCheapest(G, '');
    md.value = 's'; const summer = findCheapest(G, 'E');
    el.value = ''; const free = findCheapest(G, 'E');
    [el.value, md.value] = keep;
    if (!cold.length || cold.some(o => !(evKm(o.c)?.cold >= 300))) problems.push(`${lang}: range limit in hard frost lets short ranges through`);
    if (!summer.length || summer.some(o => !(evKm(o.c)?.now >= 300))) problems.push(`${lang}: range limit in summer lets short ranges through`);
    if (!(cold.length < summer.length && summer.length <= free.length)) problems.push(`${lang}: range limit counts ${cold.length} / ${summer.length} / ${free.length}`);
    if (!mixed.some(o => o.r[2] !== 'E')) problems.push(`${lang}: the range limit removed other powertrains`);
    const leaf = n => CATALOG.find(r => r[0] === 'Nissan' && r[1] === n && r[2] === 'E');
    const old = carFromRow(leaf('LEAF'), CUR_YEAR - 2012), named = carFromRow(leaf('LEAF 40KWH'), CUR_YEAR - 2018);
    if (evKm(old) || !evRangeText(old).includes('2012')) problems.push(`${lang}: a 2012 Leaf shows a newer car's range`);
    if (!evKm(named)) problems.push(`${lang}: a 2018 Leaf 40 kWh has no range`);
  }
  // 19. Driven until scrapped: every car gets its own estimated remaining life (or the typed one), the search uses and shows
  //     it, the card field survives a shared link, and the charts still step through the years
  if (typeof carYears === 'function') {
    const G = {...g(), toEnd: true, perCar: true}, P = {...G, perCar: false}, row = CATALOG.find(r => r[0] === 'Toyota' && r[1] === 'Corolla' && r[2] === 'H') || CATALOG[0];
    const a = carFromRow(row, 2), b = carFromRow(row, 8), la = lifeLeft(a).left, lb = lifeLeft(b).left;
    if (!(la > lb) || calc(a, G).n !== la || calc(b, G).n !== lb) problems.push(`${lang}: own ownership periods ${calc(a, G).n} / ${calc(b, G).n}, lives ${la} / ${lb}`);
    if (Math.abs(calc(a, G).total - calc(a, {...P, years: la}).total) > 0.01) problems.push(`${lang}: own period gives another cost than the same shared period`);
    a.endYears = '7'; if (calc(a, G).n !== 7 || calc(a, {...P, years: 4}).n !== 4) problems.push(`${lang}: a typed remaining life is not used`);
    const s = carFromShare(carToShare(a, 0), 0, EX_VERSION); if (String(s.endYears) !== '7') problems.push(`${lang}: shared remaining life ${s.endYears}`);
    const top = findCheapest(G, '')[0]; if (!top || top.t.n !== lifeLeft(top.c).left) problems.push(`${lang}: the search does not use the car's own life`);
    const chk = $('toEndChk'), was = chk.checked; chk.checked = true; chk.dispatchEvent(new Event('change', {bubbles: true}));
    if (!$('endy0') || !$('years').disabled || $('sums').textContent.includes('NaN') || /NaN|undefined/.test($('yrChart').innerHTML + $('costs').innerHTML + $('toEndInfo').innerHTML)) problems.push(`${lang}: the driven-until-scrapped view is broken`);
    fits('driven until scrapped');
    chk.checked = was; chk.dispatchEvent(new Event('change', {bubbles: true}));
    if (!was && ($('endy0') || $('years').disabled)) problems.push(`${lang}: turning driven-until-scrapped off leaves its fields`);
  }
  // 20. Charts stay together at the top of the results, in this order, before the result cards; the feedback row comes right after the cards (owner 18.12.2026)
  {
    const ids = ['beChart', 'costChart', 'emChart', 'yrChart', 'sums', 'fb', 'costs'], order = [...document.querySelectorAll(ids.map(x => '#' + x).join(','))].map(e => e.id);
    if (order.join() !== ids.join()) problems.push(`${lang}: results are in the order ${order.join(', ')}`);
  }
  // 21. Private leasing on the card: without a payment the car is calculated as bought; with one there is no depreciation,
  //     the fields survive a shared link, and turning it off brings the bought car back
  if (typeof leaseOf === 'function') {
    const keep = cars, fire = (el, type) => el.dispatchEvent(new Event(type, {bubbles: true}));
    cars = [carFromRow(CATALOG.find(r => r[0] === 'Toyota' && r[1] === 'Corolla' && r[2] === 'H'), 4), keep[0]]; renderCars(); update();
    const before = JSON.stringify(calc(cars[0], g())), tick = () => document.querySelector('[data-lease="0"]');
    tick().checked = true; fire(tick(), 'change');
    if (!$('leaseMo0') || $('price0') || $('leaseN0').hidden || calc(cars[0], g()).lease !== 0) problems.push(`${lang}: leasing without a payment is not calculated as bought`);
    $('leaseMo0').value = '450'; fire($('leaseMo0'), 'input');
    const r = calc(cars[0], g()), over = Math.max(0, g().km - 10000) * 0.3;
    if (Math.abs(r.lease - 5400 - over) > 0.01 || r.dep !== 0 || r.loan > 0 || r.serv !== 0 || r.tyres !== 0) problems.push(`${lang}: lease ${r.lease}, depreciation ${r.dep}, loan ${r.loan}`);
    if ($('lgLease').hidden || /NaN|undefined/.test($('sums').innerHTML + $('costs').innerHTML + $('costChart').innerHTML + $('yrChart').innerHTML)) problems.push(`${lang}: the leasing view is broken`);
    fits('with a leased car');
    const s = carFromShare(carToShare(cars[0], 0), 0, EX_VERSION);
    if (Math.abs(calc(s, g()).total - r.total) > 0.01) problems.push(`${lang}: shared leased car costs ${calc(s, g()).total} instead of ${r.total}`);
    tick().checked = false; fire(tick(), 'change');
    if (JSON.stringify(calc(cars[0], g())) !== before) problems.push(`${lang}: turning leasing off does not restore the bought car`);
    cars = keep; renderCars(); update();
  }
  // 22. Leasing options: every offer fills a working payment and terms, keeps its name in a shared link, and has its source link
  if (typeof LEASING !== 'undefined') {
    const keep = cars, fire = el => el.dispatchEvent(new Event('change', {bubbles: true}));
    cars = [Object.assign(carFromRow(CATALOG.find(r => r[2] === 'H' && MV0[CATALOG.indexOf(r)]), 0), {lease: '1'})]; renderCars(); update();
    for (const op of LEASING.options) for (const id of [op.id, ...op.offers.map(f => op.id + '.' + f.id)]) {
      $('leaseOpt0').value = id; fire($('leaseOpt0'));
      const c = cars[0], r = calc(c, g()), of = op.offers.find(f => op.id + '.' + f.id === id);
      if (c.leaseOpt !== id || (of && (!(r.total > 0) || r.le.mo !== of.mo)) || /NaN|undefined/.test($('sums').innerHTML + $('cars').innerHTML)) problems.push(`${lang}: leasing option ${id} does not work`);
      if (of && carFromShare(carToShare(c, 0), 0, EX_VERSION).leaseOpt !== id) problems.push(`${lang}: leasing option ${id} is lost in a shared link`);
      if (!$('cars').querySelector(`a.src[href="${op.url}"]`)) problems.push(`${lang}: leasing option ${id} has no source link`);
    }
    fits('with a leasing option');
    cars = keep; renderCars(); update();
  }
  // 23. Sole trader: choosing it without business kilometres changes nothing; with them the tax benefit is subtracted everywhere,
  //     the setting survives a shared link, and going back to private restores the results
  if (document.querySelector('[data-owner]')) {
    const btn = v => document.querySelector(`[data-owner="${v}"]`), big = () => [...document.querySelectorAll('#sums .big')].map(e => e.textContent).join();
    const before = big(), w0 = $('workKm').value;
    btn('t').click();
    if (big() !== before || $('taxBox').hidden || !$('bizNote').textContent) problems.push(`${lang}: sole trader without business kilometres`);
    const ev = new Event('input', {bubbles: true}); $('workKm').value = String(Math.round(g().km * 0.7)); $('workKm').dispatchEvent(ev);
    const r = calc(cars[0], g());
    if (!r.bizAsset || !(r.taxSave > 0) || Math.abs(r.gross - r.taxSave - r.total) > 0.001 || big() === before) problems.push(`${lang}: sole trader tax benefit ${r.taxSave}`);
    if (/NaN|undefined/.test($('sums').innerHTML + $('costs').innerHTML + $('yrChart').innerHTML + $('beChart').innerHTML)) problems.push(`${lang}: the sole trader view is broken`);
    const own = shareState().g.owner; if (own !== 't') problems.push(`${lang}: sole trader is lost in a shared link`);
    fits('as a sole trader');
    $('workKm').value = w0; $('workKm').dispatchEvent(new Event('input', {bubbles: true})); btn('').click();
    if (big() !== before || !$('taxBox').hidden) problems.push(`${lang}: going back to private does not restore the results`);
  }
  // 24. Limited company: the result is the cheaper of the company car and the own car, the car benefit follows the decision for 2027,
  //     a typed price when new is used and shared, and going back to private restores the results
  if (document.querySelector('[data-owner="y"]')) {
    const btn = v => document.querySelector(`[data-owner="${v}"]`), big = () => [...document.querySelectorAll('#sums .big')].map(e => e.textContent).join();
    const before = big(); btn('y').click();
    const r = calc(cars[0], g());
    if (Math.abs(r.total - Math.min(r.oyCo, r.oyOwn)) > 0.001 || $('payBox').hidden || !$('listP0')) problems.push(`${lang}: limited company result ${r.total}, ways ${r.oyCo} / ${r.oyOwn}`);
    // 2025 car, EUR 43 400 new, 15 000 private km: 600 EUR + 0.22 EUR/km a month base -> 7 200 + 3 300; electric: 7 200 + 1 800 - 2 040
    const t = pt => carBenefit({pt, age: CUR_YEAR - 2025, listP: '43400'}, 15000, 0);
    if (Math.abs(t('B') - 10500) > 0.01 || Math.abs(t('E') - 6960) > 0.01) problems.push(`${lang}: car benefit ${t('B')} / ${t('E')}`);
    $('listP0').value = '50000'; $('listP0').dispatchEvent(new Event('input', {bubbles: true}));
    if (listPrice(cars[0]) !== 50000 || listPrice(carFromShare(carToShare(cars[0], 0), 0, EX_VERSION)) !== 50000) problems.push(`${lang}: typed price when new is not used or shared`);
    if (/NaN|undefined/.test($('sums').innerHTML + $('costs').innerHTML + $('cars').innerHTML + $('yrChart').innerHTML)) problems.push(`${lang}: the limited company view is broken`);
    fits('as a limited company');
    cars[0].listP = ''; btn('').click();
    if (big() !== before || $('listP0') || !$('payBox').hidden) problems.push(`${lang}: going back from limited company does not restore the results`);
  }
  // 25. Company car for an employee: the benefit is taxed, own cars get the mileage allowance for the same business driving, the
  //     choice survives a shared link and turning it off restores the results
  if (typeof benOf === 'function') {
    const keep = cars, w0 = $('workKm').value, fire = (el, t) => el.dispatchEvent(new Event(t, {bubbles: true})), tick = () => document.querySelector('[data-ben="0"]');
    const row = CATALOG.find(r => r[0] === 'Toyota' && r[1] === 'Corolla' && r[2] === 'H');
    cars = [carFromRow(row, 1), carFromRow(row, 3)]; $('workKm').value = '3000'; renderCars(); fire($('workKm'), 'input');
    const before = JSON.stringify(cars.map(c => Math.round(calc(c, g()).total * 100)));
    tick().checked = true; fire(tick(), 'change');
    const G = g(), r = calc(cars[0], G), o = calc(cars[1], G);
    if (!r.be || r.dep !== 0 || r.energy !== 0 || Math.abs(r.benC - r.benV * G.tr) > 0.01 || $('price0') || !$('listP0')) problems.push(`${lang}: company car cost ${r.benC} of benefit ${r.benV}`);
    if (Math.abs(o.gross - o.total - 3000 * 0.58) > 0.01) problems.push(`${lang}: own car compared with a company car lacks the mileage allowance`);
    $('benK0').value = 'u'; fire($('benK0'), 'change');
    const u = calc(cars[0], g()); if (!(u.benV < r.benV && u.energy > 0)) problems.push(`${lang}: limited car benefit ${u.benV}, energy ${u.energy}`);
    if (carFromShare(carToShare(cars[0], 0), 0, EX_VERSION).ben !== 'u') problems.push(`${lang}: company car is lost in a shared link`);
    if (/NaN|undefined/.test($('sums').innerHTML + $('costs').innerHTML + $('cars').innerHTML + $('yrChart').innerHTML + $('costChart').innerHTML)) problems.push(`${lang}: the company car view is broken`);
    fits('with a company car');
    tick().checked = false; fire(tick(), 'change');
    if (JSON.stringify(cars.map(c => Math.round(calc(c, g()).total * 100))) !== before || /^Työsuhdeauto/.test(cars[0].name)) problems.push(`${lang}: turning the company car off does not restore the results`);
    cars = keep; $('workKm').value = w0; renderCars(); fire($('workKm'), 'input');
  }
  // 26. Past and future: the actual costs of the current car match a calculation by hand, the result cards do not change, the purchase
  //     details stay out of shared links, and bad input gives a message instead of figures
  if ($('hist')) {
    const keep = cars, big = () => [...document.querySelectorAll('#sums .big')].map(e => e.textContent).join(), type = (id, v) => { $(id).value = v; $(id).dispatchEvent(new Event('input', {bubbles: true})); };
    const row = CATALOG.find(r => r[0] === 'Toyota' && r[1] === 'Corolla' && r[2] === 'H'), a = carFromRow(row, 6), b = carFromRow(row, 1);
    Object.assign(a, {price: 12000, odo: 90000, own: {price: true, age: true, odo: true}, exAuto: false}); cars = [a, b]; $('hist').open = true; renderCars(); update(); histUpdate(g());
    const pick = document.querySelector('[data-hcar="0"]'); if (!pick) problems.push(`${lang}: no button to choose the car whose history is wanted`); else pick.click();
    if (!cars[0].mine || $('hFields').hidden) problems.push(`${lang}: choosing the car does not open the purchase details`);
    const before = big(), link = carToShare(cars[0], 0);
    const c = cars[0]; c.hist = {y: '2020', m: '1', price: '24000', odo: '0', serv: '3000', loan: '1200'};
    const G = g(), H = histCalc(c, G, 2026), P = PHIST, k = y => P.cpi_last / P.cpi[y - P.from], ys = [2020, 2021, 2022, 2023, 2024, 2025], mean = f => ys.reduce((s, y) => s + f(y), 0) / 6;
    const r = calc(c, {...G, years: 6, perCar: false, toEnd: false}, 15000);
    const hand = (24000 * k(2020) - 12000) / 6 + r.litres * mean(y => P.petrol[y - P.from] * k(y)) + (3000 + 1200) / 6 * mean(k) + r.ins + r.tax + r.tyres + r.tyre;
    if (H.err || Math.abs(H.km - 15000) > 0.01 || Math.abs(H.total - hand) > 0.5) problems.push(`${lang}: past cost ${H.total} (${H.err}), by hand ${hand}`);
    const nom = 12000 + 6 * r.litres * mean(y => P.petrol[y - P.from]) + 4200 + 6 * (r.ins + r.tax + r.tyres + r.tyre) * mean(y => 1 / k(y));
    if (Math.abs(H.nominal - nom) > 1) problems.push(`${lang}: past cost in the euros of the time ${H.nominal}, by hand ${nom}`);
    c.hist = {}; document.activeElement.blur(); histUpdate(g());
    if (!$('hOut').textContent.includes(T('hi_need').slice(0, 12))) problems.push(`${lang}: no hint for missing purchase details`);
    type('hYear', String(CUR_YEAR - 4)); type('hMonth', '1'); type('hPrice', '20000');
    if (($('hOut').innerHTML.match(/class="dot"/g) || []).length !== 2 || !$('hChart').querySelector('svg')) problems.push(`${lang}: typed purchase details give no comparison`);
    if (/NaN|undefined|Infinity/.test($('hOut').innerHTML + $('hChart').innerHTML)) problems.push(`${lang}: the past and future section is broken`);
    fits('with the past and future section');
    type('hOdo', '95000'); if ($('hChart').innerHTML) problems.push(`${lang}: an impossible odometer reading is accepted`);
    if (newCar({...c}).hist.price !== '20000') problems.push(`${lang}: purchase details are not restored from a save`);
    if (big() !== before || carToShare(c, 0) !== link) problems.push(`${lang}: purchase details change the results or the shared link`);
    $('hist').open = false; cars = keep; renderCars(); update();
  }
  // 27. Car-free, version 2: ticket prices by region, season ticket or single tickets whichever is cheaper, train, e-bike and emissions;
  //     the suggestion shows only for low mileage or city driving, its figure matches the example, and the results do not change
  if (typeof ncHint === 'function') {
    const keep = NC, off = localStorage.getItem('carfootprint.nchint'), km0 = $('km').value, city0 = $('city').value, set = (id, v) => { $(id).value = v; $(id).dispatchEvent(new Event('input', {bubbles: true})); };
    const big = () => [...document.querySelectorAll('#sums .big')].map(e => e.textContent).join();
    localStorage.removeItem('carfootprint.nchint'); NC = ncDefault(); $('nocar').open = true; renderNc(); set('city', '39'); set('km', '15000');
    if (!$('ncHint').hidden) problems.push(`${lang}: car-free suggestion shows at 15 000 km`);
    set('km', '5000'); const before = big();
    if ($('ncHint').hidden) problems.push(`${lang}: no car-free suggestion at 5 000 km`);
    set('ncCity', 'Tampereen seutu');
    if (+NC.pt !== 65 || +NC.single !== 2.5) problems.push(`${lang}: region prices ${NC.pt} / ${NC.single}`);
    const G = g(), cost = rows => ncCost(G, G.km, {...NC, rows}), R = (n, km, m) => ({name: '', n, km, m});
    const few = cost([R(100, 5, 'pt')]).total, many = cost([R(500, 10, 'pt')]).total, tr = cost([R(50, 100, 'train')]), bike = cost([R('', 5, 'ebike')]);
    if (Math.abs(few - 250) > 0.01 || Math.abs(many - 780) > 0.01) problems.push(`${lang}: public transport costs ${few} / ${many}, not 250 / 780`);
    if (Math.abs(tr.total - 600) > 0.01 || Math.abs(tr.em - 205) > 0.01 || Math.abs(bike.total - 730) > 0.01 || Math.abs(bike.em - 85) > 0.01) problems.push(`${lang}: train ${tr.total} / ${tr.em}, e-bike ${bike.total} / ${bike.em}`);
    fits('with the car-free suggestion');
    document.querySelector('[data-nchint="show"]').click();
    const sum = NC.rows.reduce((s, r) => s + (r.n === '' ? 0 : r.n * r.km), 0);
    if (NC.rows.length !== 3 || sum > 5000 || !$('ncHint').hidden) problems.push(`${lang}: the example was not filled in (${NC.rows.length} rows, ${sum} km)`);
    if (big() !== before) problems.push(`${lang}: the car-free section changes the results`);
    if (/NaN|undefined|Infinity/.test($('ncOut').innerHTML + $('ncChart').innerHTML + $('ncRows').innerHTML)) problems.push(`${lang}: the car-free section is broken`);
    fits('with the car-free example');
    NC = ncDefault(); renderNc(); set('km', '15000'); set('city', '80');
    if ($('ncHint').hidden) problems.push(`${lang}: no car-free suggestion for city driving`); else document.querySelector('[data-nchint="off"]').click();
    update(); if (!$('ncHint').hidden) problems.push(`${lang}: a dismissed suggestion comes back`);
    if (off === null) localStorage.removeItem('carfootprint.nchint'); else localStorage.setItem('carfootprint.nchint', off);
    NC = keep; $('nocar').open = false; renderNc(); set('city', city0); set('km', km0);
  }
  // 28. Public charging (electric cars only), total mass from the register, tyre changes: settings work, survive a shared link and an
  //     older save gets the model's mass only if the old default was untouched
  if ($('pubShare')) {
    const keep = cars, set = (id, v) => { $(id).value = v; $(id).dispatchEvent(new Event('input', {bubbles: true})); };
    const E = CATALOG.find(r => r[0] === 'Tesla' && r[1] === 'MODEL 3' && r[2] === 'E'), P = CATALOG.find(r => r[0] === 'Mitsubishi' && r[1] === 'Outlander' && r[2] === 'P'), B = CATALOG.find(r => r[2] === 'B');
    cars = [carFromRow(E, 3), carFromRow(P, 4), carFromRow(B, 4)]; renderCars(); update();
    const en = () => cars.map(c => calc(c, g()).energy), ty = () => cars.map(c => calc(c, g()).tyres), a = en(), t = ty(), big = () => [...document.querySelectorAll('#sums .big')].map(e => e.textContent).join();
    if (cars[0].mass !== massDef(E) || cars[0].mass === PT_DEF.E.mass || !(massDef(E) > 1800 && massDef(E) < 2600)) problems.push(`${lang}: Model 3 total mass ${cars[0].mass}`);
    set('pubShare', '100'); const b = en(), r = calc(cars[0], g());
    if (Math.abs(b[0] - r.kwhPub * 0.32) > 0.01 || r.kwhHome !== 0 || !(b[0] > a[0]) || b[1] !== a[1] || b[2] !== a[2]) problems.push(`${lang}: public charging gives ${b}, was ${a}`);
    $('swap').selectedIndex = 1; $('swap').dispatchEvent(new Event('input', {bubbles: true}));
    if (ty().some((x, i) => Math.abs(x - t[i] - 84) > 0.01)) problems.push(`${lang}: tyre changes are not added`);
    const s = shareState(), full = big(); set('pubShare', '22'); $('swap').selectedIndex = 0; update();
    applyShared(JSON.parse(JSON.stringify(s))); renderCars(); update();
    if ($('pubShare').value !== '100' || $('swap').value !== 'w' || big() !== full) problems.push(`${lang}: charging or tyre-change settings are lost in a shared link`);
    const old = m => newCar({...migrateCars([{pt: 'E', mass: m, picked: [...E], age: 3, kwh: 15, batt: 60}], 15)[0]}).mass;
    if (old(2200) !== massDef(E) || old(2350) !== 2350) problems.push(`${lang}: masses of an older save ${old(2200)} / ${old(2350)}`);
    if (/NaN|undefined/.test($('sums').innerHTML + $('costs').innerHTML + $('cars').innerHTML)) problems.push(`${lang}: the view with public charging is broken`);
    set('pubShare', '22'); $('swap').selectedIndex = 0; cars = keep; renderCars(); update();
  }
  // 13. No tracking: the page loads nothing from other hosts (fonts come from fonts/ in the repository)
  const foreign = performance.getEntriesByType('resource').map(e => e.name).filter(u => new URL(u).host !== location.host);
  if (foreign.length) problems.push(`${lang}: page loaded files from other hosts: ${[...new Set(foreign)].join(', ')}`);
  await document.fonts.ready;
  for (const f of ['16px Barlow', '600 16px "Barlow Condensed"', '16px "IBM Plex Mono"'])
    if (!document.fonts.check(f)) problems.push(`${lang}: font ${f} did not load from fonts/`);
  // 29. Simplified start (12/2026): rarely needed settings sit in closed folds, the headings count changed settings,
  //     an active lease opens its fold, open folds survive a redraw, and the range heading agrees with the full text
  if (typeof carOpen !== 'undefined' && $('driveMore')) {
    const keep = cars, city0 = $('city').value, set = (id, v) => { $(id).value = v; $(id).dispatchEvent(new Event('input', {bubbles: true})); };
    const hidden = e => { for (let d = e && e.closest('details'); d; d = d.parentElement.closest('details')) if (!d.open && !d.querySelector('summary').contains(e)) return true; return false; };
    carOpen.clear(); $('driveMore').open = $('more').open = false;
    cars = [carFromRow(CATALOG.find(r => r[0] === 'Tesla' && r[2] === 'E')), carFromRow(CATALOG.find(r => r[2] === 'P' && evFig(r, 2025).km))]; renderCars(); update(); await wait(50);
    for (const [k, e] of Object.entries({city: $('city'), 'age limit': $('maxAge'), 'new only': document.querySelector('#s-drive [data-newonly]'), lease: document.querySelector('[data-lease="0"]'), battery: $('soh0'), petrol: $('pBens')}))
      if (!e || !hidden(e)) problems.push(`${lang}: ${k} is not folded away by default`);
    for (const [k, e] of Object.entries({mileage: $('km'), 'maximum price': $('budget'), model: $('pick0'), price: $('price0'), age: $('age0'), odometer: $('odo0')}))
      if (!e || hidden(e)) problems.push(`${lang}: ${k} is missing from the default view`);
    const cnt = k => document.querySelector(`[data-cnt="${k}"]`).textContent, c1 = cnt('driveMore');
    set('city', '70'); if (cnt('driveMore') === c1 || !/\d/.test(cnt('driveMore'))) problems.push(`${lang}: the fold does not tell that the city share was changed`); set('city', city0);
    const text = h => { const d = document.createElement('div'); d.innerHTML = h; return d.textContent; };
    cars.forEach((c, i) => { const s = $('evs' + i).textContent, full = text(evRangeText(c)), km = s.match(/\d[\d\s\u00a0,]*(?=[ \u00a0]km)/g) || [];
      if (km.length !== 2 || km.some(x => !full.includes(x.trim()))) problems.push(`${lang}: range heading "${s}" does not match "${full.slice(0, 90)}"`); });
    document.querySelector('[data-lease="0"]').click(); await wait(50);
    if (!$('ca0').open || $('price0')) problems.push(`${lang}: choosing a lease does not open its terms`);
    document.querySelector('[data-lease="0"]').click(); $('cm1').open = true; await wait(50); renderCars(); update(); await wait(50);
    if (!$('cm1').open || !$('price0')) problems.push(`${lang}: an open fold closes when the cards are redrawn`);
    cars = keep; carOpen.clear(); renderCars(); update();
  }
  // 30. From the first user test (12/2026): results say each car's powertrain (the name alone may not: Opel Corsa is petrol or electric), the line
  //     charts have a key, a car in the phone summary bar leads to its own result card, and a touch that turns into scrolling leaves settings alone
  if ($('beKey')) {
    const keep = cars, corsa = p => carFromRow(CATALOG.find(r => r[0] === 'Opel' && r[1] === 'Corsa' && r[2] === p));
    cars = [corsa('B'), corsa('E')]; renderCars(); update(); await wait(50);
    const lab = cars.map(ptLabel);
    if (lab[0] === lab[1]) problems.push(`${lang}: petrol and electric Corsa have the same label ${lab[0]}`);
    for (const [k, sel] of Object.entries({'result cards': '#sums .ptn', 'summary bar': '#dock .dp', 'cost table': '#costs thead .ptn', 'car cards': '#cars .head .ptn'})) {
      const got = [...document.querySelectorAll(sel)].map(e => e.textContent);
      if (JSON.stringify(got) !== JSON.stringify(lab)) problems.push(`${lang}: ${k} show powertrains ${JSON.stringify(got)}`); }
    for (const id of ['beKey', 'yrKey', 'costChart', 'emChart']) if (!lab.every(l => $(id).textContent.includes(l))) problems.push(`${lang}: ${id} does not name the powertrains`);
    document.querySelector('[data-dock="1"]').click();
    if (document.activeElement !== $('sums').children[1]) problems.push(`${lang}: the summary bar does not open the second car's result`);
    document.activeElement.blur();
    const s = $('kmSlider'), km0 = $('km').value, bud0 = $('budget').value, touch = (el, t) => el.dispatchEvent(new PointerEvent(t, {bubbles: true, pointerType: 'touch'}));
    fire($('km'), '23400'); touch(s, 'pointerdown'); fire(s, '61000'); if ($('km').value !== '61000') problems.push(`${lang}: the mileage slider does not follow a touch`);
    touch(s, 'pointercancel'); if ($('km').value !== '23400' || g().km !== 23400) problems.push(`${lang}: scrolling over the slider left the mileage at ${$('km').value}`);
    touch(s, 'pointerdown'); fire(s, '61000'); touch(s, 'pointerup'); touch(document.body, 'pointercancel');
    if ($('km').value !== '61000') problems.push(`${lang}: a finished slider move was undone`);
    const hi = document.querySelectorAll('#s-drive [data-rngbox="price"] input[type=range]')[1];
    touch(hi, 'pointerdown'); fire(hi, '50000'); touch(hi, 'pointercancel');
    if ($('budget').value !== bud0) problems.push(`${lang}: scrolling over the price slider left the maximum price at ${$('budget').value}`);
    if (matchMedia('(pointer:coarse)').matches && getComputedStyle(s).pointerEvents !== 'none') problems.push(`${lang}: the whole slider track reacts to touch`);
    fire($('km'), km0); cars = keep; carOpen.clear(); renderCars(); update(); scrollTo(0, 0);
  }
  // 31. Your own car from the first step (user test 12/2026): the pick becomes the first car as the current car, replaces an untouched example of
  //     the same kind but never a car the user chose, and the plain-language result lists every car from cheapest to dearest with the same totals
  if ($('pickown')) {
    const keep = cars, pick = r => { $('pickown').value = labelOf(r); $('pickown').dispatchEvent(new Event('input', {bubbles: true})); };
    const row = (b, m, p) => CATALOG.find(r => r[0] === b && r[2] === p && r[1].toUpperCase().includes(m)), yaris = row('Toyota', 'YARIS', 'B'), tesla = row('Tesla', 'MODEL 3', 'E');
    cars = examples(); renderCars(); update(); const names = cars.map(c => c.name);
    if ($('exLead').hidden) problems.push(`${lang}: no reminder that the cars are examples`);
    pick(yaris); await wait(30);
    if (!cars[0].mine || cars[0].picked !== yaris || cars.length !== 3 || names.length !== 3 || cars[1].ex?.slot !== 'E' || cars[2].ex?.slot !== 'H' || !cars.slice(1).every(c => c.exAuto && c.ex.sim)) problems.push(`${lang}: own car gives ${JSON.stringify(cars.map(c => [c.name, c.mine]))}`);
    if (!$('ownHint').textContent.includes(cars[0].name) || !$('ownGo')) problems.push(`${lang}: choosing the own car is not confirmed`);
    pick(tesla); await wait(30);
    if (cars.length !== 3 || cars.filter(c => c.mine).length !== 1 || cars[0].picked !== tesla) problems.push(`${lang}: changing the own car gives ${JSON.stringify(cars.map(c => [c.name, c.mine]))}`);
    const G = g(), tot = cars.map(c => calc(c, G).total).sort((a, b) => a - b).map(v => fmt(v)), shown = [...document.querySelectorAll('#plain .pv > b')].map(e => e.textContent);
    if (JSON.stringify(tot) !== JSON.stringify(shown)) problems.push(`${lang}: plain result shows ${JSON.stringify(shown)} instead of ${JSON.stringify(tot)}`);
    const b = document.querySelector('#plain [data-dock]'); b.click();
    if (document.activeElement !== $('sums').children[+b.dataset.dock]) problems.push(`${lang}: the plain result does not open the car's card`); document.activeElement.blur();
    cars = ['B', 'D', 'H', 'E'].map(p => carFromRow(CATALOG.find(r => r[2] === p && r[4] > 1000))); renderCars(); update(); const four = cars.map(c => c.name).join();
    pick(yaris); await wait(30);
    if (cars.map(c => c.name).join() !== four || $('ownHint').textContent !== T('o1_full')) problems.push(`${lang}: the own car pushed out a car the user had chosen`);
    ownFull = false; cars = keep; carOpen.clear(); renderCars(); update(); scrollTo(0, 0);
  }
  // 32. Search with a model year ("octavia 2014") finds the model and sets the age; a typed price is no longer called an estimate (second test, 12/2026)
  if (typeof takeYear === 'function') {
    const keep = cars, type = (id, v) => { $(id).value = v; $(id).dispatchEvent(new Event('input', {bubbles: true})); return [...$('sg' + id.slice(4)).querySelectorAll('button')]; };
    cars = examples(); renderCars(); update();
    const hit = type('pick0', 'skoda octavia 2014'); if (!hit.length) problems.push(`${lang}: no matches for "skoda octavia 2014"`);
    else { hit[0].click(); await wait(30);
      if (cars[0].age !== CUR_YEAR - 2014 || !/octavia/i.test(cars[0].name)) problems.push(`${lang}: "octavia 2014" gives ${cars[0].name}, age ${cars[0].age}`);
      if (!$('ageu0').textContent.includes('2014')) problems.push(`${lang}: the model year is not shown next to the age`); }
    if (!type('pick0', 'peugeot 2008').some(b => /2008/.test(b.textContent)) || pickYear) problems.push(`${lang}: Peugeot 2008 is read as a model year`);
    const own = type('pickown', 'yaris 2016'); if (own.length) own[0].click(); await wait(30);
    if (!cars[0].mine || cars[0].age !== CUR_YEAR - 2016) problems.push(`${lang}: own car "yaris 2016" gives age ${cars[0].age}`);
    const est = T('price_est').slice(3, 20), unit = () => $('price0').closest('.field').querySelector('.unit').textContent;
    if (!unit().includes(est)) problems.push(`${lang}: the price estimate is not marked`);
    fire($('price0'), '7500'); if (unit().includes(est) || cars[0].price !== 7500) problems.push(`${lang}: a typed price is still called an estimate`);
    cars = keep; carOpen.clear(); renderCars(); update();
  }
  // 33. The notes are headings to open with nothing lost, every reasoning link opens its own topic, and on a phone an untouched example car is one
  //     compact card that still can be swapped and opened (owner 19.12.2026)
  if ($('notesList')) {
    const items = [...document.querySelectorAll('#notesList > li')], src = document.createElement('ul'), flat = s => s.replace(/[\s:.?]+/g, '').toLowerCase(); src.innerHTML = T('notes');
    if ([...src.children].length !== items.length) problems.push(`${lang}: ${items.length} note topics instead of ${src.children.length}`);
    items.forEach((li, i) => { if (!li.id) return; // the one-line closing remark stays visible
      const d = li.querySelector('details.nd'), full = flat(src.children[i].textContent);
      if (!d || !d.querySelector('summary').textContent.trim()) return problems.push(`${lang}: note ${li.id} has no heading`);
      const b = flat(d.querySelector('summary').textContent), body = flat(d.querySelector('.ndb').textContent);
      if (full !== body && full !== b + body) problems.push(`${lang}: note ${li.id} lost text`); });
    document.querySelectorAll('#notesList details.nd').forEach(d => d.open = false); await wait(30);
    const links = [...document.querySelectorAll('a.why[href^="#m-"]')], bad = [...new Set(links.map(a => a.getAttribute('href').slice(1)))].filter(id => !document.querySelector(`#${id} details.nd`));
    if (bad.length) problems.push(`${lang}: reasoning links without a topic: ${bad.join(', ')}`);
    links[0].click(); const li = document.getElementById(links[0].getAttribute('href').slice(1));
    if (!li.querySelector('details.nd').open || !li.querySelector('.whyback')) problems.push(`${lang}: a reasoning link does not open ${li.id}`);
    li.querySelector('.whyback')?.click(); $('notesAll').click(); await wait(30);
    if (document.querySelectorAll('#notesList details.nd:not([open])').length) problems.push(`${lang}: not every topic opens`); fits('with all notes open');
    $('notesAll').click(); await wait(30);
    if (document.querySelectorAll('#notesList details.nd[open]').length) problems.push(`${lang}: not every topic closes`);
    const keep = cars, phone = matchMedia('(max-width:900px)').matches; cars = examples(); carOpen.clear(); renderCars(); update(); await wait(30);
    if (!!$('cx0') !== phone) problems.push(`${lang}: example card is ${phone ? 'not ' : ''}compact`);
    if (phone) {
      if ($('cx0').open || !$('cx0').contains($('price0')) || $('cx0').contains($('pick0'))) problems.push(`${lang}: the compact example hides the search or shows the details`);
      $('cx0').open = true; await wait(30); renderCars(); update(); await wait(30); if (!$('cx0').open) problems.push(`${lang}: an opened example closes by itself`);
      document.querySelector('[data-mine="0"]').click(); await wait(30); if ($('cx0')) problems.push(`${lang}: your own car stays compact`); }
    cars = keep; carOpen.clear(); renderCars(); update(); scrollTo(0, 0);
  }
  // 34. The guide is one closed row; the section bar opens it, its links work, "what does the sum mean" opens the right topic, and every button or
  //     field it names (i.ui) exists on the page under that name
  if ($('s-guide')) {
    const guide = $('s-guide'), keep = cars; cars = examples(); carOpen.clear(); renderCars(); update(); await wait(30);
    if (guide.open) problems.push(`${lang}: the guide is open by default`);
    document.querySelector('#secnav [data-go="s-guide"]').click(); if (!guide.open) problems.push(`${lang}: the section bar does not open the guide`);
    if (guide.querySelectorAll('.gsteps li').length !== 5) problems.push(`${lang}: the guide has ${guide.querySelectorAll('.gsteps li').length} steps`);
    guide.querySelectorAll('a.why').forEach(a => { if (!document.getElementById(a.getAttribute('href').slice(1))) problems.push(`${lang}: guide link ${a.getAttribute('href')} leads nowhere`); });
    const rest = document.body.cloneNode(true); rest.querySelector('#s-guide').remove(); rest.querySelectorAll('script, style, noscript').forEach(x => x.remove());
    guide.querySelectorAll('i.ui').forEach(x => { if (!rest.textContent.includes(x.textContent) && x.textContent !== T('my').det) problems.push(`${lang}: the guide mentions "${x.textContent}", which is not on the page`); });
    const words = guide.textContent.trim().split(/\s+/).length; if (words > (lang === 'fi' ? 400 : 550)) problems.push(`${lang}: the guide has grown to ${words} words`);
    guide.querySelectorAll('details').forEach(d => d.open = true); fits('with the guide open'); guide.querySelectorAll('details').forEach(d => d.open = false);
    guide.open = false; document.querySelector('#plain a.why').click();
    if (!guide.open || !document.querySelector('#g-sum details').open) problems.push(`${lang}: "what does the sum mean" does not open its topic`);
    document.querySelector('#g-sum .whyback')?.click(); guide.querySelectorAll('details').forEach(d => d.open = false); guide.open = false;
    cars = keep; carOpen.clear(); renderCars(); update(); scrollTo(0, 0);
  }
  // 35. The summary bar on a desktop (owner 19.12.2026): differences match the shown figures also with a current car, the share button copies the
  //     same kind of link as the one in the results, figures follow a change at once, and on a phone neither extra is shown
  if ($('dockShare')) {
    const wide = document.documentElement.clientWidth > 900, keep = cars, n = s => +s.replace(/\u2212/g, '-').replace(/[^\d-]/g, ''), vis = e => getComputedStyle(e).display !== 'none' && getComputedStyle(e.parentElement).display !== 'none';
    const vals = () => [...document.querySelectorAll('#dock .dv')].map(e => n(e.firstChild.textContent)), difs = () => [...document.querySelectorAll('#dock .dd')];
    cars = examples(); renderCars(); update(); await wait(30);
    if (vis($('dockShare')) !== wide || vis(difs()[0]) !== wide) problems.push(`${lang}: share button or difference in the summary bar is ${wide ? 'missing' : 'shown on a phone'}`);
    let v = vals(); difs().forEach((e, i) => { const d = v[i] - Math.min(...v); if (d ? n(e.textContent) !== d : e.textContent) problems.push(`${lang}: summary bar says ${e.textContent} for a difference of ${d}`); });
    cars[1].mine = true; cars[1].exAuto = false; renderCars(); update(); v = vals();
    difs().forEach((e, i) => { if (i === 1 ? e.textContent !== T('dock_mine') : v[i] !== v[1] && n(e.textContent) !== v[i] - v[1]) problems.push(`${lang}: compared with the current car the bar says ${e.textContent}`); });
    const km0 = $('km').value, was = vals().join(); fire($('km'), '31000'); if (vals().join() === was) problems.push(`${lang}: the summary bar does not follow the mileage`); fire($('km'), km0);
    if (wide) {
      for (const b of document.querySelectorAll('[data-uv]')) { b.click(); await wait(10); dockOk('unit ' + b.dataset.uv); } document.querySelector('[data-uv=""]').click();
      $('dockShare').click(); for (let k = 0; k < 20 && !$('dockMsg').textContent; k++) await wait(50);
      if (!$('dockMsg').textContent) problems.push(`${lang}: sharing from the summary bar gives no confirmation`); $('dockMsg').textContent = ''; }
    cars = keep; carOpen.clear(); renderCars(); update(); scrollTo(0, 0);
  }
  // 36. Arrows of the number fields (owner 19.12.2026: battery health jumped from the estimate 89 to 30): every field moves at most one step from the
  //     figure it shows, also when that figure is only an estimate in an empty field; a click that does not step leaves the field empty; limits hold
  //     (in Finnish only: the arrows do not depend on the language and this is the slowest check)
  if (lang === 'fi') {
    const keep = cars, ncKeep = NC, opened = [], toEnd0 = $('toEnd').value, lead = `${lang}: arrows of the field `;
    const step = (el, up) => { const was = el.value, ev = new KeyboardEvent('keydown', {key:up ? 'ArrowUp' : 'ArrowDown', bubbles:true}); // synthetic keys have no default action
      el.dispatchEvent(ev); if (up) el.stepUp(); else el.stepDown(); if (el.value !== was) el.dispatchEvent(new Event('input', {bubbles:true})); };
    const put = (el, v) => { el.value = v; el.dispatchEvent(new Event('input', {bubbles:true})); };
    const HEAVY = ['finder', 'nocar', 'hist'], was = HEAVY.map(k => $(k).open); // these recalculate a lot on every change: open one at a time, for its own fields only
    const all = async heavy => { HEAVY.forEach(k => { $(k).open = k === heavy; });
      document.querySelectorAll('details').forEach(d => { if (!d.open && !d.closest('#s-notes, #s-guide') && !HEAVY.includes(d.id)) { d.open = true; opened.push(d); } }); await wait(60); renderNc(); update();
      return [...(heavy ? $(heavy) : document).querySelectorAll('input[type=number]')].filter(e => e.offsetParent && !e.disabled && (heavy || !e.closest('#finder, #nocar, #hist'))).map(e => e.id); };
    const run = async (ids, what) => { for (const id of ids) for (const up of [false, true]) {
      const el = $(id), old = el.value, s = +el.step || 1, lim = LIM[limKey(el)] || [0, Infinity], from = old !== '' ? +old : el.dataset.auto ? +el.dataset.auto : 0;
      const shown = parseFloat(el.placeholder); if (old === '' && shown > 0 && +el.dataset.auto !== shown) problems.push(`${lead}${id} do not start from the estimate ${shown} (${what})`);
      step(el, up); const v = $(id).value, d = v === '' ? 0 : up ? v - from : from - v;
      if ($(id) !== el) problems.push(`${lead}${id} redraw the field (${what})`);
      if (d < -1e-9 || d > s + 1e-9 || (v !== '' && (+v < lim[0] || +v > lim[1]))) problems.push(`${lead}${id} go from ${from} to ${v} (${what})`);
      await wait(1); put($(id), old); } };
    cars = examples(); const e = cars.findIndex(c => c.pt === 'E'), o = e ? 0 : 1; cars.forEach(c => c.exAuto = false); cars[o].mine = true; renderCars(); update();
    NC = ncDefault(); let ids = []; for (const k of [null, ...HEAVY]) { const x = await all(k); ids = ids.concat(x); await run(x, k || 'normal'); } await all();
    for (const k of ['soh' + e, 'tax0', 'dep0', 'debtYears' + o, 'hYear', 'ncC0', 'maxAge', 'maxAge2']) if (!ids.includes(k)) problems.push(`${lang}: arrow test does not see the field ${k}`);
    const soh = $('soh' + e), est0 = sohAuto(cars[e]); step(soh, false); if (+soh.value !== est0 - 1 || +cars[e].soh !== est0 - 1) problems.push(`${lang}: battery health goes from ${est0} to ${soh.value}`); put(soh, '');
    for (const x of ['left', 'right']) { soh.dispatchEvent(new MouseEvent('mousedown', {bubbles:true, button:0, clientX:soh.getBoundingClientRect()[x]})); await wait(10); document.dispatchEvent(new MouseEvent('mouseup', {bubbles:true}));
      if (soh.value !== '' || cars[e].soh !== '') problems.push(`${lang}: a click on an empty battery health field writes ${soh.value}`); }
    soh.focus(); soh.dispatchEvent(new WheelEvent('wheel', {bubbles:true, deltaY:100})); if (document.activeElement === soh) problems.push(`${lang}: the mouse wheel over a selected number field still changes its value`);
    $('toEnd').value = '1'; cars[1].ben = 'f'; cars[2].lease = '1'; Object.assign(cars[2], {leaseTerm:48, leaseKm:15000}); renderCars(); update(); await wait(20);
    const seen = new Set(ids); ids = (await all()).filter(k => !seen.has(k)); for (const k of ['benT1', 'listP1', 'leaseTerm2', 'endy0']) if (!ids.includes(k)) problems.push(`${lang}: arrow test does not see the field ${k}`);
    await run(ids, 'other ownership');
    await wait(350); opened.forEach(d => { d.open = false; }); HEAVY.forEach((k, i) => { $(k).open = was[i]; }); $('toEnd').value = toEnd0; NC = ncKeep; cars = keep; await wait(30); carOpen.clear(); renderNc(); renderCars(); update(); save(); scrollTo(0, 0);
  }
  // 37. Models that ended before WLTP are in the search (user feedback 20.12.2026: no Toyota Avensis): NEDC figures for every model year, NEDC tax
  //     table, a plausible price also without one of their own, and the rows come last so that older share links keep their row numbers
  {
    const keep = cars, find = q => { const e = $('pickown'); e.value = q; e.dispatchEvent(new Event('input', {bubbles:true})); const r = [...$('sgown').querySelectorAll('button')].map(b => b.textContent); closeSugg(e); e.value = ''; return r; };
    for (const q of ['avensis', 'volvo v70', 'nissan note', 'honda cr-v diesel', 'skoda yeti', 'toyota verso', 'golf plus', 'mazda 6', 'honda insight', 'nissan almera', 'almera 2003', 'nissan primera', 'vw bora'.slice(3), 'xsara picasso'])
      if (!find(q).length) problems.push(`${lang}: no matches for "${q}"`);
    if (find('mercedes nan').length) problems.push(`${lang}: the search offers cars without a model name`);
    const late = CATALOG.findIndex(r => 'BDH'.includes(r[2]) && r[3] == null), rest = CATALOG.slice(late).filter(r => findRow(r.slice(0, 3)) === r);
    if (late < 500 || rest.some(r => r[3] != null || !'BDH'.includes(r[2]) || !r[11].length || !(r[6] > 0))) problems.push(`${lang}: the NEDC-only models are not a complete block at the end of the catalogue`);
    const r = findRow(['Toyota', 'Avensis', 'B']);
    for (const a of [CUR_YEAR - 2012, CUR_YEAR - 2018]) { const c = carFromRow(r, a), n = r[11].find(x => x[0] === CUR_YEAR - a);
      if (c.fuel !== n[1] || !isNedc(c) || !c.std || !(c.real > 1.3)) problems.push(`${lang}: Avensis ${CUR_YEAR - a} gets ${c.fuel} l and factor ${c.real}`);
      c.tax = ''; const g1 = Math.round(c.fuel*CO2_L.B), tx = vehicleTax(c); if (Math.abs((tx.base ?? tx) - VTAX.t1[g1]*3.65) > 0.5) problems.push(`${lang}: Avensis ${CUR_YEAR - a} is not taxed by the NEDC table`); }
    const k = CATALOG.findIndex((x, i) => !MV0[i] && x[2] === 'B' && x[3] == null), old = carFromRow(CATALOG[k], 10);
    if (!old.priceAuto || !(old.price > 3000 && old.price < 15000)) problems.push(`${lang}: ${old.name}, 10 years, is priced at ${old.price}`);
    cars = [old]; renderCars(); if (!$('price0').closest('.field').textContent.includes(T('price_rough').slice(3, 15))) problems.push(`${lang}: a rough price is not marked as one`);
    // model years count from the first use anywhere, so used imports do not stretch them, and no model has a missing or wild mileage (1.44)
    for (const [k, y] of [[['Toyota', 'Auris', 'H'], 2019], [['Volkswagen', 'GOLF', 'E'], 2020], [['Volkswagen', 'GOLF', 'B'], 2020]]) if (lastYear(findRow(k)) !== y) problems.push(`${lang}: ${k.join(' ')} ends in ${lastYear(findRow(k))}, not ${y}`);
    const wild = CATALOG.filter(x => !(x[6] >= 2500 && x[6] <= 40000)); if (wild.length) problems.push(`${lang}: odd mileage for ${wild.slice(0, 5).map(x => x.slice(0, 3).join(' ') + ' ' + x[6]).join(', ')}`);
    if (!stillSold(findRow(['Toyota', 'Corolla', 'H'])) || stillSold(findRow(['Toyota', 'Auris', 'H']))) problems.push(`${lang}: models still on sale are not recognised`);
    cars = keep; carOpen.clear(); renderCars(); update();
  }
  // 38. Diesel hybrids burn diesel (owner 20.12.2026; until 1.45 they were calculated as petrol hybrids): price, emissions, CO2, tax, servicing,
  //     names and finder; the car made by the search, the finder, a shared link and an old save is the same; petrol hybrids are untouched
  {
    const keep = cars, G = g(), say = m => problems.push(`${lang}: diesel hybrid: ${m}`), dsl = CATALOG.filter(dslRow), near = (a, b) => Math.abs(a - b) < 0.01;
    if (dsl.filter(r => r[2] === 'H').length < 8 || dsl.filter(r => r[2] === 'P').length < 7 || dsl.some(r => !'HP'.includes(r[2]))) say(`${dsl.length} rows in the catalogue`);
    for (const r of dsl) { const c = carFromRow(r), R = calc(c, G), t = vehicleTax(c), name = r[0] + ' ' + r[1], d2 = calc(c, {...G, pB:0, eB:0});
      if (!near(R.energy, d2.energy) || !near(R.drive, d2.drive)) say(`${name} uses petrol`);
      if (!near(calc(c, {...G, pD:G.pD + 1}).energy - R.energy, R.litres)) say(`${name}: the diesel price does not reach the energy cost`);
      if (!near(t.prop, (r[2] === 'H' ? 5.5 : 3.6)*Math.ceil(c.mass/100)*3.65) || !(c.mass > 1900)) say(`${name}: propulsion tax ${t.prop}, mass ${c.mass}`);
      if (r[2] === 'H' && t.g !== Math.round(c.fuel*26.4)) say(`${name}: CO2 ${t.g}`);
      if (c.serv !== PT_DEF.D.serv || !(c.fuel*c.real*(r[2] === 'P' ? 0.75 : 1) > 4 && c.fuel*c.real*(r[2] === 'P' ? 0.75 : 1) < 7.6)) say(`${name}: servicing ${c.serv}, ${c.fuel} x ${c.real} l`);
      if (ptLabel(c) !== T('ptd')[r[2]] || !labelOf(r).endsWith(T('ptd')[r[2]])) say(`${name} is called ${ptLabel(c)}`); }
    const x5 = findRow(['BMW', '520D XDRIVE', 'H']), keys = ['fuel','real','serv','mass','kwh','batt','tax'], was = r => LINK_ROWS[1] ? LINK_ROWS[1].indexOf(CATALOG.indexOf(r)) : CATALOG.indexOf(r), pickOf = (c, ks) => JSON.stringify(ks.map(k => c[k]));
    const ref = carFromRow(x5, 4), same = (c, what) => { if (pickOf(c, keys) !== pickOf(ref, keys) || !burnsD(c)) say(`${what} gives ${pickOf(c, keys)}, not ${pickOf(ref, keys)}`); };
    same(carFromShare(carToShare(ref, 0), 0, EX_VERSION), 'a shared link'); same(carFromShare('p' + was(x5).toString(36) + oldChk(x5.slice(0, 3).join('|')) + '_A4', 0, 16), 'a link from version 1.44');
    const old = {...ref, picked:[...x5.slice(0, 12)], fuel:6.1, real:1.23, serv:400, mass:1700}, up = o => { const c = newCar({...migrateCars([o], 16)[0], brand:undefined}); c.picked = findRow(o.picked); return c; };
    same(up(old), 'an old save'); const own = up({...old, fuel:5, autoFuel:false, serv:300}); if (own.fuel !== 5 || own.serv !== 300) say(`typed figures of an old save change to ${own.fuel} and ${own.serv}`);
    cars = []; cars.push(newCar({name:'x'})); renderCars(); const inp = $('pick0'); inp.value = labelOf(x5); inp.dispatchEvent(new Event('input', {bubbles:true})); await wait(20);
    if (!burnsD(cars[0]) || cars[0].serv !== 550 || !$('mass0') || $('pt0').selectedOptions[0].textContent !== T('ptd').H || !$('sums').textContent.includes(T('ptd').H)) say('the card of a picked car is not right');
    $('pt0').dispatchEvent(new Event('input', {bubbles:true})); $('pt0').value = 'H'; $('pt0').dispatchEvent(new Event('input', {bubbles:true})); await wait(20); if (burnsD(cars[0])) say('a hybrid chosen by hand still burns diesel');
    const corolla = carFromRow(findRow(['Toyota', 'Corolla', 'H']), 4); if (burnsD(corolla) || vehicleTax(corolla).prop || corolla.serv !== 400 || ptLabel(corolla) !== T('ptl').H) say('the Corolla changed too');
    cars = keep; carOpen.clear(); renderCars(); update();
  }
  // 39. A hybrid sold with both fuels has a row for each (owner 21.12.2026: the petrol V60 Cross Country was missing). The rarer ones are a block
  //     of their own near the end of the catalogue; the search, a shared link and a save must each lead to the right fuel, and old links and saves to the main row
  {
    const keep = cars, G = g(), say = m => problems.push(`${lang}: same-named hybrid: ${m}`), was = r => LINK_ROWS[1] ? LINK_ROWS[1].indexOf(CATALOG.indexOf(r)) : CATALOG.indexOf(r), rare = CATALOG.filter(r => findRow(r.slice(0, 3)) !== r), n0 = CATALOG.indexOf(rare[0]);
    if (rare.length < 8 || rare.some((r, i) => CATALOG[n0 + i] !== r) || byLabel.size !== CATALOG.length) say(`${rare.length} rows, ${byLabel.size} names for ${CATALOG.length} rows`);
    for (const r of rare) { const m = CATALOG.find(x => x[0] === r[0] && x[1] === r[1] && x[2] === r[2]), name = labelOf(r), c = carFromRow(r, 4), R = calc(c, G), d = dslRow(r);
      if (m === r || dslRow(m) === d || !(r[4] >= 30) || r[4] > m[4]) say(`${name} is not the rarer fuel`);
      if (rowId(m) === rowId(r) || findRow(r.slice(0, 3)) !== m) say(`${name}: the main row is not told apart`);
      if (c.picked !== r || burnsD(c) !== d || !(calc(c, {...G, pB:G.pB + 1}).energy > R.energy) === !d || !!vehicleTax(c).prop !== d) say(`${name} is calculated with the wrong fuel`);
      if (!(c.price > 5000) || !(c.fuel*c.real > 4.5 && c.fuel*c.real < 9.5)) say(`${name}: ${c.price} EUR, ${c.fuel} x ${c.real} l`);
      const shared = carFromShare(carToShare(c, 0), 0, EX_VERSION), v146 = carFromShare('p' + was(r).toString(36) + oldChk(r.slice(0, 3).join('|') + '|2'), 0, 17), saved = findRow(JSON.parse(JSON.stringify(c)).picked);
      if (shared.picked !== r || Math.abs(calc(shared, G).total - R.total) > 0.01) say(`${name}: a shared link opens ${labelOf(shared.picked)}`);
      if (saved !== r) say(`${name}: a save opens ${labelOf(saved)}`); if (!v146 || v146.picked !== r) say(`${name}: a link from version 1.46 opens another car`); }
    const v60 = labelOf(CATALOG.find(r => r[1] === 'V60 CROSS COUNTRY' && r[12] === 0)); cars = [newCar({name:'x'})]; renderCars(); let inp = $('pick0');
    inp.value = 'v60 cross'; inp.dispatchEvent(new Event('input', {bubbles:true})); const hits = [...$('sg0').querySelectorAll('button')].map(b => b.textContent);
    if (!hits.includes(v60) || !hits.some(t => t.endsWith(T('ptd').H))) say(`the search offers ${hits.join(', ')}`);
    choose(inp, v60); await wait(20); if (burnsD(cars[0]) || cars[0].picked[12] !== 0 || $('mass0') || $('sums').textContent.includes(T('ptd').H)) say('the card of the petrol V60 Cross Country is not right');
    cars = keep; carOpen.clear(); renderCars(); update();
  }
  // 40. Shared links open the right car whatever the order of the catalogue (1.47): new links hold an id made from the name, and links that hold a
  //     row number are read with the row lists of their time (data/link_rows.json; until 1.46 a fifth of the links from before 17.12.2026 opened
  //     another car). A hybrid without a price estimate of its own takes the value of the same model as a plug-in, or with petrol, not the median
  {
    const say = m => problems.push(`${lang}: ${m}`), key = (n, name) => 'p' + n.toString(36) + oldChk(name), opened = c => c && c.picked ? rowName(c.picked) : 'nothing';
    if (new Set(CATALOG.map(rowId)).size !== CATALOG.length || CATALOG.some(r => rowId(r).length !== 5)) say('two models share a link id');
    const text = new Map(CATALOG.map(r => [rowName(r), r.slice(0, 3).join('|')])), lists = (await (await fetch('data/link_rows.json')).json()).lists; let bad = [], n = 0;
    lists.forEach((L, k) => L.rows.forEach((name, i) => (k ? [12, 13, 17] : [9, 12]).forEach(v => { if (k && v === 12 && (i >= 598 || name === 'VOLKSWAGEN|TIGUAN|D')) return; n++; // made on 17.12. the Tiguan's key equals the old EX30's
      const c = rowFromOldKey(key(i, text.get(name) || name).slice(1), v); if (!c || rowName(c) !== name) bad.push(`${name} (y${v}) opens ${c && rowName(c)}`); })));
    if (n < 3000 || bad.length) say(`${bad.length} of ${n} older links open another car: ${bad.slice(0, 5).join('; ')}`);
    CATALOG.forEach(r => { if (rowName(carFromShare('q' + rowId(r), 0, EX_VERSION).picked) !== rowName(r)) say(`a link opens ${rowName(r)} wrong`); });
    const back = LINK_ROWS.length, tok = carToShare(carFromRow(CATALOG[300], 5), 0); if (back !== 2 || !tok.startsWith('q' + rowId(CATALOG[300]))) say(`a new link starts with ${tok}`);
    if (rowFromOldKey('zz00', 17) || rowFromOldKey(key(5, 'Nobody|X|B').slice(1), 9)) say('a broken link opens some car');

    const keep = cars, row = (b, m, p) => findRow([b, m, p]), at = r => MV0[CATALOG.indexOf(r)];
    for (const [b, m, p, src] of [['Suzuki', 'Swift', 'B', 'price_rough_b'], ['Kia', 'CEED', 'P', 'price_rough_p'], ['Volkswagen', 'Tiguan', 'P', 'price_rough_p'], ['Fiat', '500', 'B', 'price_rough_b'], ['Hyundai', 'Ioniq', 'P', 'price_rough_p'], ['Toyota', 'Corolla', 'H', 'price_est']]) {
      const h = row(b, m, 'H'), s = row(b, m, p), c = carFromRow(h, 4); if (src !== 'price_est' && at(h)) continue; // has got an estimate of its own since
      if (c.price !== Math.floor(at(s)*depFactor(4)/100)*100 || priceSrc(h) !== T(src)) say(`${b} ${m} hybrid costs ${c.price}, ${priceSrc(h)}`); }
    // hybrids with a list price (data/list_prices.json); petrol cars without an estimate take the typical value of their make (1.48)
    const juke = row('Nissan', 'JUKE', 'H'), alm = row('Nissan', 'Almera', 'B'), nis = CATALOG.filter(r => r[0] === 'Nissan' && r[2] === 'B' && at(r)).map(at);
    if (LIST_ROWS.size < 5 || [...LIST_ROWS].some(i => !MV0[i] || priceSrc(CATALOG[i]) !== T('price_list')) || at(juke) < 27000 || at(juke) > 36000) say(`the Juke hybrid costs ${at(juke)} new, ${priceSrc(juke)}`);
    if (!at(alm) && (!nis.includes(valueNew(alm)) || priceSrc(alm) !== T('price_rough_m'))) say(`the Almera costs ${valueNew(alm)} new, ${priceSrc(alm)}`);
    const none = CATALOG.filter(r => r[2] === 'H' && !at(r) && !sisterPt(r)); if (none.some(r => priceSrc(r) !== T('price_rough') || valueNew(r) !== roughV0(r))) say('the rough price of the other hybrids changed');
    const sw = row('Suzuki', 'Swift', 'H'), old = {...carFromRow(sw, 4), price: 27000}, up = o => migrateCars([o], 17)[0].price;
    if (!at(sw) && (up(old) !== estPrice(sw, 4) || up({...old, priceAuto: false}) !== 27000 || migrateCars([old], EX_VERSION)[0].price !== 27000)) say(`an old save of the Swift costs ${up(old)}`);
    if (!at(sw)) { cars = [carFromRow(sw, 4)]; renderCars(); if (!$('price0').closest('.field').textContent.includes(T('price_rough_b').slice(3, 40))) say('the card does not tell where the rough price comes from'); }
    cars = keep; carOpen.clear(); renderCars(); update();
  }
  // 41. The current car's costs come first (user feedback 21.12.2026): hidden without a current car, before the price range, the breakdown in a closed fold; the rows add
  //     up to the total and tell their basis, own figures replace the estimates (and can be cleared), survive a link, and do not move the focus
  {
    const say = m => problems.push(`${lang}: current car's costs: ${m}`), keep = cars, pb = $('pBens').value, box = $('myCost'), G = () => g(), n = t => +t.replace(/[^0-9−-]/g, '').replace('−', '-');
    cars = examples(); renderCars(); update(); if (!box.hidden || !$('swapBox').hidden) say('shown without a current car');
    setOwnCar(findRow(['Nissan', 'Almera', 'B'])); const c = cars.find(x => x.mine), R = () => calc(c, G()), near = (a, b, d = 0.6) => Math.abs(a - b) < d;
    if (box.hidden || !(box.compareDocumentPosition($('budget')) & 4) || $('swapBox').hidden) say('not shown between the mileage and the price range');
    if ($('myDet').open || !$('myTot').getClientRects().length || $('myDet').contains($('myTot')) || $('myDet').querySelector('summary').textContent !== T('my').det) say('the sum must show and the breakdown be closed at first');
    $('myDet').open = true;
    const rows = () => [...box.querySelectorAll('.myrow')], sum = () => rows().reduce((s, d) => s + n(d.querySelector('.mv').textContent), 0), shown = () => n($('myTot').querySelector('b').textContent);
    const adds = what => { if (!near(sum(), R().total, 6) || !near(shown(), R().total, 1)) say(`${what}: the rows make ${sum()}, the total is ${shown()} and ${R().total}`); if (/NaN|undefined|null/.test(box.textContent + $('swapBox').textContent)) say(`${what}: ${box.textContent.match(/.{20}(NaN|undefined|null).{10}/)}`); };
    adds('Almera'); const fuelRow = box.querySelector('[data-row=fuel]').textContent; if (!fuelRow.includes(fmt(G().pB, 2)) || !fuelRow.includes(fmt(R().litres))) say('the fuel row does not tell the litres and the price');
    if (box.scrollWidth > box.clientWidth + 1) say('wider than its box');
    const type = (id, v) => { const d = $(id).closest('details'); d.open = true; $(id).focus(); $(id).value = v; $(id).dispatchEvent(new Event('input', {bubbles:true})); if (document.activeElement !== $(id)) say(`${id} loses the focus`); };
    const base = R(), tax = base.tax; type('myServ', '600'); if (!near(R().serv, 600)) say(`servicing 600 gives ${R().serv}`); type('myTyre', '120'); if (R().tyres !== 120) say(`tyres 120 give ${R().tyres}`);
    box.querySelector('[data-mykind=none]').click(); if (R().ins !== INS_DEF.B[0]) say(`liability only costs ${R().ins}`); type('myIns', '310'); if (!near(R().ins, 310)) say(`insurance 310 gives ${R().ins}`);
    type('myCons', '7'); if (!near(R().litres, 7*G().km/100) || R().tax !== tax) say(`consumption 7 gives ${R().litres} l and tax ${R().tax}`); type('myPrice', '2'); if (G().pB !== 2 || !near(R().energy, R().litres*2)) say(`fuel at 2 EUR/l costs ${R().energy}`);
    adds('own figures'); const s = carFromShare(carToShare(c, cars.indexOf(c)), 0, EX_VERSION), saved = newCar({...JSON.parse(JSON.stringify(c)), brand:undefined}); saved.picked = findRow(c.picked);
    for (const [x, what] of [[s, 'a shared link'], [saved, 'a save']]) if (!near(calc(x, G()).total, R().total, 1)) say(`${what} gives ${calc(x, G()).total}, not ${R().total}`);
    for (const id of ['myServ', 'myTyre', 'myIns', 'myCons']) type(id, ''); type('myPrice', pb); if (!near(R().total, base.total, 0.1)) say(`cleared figures give ${R().total}, not ${base.total}`);
    document.activeElement.blur(); const o = cars.filter(x => x !== c).map(x => calc(x, G()).total), best = Math.min(...o); if (!$('swapSave').textContent.includes(fmt(best)) || !$('swapSave').textContent.includes(fmt(Math.abs(Math.round(best) - Math.round(R().total))))) say(`the saving is told as ${$('swapSave').textContent}`);
    for (const k of [['Volkswagen', 'GOLF', 'E'], ['Volvo', 'V60 CROSS COUNTRY', 'H'], ['Mercedes-Benz', 'E 300 DE', 'P'], ['Skoda', 'Octavia', 'D']]) { cars = [Object.assign(carFromRow(findRow(k), 5), {mine:true}), keep[0]]; renderCars(); update(); const r = calc(cars[0], G());
      if (!near(sum(), r.total, 6)) say(`${k.join(' ')}: the rows make ${sum()}, not ${r.total}`); if (/NaN|undefined|null/.test(box.textContent)) say(`${k.join(' ')}: ${box.textContent.match(/.{20}(NaN|undefined|null).{10}/)}`); }
    Object.assign(cars[0], {lease:'1', leaseMo:'399'}); renderCars(); update(); if (!near(sum(), calc(cars[0], G()).total, 6)) say(`a leased car: the rows make ${sum()}, not ${calc(cars[0], G()).total}`);
    cars = keep; $('pBens').value = pb; carOpen.clear(); renderCars(); update();
  }
  // 42. Owners of old, cheap cars (user feedback 21.12.2026): cover by the car's value, thrifty servicing for a cheap current car, examples that fit
  //     the budget, no loan at all when none is wanted, and the length of the cars; older links and saves keep their figures or typed values
  {
    const say = m => problems.push(`${lang}: old cheap car: ${m}`), keep = cars, vals = ['budget', 'own', 'bigger'].map(id => [id, $(id).value]), kind = $('insKind').selectedIndex, near = (a, b, d = 0.6) => Math.abs(a - b) < d;
    const at = (price, more = {}) => Object.assign(newCar({pt:'B', price, age:10, odo:200000}), more), ins = c => calc(c, g()).ins;
    $('insKind').selectedIndex = [...$('insKind').options].findIndex(o => o.defaultSelected); if (insKind() !== 'auto') say(`the default cover is ${insKind()}`);
    for (const [price, sum] of [[2900, 200], [3000, 390], [10000, 390], [10500, 720]]) if (ins(at(price)) !== sum) say(`insurance for a car worth ${price} is ${ins(at(price))}, not ${sum}`);
    if (ins(at(2000, {kasko: 150})) !== 350 || ins(at(20000, {kasko: 0})) !== 200) say('a typed premium does not hold'); $('insKind').value = 'part'; if (ins(at(2000)) !== 390) say('the choice for all cars does not hold'); $('insKind').value = 'auto';
    const lv = (price, more) => calc(at(price, {mine:true, ...more}), g()).servLv; if (lv(2000) !== 0.42 || !near(lv(6500), 0.71, 0.01) || lv(12000) !== 1 || calc(at(2000), g()).servLv !== 1 || lv(2000, {serv:300}) !== 1 || lv(2000, {servK:'w'}) !== 1) say(`servicing levels ${[lv(2000), lv(6500), lv(12000)]}`);
    const old = {...JSON.parse(JSON.stringify(at(15000))), kasko:520}, own = {...old, kasko:0}; if (migrateCars([old], 19)[0].kasko !== '' || migrateCars([own], 19)[0].kasko !== 0 || migrateCars([own], 19, 'none')[0].kasko !== '') say('an old save does not move to the new default');
    const cheap = carFromRow(findRow(['Toyota', 'Corolla', 'B']), 24); cheap.mine = true; const tok = carToShare(cheap, 0); if (carFromShare(tok, 0, 19).servK !== 'w' || carFromShare(tok, 0, EX_VERSION).servK !== '') say('servicing of the current car in shared links');
    const set = (b, o) => { $('own').value = o; $('budget').value = b; $('budget').dispatchEvent(new Event('input', {bubbles:true})); };
    cars = examples(); renderCars(); update(); const n0 = cars.length; payPick = null;
    for (const b of [5000, 2500, 12000]) { set(b, Math.min(b, 6000)); const over = cars.filter(c => c.exAuto && c.price > b); if (over.length || !cars.length) say(`with ${b} EUR the examples are ${cars.map(c => c.name + ' ' + c.price).join(', ')}`); if (b === 5000 && !cars.some(c => c.pt === 'H')) say('no hybrid example with 5 000 EUR'); }
    if (cars.length !== n0) say(`${cars.length} examples after the budget came back, not ${n0}`);
    document.querySelector('[data-pay=cash]').click(); cars = [carFromRow(findRow(['Nissan', 'LEAF', 'E']), 13), at(30000)]; renderCars(); update(); if (cars.some(c => calc(c, g()).loan)) say('a loan although none is wanted'); document.querySelector('[data-pay=part]').click(); if (!cars.some(c => calc(c, g()).loan)) say('no loan with part payment');
    const cor = a => sizeOf(carFromRow(findRow(['Toyota', 'Corolla', 'B']), CUR_YEAR - a))[1]; if (!(cor(2005) < cor(2015) - 10)) say(`Corolla lengths ${cor(2005)} and ${cor(2015)}`);
    const golf = findRow(['Volkswagen', 'GOLF', 'B']), astra = findRow(['Opel', 'ASTRA-G-CARAVAN', 'B']); if (CAR_SIZE.filter(Boolean).length < 850 || CAR_SIZE.some(s => s && !(s[0] > 240 && s[0] <= s[1] && s[1] <= s[2] && s[2] < 650)) || sizeTxt(sizeOf(carFromRow(golf, 5))).indexOf('–') < 0) say('car lengths');
    cars = [Object.assign(carFromRow(astra, 22), {mine:true}), carFromRow(findRow(['Kia', 'Picanto', 'B']), 10)]; renderCars(); update(); if (!$('sz1').textContent.includes(T('sz_short')(sizeOf(cars[0])[1] - sizeOf(cars[1])[1]))) say(`the card says ${$('sz1').textContent}`);
    $('finder').open = true; $('bigger').value = '1'; const L = sizeOf(cars[0])[1], hits = findCheapest(g(), ''); if (!hits.length || hits.some(o => !(sizeOf(o.c)[2] >= L - SIZE_TOL))) say(`the length limit lets ${hits.length} cars through`); renderFinder(); if (!$('biggerChk').checked || $('biggerChk').disabled) say('the length checkbox');
    $('bigger').value = ''; if (findCheapest(g(), '').length <= hits.length) say('the length limit has no effect'); cars = [cars[1]]; renderFinder(); if (!$('biggerChk').disabled) say('the length checkbox works without a current car'); $('finder').open = false;
    vals.forEach(([id, v]) => $(id).value = v); $('insKind').selectedIndex = kind; exGone.clear(); payPick = null; cars = keep; carOpen.clear(); renderCars(); update();
  }
  // 43. Engine choice (user feedback 21-22.12.2026, Almera 1.5 and 1.8): optional, on the card of models where it matters; the official figure of the
  //     engine for the car's model year, tax and emissions follow, a typed consumption stays, links and saves keep it, and nothing changes without it
  {
    const say = m => problems.push(`${lang}: engine: ${m}`), keep = cars, near = (a, b, d = 0.01) => Math.abs(a - b) < d, alm = findRow(['Nissan', 'Almera', 'B']);
    const c = Object.assign(carFromRow(alm, CUR_YEAR - 2002), {mine:true}); cars = [c, keep[0]]; carOpen.clear(); renderCars(); update();
    const total = () => calc(c, g()).total, tax = () => calc(c, g()).tax, base = [c.fuel, c.real, total(), tax()], pick = v => { $('eng0').value = v; $('eng0').dispatchEvent(new Event('input', {bubbles:true})); };
    if (base[0] !== 6.9 || $('engf0').hidden || [...$('eng0').options].map(o => o.value).join() !== ',1.5,1.8') say(`Almera 2002: ${base[0]} l, choices ${[...$('eng0').options].map(o => o.value)}`);
    const go = $('q0').querySelector('[data-engo]'); if (!go) say('no way to the choice from the consumption line'); else { go.click(); if (!$('cm0').open || document.activeElement !== $('eng0')) say('the button does not open the choice'); }
    $('myDet').open = true; if (!$('myCost').querySelector('[data-row=fuel] [data-engo]')) say('no way to the choice from the cost breakdown');
    const card = $('cars').children[0]; pick('1.8'); const big = total();
    if (c.fuel !== 7.9 || !near(c.real, 1 + nedcGap(2002)) || !(big > base[2] + 50) || !(tax() > base[3]) || +$('fuel0').value !== 7.9) say(`1.8 l gives ${c.fuel} x ${c.real}, ${big} against ${base[2]}, tax ${tax()} against ${base[3]}`);
    if (!ptLabel(c).includes(`${fmt(1.8, 1)} l`) || !$('q0').textContent.includes(fmt(1.8, 1)) || $('cars').children[0] !== card) say('the chosen engine does not show, or the card was drawn again');
    const tok = carToShare(c, 0), s = carFromShare(tok, 0, EX_VERSION), sv = newCar({...JSON.parse(JSON.stringify(c)), brand:undefined}); sv.picked = findRow(c.picked);
    if (!/_e1\.8(_|$)/.test(tok) || /_[FRU]/.test(tok)) say(`the link is ${tok}`); for (const [x, w] of [[s, 'a link'], [sv, 'a save']]) if (!near(calc(x, g()).total, big) || x.eng !== '1.8') say(`${w} gives ${calc(x, g()).total}, not ${big}`);
    if (carFromShare(tok.replace('e1.8', 'e9.9'), 0, EX_VERSION).fuel !== 6.9) say('an unknown engine in a link'); if (calc(migrateCars([JSON.parse(JSON.stringify(c))], EX_VERSION)[0], g()).total !== big) say('a save after migration');
    c.age = CUR_YEAR - 2006; refreshStd(c); if (c.fuel !== 7.9 || !near(c.real, 1 + nedcGap(2006))) say(`1.8 l of 2006 is ${c.fuel} x ${c.real}`); c.age = CUR_YEAR - 2002; refreshStd(c);
    c.real = +(7/c.fuel).toFixed(4); c.autoFuel = false; pick('1.5'); if (c.fuel !== 6.9 || !near(c.fuel*c.real, 7) || !near(tax(), base[3])) say(`a typed 7 l becomes ${c.fuel*c.real}`); { const o = carFromShare(carToShare(c, 0), 0, EX_VERSION); if (!near(o.fuel*o.real, 7) || o.eng !== '1.5' || o.autoFuel !== false) say('a typed consumption with an engine in a link'); }
    c.autoFuel = true; refreshStd(c); pick(''); if (c.fuel !== base[0] || c.real !== base[1] || total() !== base[2]) say(`without a choice the total is ${total()}, not ${base[2]}`); if (carToShare(c, 0).includes('_e')) say('an empty choice in the link');
    { const G5 = findRow(['Volkswagen', 'GOLF', 'B']), at = (y, eng) => { const x = {...carFromRow(G5, CUR_YEAR - y), eng}; x.age = CUR_YEAR - y; fromRow(x, G5); return x; }, a = at(2008, '1.4'), b = at(2014, '1.4');
      const end = ENGINES[CATALOG.indexOf(G5)].find(e => e[2] && e[2][0] < 2009), last = end && at(2012, engKey(end)); // myynti loppui ennen auton vuosimallia: viimeisen vuoden luku ja kerroin
      if (!(a.fuel > b.fuel + 1)) say(`Golf 1.4 is ${a.fuel} l in 2008 and ${b.fuel} l in 2014`); if (!last || !near(last.real, 1 + nedcGap(end[2][0])) || last.std.year !== end[2][0]) say(`an engine that ended before the model year: ${JSON.stringify(last && [last.fuel, last.real, last.std])}`);
      const w = at(2022, '1.5'); if (isNedc(w) || w.fuel < 5 || w.real === 1 || !w.rw) say(`Golf 1.5 of 2022 is ${w.fuel} x ${w.real}`); }
    // every model: the choices are sane, each name leads back to its own engine, and each model offers them in some year
    if (ENGINES.length !== CATALOG.length || ENGINES.filter(Boolean).length < 350) say(`${ENGINES.filter(Boolean).length} models with engines`);
    CATALOG.forEach((r, k) => { const list = ENGINES[k]; if (!list) return; const x = {...carFromRow(r, 0)}, [a, b] = String(r[5]).split('–').map(Number); let shown = 0;
      if (new Set(list.map(engKey)).size !== list.length || list.some(e => engOf({...x, eng:engKey(e)}) !== e)) say(`${r[0]} ${r[1]}: two engines with one name`);
      for (let y = a; y <= Math.max(b||a, stillSold(r) ? CUR_YEAR : 0); y++){ x.age = CUR_YEAR - y; const q = engChoices(x); if (!q) continue; shown++; if (q.opts.some(o => !(o.f && o.f[0] > 2 && o.f[0] < 25)) || !(q.all > 2)) say(`${r[0]} ${r[1]} ${y}: ${JSON.stringify(q.opts)}`); }
      if (!shown) say(`${r[0]} ${r[1]} never offers its engines`); });
    { const ex = carFromRow(findRow(['Volkswagen', 'GOLF', 'B']), 8); cars = [c, ex]; ex.exAuto = true; renderCars(); update(); const q = () => $('q1').querySelector('[data-engo]'), a = q(); ex.exAuto = false; renderCars(); update(); if (a || !q()) say('the button belongs to cars the user picked, not to untouched examples'); }
    c.eng = '1.8'; refreshStd(c); renderCars(); $('pick0').value = [...byLabel].find(([, r]) => r === findRow(['Nissan', 'Micra', 'B']))[0]; $('pick0').dispatchEvent(new Event('input', {bubbles:true})); if (cars[0].eng !== '' || cars[0].fuel > 7.5) say('another model keeps the old engine');
    cars = [carFromRow(findRow(['Nissan', 'LEAF', 'E']), 5)]; renderCars(); update(); if ($('eng0') || $('q0').querySelector('[data-engo]')) say('an electric car offers engines'); if (/undefined|NaN/.test($('cars').textContent)) say('undefined on the card');
    cars = keep; carOpen.clear(); renderCars(); update();
  }
  // 44. Plug-in hybrid (user feedback 26.12.2026): the averages of the car's own display can be typed in the cost breakdown and on the card, a slider sets the
  //     electric share, every plug-in starts at 38 %, and links, saves, other ages and the finder keep the figures
  {
    const say = m => problems.push(`${lang}: plug-in: ${m}`), keep = cars, near = (a, b, d = 0.01) => Math.abs(a - b) < d, row = findRow(['Mitsubishi', 'Outlander', 'P']), city = $('city').value;
    const type = (id, v) => { const e = $(id); e.focus(); e.value = v; e.dispatchEvent(new Event('input', {bubbles:true})); }, G = () => g(), per = (c, k) => calc(c, G())[k]/G().km*100, l = c => per(c, 'litres'), k = c => per(c, 'kwh')/(1 + G().loss);
    const other = carFromRow(row, 5), base = l(other); if (other.share !== 38 || !near(base, other.rw.avg*62/70, 0.06)) say(`another car: ${other.share} %, ${base} l, measured ${other.rw.avg}`);
    cars = examples(); carOpen.clear(); renderCars(); update(); setOwnCar(row); const c = cars[0];
    if (c.share !== 38 || !near(l(c), base) || !near(c.fuel, other.fuel)) say(`own car: ${c.share} %, ${l(c)} l, ${k(c)} kWh`);
    if ($('cc0').textContent) say(`the default counts as a change: ${$('cc0').textContent}`); if (!$('evs0').textContent.includes('38')) say('the share does not show in the heading');
    if ($('phl0').value || !near(+$('phl0').placeholder, l(c), 0.051) || !near(+$('phkMy').placeholder, k(c), 0.051) || +$('phs0').value !== 38) say('the estimates are not shown');
    $('myDet').open = true; const box = $('phlMy'); type('phlMy', '3'); if (!near(l(c), 3) || !(c.share > 55) || $('phlMy') !== box) say(`3 l alone: ${l(c)} l, ${c.share} %`);
    type('phkMy', '1'); type('phkMy', '11'); if (!near(l(c), 3) || !near(k(c), 11)) say(`3 l and 11 kWh give ${l(c)} and ${k(c)}`); if (+$('phl0').value !== 3 || +$('phk0').value !== 11 || !near(+$('phs0').value, c.share, 0.6)) say('the card does not follow');
    const cost = calc(c, G()).energy; if (!near(cost, G().km/100*(3*G().pB + 11*(1 + G().loss)*G().pE), 0.5)) say(`energy ${cost} EUR`); if (!$('q0').textContent.includes(T('q_own'))) say('the figure is not called your own');
    { const tok = carToShare(c, 0), s = carFromShare(tok, 0, EX_VERSION), sv = newCar({...JSON.parse(JSON.stringify(c)), brand:undefined}); sv.picked = row; for (const [x, w] of [[s, 'a link'], [sv, 'a save'], [migrateCars([JSON.parse(JSON.stringify(c))], EX_VERSION)[0], 'a migrated save']]) if (!near(calc(x, G()).energy, cost, 0.1)) say(`${w} gives ${calc(x, G()).energy}, not ${cost}: ${tok}`); if (avgOwn(s) !== 'lk' || avgOwn(sv) !== 'lk') say('typed figures look like estimates after opening'); }
    type('age0', '2'); if (!near(l(c), 3) || !near(k(c), 11)) say(`another age changes typed figures to ${l(c)} and ${k(c)}`); type('age0', '5');
    { const sh = c.share; type('phs0', '80'); if (c.share !== 80 || c.avg !== '' || $('phl0').value || !(l(c) < 3) || !(sh < 80)) say(`the slider gives ${c.share} %, ${l(c)} l`); type('phs0', '0'); if (k(c) !== 0) say('0 % still uses electricity'); type('phs0', '100'); if (l(c) !== 0) say('100 % still uses fuel'); }
    type('phk0', '9'); type('phl0', '12'); if (!near(l(c), 12) || !near(k(c), 9)) say(`12 l and 9 kWh give ${l(c)} and ${k(c)}`); type('phk0', ''); if (!near(l(c), 12) || c.share !== 0) say(`12 l alone: ${l(c)} l, ${c.share} %`);
    type('phl0', '0'); type('phk0', '0'); if (!isFinite(calc(c, G()).total)) say('zero breaks the result'); type('phk0', ''); type('phl0', ''); if (c.share !== 38 || c.real !== 1 || c.autoFuel === false || !near(l(c), base)) say(`emptied fields leave ${c.share} %, x ${c.real}`);
    type('phl0', '99'); if ($('phl0').getAttribute('aria-invalid') !== 'true' || !near(l(c), base)) say('99 l is accepted'); type('phl0', '');
    type('phl0', '4'); $('city').value = '100'; update(); if (near(l(c), 4)) say('town driving has no effect on a typed figure'); type('phl0', '4'); if (!near(l(c), 4)) say(`4 l in town gives ${l(c)}`); $('city').value = city; type('phl0', '');
    if (/_S/.test(carToShare(c, 0))) say('the default share in a link'); if (newCar({pt:'P'}).share !== 38) say('a plug-in without a model has another share');
    const old = (share, more = {}) => migrateCars([{pt:'P', picked:[...row], mine:true, share, age:5, ...more}], 20)[0].share; if (old(25) !== 38 || old(30) !== 30 || old(25, {autoFuel:false}) !== 25 || old(25, {mine:false}) !== 38 || old(25, {picked:null}) !== 38 || migrateCars([{pt:'P', picked:[...row], mine:true, share:25}], 21)[0].share !== 25) say('shares of an older save');
    { const s = (t, v) => carFromShare(t, 0, v).share, q = `q${rowId(row)}_A5`; if (s(q + '_C', 20) !== 25 || s(q, 20) !== 25 || s('nP', 20) !== 25 || !near(l(carFromShare('nP', 0, 20)), RW.fleet.PE.ob, 0.06) || s(q + '_S60', 20) !== 60 || s(q, 21) !== 38 || !near(l(carFromShare(q, 0, 20)), other.rw.avg, 0.06) || !near(l(carFromShare(q, 0, 21)), base) || migrateCars([{pt:'P', p:[...row], share:25}], 9)[0].share !== 25) say('an older link does not keep its share'); }
    cars = [Object.assign(carFromRow(findRow(['Nissan', 'LEAF', 'E']), 5), {mine:true})]; renderCars(); update(); $('myDet').open = true; const e = cars[0]; type('myConsE', '16'); const w = calc(e, G()); if (!near(w.kwhPub + w.kwhHome/(1 + G().loss), G().km*0.16, 0.5)) say(`own electric car: ${w.kwhPub} + ${w.kwhHome} kWh`);
    type('myConsE', ''); if (e.real !== PT_DEF.E.real || e.autoFuel === false) say('the electric car does not return to the estimate');
    { const D = findRow(['Mercedes-Benz', 'E 300 DE', 'P']) || CATALOG.find(r => r[2] === 'P' && dslRow(r)); cars = [Object.assign(carFromRow(D, 4), {mine:true})]; renderCars(); update(); if (!$('phlMy').closest('.field').textContent.includes(T('ph_d'))) say('a diesel plug-in asks for petrol'); }
    if (findCheapest(g(), 'P').some(o => o.c.share !== 38)) say('the finder uses another share'); if (/undefined|NaN/.test($('cars').textContent + $('myCost').textContent)) say('undefined on the page');
    cars = keep; $('exMode').value = ''; exGone.clear(); carOpen.clear(); renderCars(); update();
  }
  // 45. Example cars like the current car (user feedback 26.12.2026): same age, price class and length for every common car; older than 15 years by the maximum
  //     price; a price edit in step 1 switches, one in the finder does not; links carry the cars, older links and saves keep or gain them as planned
  {
    const say = m => problems.push(`${lang}: similar examples: ${m}`), keep = cars, bud = $('budget').value, ids = () => cars.map(c => `${c.name}/${c.price}/${c.age}`).join(), len = c => (sizeOf(c)||[])[1], fire2 = (id, v) => { const e = $(id); e.focus(); e.value = v; e.dispatchEvent(new Event('input', {bubbles:true})); };
    const outl = findRow(['Mitsubishi', 'Outlander', 'P']), start = () => { exGone.clear(); $('exMode').value = ''; $('budget').value = bud; cars = examples(); carOpen.clear(); renderCars(); update(); };
    start(); const plain = ids(); if (cars.some(c => c.ex.sim) || !$('exBox').hidden) say('without a current car the examples do not follow the maximum price');
    const find0 = JSON.stringify(findCheapest(g(), '').map(o => [o.r[0], o.r[1], o.c.age, Math.round(o.t.total)]));
    setOwnCar(outl); const card = $('cars').children[0], f = $('age0'); fire2('age0', '5');
    if ($('cars').children[0] !== card || document.activeElement !== f) say('typing the age redraws the current car'); if ($('exBox').hidden || $('exSeg').hidden || !$('exNote').textContent.includes('Outlander')) say('the choice does not show');
    if (cars.length !== 3 || cars.slice(1).some(c => !c.ex.sim || c.age !== 5 || Math.abs(len(c) - len(cars[0])) > 30)) say(`Outlander: ${ids()}`); if (!$('cars').children[1].textContent.includes(String(CUR_YEAR - 5))) say('the example card is not redrawn');
    { const now = ids(), code = await encodeShare(shareState()); applyShared(await decodeShare(code)); renderCars(); update(); if (ids() !== now || !cars.slice(1).every(c => c.exAuto && c.ex.sim) || $('exMode').value) say(`the link ${code} opens ${ids()}`); if (!/~sB\w{5}5~sE\w{5}5$/.test(code)) say(`the link is ${code}`);
      const o = decodeURIComponent(code).replace(/^y\d+/, 'y20').replace(/~s([BE])\w{6}/g, '~e$1'); applyShared(await decodeShare(o)); renderCars(); update(); if ($('exMode').value !== 'b' || cars.slice(1).some(c => c.ex.sim)) say(`an older link opens ${ids()}`); }
    start(); setOwnCar(outl); fire2('age0', '5'); const sim = ids(); fire2('budget2', '20000'); if (ids() !== sim || $('exMode').value) say('the price range of the finder changes the examples'); fire2('budget2', bud);
    fire2('budget', '9000'); if ($('exMode').value !== 'b' || cars.slice(1).some(c => c.ex.sim || c.price > 9000)) say(`the maximum price gives ${ids()}`); fire2('budget', bud); document.querySelector('[data-exm=""]').click(); if (ids() !== sim) say(`back to similar cars: ${ids()}`);
    document.querySelector('[data-exm="b"]').click(); if (cars.slice(1).some(c => c.ex.sim) || !plain.includes(cars[1].name)) say(`by price: ${ids()}`); document.querySelector('[data-exm=""]').click();
    fire2('age0', '25'); if (cars.slice(1).some(c => c.ex.sim) || !$('exSeg').hidden || $('exBox').hidden) say('a very old car'); fire2('age0', '5'); if (ids() !== sim) say('the age back');
    $('newOnly').value = '1'; reapplyAge(false); if (cars.slice(1).some(c => c.age !== 0 || !stillSold(c.picked))) say(`new cars only: ${ids()}`); $('newOnly').value = ''; reapplyAge(false); if (ids() !== sim) say('after new cars only');
    $('cars').querySelector('[data-del="0"]').click(); if (cars.some(c => c.ex.sim)) say('the examples stay after the current car is removed');
    { let n = 0, none = 0; CATALOG.forEach((r, k) => { if ((r[4]||0) < 1000 || !MV0[k] || r[1] === 'NAN') return; const [a, b] = String(r[5]).split('–').map(Number), y = Math.min(REG_YEAR, Math.max(a, Math.round((a + (b||a))/2))), age = CUR_YEAR - y; if (age > SIM_MAX_AGE) return; const o = Object.assign(carFromRow(r, age), {mine:true}); cars = [o];
        for (const sl of SLOTS){ const e = simExample(sl, o); n++; if (!e){ none++; continue; } if (e.picked === r || e.pt !== sl || Math.abs(e.age - age) > 3 || e.age < 0 || !(e.price > 0) || Math.abs(MV0[CATALOG.indexOf(e.picked)]/MV0[k] - 1) > 0.45 || (len(o) && Math.abs(len(e) - len(o)) > 45) || burnsD(e)) say(`${r[0]} ${r[1]} ${y}: ${e.name} ${e.price}`); } });
      if (n < 600 || none/n > 0.35) say(`${none} of ${n} examples not found`); }
    { const own = {pt:'P', picked:[...outl], mine:true, share:25, age:5, price:20000, own:{age:true}}; const c = migrateCars([own], 20)[0]; if (!c.mine || c.share !== 38 || c.fuel !== newCar({pick:outl}).fuel) say('an older save'); }
    start(); if (ids() !== plain || JSON.stringify(findCheapest(g(), '').map(o => [o.r[0], o.r[1], o.c.age, Math.round(o.t.total)])) !== find0) say('the start view or the finder is not the same afterwards');
    $('budget').value = bud; cars = keep; exGone.clear(); carOpen.clear(); renderCars(); update(); if (document.activeElement) document.activeElement.blur(); scrollTo(0, 0);
  }
  // 46. Button rows have as many columns as buttons (an empty third box in Find the cheapest until 1.52)
  document.querySelectorAll('.seg').forEach(s => { const v = getComputedStyle(s).gridTemplateColumns, r = /^repeat\((\d+)/.exec(v), n = r ? +r[1] : v.split(' ').length;
    if (n !== s.children.length) problems.push(`${lang}: a button row has ${s.children.length} buttons in ${n} columns: ${s.textContent.trim().slice(0, 60)}`); });
  // 47. Loan terms right under the payment choice (user feedback 27.12.2026): copies of the fields in Financing, hidden without a loan; a field being typed in
  //     neither disappears nor jumps, a wrong figure is not used, and the value of the current car is mentioned
  {
    const say = m => problems.push(`${lang}: loan terms: ${m}`), keep = cars, ids = ['own', 'loanRate', 'loanYears', 'budget'], was = ids.map(id => $(id).value), box = $('payLoan'), pay = k => document.querySelector(`[data-pay=${k}]`).click();
    const type = (id, v) => { $(id).focus(); fire($(id), v); }, loanOf = () => calc(cars[0], g()).loan, off = async () => { document.activeElement.blur(); await wait(30); }, seen = id => $(id).offsetParent !== null;
    await off(); $('budget').value = '20000'; cars = [carFromRow(findRow(['Nissan', 'LEAF', 'E']), 3)]; cars[0].price = 20000; cars[0].chg = 0; carOpen.clear(); renderCars(); pay('part');
    if (!['own2', 'loanRate2', 'loanYears2'].every(seen) || $('own2').value !== $('own').value || $('loanRate2').value !== $('loanRate').value || $('loanYears2').value !== $('loanYears').value) say('partly on loan does not show the three fields');
    pay('loan'); if (seen('own2') || !seen('loanRate2') || loanOf() !== 20000) say('fully on loan'); pay('cash'); if (!box.hidden || loanOf()) say('no loan still shows the fields'); pay('part');
    const cap0 = calc(cars[0], g()).cap; type('loanRate2', '12'); if ($('loanRate').value !== '12' || !(calc(cars[0], g()).cap > cap0)) say('the interest does not reach the calculation');
    type('loanYears2', '8'); if ($('loanYears').value !== '8') say('the loan term'); type('own2', ''); if (!seen('own2') || $('own').value === '') say('an empty amount is used');
    type('own2', '0'); if (!seen('own2') || loanOf() !== 20000) say('the field disappears while 0 is typed'); type('own2', '25000'); if (!seen('own2')) say('the field disappears above the maximum price');
    type('own2', '8000'); if ($('own').value !== '8000' || loanOf() !== 12000 || document.activeElement !== $('own2')) say(`8 000 typed gives own ${$('own').value} and loan ${loanOf()}`);
    type('own2', '99999999'); if ($('own').value !== '8000' || $('own2').getAttribute('aria-invalid') !== 'true') say('a wrong figure is accepted'); await off(); if ($('own2').value !== '8000' || $('own2').getAttribute('aria-invalid') === 'true') say('the wrong figure stays');
    fire($('loanYears'), '4'); if ($('loanYears2').value !== '4') say('the copy does not follow Financing'); type('own2', '0'); await off(); if (seen('own2') || document.querySelector('[data-pay=loan]').getAttribute('aria-checked') !== 'true') say('0 does not end as fully on loan'); pay('part');
    fits('with the loan terms open'); setOwnCar(findRow(['Volvo', 'V60', 'P'])); cars[0].price = 15000; cars[0].debt = 0; update(); if (!$('payNote').textContent.includes(fmt(15000))) say('the value of the current car is not mentioned');
    cars[0].debt = 18000; update(); if (!$('payNote').textContent.includes(fmt(3000))) say('a loan larger than the value of the car is not mentioned');
    $('myDet').open = true; { const r = document.querySelector('[data-row=cap]'); if (!r) say('no row for the money tied up'); else { r.open = true; r.querySelector('[data-mycar]').click(); if (document.activeElement !== $('debt0')) say('the button does not lead to the loan of the car'); } }
    document.querySelector('#payNote a').click(); if (!$('mp-fin').open || !$('more').open) say('the link does not open Financing'); $('mp-fin').querySelector('.whyback')?.click(); $('mp-fin').open = $('more').open = false;
    ids.forEach((id, k) => { $(id).value = was[k]; }); $('budget').dispatchEvent(new Event('input', {bubbles:true})); cars = keep; carOpen.clear(); renderCars(); update(); await off(); scrollTo(0, 0);
  }
  // 48. Example prices of insurance (user feedback 27.12.2026): information only, by powertrain in the cost breakdown of the current car, all of them in More settings
  {
    const say = m => problems.push(`${lang}: insurance examples: ${m}`), keep = cars, rows = b => b.querySelectorAll('tbody tr:not(.gr)').length, all = INS_EX.flatMap(x => x.rows);
    all.forEach(r => { if (!(r[3] <= r[2] && r[2] <= r[4] && r[3] > 300 && r[4] < 4000 && 'BDHPE'.includes(r[1]))) say(`odd row ${r}`); });
    if (all.length !== 25 || rows($('insEx')) !== all.length) say(`${rows($('insEx'))} rows in More settings`); if ($('insEx').querySelector('details').open) say('open by default');
    [['Volvo', 'V60', 'P', 7], ['Nissan', 'LEAF', 'E', 12], ['Volvo', 'V60', 'D', 12], ['Toyota', 'Corolla', 'H', 12]].forEach(([b, m, pt, n]) => { cars = examples(); const r = findRow([b, m, pt]) || CATALOG.find(r => r[2] === pt); setOwnCar(r); const x = $('myDet').querySelector('[data-row=ins] .insex');
      if (!x || x.open || rows(x) !== n) say(`${pt}: ${x ? rows(x) : 'no'} rows`); else if (!x.textContent.includes(fmt(INS_DEF[pt][0] + INS_DEF[pt][1]))) say(`${pt}: the default is not told`); });
    $('myDet').open = true; const row = $('myDet').querySelector('[data-row=ins]'); row.open = true; row.querySelector('.insex').open = true; fits('with the insurance examples open');
    row.querySelector('.insex a.why').click(); if (!$('insEx').querySelector('details').open || !$('mp-ins').open || !$('more').open) say('the link does not open all examples'); fits('with all insurance examples open');
    $('insEx').querySelector('.whyback')?.click(); $('insEx').querySelector('details').open = $('mp-ins').open = $('more').open = false; cars = keep; exGone.clear(); carOpen.clear(); renderCars(); update(); if (document.activeElement) document.activeElement.blur(); scrollTo(0, 0);
  }
  return problems;
}
