#!/usr/bin/env node
/* Director's review of a delivery against STAGE_SCRIPT.md and the technical contract (MASTERPLAN.md).
 *
 *   node tools/review.cjs DELIVERABLES/big-d-theatre.html [--out review-out] [--scenes 00,02] [--script STAGE_SCRIPT.md]
 *
 * It opens the file at 1920 x 1080 with motion off (?still=1), walks every scene and step through
 * window.THEATRE, and for each step: saves a picture, checks that every scripted string of that step is
 * visible, lists visible text that is not in the script, and measures the smallest text. It also records
 * network requests and page errors. Exit code 1 if any check fails.
 * Needs the npm package "playwright" (npm install in this folder, then: npx playwright install chromium).
 */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const args = process.argv.slice(2);
const opt = (name, def) => { const i = args.indexOf('--' + name); return i >= 0 ? args[i + 1] : def; };
const positional = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1].startsWith('--')));
const file = path.resolve(positional[0] || 'DELIVERABLES/big-d-theatre.html');
const here = path.resolve(__dirname, '..');
const outDir = path.resolve(opt('out', path.join(here, 'review-out')));
const scriptPath = path.resolve(opt('script', path.join(here, 'STAGE_SCRIPT.md')));
const only = opt('scenes', '') ? opt('scenes', '').split(',') : null;
const MIN_PX = 36;

// ---------------------------------------------------------------- script
const squash = (s) => s.normalize('NFKC').replace(/[‘’ʼ']/g, "'").replace(/[“”"]/g, '"').replace(/[–—]/g, '-').replace(/…/g, '...').replace(/\s+/g, '').toLowerCase();
function parseScript(md) {
  const scenes = []; let cur = null; let cast = [];
  for (const raw of md.split('\n')) {
    const line = raw.trim();
    const h = line.match(/^###\s+(\d{2})\s+·\s+(\S+)/);
    if (h) { cur = { id: h[1], name: h[2], header: [], steps: [], loose: [] }; scenes.push(cur); continue; }
    if (/^##\s/.test(line)) { cur = null; continue; }
    const quoted = [...line.matchAll(/`([^`]+)`/g)].map((m) => m[1]).filter((t) => !t.includes('['));
    if (!cur) { if (/^Larry Nicoli/.test(line)) cast = line.split('·').map((s) => s.replace(/\(.*?\)/g, '').replace(/the team:/, '').trim()).join(',').split(',').map((s) => s.trim()).filter(Boolean); continue; }
    const st = line.match(/^(\d+)\.\s+(.*)$/);
    if (st) { cur.steps[+st[1] - 1] = { text: st[2].replace(/\s+—\s+[^`]*$/, ''), must: [...st[2].replace(/\s+—\s+[^`]*$/, '').matchAll(/`([^`]+)`/g)].map((m) => m[1]).filter((t) => !t.includes('[')) }; continue; }
    if (/^Header:/.test(line)) cur.header = quoted; else cur.loose.push(...quoted);
  }
  return { scenes, cast };
}

// ---------------------------------------------------------------- page helpers
const visibleText = () => {
  const out = [];
  const vw = innerWidth, vh = innerHeight;
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const txt = n.nodeValue.replace(/\s+/g, ' ').trim(); if (!txt) continue;
    const el = n.parentElement; if (!el || /^(SCRIPT|STYLE|NOSCRIPT|TITLE)$/.test(el.tagName)) continue;
    let op = 1, hidden = false;
    for (let e = el; e && e.nodeType === 1; e = e.parentElement) {
      const cs = getComputedStyle(e);
      if (cs.display === 'none' || cs.visibility === 'hidden' || e.getAttribute('aria-hidden') === 'true') { hidden = true; break; }
      op *= parseFloat(cs.opacity || '1');
    }
    if (hidden || op < 0.5) continue;
    const r = document.createRange(); r.selectNodeContents(n); const b = r.getBoundingClientRect();
    if (b.width < 1 || b.height < 1 || b.right < 0 || b.bottom < 0 || b.left > vw || b.top > vh) continue;
    const cs = getComputedStyle(el); let scale = 1;
    if (el.ownerSVGElement && el.getScreenCTM) { const m = el.getScreenCTM(); scale = Math.hypot(m.a, m.b); }
    else if (el.offsetWidth) { scale = el.getBoundingClientRect().width / el.offsetWidth || 1; }
    out.push({ t: txt, px: Math.round(parseFloat(cs.fontSize) * scale * 10) / 10, x: Math.round(b.left), y: Math.round(b.top) });
  }
  return out;
};

(async () => {
  if (!fs.existsSync(file)) { console.error('No such file: ' + file); process.exit(2); }
  const script = parseScript(fs.readFileSync(scriptPath, 'utf8'));
  fs.mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  const net = new Set(), errors = [];
  await ctx.route('**/*', (r) => { const u = r.request().url(); if (/^(file|data|blob|about):/.test(u)) return r.continue(); net.add(u.slice(0, 120)); return r.abort(); });
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)); });
  await page.goto('file://' + file.replace(/\\/g, '/').replace(/^([A-Za-z]:)/, '/$1') + '?still=1');
  await page.waitForTimeout(1500);

  const fails = [], notes = [];
  const api = await page.evaluate(() => (window.THEATRE && Array.isArray(window.THEATRE.scenes) && typeof window.THEATRE.go === 'function') ? window.THEATRE.scenes.map((s) => ({ id: String(s.id), name: s.name, steps: s.steps })) : null);
  if (!api) { console.error('FAIL contract: window.THEATRE with scenes[] and go(id, step) is missing.'); await browser.close(); process.exit(1); }

  const report = [];
  for (const sc of api) {
    if (only && !only.includes(sc.id)) continue;
    const ref = script.scenes.find((s) => s.id === sc.id);
    if (!ref) { fails.push(`scene ${sc.id}: not in the script`); continue; }
    if (ref.steps.length !== sc.steps) fails.push(`scene ${sc.id}: ${sc.steps} steps built, ${ref.steps.length} in the script`);
    const sceneStrings = [...ref.header, ...ref.loose, ...ref.steps.flatMap((s) => (s ? s.must : [])), ...script.cast].map(squash).filter(Boolean).sort((a, b) => b.length - a.length);
    for (let step = 1; step <= sc.steps; step++) {
      await page.evaluate(([id, st]) => window.THEATRE.go(id, st), [sc.id, step]);
      await page.waitForTimeout(350);
      const st = await page.evaluate(() => ({ scene: document.documentElement.dataset.scene, step: document.documentElement.dataset.step, hash: location.hash }));
      if (st.scene !== sc.id || String(st.step) !== String(step)) fails.push(`scene ${sc.id} step ${step}: <html data-scene/data-step> says ${st.scene}.${st.step}`);
      const tag = `${sc.id}-${String(step).padStart(2, '0')}`;
      await page.screenshot({ path: path.join(outDir, tag + '.png') });
      const items = await page.evaluate(visibleText);
      const all = squash(items.map((i) => i.t).join(' '));
      const must = (ref.steps[step - 1] ? ref.steps[step - 1].must : []);
      const missing = must.filter((m) => !all.includes(squash(m)));
      if (missing.length) fails.push(`scene ${sc.id} step ${step}: missing on stage: ${missing.map((m) => JSON.stringify(m)).join(', ')}`);
      let rest = all; for (const s of sceneStrings) rest = rest.split(s).join(' ');
      const extra = rest.split(' ').filter((w) => w.replace(/[^a-z0-9]/g, '').length >= 4);
      if (extra.length) notes.push(`scene ${sc.id} step ${step}: text not in the script (check by eye): ${extra.slice(0, 6).join(' | ')}`);
      const small = items.filter((i) => i.px < MIN_PX && /[A-Za-z0-9]/.test(i.t));
      if (small.length) fails.push(`scene ${sc.id} step ${step}: text below ${MIN_PX} px: ${small.slice(0, 4).map((i) => `${JSON.stringify(i.t.slice(0, 30))} ${i.px}px`).join(', ')}`);
      const words = items.map((i) => i.t).join(' ').split(/\s+/).filter(Boolean).length;
      report.push({ scene: sc.id, step, words, minPx: items.length ? Math.min(...items.map((i) => i.px)) : null, text: items.map((i) => i.t) });
    }
  }
  const builtIds = api.map((s) => s.id);
  if (!only) script.scenes.filter((s) => !builtIds.includes(s.id)).forEach((s) => notes.push(`scene ${s.id} (${s.name}) is in the script but not built yet`));
  if (net.size) fails.push('network requests attempted: ' + [...net].slice(0, 5).join(' , '));
  if (errors.length) fails.push('page errors: ' + [...new Set(errors)].slice(0, 5).join(' | '));
  fs.writeFileSync(path.join(outDir, 'report.json'), JSON.stringify({ file, fails, notes, steps: report }, null, 2));
  await browser.close();

  console.log(`Reviewed ${report.length} steps in ${new Set(report.map((r) => r.scene)).size} scenes. Pictures and report.json: ${outDir}`);
  notes.forEach((n) => console.log('NOTE ' + n));
  fails.forEach((f) => console.log('FAIL ' + f));
  console.log(fails.length ? `${fails.length} check(s) failed.` : 'All automatic checks passed. Now look at the pictures.');
  process.exit(fails.length ? 1 : 0);
})();
