// Captures marketing screenshots of the demo tenant (demo.kronara.app) in light + dark Kronara themes.
//   node capture-app.js desktop [name ...]     staff/admin app at 1440x900
//   node capture-app.js mobile  [name ...]     staff app + member booking app at 390x844
// Reads the saved admin session (.sessions/admin.json) and the seed state (fake members / instructors). Read-only against the demo.
// Output: shots-out/final/<name>.png (light) and <name>-dark.png
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const OUT = path.join(__dirname, 'shots-out', 'final');
fs.mkdirSync(OUT, { recursive: true });
const wait = ms => new Promise(r => setTimeout(r, ms));
const state = JSON.parse(fs.readFileSync(path.join(__dirname, 'shots-out', 'seed-state.json'), 'utf8'));
const memberEntry = Object.entries(state.members).find(([e, v]) => v.pin && v.idx === 0);

// Aradia light and dark (Jud, 2026-12-03): the app's default pair.
const APP_THEMES = { light: 'light', dark: 'aradia' };
const MEMBER_THEMES = { light: 'kronara-light', dark: 'kronara-dark' };

// Hide app chrome that would date or clutter a marketing shot (help bubble, install prompt, "payments not enabled" notes).
const CLEAN = () => {
  const hideFixed = re => document.querySelectorAll('body *').forEach(e => {
    if (e.children.length > 8 || !re.test(e.textContent || '')) return;
    let x = e; while (x && x !== document.body && getComputedStyle(x).position !== 'fixed') x = x.parentElement;
    if (x && x !== document.body && (x.textContent || '').length < 300) x.style.display = 'none';
  });
  hideFixed(/Need help\?/); hideFixed(/Profile has moved/); hideFixed(/Add to your home screen/); hideFixed(/^\s*freeze\s*\d+/i);
  // banners that are onboarding nags on a fresh demo account, not product
  const hideBlock = (re, maxLen) => {
    const hits = [...document.querySelectorAll('body *')].filter(e => re.test(e.textContent || '') && !e.querySelector('*') === false || re.test(e.textContent || ''));
    const deepest = hits.filter(e => ![...e.children].some(c => re.test(c.textContent || '')))[0];
    if (!deepest) return;
    let x = deepest; while (x.parentElement && x.parentElement !== document.body && (x.parentElement.textContent || '').length <= maxLen) x = x.parentElement;
    x.style.display = 'none';
  };
  hideBlock(/Submission deadline for this period has passed/, 120);
  hideBlock(/Please send in your tax info/, 260); hideBlock(/Get notified when a shift needs cover/, 330);
  document.querySelectorAll('body *').forEach(e => { if (!e.children.length && /^late(\s*[·•-].*)?$/i.test(e.textContent.trim())) e.style.display = 'none'; });   // "late" / "LATE · PAID 22 NOV": seeded hours are logged after the fact
  document.querySelectorAll('div,p,section').forEach(e => { if (e.children.length < 3 && /Online payment isn.t (enabled|set up) yet/.test(e.textContent || '') && (e.textContent || '').length < 140) e.style.display = 'none'; });
};

// Step back one pay period (the current one only has two days of hours) using the page's own period picker.
const PREV_PERIOD = page => page.evaluate(() => {
  const sel = [...document.querySelectorAll('select')].find(s => s.offsetParent && [...s.options].some(o => /Current/.test(o.text)));
  if (!sel) return 'no-select';
  const i = [...sel.options].findIndex(o => /Current/.test(o.text));
  const next = sel.options[i + 1] ? i + 1 : i;      // options are newest-first or oldest-first; try the neighbour that is not "Current"
  sel.selectedIndex = sel.options[i + 1] ? i + 1 : Math.max(0, i - 1);
  sel.dispatchEvent(new Event('change', { bubbles: true }));
  const btn = [...document.querySelectorAll('button')].find(b => b.offsetParent && /^(Load|Refresh)/.test(b.textContent.trim()));
  if (btn) btn.click();
  return 'ok';
});

// name -> { as: 'admin'|'staff', run(page) }
const DESKTOP = {
  'booking-dashboard': { as: 'admin', run: async p => { await p.evaluate(() => go('booking')); await wait(1200); await p.evaluate(() => switchStudioTab('dashboard')); } },
  'booking-schedule': { as: 'admin', run: async p => { await p.evaluate(() => go('booking')); await wait(1200); await p.evaluate(() => switchStudioTab('schedule')); await wait(1500); await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => x.offsetParent && x.textContent.trim() === 'Month'); if (b) b.click(); }); } },   // stays on the current month: the seeded window always covers it
  'booking-members': { as: 'admin', run: async p => { await p.evaluate(() => go('booking')); await wait(1200); await p.evaluate(() => switchStudioTab('members')); await wait(1800); await p.evaluate(() => { const sel = [...document.querySelectorAll('select')].find(x => x.offsetParent && [...x.options].some(o => o.value === 'attended_desc')); if (sel) { sel.value = 'attended_desc'; sel.dispatchEvent(new Event('change', { bubbles: true })); } }); } },
  'booking-passes': { as: 'admin', run: async p => { await p.evaluate(() => go('booking')); await wait(1200); await p.evaluate(() => switchStudioTab('products')); await wait(1800); await p.evaluate(() => { const h = [...document.querySelectorAll('body *')].find(e => e.offsetParent && !e.children.length && /How memberships and passes work/.test(e.textContent)); if (h) h.click(); }); } },
  'booking-events': { as: 'admin', run: async p => { await p.evaluate(() => go('booking')); await wait(1200); await p.evaluate(() => switchStudioTab('events')); } },
  'booking-analytics': { as: 'admin', run: async p => { await p.evaluate(() => go('booking')); await wait(1200); await p.evaluate(() => { try { _anTab = 'dash'; } catch (e) {} bookingNav_('analyticshub'); }); await wait(2500); } },
  'admin-payroll': { as: 'admin', run: async p => { await p.evaluate(() => go('admin')); await wait(1000); await p.evaluate(() => openAdminItem_('payroll')); await wait(1500); await PREV_PERIOD(p); } },
  'staff-home': { as: 'staff', run: async p => { await p.evaluate(() => go('home')); await wait(1500); await PREV_PERIOD(p); } },
  'staff-reports': { as: 'staff', run: async p => { await p.evaluate(() => go('reports')); await wait(1500); await PREV_PERIOD(p); } },
  'staff-shifts': { as: 'staff', run: async p => { await p.evaluate(() => go('scheduling')); await wait(1200); await p.evaluate(() => switchSchedulingTab('tsps')); await wait(1500); await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => x.offsetParent && /List View/.test(x.textContent)); if (b) b.click(); }); } },
};

async function makeContext(browser, who, viewport, mobile, scale) {
  const opts = { viewport, deviceScaleFactor: scale, isMobile: !!mobile, hasTouch: !!mobile };
  if (who === 'admin') opts.storageState = path.join(__dirname, '.sessions', 'admin.json');
  const ctx = await browser.newContext(opts);
  if (who === 'staff') await ctx.addInitScript(() => localStorage.setItem('aradia_session', JSON.stringify({ email: 'sarah.t@demo.kronara.app', pin: '1234', ts: Date.now() })));
  return ctx;
}

async function shootApp(browser, name, spec, mode, viewport, mobile, scale) {
  for (const variant of ['light', 'dark']) {
    const ctx = await makeContext(browser, spec.as, viewport, mobile, scale);
    const page = await ctx.newPage();
    await page.goto('https://demo.kronara.app', { waitUntil: 'networkidle' }); await wait(2500);
    await page.addStyleTag({ content: '#__ltBadge{display:none!important}' });   // the app's "freeze NNNms" dev badge
    await page.evaluate(t => setTheme_(t, true), APP_THEMES[variant]); await wait(1000);
    await spec.run(page); await wait(2200);
    await page.evaluate(CLEAN); await wait(300);
    const file = path.join(OUT, `${mode === 'mobile' ? 'm-' : ''}${name}${variant === 'dark' ? '-dark' : ''}.png`);
    await page.screenshot({ path: file });
    console.log('ok', path.basename(file));
    await ctx.close();
  }
}

(async () => {
  const [mode, ...only] = process.argv.slice(2);
  const browser = await chromium.launch();
  if (mode === 'desktop') {
    for (const [name, spec] of Object.entries(DESKTOP)) {
      if (only.length && !only.includes(name)) continue;
      try { await shootApp(browser, name, spec, mode, { width: 1440, height: 900 }, false, 2); } catch (e) { console.log('FAIL', name, e.message.split('\n')[0]); }
    }
  }
  if (mode === 'mobile') {
    const VP = { width: 390, height: 844 };
    // staff app on a phone (bottom tab bar)
    const STAFF_M = { 'staff-home': DESKTOP['staff-home'], 'staff-reports': DESKTOP['staff-reports'], 'staff-shifts': DESKTOP['staff-shifts'] };
    for (const [name, spec] of Object.entries(STAFF_M)) {
      if (only.length && !only.includes(name)) continue;
      try { await shootApp(browser, name, spec, mode, VP, true, 3); } catch (e) { console.log('FAIL', name, String(e.message).split(/\r?\n/)[0]); }
    }
    // member booking app (/m)
    const MEMBER_M = { 'member-home': 'home', 'member-series': 'browse', 'member-classes': 'courses', 'member-passes': 'store', 'member-community': 'feed', 'member-events': 'events' };
    for (const [name, target] of Object.entries(MEMBER_M)) {
      if (only.length && !only.includes(name)) continue;
      for (const variant of ['light', 'dark']) {
        try {
          const ctx = await browser.newContext({ viewport: VP, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
          await ctx.addInitScript(([email, pin, theme]) => { localStorage.setItem('aradiaMember', JSON.stringify({ email, pin })); localStorage.setItem('m_theme', theme); }, [memberEntry[0], memberEntry[1].pin, MEMBER_THEMES[variant]]);
          const page = await ctx.newPage();
          await page.goto('https://demo.kronara.app/m', { waitUntil: 'networkidle' }); await wait(2500);
          await page.addStyleTag({ content: '#mInstall{display:none!important}' });   // PWA install prompt (carries the Aradia logo)
          await page.evaluate(t => MEMBER.go(t), target); await wait(2200);
          await page.evaluate(() => {   // tidy filters: collapse them and use the list view
            const click = re => { const b = [...document.querySelectorAll('button')].find(x => x.offsetParent && re.test(x.textContent.trim())); if (b) b.click(); };
            click(/^.{0,3}Hide filters$/); click(/^List$/);
          }); await wait(900);
          await page.evaluate(() => { const click = re => { [...document.querySelectorAll("button, a")].filter(x => x.offsetParent && re.test((x.textContent||"").trim())).forEach(b => b.click()); }; click(/^Later$/); click(/^(✕|×|x|Close)$/i); }); await wait(700);
          await page.evaluate(() => { [...document.querySelectorAll("body *")].filter(e => /^(Tap your photo for your account|\d+ things? to fill in before you can book)/.test((e.textContent||"").trim()) && (e.textContent||"").length < 160).forEach(e => { let x = e; while (x.parentElement && (x.parentElement.textContent||"").length < 160) x = x.parentElement; x.style.display = "none"; }); }); await wait(300);
          await page.evaluate(CLEAN);
          await page.evaluate(() => { const hits = [...document.querySelectorAll('body *')].filter(e => /Please complete your/.test(e.textContent || '') && (e.textContent || '').length < 200); const d = hits.filter(e => ![...e.children].some(c => /Please complete your/.test(c.textContent || '')))[0]; if (d) { let x = d; while (x.parentElement && (x.parentElement.textContent || '').length < 200) x = x.parentElement; x.style.display = 'none'; } });
          await wait(300);
          const file = path.join(OUT, 'm-' + name + (variant === 'dark' ? '-dark' : '') + '.png');
          await page.screenshot({ path: file }); console.log('ok', path.basename(file));
          await ctx.close();
        } catch (e) { console.log('FAIL', name, variant, String(e.message).split(/\r?\n/)[0]); }
      }
    }
  }
  await browser.close();
})().catch(e => { console.error('ERR', e.message); process.exit(1); });
