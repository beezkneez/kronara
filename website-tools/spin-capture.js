// Spin landing-page screenshots from spin-demo.kronara.app in Kronara Gold light + dark.
//   node spin-capture.js [outDir] [name ...]
// Uses the admin session saved by: node login-session.js https://spin-demo.kronara.app spin-admin
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const BASE = 'https://spin-demo.kronara.app';
const OUT = process.argv[2] || path.join(__dirname, 'shots-out', 'spin');
const only = process.argv.slice(3);
fs.mkdirSync(OUT, { recursive: true });
const wait = ms => new Promise(r => setTimeout(r, ms));
const THEMES = { light: 'kronara-gold-light', dark: 'kronara-gold-dark' };
const CLEAN = () => {
  const hideFixed = re => document.querySelectorAll('body *').forEach(e => {
    if (e.children.length > 8 || !re.test(e.textContent || '')) return;
    let x = e; while (x && x !== document.body && getComputedStyle(x).position !== 'fixed') x = x.parentElement;
    if (x && x !== document.body && (x.textContent || '').length < 300) x.style.display = 'none';
  });
  hideFixed(/Need help\?/); hideFixed(/Profile has moved/); hideFixed(/Add to your home screen/); hideFixed(/^\s*freeze\s*\d+/i);
  document.querySelectorAll('div,p,section').forEach(e => { if (e.children.length < 3 && /Online payment isn.t (enabled|set up) yet/.test(e.textContent || '') && (e.textContent || '').length < 140) e.style.display = 'none'; });
};
const SHOTS = {
  'spin-dashboard': async p => { await p.evaluate(() => go('booking')); await wait(1200); await p.evaluate(() => switchStudioTab('dashboard')); },
  'spin-schedule': async p => { await p.evaluate(() => go('booking')); await wait(1200); await p.evaluate(() => switchStudioTab('schedule')); },
  'spin-analytics': async p => { await p.evaluate(() => go('booking')); await wait(1200); await p.evaluate(() => switchStudioTab('studioanalytics')); },
  'spin-payroll': async p => { await p.evaluate(() => go('admin')); await wait(1000); await p.evaluate(() => openAdminItem_('payroll')); },
  'spin-shifts': async p => { await p.evaluate(() => go('scheduling')); await wait(1200); await p.evaluate(() => switchSchedulingTab('tsps')); await wait(1500);
    await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => x.offsetParent && x.textContent.trim() === '▶'); if (b) b.click(); }); },
  'spin-roster-map': async p => { await p.evaluate(() => go('booking')); await wait(1200); await p.evaluate(() => spotRosterOpen_(87)); },
};
(async () => {
  const browser = await chromium.launch();
  for (const [name, run] of Object.entries(SHOTS)) {
    if (only.length && !only.includes(name)) continue;
    for (const v of ['light', 'dark']) {
      try {
        const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, storageState: path.join(__dirname, '.sessions', 'spin-admin.json') });
        const page = await ctx.newPage();
        await page.goto(BASE, { waitUntil: 'networkidle' }); await wait(2500);
        await page.addStyleTag({ content: '#__ltBadge{display:none!important}' });
        await page.evaluate(t => setTheme_(t, true), THEMES[v]); await wait(800);
        await run(page); await wait(2500);
        await page.evaluate(CLEAN); await wait(300);
        const f = path.join(OUT, name + (v === 'dark' ? '-dark' : '') + '.png');
        await page.screenshot({ path: f }); console.log('ok', path.basename(f));
        await ctx.close();
      } catch (e) { console.log('FAIL', name, v, String(e.message).split('\n')[0]); }
    }
  }
  await browser.close();
})();
