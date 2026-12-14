// warmupdrive.mjs SITE: the Retake Planner's warm-up questions, driven (14 December 2026). A plan built for A+ Core 1 (the bank with
// warm-ups), today's card opened, and its first multiple-choice warm-up answered wrong, then right. A wrong pick is ruled out (red,
// a cross and the words) and stays ruled out, the question stays open, and nothing shows the answer; the right pick is marked correct
// and closes the question. AAA (aaa-detail's measure) with a pick ruled out and with the question solved. No page errors.
// Prints ok/FAIL and WARMUP DRIVE FAILURES n. (The question locked after one pick and showed the answer, against unlimited tries.)
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const ROOT = process.argv[2] || '.';
process.argv[1] = 'warmupdrive-lib';
const { measure } = await import('./aaa-detail.mjs?lib');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { const rel = decodeURIComponent(q.url.split('?')[0]).slice(1) || 'index.html'; fs.readFile(path.join(ROOT, rel), (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(rel)] || 'application/octet-stream' }); r.end(e ? '' : b); }); }).listen(0);
const pw = await import('/opt/node22/lib/node_modules/playwright/index.mjs'); const { chromium } = pw.default || pw;
const B = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium', args: ['--headless=new', '--no-sandbox'] });
let bad = 0; const ok = (c, m) => { console.log(`${c ? 'ok  ' : 'FAIL'} ${m}`); if (!c) bad++; };
const p = await (await B.newContext({ viewport: { width: 900, height: 900 }, reducedMotion: 'reduce' })).newPage(); const errs = [];
p.on('pageerror', e => errs.push(e.message.split('\n')[0]));
await p.goto(`http://127.0.0.1:${srv.address().port}/index.html`); await p.evaluate(() => localStorage.clear()); await p.reload();
await p.fill('#s-name', 'Test Student'); await p.selectOption('#s-exam', 'aplus-1201'); await p.fill('#s-score', '600');
const d = new Date(); d.setDate(d.getDate() + 40); await p.fill('#s-retake', d.toISOString().slice(0, 10));
await p.click('#step1 button:has-text("Continue")');
await p.fill('#s-paste', '1.1 1.2 1.3 2.1 2.4 2.6 3.1 3.2 4.1 5.1'); await p.click('button:has-text("Match objectives")');
await p.click('#continue-step3'); await p.waitForTimeout(300);
// a warm-up with a multiple-choice question, on a card a student can open (today's first)
// a warm-up recalls earlier days, so it first appears on day 2: the page's own testing hook moves the simulated date on a day at a time
let key = null;
for (let day = 0; day < 6 && !key; day++) { if (day) await p.evaluate(() => window.__rpAdvanceDay(1)); await p.waitForTimeout(200);
key = await p.evaluate(async () => {
  // opening a day re-draws the plan, so each card is found again after the click
  const n = document.querySelectorAll('.day-card').length;
  for (let i = 0; i < n; i++) { const c0 = document.querySelectorAll('.day-card')[i]; if (!c0 || c0.classList.contains('locked')) continue; c0.querySelector('.day-header').click(); await new Promise(r => setTimeout(r, 150));
    const card = document.querySelectorAll('.day-card')[i]; const opt = [...card.querySelectorAll('.recall-opt')].find(e => e.offsetParent); if (opt) return opt.id.replace(/^opt-/, '').replace(/-\d+$/, '');
    card.querySelector('.day-header').click(); await new Promise(r => setTimeout(r, 100)); }
  return null; }); }
ok(!!key, `a warm-up with a multiple-choice question is reachable (${key})`);
if (key) {
  const info = () => p.evaluate(k => [...document.querySelectorAll(`[id^="opt-${k}-"]`)].map(b => ({ dis: b.disabled, right: b.classList.contains('correct'), wrong: b.classList.contains('incorrect'), t: b.textContent })), key);
  const right = await p.evaluate(k => +document.getElementById(`opt-${k}-0`).getAttribute('onclick').match(/,\s*(\d+)\)\s*$/)[1], key);
  const wrongIdx = right === 0 ? 1 : 0;
  await p.click(`#opt-${key}-${wrongIdx}`); await p.waitForTimeout(150);
  let s = await info();
  ok(s[wrongIdx].wrong && s[wrongIdx].dis && /ruled out/.test(s[wrongIdx].t) && /✗/.test(s[wrongIdx].t), `a wrong pick is ruled out in red, with a cross and the words, and stays ruled out`);
  ok(!s.some(o => o.right), `a wrong pick shows nothing of the answer`);
  ok(s.filter((o, i) => i !== wrongIdx).every(o => !o.dis), `the question stays open: the other ${s.length - 1} options can still be picked`);
  await measure(p).then(m => ok(m.bad.length === 0, `a pick ruled out: ${m.bad.length} of ${m.runs} runs under the floor` + (m.bad.length ? ' (' + m.bad.slice(0, 3).map(b => `"${b.text}" ${b.fg} on ${b.bg} ${b.ratio}:1`).join('; ') + ')' : '')));
  await p.click(`#opt-${key}-${right}`); await p.waitForTimeout(150); s = await info();
  ok(s[right].right && /correct/.test(s[right].t) && s.every(o => o.dis) && s[wrongIdx].wrong, `the right pick is marked correct and closes the question; the ruled-out one stays red`);
  await measure(p).then(m => ok(m.bad.length === 0, `the question solved: ${m.bad.length} of ${m.runs} runs under the floor` + (m.bad.length ? ' (' + m.bad.slice(0, 3).map(b => `"${b.text}" ${b.fg} on ${b.bg} ${b.ratio}:1`).join('; ') + ')' : '')));
}
ok(!errs.length, `no page errors${errs.length ? ' (' + errs[0] + ')' : ''}`);
console.log('WARMUP DRIVE FAILURES', bad); await B.close(); srv.close(); process.exit(bad ? 1 : 0);
