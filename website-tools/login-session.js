// Opens a visible browser so YOU sign in; saves the session (cookies/localStorage) for the
// capture script, then closes itself as soon as it sees you are signed in.
// Credentials are typed by you and never pass through this script.
//   node login-session.js <url> <name> [localStorageKey]
//   default key: aradia_session (staff/admin app). Member app: aradiaMember
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const [url, name, key = 'aradia_session'] = process.argv.slice(2);
if (!url || !name) { console.error('usage: node login-session.js <url> <name> [localStorageKey]'); process.exit(1); }
const dir = path.join(__dirname, '.sessions');
fs.mkdirSync(dir, { recursive: true });
const file = path.join(dir, `${name}.json`);

(async () => {
  const browser = await chromium.launch({ headless: false });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  await page.goto(url);
  console.log(`Sign in as "${name}" in the window that opened. It closes by itself once you are in.`);
  const deadline = Date.now() + 10 * 60 * 1000;
  let signedIn = false;
  while (Date.now() < deadline) {
    await new Promise(r => setTimeout(r, 1500));
    try {
      signedIn = await page.evaluate(k => !!localStorage.getItem(k), key);
    } catch (e) { continue; }   // mid-navigation
    if (signedIn) break;
  }
  if (signedIn) {
    await new Promise(r => setTimeout(r, 3000));  // let the app finish writing its state
    await ctx.storageState({ path: file });
    console.log(`Signed in. Session saved to ${file}`);
  } else {
    console.log('Timed out waiting for sign-in; nothing saved.');
  }
  await browser.close();
})();
