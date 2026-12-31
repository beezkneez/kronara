// Hero screenshots for kronara.app (#heroShots): sharp 16:10 crops of the
// demo tenant in the Kronara dark theme (and light), money + student graphs.
//   node hero-capture.js [name ...]
// Reads the saved sessions from the main website-tools folder (never their
// contents) and writes shots-out/hero/<name>[-dark].png at 2x, cropped to
// the content worth seeing. Read-only against demo.kronara.app.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const TOOLS = process.env.KRONARA_TOOLS || path.join(__dirname, '..', '..', 'kronara-website', 'website-tools');
const SESS = path.join(TOOLS, '.sessions');
const OUT = path.join(__dirname, 'shots-out', 'hero');
fs.mkdirSync(OUT, { recursive: true });
const wait = ms => new Promise(r => setTimeout(r, ms));
// The new Kronara Gold pair (System's pair on live since 2026-12-30).
const THEMES = { light: 'kronara-gold-light', dark: 'kronara-gold-dark' };
const VIEW = { width: 1280, height: 800 };

// Overlays and nags that don't belong in a marketing shot.
const CLEAN = () => {
  const css = document.createElement('style');
  css.textContent = '#__ltBadge,#betaTab,.beta-tab,#koraFab,.kora-fab,#testModeBar,.test-mode-bar,#impersonationBar{display:none!important}';
  document.head.appendChild(css);
  const hideFixed = re => document.querySelectorAll('body *').forEach(e => {
    if (e.children.length > 8 || !re.test(e.textContent || '')) return;
    let x = e; while (x && x !== document.body && getComputedStyle(x).position !== 'fixed') x = x.parentElement;
    if (x && x !== document.body && (x.textContent || '').length < 300) x.style.display = 'none';
  });
  [/Need help\?/, /Profile has moved/, /Add to your home screen/, /^\s*freeze\s*\d+/i, /Beta testing/i, /Ask Kora/i, /Test mode/i].forEach(hideFixed);
  document.querySelectorAll('body *').forEach(e => {
    const s = getComputedStyle(e);
    if ((s.position === 'fixed') && e.getBoundingClientRect().width < 90 && e.getBoundingClientRect().height < 90 && e.getBoundingClientRect().bottom > innerHeight - 140) e.style.display = 'none';   // round floating buttons (Kora, help)
  });
  const hideBlock = (re, maxLen) => {
    const hits = [...document.querySelectorAll('body *')].filter(e => re.test(e.textContent || ''));
    const deepest = hits.filter(e => ![...e.children].some(c => re.test(c.textContent || '')))[0];
    if (!deepest) return;
    let x = deepest; while (x.parentElement && x.parentElement !== document.body && (x.parentElement.textContent || '').length <= maxLen) x = x.parentElement;
    x.style.display = 'none';
  };
  hideBlock(/Submission deadline for this period has passed/, 120);
  hideBlock(/Please send in your tax info/, 260); hideBlock(/Get notified when a shift needs cover/, 330);
  document.querySelectorAll('body *').forEach(e => { if (!e.children.length && /^late(\s*[·•-].*)?$/i.test(e.textContent.trim())) e.style.display = 'none'; });
  document.querySelectorAll('div,p,section').forEach(e => { if (e.children.length < 3 && /Online payment isn.t (enabled|set up) yet/.test(e.textContent || '') && (e.textContent || '').length < 140) e.style.display = 'none'; });
};

const PREV_PERIOD = page => page.evaluate(() => {
  const sel = [...document.querySelectorAll('select')].find(s => s.offsetParent && [...s.options].some(o => /Current/.test(o.text)));
  if (!sel) return 'no-select';
  const i = [...sel.options].findIndex(o => /Current/.test(o.text));
  sel.selectedIndex = sel.options[i + 1] ? i + 1 : Math.max(0, i - 1);
  sel.dispatchEvent(new Event('change', { bubbles: true }));
  const btn = [...document.querySelectorAll('button')].find(b => b.offsetParent && /^(Load|Refresh)/.test(b.textContent.trim()));
  if (btn) btn.click();
  return 'ok';
});

// Analytics dashboard over the last 12 months, showing only some widgets.
// keep: card titles (regex source) to keep; everything else in the body hides.
const ANALYTICS = (keep, range) => async p => {
  await p.evaluate(() => go('booking')); await wait(1200);
  await p.evaluate(() => { try { _anTab = 'dash'; } catch (e) {} bookingNav_('analyticshub'); }); await wait(2500);
  if (range) await p.evaluate(([f, t]) => { const a = document.getElementById('anFrom'), b = document.getElementById('anTo'); a.value = f; b.value = t; a.dispatchEvent(new Event('change', { bubbles: true })); b.dispatchEvent(new Event('change', { bubbles: true })); }, range);
  else await p.evaluate(() => { const b = [...document.querySelectorAll('#anPresets button, #anPresets *')].find(x => /12 months/.test(x.textContent || '')); if (b) b.click(); });
  await wait(1000);
  await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => x.offsetParent && /^Apply$/.test(x.textContent.trim())); if (b) b.click(); });
  await wait(3500);
  await p.evaluate(src => {
    const re = new RegExp(src);
    const body = document.getElementById('anDashBody'); if (!body) return;
    [...body.children].forEach(c => {
      const titles = [...c.querySelectorAll('.card-title, .an-lbl')].map(t => t.textContent);
      const keepAll = titles.some(t => re.test(t));
      if (!keepAll) { c.style.display = 'none'; return; }
      // inside a two-column row, hide the card that doesn't match
      c.querySelectorAll(':scope > .card').forEach(k => { const t = (k.querySelector('.card-title, .an-lbl') || {}).textContent || ''; if (!re.test(t)) k.style.display = 'none'; });
    });
    // The tiles grid has no title: keep it only when asked, with just these tiles.
    const tiles = window.__heroTiles;
    if (tiles) body.querySelectorAll('.an-grid').forEach(g => {
      g.style.display = ''; let shown = 0;
      [...g.children].forEach(t => { const on = tiles.some(n => (t.textContent || '').trim().toUpperCase().startsWith(n)); t.style.display = on ? '' : 'none'; if (on) shown++; });
      if (!shown) g.style.display = 'none';
    });
    ['anFilterBar', 'anMsg', 'anDashMsg'].forEach(id => { const e = document.getElementById(id); if (e) e.style.display = 'none'; });
  }, keep);
  await wait(600);
};

// Booking pages: fold the side menu, drop the intro text, search box and the
// announcement ticker so the real content fills the frame.
const TIDY_BOOKING = () => {
  const fold = [...document.querySelectorAll('button')].find(b => b.offsetParent && /^[‹<]$/.test(b.textContent.trim()) && b.getBoundingClientRect().x < 600);
  if (fold) fold.click();
  // the page search box: climb while the box stays one short row
  document.querySelectorAll('input').forEach(i => { if (i.offsetParent && /Search (students, classes|all of Staff)/.test(i.placeholder || '')) { let x = i; while (x.parentElement && x.parentElement.getBoundingClientRect().height < 90 && x.parentElement.querySelectorAll('input').length === 1) x = x.parentElement; x.style.display = 'none'; } });
  [...document.querySelectorAll('p,div')].filter(e => e.offsetParent && /^This is the back office for the student booking app/.test((e.textContent || '').trim()) && (e.textContent || '').length < 300).slice(-1).forEach(e => { e.style.display = 'none'; });
  [...document.querySelectorAll('body *')].forEach(e => { if (e.offsetParent && !e.children.length && /^v:\s*ARADIA/i.test((e.textContent || '').trim())) e.style.display = 'none'; });
  [...document.querySelectorAll('body *')].filter(e => e.offsetParent && /^Schedule offline/.test((e.textContent || '').trim()) && (e.textContent || '').length < 220).slice(0, 1).forEach(e => { let x = e; while (x.parentElement && (x.parentElement.textContent || '').length < 240) x = x.parentElement; x.style.display = 'none'; });
  [...document.querySelectorAll('body *')].filter(e => e.offsetParent && /starts .*book early|Spots are limited/i.test(e.textContent || '') && (e.textContent || '').length < 200).slice(-1).forEach(e => { let x = e; while (x.parentElement && (x.parentElement.textContent || '').length < 220) x = x.parentElement; x.style.display = 'none'; });
};

// name -> { as, run, target: element to frame (css selector or fn), }
const SHOTS = {
  'hero-dashboard': { as: 'admin', run: async p => { await p.evaluate(() => go('booking')); await wait(1200); await p.evaluate(() => switchStudioTab('dashboard')); await wait(2500); await p.evaluate(TIDY_BOOKING); await wait(800); } },
  'hero-money': { as: 'admin', pre: p => p.evaluate(() => { window.__heroStageW = 1080; }), run: ANALYTICS('^(Total revenue|Revenue by month|Sales breakdown)'), frame: '#anDashBody' },
  'hero-students': { as: 'admin', pre: p => p.evaluate(() => { window.__heroTiles = ['ACTIVE STUDENTS', 'VISITS', 'CAPACITY UTILIZATION', 'NO-SHOWS']; }), run: ANALYTICS(process.env.KEEP_STUDENTS || '^(Key numbers|Attendance trend)', ['2026-11-16', '2026-12-31']), frame: '#anDashBody' },
  'hero-staff-pay': { as: 'staff', run: async p => { await p.evaluate(() => go('reports')); await wait(1500); await PREV_PERIOD(p); await wait(2000); } },
  'hero-payroll': { as: 'admin', run: async p => { await p.evaluate(() => go('admin')); await wait(1000); await p.evaluate(() => openAdminItem_('payroll')); await wait(1500); await PREV_PERIOD(p); await wait(2000); await p.evaluate(TIDY_BOOKING); await wait(600); } },
  'hero-schedule': { as: 'admin', run: async p => { await p.evaluate(() => go('booking')); await wait(1200); await p.evaluate(() => switchStudioTab('schedule')); await wait(1500); await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => x.offsetParent && x.textContent.trim() === 'Month'); if (b) b.click(); }); await wait(1800); if (process.env.SCHED_NEXT) { await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => x.offsetParent && x.textContent.trim() === '›'); if (b) b.click(); }); await wait(1800); } await p.evaluate(TIDY_BOOKING); await wait(800); } },
};

async function ctxFor(browser, who) {
  const opts = { viewport: VIEW, deviceScaleFactor: 2 };
  if (who === 'admin') opts.storageState = path.join(SESS, 'admin.json');
  const ctx = await browser.newContext(opts);
  if (who === 'staff') await ctx.addInitScript(() => localStorage.setItem('aradia_session', JSON.stringify({ email: 'sarah.t@demo.kronara.app', pin: '1234', ts: Date.now() })));
  return ctx;
}

(async () => {
  const only = process.argv.slice(2);
  const browser = await chromium.launch();
  for (const [name, spec] of Object.entries(SHOTS)) {
    if (only.length && !only.includes(name)) continue;
    for (const variant of ['dark', 'light']) {
      const ctx = await ctxFor(browser, spec.as);
      const page = await ctx.newPage();
      try {
        await page.goto('https://demo.kronara.app', { waitUntil: 'networkidle' }); await wait(2500);
        const signedIn = await page.evaluate(() => typeof go === 'function' && !!(window.STATE && (STATE.user || STATE.email || STATE.me)));
        await page.evaluate(t => setTheme_(t, true), THEMES[variant]); await wait(1000);
        if (spec.pre) await spec.pre(page);
        await spec.run(page); await wait(1500);
        await page.evaluate(CLEAN); await wait(400);
        const file = path.join(OUT, name + (variant === 'dark' ? '-dark' : '') + '.png');
        if (spec.frame) {
          // Lift the widgets out of the app chrome onto a plain page of the
          // theme's own background, 1200px wide, so nothing else gets in.
          await page.evaluate(sel => {
            const src = document.querySelector(sel); if (!src) return;
            const stage = document.createElement('div'); stage.id = 'heroStage';
            const cs = getComputedStyle(document.body);
            stage.style.cssText = 'position:absolute;left:0;top:0;width:' + (window.__heroStageW || 1200) + 'px;padding:28px;box-sizing:border-box;z-index:99999;background:' + (getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() || cs.backgroundColor);
            stage.appendChild(src);
            [...document.body.children].forEach(c => { c.style.display = 'none'; });
            document.body.appendChild(stage); stage.style.display = 'block';
            window.scrollTo(0, 0);
          }, spec.frame);
          await wait(900);
          const loc = page.locator('#heroStage');
          await loc.scrollIntoViewIfNeeded(); await wait(300);
          await loc.screenshot({ path: file.replace(/\.png$/, '.raw.png') });
        } else {
          await page.screenshot({ path: file });
        }
        console.log('ok', path.basename(file), signedIn ? '' : '(signed in? check)');
      } catch (e) { console.log('FAIL', name, variant, String(e.message).split(/\r?\n/)[0]); }
      await ctx.close();
    }
  }
  await browser.close();
})().catch(e => { console.error('ERR', e.message); process.exit(1); });
