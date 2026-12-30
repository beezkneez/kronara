// The rider's phone: class screen scrolled to the bike map (live spin-demo, read-only).
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const [OUT, theme = 'kronara-gold-dark', name = 'phone-bike-map-dark'] = process.argv.slice(2);
const st = JSON.parse(fs.readFileSync(path.join(__dirname, 'shots-out', 'seed-spin.json'), 'utf8'));
const [email, rider] = Object.entries(st.riders).find(([, r]) => r.idx === 0 && r.pin);
const wait = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const br = await chromium.launch(); const ctx = await br.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  await ctx.addInitScript(([e, p, t]) => { localStorage.setItem('aradiaMember', JSON.stringify({ email: e, pin: p })); localStorage.setItem('m_theme', t); }, [email, rider.pin, theme]);
  const page = await ctx.newPage(); await page.goto('https://spin-demo.kronara.app/m', { waitUntil: 'networkidle' }); await wait(2500);
  await page.addStyleTag({ content: '#mInstall{display:none!important}' });
  await page.evaluate(() => MEMBER.openClass(87)); await wait(2800);
  await page.evaluate(() => { document.querySelectorAll('body *').forEach(e => { if (/Before your first class/.test(e.textContent || '') && getComputedStyle(e).position === 'fixed') e.style.display = 'none'; }); });
  await page.evaluate(() => { const b = document.getElementById('cdSpots'); if (b) b.scrollIntoView({ block: 'end' }); }); await wait(700);
  await page.screenshot({ path: path.join(OUT, name + '.png') }); console.log('ok');
  await br.close();
})().catch(e => { console.error('ERR', e.message); process.exit(1); });
