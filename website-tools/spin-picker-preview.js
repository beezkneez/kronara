// Preview the redesigned bike map on spin-demo's real data, before it is deployed:
// loads the new MEMBER._spotPaint from the aradia-time branch into the page. Read-only.
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const [OUT, SRC, theme = 'kronara-gold-light', tag = ''] = process.argv.slice(2);
const st = JSON.parse(fs.readFileSync(path.join(__dirname, 'shots-out', 'seed-spin.json'), 'utf8'));
const [email, rider] = Object.entries(st.riders).find(([, r]) => r.idx === 0 && r.pin);
const src = fs.readFileSync(SRC, 'utf8'); const a = src.indexOf('    _spotPaint: function'), b = src.indexOf('    spotTap: function');
const fn = src.slice(a, b).trim().replace(/^_spotPaint:\s*/, '').replace(/,\s*$/, '');
const wait = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const br = await chromium.launch(); const ctx = await br.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  await ctx.addInitScript(([e, p, t]) => { localStorage.setItem('aradiaMember', JSON.stringify({ email: e, pin: p })); localStorage.setItem('m_theme', t); }, [email, rider.pin, theme]);
  const page = await ctx.newPage(); page.on('pageerror', e => console.log('PAGEERR', e.message)); page.on('console', m => { if (m.type() === 'error') console.log('CONSOLE', m.text().slice(0, 200)); });
  await page.goto('https://spin-demo.kronara.app/m', { waitUntil: 'networkidle' }); await wait(2500);
  await page.addStyleTag({ content: '#mInstall{display:none!important}' });
  await page.evaluate(f => { if (typeof window.$ !== 'function') window.$ = id => document.getElementById(id); if (typeof window.esc !== 'function') window.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); MEMBER._spotPaint = eval('(' + f + ')'); }, fn);
  await page.evaluate(id => MEMBER.openClass(id), 87); await wait(2200);
  await page.evaluate(() => { document.querySelectorAll('body *').forEach(e => { if (/Before your first class/.test(e.textContent || '') && getComputedStyle(e).position === 'fixed') e.style.display = 'none'; }); });
  console.log('paint', await page.evaluate(async ([e, p]) => { try { const r = await (await fetch('/api/m/spotMap', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: e, pin: p, sessionId: 87 }) })).json(); const b = document.getElementById('cdSpots'); if (!b) return 'no box'; b.setAttribute('data-sid', '87'); MEMBER._spotPaint(87, r); return 'ok ' + r.on + ' ' + b.innerHTML.length; } catch (x) { return 'THROW ' + x.message; } }, [email, rider.pin])); await wait(800);
  console.log('box', await page.evaluate(() => { const b = document.getElementById('cdSpots'); return b ? b.innerHTML.length + ' visible:' + !!b.offsetParent : 'none'; }));
  const box = await page.$('#cdSpots'); await box.evaluate(e => e.scrollIntoView({ block: 'center' })); await wait(400);
  await box.screenshot({ path: path.join(OUT, 'picker-new' + tag + '.png') }); console.log('ok');
  await br.close();
})().catch(e => { console.error('ERR', e.message); process.exit(1); });
