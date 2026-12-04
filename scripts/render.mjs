#!/usr/bin/env node
// Year Wrapped renderer: turns stats-<year>.json (from scan.mjs) plus an optional
// public GitHub contribution calendar into 1080x1920 story or 1080x1350 carousel PNGs (--format feed).
//
//   node render.mjs --stats <stats.json> [--github <username>] [--out <dir>]
//
// Needs playwright-core (npm install in this folder) and Chrome or Edge installed.
import fs from 'node:fs';
import path from 'node:path';

const argv = process.argv.slice(2);
const arg = (n, d) => { const i = argv.indexOf('--' + n); return i === -1 ? d : argv[i + 1]; };
const STATS = arg('stats');
if (!STATS) { console.error('Pass --stats <stats-YEAR.json> (run scan.mjs first).'); process.exit(2); }
const D = JSON.parse(fs.readFileSync(STATS, 'utf8'));
// story = 1080x1920 (9:16); feed = 1080x1350 (4:5) carousel, laid out on a wider canvas and scaled down.
const FEED = arg('format', 'story') === 'feed';
const OUT = path.resolve(arg('out', path.join(path.dirname(STATS), FEED ? 'feed' : 'story')));
const GH = arg('github');
const REPO = arg('repo', 'github.com/khach-m/year-wrapped');
const T = D.totals, Y = D.year;
const fmt = n => Math.round(n).toLocaleString('en-US');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---------- GitHub public contribution calendar (no token; private counts show only if the profile enables them) ----------
async function github(user) {
  const res = await fetch(`https://github.com/users/${encodeURIComponent(user)}/contributions?from=${Y}-01-01&to=${Y}-12-31`, { headers: { 'User-Agent': 'year-wrapped' } });
  if (!res.ok) throw new Error(`GitHub calendar fetch failed: ${res.status}`);
  const html = await res.text();
  const ids = {}; for (const m of html.matchAll(/data-date="([\d-]+)" id="(contribution-day-component-[\d-]+)"/g)) ids[m[2]] = m[1];
  const days = {}; for (const m of html.matchAll(/for="(contribution-day-component-[\d-]+)"[^>]*>(No|\d+) contributions?/g)) if (ids[m[1]]) days[ids[m[1]]] = m[2] === 'No' ? 0 : +m[2];
  const dates = Object.keys(days).filter(d => d.startsWith(String(Y))).sort();
  if (!dates.length) throw new Error('No contribution days parsed; GitHub may have changed its markup.');
  let best = 0, run = 0; for (const d of dates) { run = days[d] > 0 ? run + 1 : 0; best = Math.max(best, run); }
  const bestDay = dates.reduce((a, d) => days[d] > days[a] ? d : a, dates[0]);
  return { days, dates, total: dates.reduce((a, d) => a + days[d], 0), active: dates.filter(d => days[d] > 0).length, streak: best, bestDay };
}
const G = GH ? await github(GH) : null;
// Claude Code prunes old transcripts, so take active days from GitHub when that is higher.
const activeDays = Math.max(T.activeDays || 0, G?.active || 0);
// Hours: Claude's logged hours, plus GitHub-active days before the history begins at the same hours-per-day pace.
const baseHours = Math.max(T.claudeHours || 0, T.activeHours);
const missedDays = G && D.coverage?.partial ? G.dates.filter(d => d < D.coverage.codeFirstDay && G.days[d] > 0).length : 0;
const hours = Math.round(baseHours + missedDays * baseHours / Math.max(1, T.activeDays));
const dayLong = s => new Date(s + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'long', day: 'numeric', timeZone: 'UTC' });

// ---------- styles ----------
const css = `
@import url('https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wdth,wght@12..96,75..100,400..800&family=JetBrains+Mono:wght@700&display=swap');
*{margin:0;padding:0;box-sizing:border-box}
body{width:${FEED ? 1543 : 1080}px;height:${FEED ? 1929 : 1920}px;overflow:hidden;font-family:'Bricolage Grotesque',sans-serif${FEED ? ';zoom:0.7' : ''}}
.s{position:relative;width:${FEED ? 1543 : 1080}px;height:${FEED ? 1929 : 1920}px;padding:${FEED ? '170px 120px 290px' : '250px 90px 300px'};display:flex;flex-direction:column;overflow:hidden}
.s>*{position:relative;z-index:1}
.s>.blob{position:absolute;border-radius:50%;z-index:0}
.k{font:700 34px 'JetBrains Mono',monospace;letter-spacing:.08em;text-transform:uppercase}
.h2{font-weight:800;font-size:78px;line-height:1.02;letter-spacing:-.02em}
.big{font-weight:800;line-height:.9;letter-spacing:-.04em}
.h3{font-weight:700;font-size:52px;line-height:1.12}
.foot{font:700 26px/1.5 'JetBrains Mono',monospace;opacity:.75}
.sp{flex:1}.mt{margin-top:40px}
.heat{display:grid;grid-template-rows:repeat(7,${FEED ? 20 : 13}px);grid-auto-flow:column;grid-auto-columns:${FEED ? 20 : 13}px;gap:${FEED ? 4.5 : 4}px;margin-top:50px}
.heat i{border-radius:3px}
.row{display:flex;align-items:center;gap:24px;font-weight:700;font-size:40px;margin-top:22px}
.row .t{flex:1;height:22px;border-radius:11px;background:rgba(22,20,18,.12);overflow:hidden}.row .t b{display:block;height:100%;background:#161412}
.tiles{display:grid;grid-template-columns:1fr 1fr;gap:28px;margin-top:60px}
.tile{border-radius:36px;padding:36px}.tile b{display:block;font-weight:800;font-size:96px;line-height:1}.tile span{font:700 26px 'JetBrains Mono',monospace;text-transform:uppercase}
.dots{display:grid;grid-template-columns:repeat(40,1fr);gap:7px;margin-top:60px}.dots i{aspect-ratio:1;border-radius:50%;background:rgba(255,248,238,.22)}.dots i.me{background:#C8F43A;box-shadow:0 0 18px #C8F43A}
.clock{display:flex;align-items:flex-end;gap:8px;height:520px;margin-top:70px}.clock i{flex:1;border-radius:10px 10px 4px 4px;background:rgba(243,238,227,.25)}.clock i.pk{background:#C8F43A}
.ticks{display:flex;justify-content:space-between;font:700 26px 'JetBrains Mono',monospace;opacity:.7;margin-top:16px}
.legend{margin-top:60px}.legend div{display:flex;gap:28px;align-items:baseline;margin-top:26px}.legend b{font-weight:800;font-size:84px;width:80px}.legend span{font-weight:700;font-size:40px;line-height:1.15}
`;
const page = (bg, fg, body) => `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body><div class="s" style="background:${bg};color:${fg}">${body}</div></body></html>`;
const K = sub => `<div class="k">${Y} Wrapped · ${sub}</div>`;

// ---------- slides ----------
const S = {};
if (D.value?.topPct != null) S['01-user-spot'] = page('#6C4BFF', '#FFF8EE', `
  <div class="blob" style="width:520px;height:520px;right:-160px;top:-120px;background:#FF7AB8;opacity:.6"></div>
  ${K('Claude Code')}
  <div class="big" style="font-size:300px;color:#C8F43A;margin-top:60px">Top ${D.value.topPct}%</div>
  <div class="h2 mt">of Claude Code users.</div>
  <div class="dots">${Array.from({ length: 1000 }, (_, i) => `<i class="${i < Math.max(1, Math.round(D.value.topPct * 10)) ? 'me' : ''}"></i>`).join('')}</div>
  <div class="sp"></div>
  <div class="foot">Each dot is 1 in 1,000 users. Estimated from daily usage against Anthropic's published Claude Code average.</div>`);

if (G) {
  const first = new Date(G.dates[0] + 'T12:00:00Z');
  const cells = [...Array(first.getUTCDay()).fill(null), ...G.dates.map(d => G.days[d])];
  const lvl = v => v == null ? 'transparent' : v === 0 ? 'rgba(243,238,227,.10)' : v < 5 ? '#3d6b3a' : v < 15 ? '#6fae4c' : v < 30 ? '#a5dc5a' : '#C8F43A';
  S['02-contributions'] = page('#161412', '#F3EEE3', `
    <div class="blob" style="width:420px;height:420px;left:-140px;bottom:-60px;background:#0F3B2D"></div>
    <div class="k" style="color:#C8F43A">${Y} Wrapped · GitHub</div>
    <div class="big" style="font-size:250px;margin-top:40px;color:#C8F43A">${fmt(G.total)}</div>
    <div class="h2">contributions.</div>
    <div class="heat">${cells.map(v => `<i style="background:${lvl(v)}"></i>`).join('')}</div>
    <div class="tiles">
      <div class="tile" style="background:#C8F43A;color:#161412"><b>${fmt(G.active)}</b><span>days shipping</span></div>
      <div class="tile" style="background:#E2653A;color:#161412"><b>${fmt(G.streak)}</b><span>day streak</span></div>
      <div class="tile" style="background:#F3EEE3;color:#161412"><b>${fmt(G.total / G.active)}</b><span>a day, on average</span></div>
      <div class="tile" style="background:#6C4BFF;color:#FFF8EE"><b>${fmt(G.days[G.bestDay])}</b><span>on ${dayLong(G.bestDay)}</span></div>
    </div>`);
}

S['03-time-spent'] = page('#FF7AB8', '#161412', `
  <div class="blob" style="width:900px;height:900px;left:-200px;top:380px;background:#FF9ECB"></div>
  ${K('Time')}
  <div class="sp"></div>
  <div class="big" style="font-size:300px">${fmt(hours)}</div>
  <div class="h2">hours spent building.</div>
  <div class="h3 mt">${fmt(hours / 24)} full days, across ${fmt(activeDays)} active days.</div>
  <div class="tiles">
    <div class="tile" style="background:#161412;color:#FF7AB8"><b>${fmt(T.subagents)}</b><span>subagents launched</span></div>
    <div class="tile" style="background:#FFF6EA;color:#161412"><b>${T.linesWritten >= 1e6 ? (T.linesWritten / 1e6).toFixed(1) + 'M' : fmt(T.linesWritten / 1000) + 'k'}</b><span>lines written</span></div>
  </div>
  <div class="sp"></div>`);

const top = D.models?.[0];
if (top) S['04-top-model'] = page('#FFC53D', '#161412', `
  <div class="blob" style="width:300px;height:300px;right:-110px;top:780px;background:#6C4BFF"></div>
  ${K('Top model')}
  <div class="big" style="font-size:${top.name.length > 8 ? 200 : 270}px;margin-top:50px;white-space:nowrap">${esc(top.name)}</div>
  <div class="h3 mt">Most-used model, at ${Math.round(top.share * 100)}% of usage.</div>
  <div class="sp"></div>
  <div class="k">The rest of the lineup</div>
  ${D.models.slice(1, 5).map((m, i) => `<div class="row"><span style="width:330px">${i + 2}. ${esc(m.name)}</span><span class="t"><b style="width:${Math.max(3, m.share / top.share * 100)}%"></b></span><span style="width:110px;text-align:right">${Math.max(1, Math.round(m.share * 100))}%</span></div>`).join('')}`);

if ((D.value?.usd || 0) > 0) S['05-cost'] = page('#161412', '#F3EEE3', `
  <div class="blob" style="width:520px;height:520px;right:-180px;top:900px;background:#FFC53D;opacity:.9"></div>
  <div class="blob" style="width:260px;height:260px;left:-90px;top:1250px;background:#E2653A"></div>
  ${K('Value')}
  <div class="h2 mt">At API prices, the year was worth</div>
  <div class="big" style="font-size:250px;color:#FFC53D;margin-top:40px">$${fmt(D.value.usd)}</div>
  <div class="h3 mt">Across ${T.tokens >= 1e9 ? fmt(T.tokens / 1e9) + ' billion' : fmt(T.tokens / 1e6) + ' million'} tokens.</div>
  <div class="sp"></div>
  <div class="foot">Token counts times list prices per model. Not the amount billed on a subscription.</div>`);

S['06-output'] = page('#F3EEE3', '#161412', `
  <div class="blob" style="width:460px;height:460px;right:-160px;top:-100px;background:#E2653A"></div>
  ${K('Output')}
  <div class="big" style="font-size:250px;margin-top:60px">${T.linesWritten >= 1e6 ? (T.linesWritten / 1e6).toFixed(1) + 'M' : fmt(T.linesWritten / 1000) + 'k'}</div>
  <div class="h2">lines written.</div>
  <div class="tiles">
    <div class="tile" style="background:#161412;color:#F3EEE3"><b>${fmt(T.filesTouched)}</b><span>files touched</span></div>
    <div class="tile" style="background:#6C4BFF;color:#FFF8EE"><b>${fmt(T.commits)}</b><span>commits</span></div>
    <div class="tile" style="background:#C8F43A;color:#161412"><b>${fmt(T.pushes)}</b><span>pushes</span></div>
    <div class="tile" style="background:#FF7AB8;color:#161412"><b>${fmt(T.subagents)}</b><span>subagents launched</span></div>
  </div>
  <div class="sp"></div>`);

if (D.clock) {
  const h = D.clock.hours, mx = Math.max(...h);
  S['07-clock'] = page('#1A1240', '#F3EEE3', `
    <div class="blob" style="width:380px;height:380px;right:-120px;top:-80px;background:#FFC53D;opacity:.85"></div>
    ${K('Clock')}
    <div class="big" style="font-size:200px;margin-top:60px;color:#C8F43A">${esc(D.clock.label)}</div>
    <div class="h3 mt">Peak hour: ${esc(D.clock.peakLabel)}.</div>
    <div class="clock">${h.map((v, i) => `<i class="${i === D.clock.peakHour ? 'pk' : ''}" style="height:${Math.max(2, v / mx * 100)}%"></i>`).join('')}</div>
    <div class="ticks"><span>12 AM</span><span>6 AM</span><span>12 PM</span><span>6 PM</span><span>11 PM</span></div>
    <div class="sp"></div>`);
}

const P = D.personality;
if (P?.name) S['08-personality'] = page(P.colors?.[0] || '#00C2A8', '#161412', `
  <div class="blob" style="width:600px;height:600px;right:-220px;bottom:-160px;background:${P.colors?.[1] || '#B4FF39'}"></div>
  ${K('Personality')}
  <div class="big" style="font-size:${P.name.length > 14 ? 150 : 190}px;margin-top:60px">${esc(P.name)}</div>
  <div class="h3 mt">${esc(P.tagline)}</div>
  <div class="sp"></div>`);

S['99-make-yours'] = page('#161412', '#F3EEE3', `
  <div class="blob" style="width:560px;height:560px;right:-200px;top:-140px;background:#C8F43A"></div>
  <div class="blob" style="width:300px;height:300px;left:-110px;bottom:180px;background:#6C4BFF"></div>
  ${K('Make yours')}
  <div class="sp"></div>
  <div class="big" style="font-size:190px">Get your<br>own<br>Wrapped.</div>
  <div class="h3 mt">Free and open source. Runs locally on your Claude Code history and GitHub.</div>
  <div style="margin-top:70px;background:#C8F43A;color:#161412;border-radius:36px;padding:40px 44px;font:700 ${REPO.length > 30 ? 37 : 46}px 'JetBrains Mono',monospace;white-space:nowrap">${esc(REPO)}</div>
  <div class="sp"></div>`);

const PICK = arg('slides', '01,02,03,04,05,99').split(',');
for (const k of Object.keys(S)) if (PICK[0] !== 'all' && !PICK.includes(k.slice(0, 2))) delete S[k];

// Carousel affordances (feed only): page counter on every slide, a swipe cue on the first,
// an arrow on every slide but the last, and a "link in bio" pointer on the last.
if (FEED) {
  const keys = Object.keys(S), n = keys.length;
  keys.forEach((k, i) => {
    const bg = (S[k].match(/class="s" style="background:(#[0-9A-Fa-f]{6})/) || [])[1] || '#161412';
    const fg = /^#(161412|1A1240|6C4BFF)$/i.test(bg) ? '#F3EEE3' : '#161412', last = i === n - 1;
    const counter = `<div style="position:absolute;top:150px;right:110px;z-index:2;font:700 34px 'JetBrains Mono',monospace;letter-spacing:.08em;color:${fg};background:${bg};border-radius:40px;padding:12px 26px">${i + 1}/${n}</div>`;
    const arrow = last ? '' : `<div style="position:absolute;right:110px;bottom:120px;z-index:2;display:flex;align-items:center;gap:22px;color:${fg};font:700 34px 'JetBrains Mono',monospace;letter-spacing:.08em;text-transform:uppercase">${i === 0 ? 'Swipe' : ''}<span style="display:grid;place-items:center;width:110px;height:110px;border-radius:50%;border:5px solid ${fg};font:800 64px 'Bricolage Grotesque',sans-serif">&rarr;</span></div>`;
    const bio = last && argv.includes('--link-in-bio') ? `<div style="position:absolute;left:120px;bottom:130px;z-index:2;color:${fg};font:700 34px 'JetBrains Mono',monospace;letter-spacing:.08em;text-transform:uppercase;opacity:.8">Link in bio</div>` : '';
    S[k] = S[k].replace('</div></body>', counter + arrow + bio + '</div></body>');
  });
}

// ---------- render ----------
let chromium;
try { ({ chromium } = await import('playwright-core')); } catch { console.error('Run `npm install` in the skill folder first (needs playwright-core).'); process.exit(2); }
let browser;
for (const channel of ['chrome', 'msedge', undefined]) { try { browser = await chromium.launch({ channel }); break; } catch {} }
if (!browser) { console.error('No Chrome or Edge found. Run `npx playwright-core install chromium-headless-shell` in the skill folder, then retry.'); process.exit(2); }
fs.mkdirSync(OUT, { recursive: true });
const tab = await browser.newPage({ viewport: { width: 1080, height: FEED ? 1350 : 1920 } });
for (const [name, html] of Object.entries(S)) {
  await tab.setContent(html, { waitUntil: 'networkidle' });
  await tab.evaluate(() => document.fonts.ready);
  await tab.screenshot({ path: path.join(OUT, `${name}.png`) });
}
await browser.close();
console.log(`${Object.keys(S).length} slides -> ${OUT}`);
