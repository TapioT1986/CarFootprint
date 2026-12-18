// CarFootprint feedback receiver: a Cloudflare Worker (free plan) that turns feedback from the page into issues
// in the owner's private GitHub repository. Licence AGPL-3.0, like the page.
//
// What it stores: the thumb (up/down), the text the user wrote, the share link if the user ticked "attach my
// comparison", the page version and language, and the time. Bug reports add the topic and a coarse browser line made
// by the page (e.g. "Chrome 131 · Android · 390px"); automatic error reports carry the error text, place and stack
// (the page strips its own address and share link from it). Nothing else: no IP address, no cookies, no full user agent.
// The IP address is used only in memory for a short rate limit (below) and is never written anywhere.
//
// Setup (Cloudflare dashboard -> Workers & Pages -> this worker -> Settings -> Variables and Secrets):
//   GITHUB_TOKEN  secret: fine-grained GitHub token with only "Issues: Read and write" on the feedback repository
//   REPO          text:   owner/name of the private feedback repository, e.g. TapioT1986/CarFootprint-palaute
//
// API (JSON over POST, only from the page's own address):
//   {vote:"up"|"down", lang, version}                 -> {ok:true, id, key}   creates an issue
//   {id, key, text, link, lang, version}              -> {ok:true}            adds the optional details as a comment
//   {text, link, lang, version} (no vote, no id)      -> {ok:true, id, key}   text-only feedback, creates an issue
//   {kind:"bug"|"num"|"idea", text, link, env, lang, version}   -> {ok:true, id, key}   bug report, creates an issue
//   {error:{msg, at, stack}, env, lang, version}      -> {ok:true}   automatic error report from the live page: one open
//                                                       issue per error (same message + place); repeats add nothing
//   {count:["open","pick",...], lang}                 -> {ok:true}   anonymous usage count (below)
//   GET /votes                                        -> {ok:true, up, down}   public: the number of thumbs, shown beside
//                                                       the page's buttons (nothing else about the feedback is public)
//   website (honeypot field, hidden from people): if filled in, the request is accepted and silently dropped.
//
// Labels (12/2026): every new issue gets a label by its kind (LABELS below: thumbs up / down, text feedback, bug, odd number,
// idea, automatic error), so the owner can filter them in GitHub. Missing labels are created on first use (same token,
// Issues: read and write). If labelling fails, the issue is still created.
//
// Anonymous usage count (ROADMAP 4.5, 12/2026): the page sends, at most once per event and visit, only the names of the
// calculator features used and the page language. The worker adds them to daily totals in a D1 database:
// table usage(day, ev, n), e.g. ("2026-12-18", "pick", 42). No IP address, identifier, cookie or device data is stored;
// the IP address is used only in memory for a short spam limit. Without the DB binding the counts are dropped silently.
// Setup: Workers & Pages -> D1 -> Create database (e.g. autonkulut-kaytto); this worker -> Settings -> Bindings ->
//   Add binding -> D1 database, variable name DB. The table is created automatically.
// Viewing: Settings -> Variables and Secrets -> add secret STATS_KEY (any long password), then open
//   https://<worker address>/?stats=<STATS_KEY>  -> a table of daily totals for the last 90 days, and above it the
//   number of thumbs, texts and reports, counted from the feedback repository's issues (open and closed, old ones too).

const KINDS = {bug: ['🐞 Virhe', 'Jokin ei toimi'], num: ['🔢 Outo luku', 'Luku näyttää väärältä'], idea: ['💡 Idea', 'Idea tai toive']};
const ERR_TAG = '⚠️ Automaattinen virhe';
// GitHub labels by kind: name, colour, description
const LABELS = {
  up: ['peukku ylös', '2da44e', 'Palaute: laskurista oli apua (👍)'],
  down: ['peukku alas', 'cf222e', 'Palaute: laskurista ei ollut apua (👎)'],
  text: ['palaute', '0969da', 'Vapaa palauteteksti ilman peukkua'],
  bug: ['vika', 'd1242f', 'Vikailmoitus: jokin ei toimi'],
  num: ['outo luku', 'bf8700', 'Vikailmoitus: luku näyttää väärältä'],
  idea: ['idea', '8250df', 'Idea tai toive'],
  error: ['automaattinen virhe', '6e7781', 'Sivun itse lähettämä virheilmoitus'],
};
let labelsReady = false;
const ORIGINS = ['https://autonkulut.fi', 'https://www.autonkulut.fi', 'https://tapiot1986.github.io',
  'http://127.0.0.1:8765', 'http://localhost:8765'];
// Share links in feedback: the own domain (autonkulut.fi, from 12/2026) and the old GitHub Pages address
const LINK_PREFIXES = ['https://autonkulut.fi/#s=', 'https://tapiot1986.github.io/CarFootprint/#s='];
const MAX_TEXT = 2000, MAX_LINK = 2000, MAX_BODY = 6000;
const RATE_N = 6, RATE_MS = 10 * 60 * 1000;   // at most 6 requests per 10 minutes from one address (in memory only)
const recent = new Map();
const USE_EVENTS = ['open', 'km', 'pick', 'find', 'share', 'mine'];
const USE_N = 20, useRecent = new Map();   // usage counts: at most 20 requests per 10 minutes from one address (in memory)
let tableReady = false;

function cors(origin) {
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin',
  };
}

function reply(origin, status, obj) {
  return new Response(JSON.stringify(obj), {status, headers: {'Content-Type': 'application/json', ...cors(origin)}});
}

function limited(ip, map = recent, n = RATE_N) {
  const now = Date.now();
  for (const [k, t] of map) if (now - t[t.length - 1] > RATE_MS) map.delete(k);
  const t = (map.get(ip) || []).filter(x => now - x < RATE_MS);
  t.push(now);
  map.set(ip, t);
  return t.length > n;
}

// Finnish calendar day, e.g. "2026-12-18"
const today = () => new Date().toLocaleDateString('sv-SE', {timeZone: 'Europe/Helsinki'});

async function addUsage(db, events, lang) {
  if (!tableReady) {
    await db.prepare('CREATE TABLE IF NOT EXISTS usage (day TEXT NOT NULL, ev TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, ev))').run();
    tableReady = true;
  }
  const day = today(), keys = [...events, 'lang:' + lang];
  await db.batch(keys.map(ev => db.prepare('INSERT INTO usage (day, ev, n) VALUES (?1, ?2, 1) ON CONFLICT (day, ev) DO UPDATE SET n = n + 1').bind(day, ev)));
}

// Feedback totals by kind from the issue titles (older issues have no labels). Deleted issues are not counted.
async function feedbackTotals(env) {
  const kinds = [['👍', 'peukku ylös'], ['👎', 'peukku alas'], [KINDS.bug[0], 'vika'], [KINDS.num[0], 'outo luku'],
    [KINDS.idea[0], 'idea'], [ERR_TAG, 'automaattinen virhe']];
  const t = new Map([...kinds.map(k => k[1]), 'muu palaute'].map(k => [k, {all: 0, recent: 0}])), since = Date.now() - 30 * 864e5;
  for (let page = 1; page <= 20; page++) {
    const list = await github(env, `/issues?state=all&per_page=100&page=${page}`);
    for (const i of list) {
      if (i.pull_request) continue;
      const c = t.get((kinds.find(k => i.title.startsWith(k[0])) || [0, 'muu palaute'])[1]);
      c.all++;
      if (Date.parse(i.created_at) >= since) c.recent++;
    }
    if (list.length < 100) break;
  }
  return [...t];
}

// Public thumb counts, kept in memory for 10 minutes so that visitors do not use up the GitHub request limit
let votes = null, votesAt = 0;
async function publicVotes(env) {
  if (!votes || Date.now() - votesAt > 10 * 60 * 1000) {
    const t = new Map(await feedbackTotals(env));
    votes = {up: t.get('peukku ylös').all, down: t.get('peukku alas').all};
    votesAt = Date.now();
  }
  return votes;
}

// Daily totals as a plain HTML table (owner only: needs the STATS_KEY secret in the address)
async function stats(env) {
  const esc = t => String(t).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  let rows = [];
  try {
    const since = new Date(Date.now() - 90 * 864e5).toLocaleDateString('sv-SE', {timeZone: 'Europe/Helsinki'});
    rows = (await env.DB.prepare('SELECT day, ev, n FROM usage WHERE day >= ?1 ORDER BY day DESC').bind(since).all()).results || [];
  } catch { rows = []; }
  const cols = [...USE_EVENTS, 'lang:fi', 'lang:en'];
  const names = {open: 'sivu avattu', km: 'ajomäärä muutettu', pick: 'malli valittu', find: 'Hae edullisin', share: 'jakolinkki',
    mine: 'nykyinen auto', 'lang:fi': 'suomi', 'lang:en': 'englanti'};
  const days = [...new Set(rows.map(r => r.day))], at = (d, e) => (rows.find(r => r.day === d && r.ev === e) || {n: 0}).n;
  const sum = e => rows.filter(r => r.ev === e).reduce((s, r) => s + r.n, 0);
  let fb = '<p>Palautteiden määrää ei saatu GitHubista.</p>';
  try {
    fb = `<table><tr><th>palaute</th><th>30 päivää</th><th>kaikki</th></tr>${(await feedbackTotals(env))
      .map(([k, c]) => `<tr><td>${esc(k)}</td><td>${c.recent}</td><td>${c.all}</td></tr>`).join('')}</table>`;
  } catch { /* the usage table is shown anyway */ }
  const html = `<!DOCTYPE html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>AutonKulut.fi – käyttö</title>
<style>body{font:15px/1.4 system-ui,sans-serif;margin:16px}table{border-collapse:collapse}td,th{border:1px solid #ccc;padding:4px 8px;text-align:right}th:first-child,td:first-child{text-align:left}</style>
<h1>AutonKulut.fi</h1><h2>Palautteet</h2>${fb}<h2>Nimetön käyttömäärä</h2><p>Käyntejä, joissa toimintoa käytettiin, päivittäin (Suomen aikaa), 90 päivää. Suuntaa antava.</p>
<table><tr><th>päivä</th>${cols.map(c => `<th>${esc(names[c])}</th>`).join('')}</tr>
<tr><th>yhteensä</th>${cols.map(c => `<th>${sum(c)}</th>`).join('')}</tr>
${days.map(d => `<tr><td>${esc(d)}</td>${cols.map(c => `<td>${at(d, c)}</td>`).join('')}</tr>`).join('\n')}</table>`;
  return new Response(html, {headers: {'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex'}});
}

// A key that lets the same browser add details to the issue it just created, and nobody else
async function sign(secret, id) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), {name: 'HMAC', hash: 'SHA-256'}, false, ['sign']);
  const s = await crypto.subtle.sign('HMAC', k, new TextEncoder().encode('carfootprint-feedback:' + id));
  return [...new Uint8Array(s)].slice(0, 16).map(b => b.toString(16).padStart(2, '0')).join('');
}

function clean(s, max) {
  return typeof s === 'string' ? s.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').trim().slice(0, max) : '';
}

// User text is shown as a quote, so Markdown in it cannot ping people or add links to the issue layout
function quote(text) {
  return text.split('\n').map(l => '> ' + l.replace(/@/g, '@​')).join('\n');
}

async function github(env, path, body, okStatus = []) {
  const r = await fetch(`https://api.github.com/repos/${env.REPO}${path}`, {
    method: body ? 'POST' : 'GET',
    headers: {
      'Authorization': `Bearer ${env.GITHUB_TOKEN}`,
      'Accept': 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'carfootprint-feedback-worker',
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (okStatus.includes(r.status)) return null;
  if (!r.ok) throw new Error(`GitHub ${r.status}`);
  return r.json();
}

// Create the labels once per worker instance; 422 = already exists. Failures are ignored (the issue still gets created).
async function ensureLabels(env) {
  if (labelsReady) return;
  try {
    for (const [name, color, description] of Object.values(LABELS))
      await github(env, '/labels', {name, color, description}, [422]);
    labelsReady = true;
  } catch { /* try again on the next request */ }
}

// New issue with its kind label
async function newIssue(env, kind, data) {
  await ensureLabels(env);
  const label = LABELS[kind][0];
  const issue = await github(env, '/issues', labelsReady ? {...data, labels: [label]} : data);
  // GitHub drops labels silently when the token may not set them; try once more on the created issue
  if (labelsReady && !(issue.labels || []).length)
    try { await github(env, `/issues/${issue.number}/labels`, {labels: [label]}); } catch { /* the issue exists anyway */ }
  return issue;
}

// Short fingerprint of an automatic error, so the same error makes one issue
async function fingerprint(s) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(h)].slice(0, 4).map(b => b.toString(16).padStart(2, '0')).join('');
}

function details(d) {
  const lines = [];
  if (d.kindText) lines.push(`Aihe / topic: ${d.kindText}`, '');
  if (d.text) lines.push(quote(d.text), '');
  if (d.link) lines.push(`Vertailu / comparison: ${d.link}`, '');
  if (d.env) lines.push(`Selain / browser: ${d.env}`, '');
  lines.push(`Versio ${d.version || '?'} · kieli ${d.lang || '?'} · ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC`);
  return lines.join('\n');
}

export default {
  async fetch(request, env) {
    // Owner's usage table: GET /?stats=<STATS_KEY>
    if (request.method === 'GET') {
      const url = new URL(request.url), key = url.searchParams.get('stats');
      if (url.pathname === '/votes') {
        const head = {'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'};
        try {
          return new Response(JSON.stringify({ok: true, ...await publicVotes(env)}), {headers: {...head, 'Cache-Control': 'public, max-age=300'}});
        } catch { return new Response('{"ok":false}', {status: 503, headers: {...head, 'Cache-Control': 'no-store'}}); }
      }
      if (env.STATS_KEY && env.DB && key === env.STATS_KEY) return stats(env);
      return new Response('Not found', {status: 404});
    }
    const origin = request.headers.get('Origin') || '';
    if (!ORIGINS.includes(origin)) return new Response('Forbidden', {status: 403});
    if (request.method === 'OPTIONS') return new Response(null, {status: 204, headers: cors(origin)});
    if (request.method !== 'POST') return reply(origin, 405, {ok: false});
    const raw = await request.text();
    if (raw.length > MAX_BODY) return reply(origin, 413, {ok: false});
    let d;
    try { d = JSON.parse(raw); } catch { return reply(origin, 400, {ok: false}); }
    if (d.website) return reply(origin, 200, {ok: true});   // honeypot: a bot filled in the hidden field

    // Anonymous usage count: own spam limit, so it never uses up the feedback limit
    if (Array.isArray(d.count)) {
      const events = [...new Set(d.count.filter(e => USE_EVENTS.includes(e)))];
      if (!events.length || !env.DB) return reply(origin, 200, {ok: true});
      if (limited(request.headers.get('CF-Connecting-IP') || '', useRecent, USE_N)) return reply(origin, 429, {ok: false});
      try { await addUsage(env.DB, events, d.lang === 'en' ? 'en' : 'fi'); } catch { return reply(origin, 502, {ok: false}); }
      return reply(origin, 200, {ok: true});
    }

    if (!env.GITHUB_TOKEN || !env.REPO) return reply(origin, 500, {ok: false, error: 'not configured'});

    if (limited(request.headers.get('CF-Connecting-IP') || '')) return reply(origin, 429, {ok: false, error: 'rate'});

    const vote = d.vote === 'up' ? '👍' : d.vote === 'down' ? '👎' : '';
    const text = clean(d.text, MAX_TEXT);
    let link = clean(d.link, MAX_LINK);
    if (link && !LINK_PREFIXES.some(p => link.startsWith(p))) link = '';
    const lang = d.lang === 'en' ? 'en' : 'fi', version = clean(String(d.version ?? ''), 20);
    const envLine = clean(d.env, 80).replace(/[\n`<>]/g, ' ');

    try {
      // Automatic error report: one open issue per fingerprint; repeats of an open issue add nothing
      if (d.error && typeof d.error === 'object') {
        const msg = clean(d.error.msg, 300).replace(/\n/g, ' '), at = clean(d.error.at, 20), stack = clean(d.error.stack, 1500);
        if (!msg) return reply(origin, 400, {ok: false});
        // harmless browser notice (a layout update moved to the next frame), not a fault in the page
        if (msg.includes('ResizeObserver loop')) return reply(origin, 200, {ok: true});
        const fp = await fingerprint(msg + '|' + at);
        const open = await github(env, '/issues?state=open&per_page=100');
        if (open.some(i => i.title.includes(`[${fp}]`))) return reply(origin, 200, {ok: true});
        const body = ['```', `${msg}${at ? '  @ ' + at : ''}`, stack.replace(/```/g, "'''"), '```', '',
          details({env: envLine, lang, version})].join('\n');
        await newIssue(env, 'error', {title: `${ERR_TAG} [${fp}] ${msg.slice(0, 60)}`, body});
        return reply(origin, 200, {ok: true});
      }
      // Details for an issue this browser just created
      if (d.id) {
        const id = parseInt(d.id, 10);
        if (!id || d.key !== await sign(env.GITHUB_TOKEN, id)) return reply(origin, 403, {ok: false});
        if (!text && !link) return reply(origin, 400, {ok: false});
        await github(env, `/issues/${id}/comments`, {body: details({text, link, lang, version})});
        return reply(origin, 200, {ok: true});
      }
      if (!vote && !text) return reply(origin, 400, {ok: false});
      const kind = KINDS[d.kind];
      if (kind) {
        if (!text) return reply(origin, 400, {ok: false});
        const issue = await newIssue(env, d.kind, {title: `${kind[0]}: ${text.split('\n')[0].slice(0, 60)}`,
          body: details({kindText: kind[1], text, link, env: envLine, lang, version})});
        return reply(origin, 200, {ok: true, id: issue.number, key: await sign(env.GITHUB_TOKEN, issue.number)});
      }
      const title = [vote, text ? text.split('\n')[0].slice(0, 70) : (lang === 'en' ? 'Thumb only' : 'Pelkkä peukku')].filter(Boolean).join(' ');
      const issue = await newIssue(env, d.vote === 'up' ? 'up' : d.vote === 'down' ? 'down' : 'text', {title, body: details({text, link, lang, version})});
      if (votes && (d.vote === 'up' || d.vote === 'down')) votes[d.vote]++;
      return reply(origin, 200, {ok: true, id: issue.number, key: await sign(env.GITHUB_TOKEN, issue.number)});
    } catch (e) {
      return reply(origin, 502, {ok: false, error: 'github'});
    }
  },
};
