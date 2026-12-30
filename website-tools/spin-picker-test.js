// End-to-end check of Pick your bike on spin-demo, as a seeded rider: see the map,
// pick a free bike before booking, book, confirm they're on it, then switch bikes.
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const OUT = process.argv[2]; const BASE = 'https://spin-demo.kronara.app';
const st = JSON.parse(fs.readFileSync(path.join(__dirname, 'shots-out', 'seed-spin.json'), 'utf8'));
const [email, rider] = Object.entries(st.riders).find(([, r]) => r.idx === 0 && r.pin);
const wait = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  await ctx.addInitScript(([e, p]) => { localStorage.setItem('aradiaMember', JSON.stringify({ email: e, pin: p })); localStorage.setItem('m_theme', 'kronara-gold-light'); }, [email, rider.pin]);
  const page = await ctx.newPage(); await page.goto(BASE + '/m', { waitUntil: 'networkidle' }); await wait(2500);
  const api = (fn, body) => page.evaluate(async ([fn, body, e, p]) => (await fetch('/api/m/' + fn, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: e, pin: p, ...body }) })).json(), [fn, body, email, rider.pin]);
  // a future class she's not in, with free bikes
  const t = new Date(); t.setDate(t.getDate() + 2); const from = t.toISOString().slice(0, 10); t.setDate(t.getDate() + 6);
  const ss = await api('sessions', { from, to: t.toISOString().slice(0, 10) });
  const list = Object.values(ss || {}).find(Array.isArray) || [];
    let sid = 0;
  for (const x of list.filter(x => String(x.session_date).slice(0, 10) >= from)) { const mm = await api('spotMap', { sessionId: x.id }); if (mm.on && !mm.booked && (mm.spots || []).filter(y => !y.taken && !y.out).length >= 4) { sid = x.id; break; } }
  console.log('session', sid);
  let m = await api('spotMap', { sessionId: sid }); console.log('map on:', m.on, 'booked:', m.booked, 'free:', (m.spots || []).filter(x => !x.taken && !x.out).length);
  const want = (m.spots || []).filter(x => !x.taken && !x.out).map(x => x.n).pop();
  await page.evaluate(id => MEMBER.openClass(id), sid); await wait(2500);
  await page.evaluate(([id, n]) => MEMBER.spotTap(id, n), [sid, want]); await wait(1500);
  const box = await page.$('#cdSpots'); if (box) { await box.scrollIntoViewIfNeeded(); await wait(300); await page.screenshot({ path: path.join(OUT, 'picker-before-book.png') }); }
  // added by the front desk (a new rider still owes the first-class forms, which the app rightly asks for)
  const actx = await b.newContext({ storageState: path.join(__dirname, '.sessions', 'spin-admin.json') }); const ap = await actx.newPage();
  await ap.goto(BASE, { waitUntil: 'networkidle' });
  const bk = await ap.evaluate(async ([sid, mid]) => { const s = JSON.parse(localStorage.getItem('aradia_session'));
    const call = body => fetch('/api/adminAddToClass', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: s.email, pin: s.pin, sessionId: sid, memberId: mid, scope: 'single', ...body }) }).then(x => x.json());
    let r = await call({}); if (r.needsPayment) r = await call({ payment: { method: 'nopay', reason: 'Demo data' } });
    return r; }, [sid, rider.id]);
  console.log('front desk booked her:', JSON.stringify(bk).slice(0,300)); await actx.close();
  const pk = await api('pickSpot', { sessionId: sid, spot: want }); console.log('picked', want, '-> on bike', pk.mySpot, pk.note || '');
  const other = (pk.spots || []).filter(x => !x.taken && !x.out).map(x => x.n)[0];
  const sw = await api('pickSpot', { sessionId: sid, spot: other }); console.log('switch to', other, '-> on bike', sw.mySpot, sw.note || '');
  const taken = (sw.spots || []).find(x => x.taken && !x.mine).n;
  const tk = await api('pickSpot', { sessionId: sid, spot: taken }); console.log('try taken bike', taken, '-> stays on', tk.mySpot, '| note:', tk.note);
  await page.evaluate(id => { MEMBER.spotLoad(id); }, sid); await wait(1500);
  const box2 = await page.$('#cdSpots'); if (box2) { await box2.scrollIntoViewIfNeeded(); await page.screenshot({ path: path.join(OUT, 'picker-after-book.png') }); }
  await b.close();
})().catch(e => { console.error('ERR', e.message); process.exit(1); });
