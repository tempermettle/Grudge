// Plays real games to the end and watches the finale. Start the server first: PORT=8123 node server.mjs
// node t/finale.cjs W H game|lesson [skip]
const { chromium } = require('playwright'); const [, , W, H, what, skip] = process.argv, w = +W, h = +H, SEEN = process.env.SHOTS || '/tmp';
(async () => {
  const b = await chromium.launch(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost' } } : {}), c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: w < 1000, isMobile: w < 1000, ignoreHTTPSErrors: true }), g = await c.newPage(), er = []; g.on('pageerror', (e) => er.push(e.stack.slice(0, 400)));
  // until somebody is on their last life, the clock runs 12 times faster, so a full game takes seconds
  await g.addInitScript(() => { window.__x = 12; let at = Date.now(), v = at; const real = Date.now.bind(Date), st = window.setTimeout; Date.now = () => { const n = real(); v += (n - at) * window.__x; at = n; return v; }; window.setTimeout = (f, ms, ...a) => st(f, (ms || 0) / window.__x, ...a); localStorage['grudge.motion'] = '"off"'; localStorage['grudge.hard'] = '"Hard"'; localStorage['grudge.played'] = 'true'; });
  await g.goto(`http://localhost:8123/${what === 'lesson' ? '#basics' : ''}`);
  if (what === 'game') for (const k of ['practice', 'startbot', 'flipbot:tails', 'sit']) await g.locator(`[data-k="${k}"]:visible`).first().click({ timeout: 20000 });
  await g.evaluate(async () => { const { finale } = await import('./finale.js'); window.__fin = finale; window.__log = []; let on = false; setInterval(() => { const v = finale.on, o = !!document.querySelector('.over'); if (v !== on) { on = v; window.__log.push([v ? 'start' : 'end', Math.round(performance.now()), 'sheet ' + o, document.querySelector('#finword')?.textContent || '']); } }, 15); });
  const pick = what === 'lesson' ? ['.hello button', '.tip .glow', '.shelf .glow', '.hand .glow', '.board .glow', '.glow', '.tip button'] : ['[data-k=heed]', '[data-k=heed2]', '.do .b[data-a=pass]', '.do .b[data-a=skip]', '.do .b.main:not([aria-disabled=true])', '.base.me .deck.lit', '.shelf .lit', '.hand .lit', '.do .b'];
  const t0 = Date.now(); let shots = 0;
  while (Date.now() - t0 < 50000) {
    const s = await g.evaluate(async ([pick, lesson]) => {
      if (window.__fin.on) return 'on'; if (document.querySelector('.over')) return 'over';
      const last = lesson ? true : [...document.querySelectorAll('.prizes')].some((e) => e.dataset.n === '0'); if (last) window.__x = 1; if (last) (await import('./motion.js')).motion.level = lesson ? 'quick' : 'full';
      const v = (e) => e.offsetWidth; for (const q of pick) { const l = [...document.querySelectorAll(q)].filter((e) => v(e) && e.dataset.a !== 'showover');      // wait for it to start by itself
        if (l.length) { l[Math.floor(Math.random() * l.length)].click(); return ''; } } return '';
    }, [pick, what === 'lesson']);
    if (s === 'on') { if (skip) { await g.waitForTimeout(700); await g.mouse.click(w / 2, h / 2); } else await g.screenshot({ path: `${SEEN}/fin_${what}${w}_${shots++}.png` }); }
    if (s === 'over') break; await g.waitForTimeout(what === 'lesson' ? 90 : 50);
  }
  await g.waitForTimeout(600); await g.screenshot({ path: `${SEEN}/fin_${what}${w}_sheet.png` });
  console.log(what, w, skip || '', JSON.stringify(await g.evaluate(() => window.__log)), '|', await g.evaluate(() => document.querySelector('.over')?.innerText.slice(0, 60).replace(/\n/g, ' / ')));
  await g.waitForTimeout(4500); console.log('left over:', await g.evaluate(() => [!!document.querySelector('#finale'), !!document.querySelector('#finword'), document.querySelectorAll('.blown').length]));
  await g.evaluate(() => document.querySelector('.over [data-a=close]')?.click()); await g.waitForTimeout(300); await g.screenshot({ path: `${SEEN}/fin_${what}${w}_table.png` }); console.log('errors', er); await b.close();
})();
