// Shared helpers for seeding the demo tenant through the app's own admin API.
// The admin session (email+PIN) is read INSIDE the browser page from the saved login; it never
// passes through this script's output.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = 'https://demo.kronara.app';
const STATE_FILE = path.join(__dirname, 'shots-out', 'seed-state.json');
const loadState = () => { try { return JSON.parse(fs.readFileSync(STATE_FILE, 'utf8')); } catch { return {}; } };
const saveState = s => fs.writeFileSync(STATE_FILE, JSON.stringify(s, null, 2));
const wait = ms => new Promise(r => setTimeout(r, ms));

async function open(sessionName = 'admin') {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ storageState: path.join(__dirname, '.sessions', sessionName + '.json'), viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await wait(1500);
  // api(fn, body): POST /api/<fn> as the logged-in session user
  const api = (fn, body = {}) => page.evaluate(async ([fn, body]) => {
    const s = JSON.parse(localStorage.getItem('aradia_session') || 'null');
    if (!s) return { ok: false, reason: 'NO SESSION' };
    const r = await fetch('/api/' + fn, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: s.email, pin: s.pin, ...body }) });
    return r.json().catch(() => ({ ok: false, reason: 'non-JSON response ' + r.status }));
  }, [fn, body]);
  // apiAs(email, pin, fn, body): same, but as another (fake) user whose PIN we generated
  const apiAs = (email, pin, fn, body = {}) => page.evaluate(async ([email, pin, fn, body]) => {
    const r = await fetch('/api/' + fn, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, pin, ...body }) });
    return r.json().catch(() => ({ ok: false, reason: 'non-JSON response ' + r.status }));
  }, [email, pin, fn, body]);
  return { browser, ctx, page, api, apiAs };
}
const must = (res, what) => { if (!res || res.ok === false) throw new Error(`${what} failed: ${JSON.stringify(res).slice(0, 300)}`); return res; };
module.exports = { open, loadState, saveState, wait, must, BASE };
