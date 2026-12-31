// Phone shots of the MEMBER booking app for the kronara.app hero (phone loop).
//   node hero-member-capture.js
// Needs a saved member session: first run (Jud signs in himself, as a demo member)
//   node login-session.js https://demo.kronara.app/m member aradiaMember
// in the main website-tools folder. This script reads that file by path only.
// 390x844 at 3x, Kronara Gold Dark (and Light). Read-only against demo.kronara.app.
// Output: shots-out/phone/<name>[-dark].png, then docs/assets/screenshots/phone-<name>[-dark].webp
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const TOOLS = process.env.KRONARA_TOOLS || path.join(__dirname, '..', '..', 'kronara-website', 'website-tools');
const SESSION = path.join(TOOLS, '.sessions', 'member.json');
const OUT = path.join(__dirname, 'shots-out', 'phone');
const WEB = path.join(__dirname, '..', 'docs', 'assets', 'screenshots');
fs.mkdirSync(OUT, { recursive: true });
const wait = ms => new Promise(r => setTimeout(r, ms));
// The member app's Kronara Gold pair, in both theme systems it has.
const THEMES = { dark: ['kronara-gold-dark', 'gold-dark'], light: ['kronara-gold-light', 'gold-light'] };
// name -> member screen (MEMBER.go)
const SCREENS = { home: 'home', book: 'browse', passes: 'store', progress: 'progress' };

if (!fs.existsSync(SESSION)) {
  console.error('No saved member session at ' + SESSION + '. Sign in once with login-session.js (see the top of this file).');
  process.exit(2);
}

const TIDY = () => {
  const css = document.createElement('style');
  css.textContent = '#mInstall,#__ltBadge{display:none!important}';
  document.head.appendChild(css);
  const click = re => [...document.querySelectorAll('button, a')].filter(x => x.offsetParent && re.test((x.textContent || '').trim())).forEach(b => b.click());
  click(/^Later$/); click(/^(✕|×|Close)$/i); click(/^.{0,3}Hide filters$/); click(/^List$/);
  [...document.querySelectorAll('body *')].filter(e => /^(Tap your photo for your account|\d+ things? to fill in before you can book|Please complete your)/.test((e.textContent || '').trim()) && (e.textContent || '').length < 200)
    .forEach(e => { let x = e; while (x.parentElement && (x.parentElement.textContent || '').length < 200) x = x.parentElement; x.style.display = 'none'; });
};

(async () => {
  const browser = await chromium.launch();
  for (const [name, target] of Object.entries(SCREENS)) {
    for (const variant of ['dark', 'light']) {
      const ctx = await browser.newContext({ storageState: SESSION, viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
      await ctx.addInitScript(([t, d]) => { localStorage.setItem('m_theme', t); localStorage.setItem('m_ds2_mode', d); }, THEMES[variant]);
      const page = await ctx.newPage();
      try {
        await page.goto('https://demo.kronara.app/m', { waitUntil: 'networkidle' }); await wait(2500);
        await page.evaluate(t => MEMBER.go(t), target); await wait(2200);
        await page.evaluate(TIDY); await wait(900); await page.evaluate(TIDY); await wait(300);
        const file = path.join(OUT, name + (variant === 'dark' ? '-dark' : '') + '.png');
        await page.screenshot({ path: file });
        console.log('ok', path.basename(file));
      } catch (e) { console.log('FAIL', name, variant, String(e.message).split(/\r?\n/)[0]); }
      await ctx.close();
    }
  }
  await browser.close();
  console.log('Next: python hero-phone-webp.py  (writes docs/assets/screenshots/phone-*.webp)');
})().catch(e => { console.error('ERR', e.message); process.exit(1); });
