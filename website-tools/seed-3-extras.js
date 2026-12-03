// Phase 3 of seeding the demo tenant (demo.kronara.app): attendance, events, promos, gift cards, store + sales,
// announcements, newsletter subscribers, shift-swap posts, community posts.
// Run by YOU (it writes to the live demo):   node C:/dev/kronara-website/website-tools/seed-3-extras.js
// Aborts unless email test mode is ON. Each item is tracked in shots-out/seed-state.json, so re-running skips what's done.
// Failures are logged and skipped, never fatal.
const { open, loadState, saveState, wait } = require('./seedlib');

let seed = 777; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
const pick = a => a[Math.floor(rnd() * a.length)];
const ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const firstList = r => Object.values(r || {}).find(Array.isArray) || [];

(async () => {
  const st = loadState(); const p3 = st.p3 = st.p3 || { att: {}, events: [], promos: [], gifts: 0, store: null, products: {}, sales: 0, ann: [], subs: [], shifts: 0, feed: [] };
  const { browser, api, apiAs } = await open('admin');
  const fails = []; const fail = (w, r) => { if (fails.length < 12) fails.push(w + ': ' + JSON.stringify(r).slice(0, 170)); };
  const dbg = await api('debugEmail');
  if (!dbg.report.settings.testModeEnabled) throw new Error('email test mode is OFF - refusing to seed');
  console.log('test mode ON - ok');
  const members = Object.values(st.members || {}); const today = ymd(new Date());

  // ── attendance for past classes ──
  const sessions = (await api('getAllClassSessions', { from: '2026-09-14', to: today })).sessions || [];
  const past = sessions.filter(s => String(s.session_date).slice(0, 10) < today);
  let marked = 0, n = 0;
  for (const s of past) {
    if (p3.att[s.id]) continue;
    const r = await api('getSessionRoster', { sessionId: s.id });
    const roster = r.roster || r.bookings || (r.data && (r.data.roster || r.data.bookings)) || firstList(r.data || r);
    for (const b of roster) {
      if (b.status !== 'booked') continue;
      const res = await api('markAttendance', { bookingId: b.id, status: rnd() < 0.9 ? 'attended' : 'no_show' });
      if (res.ok !== false) marked++; else fail('attendance', res);
    }
    p3.att[s.id] = true; n++;
    if (n % 15 === 0) { console.log('  attendance sessions:', n, '/', past.length); saveState(st); }
  }
  console.log('attendance marked:', marked);

  // ── events ──
  for (const [title, date, time, loc, price, desc] of [
    ['Autumn Showcase Night', '2026-10-17', '19:00', 'Downtown Studio', 2500, 'Watch our students and instructors perform. Doors at 6:30.'],
    ['Beginner Pole Workshop', '2026-10-10', '13:00', 'Downtown Studio', 4500, 'A relaxed two-hour intro. No experience needed.'],
    ['Halloween Aerial Jam', '2026-10-30', '18:30', 'Kingsway Studio', 3000, 'Costumes encouraged. Open apparatus and a friendly showcase.'],
    // December refresh
    ['Winter Showcase Night', '2026-12-19', '19:00', 'Downtown Studio', 2500, 'Our students and instructors take the stage for the holidays. Doors at 6:30.'],
    ['Holiday Aerial Jam', '2026-12-13', '18:30', 'Kingsway Studio', 3000, 'Festive outfits encouraged. Open apparatus, music and treats.'],
    ['New Year Beginner Workshop', '2027-01-09', '13:00', 'Downtown Studio', 4500, 'Start the year with a relaxed two-hour intro. No experience needed.'],
  ]) {
    if (p3.events.includes(title)) continue;
    const r = await api('saveEvent', { data: { title, startDate: date, endDate: date, startTime: time, endTime: '21:00', location: loc, description: desc, active: true, ticketing: { enabled: true, gaPriceCents: price, maxAttendees: 60, audience: 'both' } } });
    if (r.ok) p3.events.push(title); else fail('event ' + title, r);
  }
  console.log('events:', p3.events.length);

  // ── promo codes ──
  for (const [code, type, value, until] of [['WELCOME10', 'percent', 10, null], ['FRIEND15', 'fixed', 1500, null], ['AUTUMN20', 'percent', 20, '2026-10-31']]) {
    if (p3.promos.includes(code)) continue;
    const r = await api('savePromoCode', { data: { code, discountType: type, discountValue: value, scope: 'all', maxUses: 100, validUntil: until, active: true } });
    if (r.ok) p3.promos.push(code); else fail('promo ' + code, r);
  }
  console.log('promos:', p3.promos.length);

  // ── gift cards (no recipient email, so nothing is sent) ──
  const gifts = [[5000, 'Emma', 'Happy birthday!', 'Olivia'], [7500, 'Noah', 'Enjoy your first month.', 'Sofia'], [10000, 'Amara', 'Thank you for everything.', 'Liam'], [2500, 'Chloe', 'A little something.', 'Mateo'], [15000, 'Hannah', 'Congratulations!', 'Jasmine']];
  for (let i = p3.gifts; i < gifts.length; i++) {
    const [amountCents, recipientName, message, fromName] = gifts[i];
    const r = await api('adminIssueGiftCard', { amountCents, recipientName, message, fromName });
    if (r.ok) p3.gifts++; else { fail('gift', r); break; }
  }
  console.log('gift cards:', p3.gifts);

  // ── store: storefront, products, cash sales ──
  if (!p3.store) { const r = await api('saveStorefront', { data: { name: 'Studio Boutique', active: true, commissionPct: 0 } }); if (r.ok) p3.store = r.id; else fail('storefront', r); }
  if (p3.store) {
    for (const [name, price, cat, qty] of [['Grip Aid (Liquid Chalk)', 2800, 'Grip', 40], ['Studio Yoga Mat', 6500, 'Gear', 15], ['Knee Pads (pair)', 3400, 'Gear', 22], ['Kronara Studio Tank', 4200, 'Apparel', 30], ['Insulated Water Bottle', 3000, 'Accessories', 25], ['Pole Dancer Grip Gloves', 1800, 'Grip', 35]]) {
      if (p3.products[name]) continue;
      const r = await api('saveMyStoreProduct', { storefrontId: p3.store, data: { name, priceCents: price, category: cat, inventoryQty: qty, trackInventory: true, pickupLocation: 'Downtown Studio' } });
      if (r.ok) p3.products[name] = r.id; else fail('product ' + name, r);
    }
    const ids = Object.values(p3.products);
    while (ids.length && p3.sales < Number(process.env.SEED_SALES || 16)) {
      const m = pick(members);
      const cart = [{ productId: pick(ids), qty: 1 + Math.floor(rnd() * 2) }]; if (rnd() < 0.3) cart.push({ productId: pick(ids), qty: 1 });
      const r = await api('counterSale', { method: 'cash', cart, buyerName: m.name, buyerEmail: '', memberId: m.id });
      if (r.ok) p3.sales++; else { fail('sale', r); break; }
    }
  }
  console.log('store products:', Object.keys(p3.products).length, '| sales:', p3.sales);

  // ── announcements + newsletter subscribers ──
  // Banners mention dates, so a refresh switches the old ones off and adds current ones.
  const BANNERS = process.env.SEED_BANNERS ? JSON.parse(process.env.SEED_BANNERS) : ['New Beginner 6-Week Series starts Wednesday 7 October. Spots are limited, so book early!', 'Reminder: Downtown Studio closes early on Friday 9 October for the instructor showcase rehearsal.'];
  const annNow = firstList(await api('getStudentAnnouncements'));
  for (const a of annNow) if (a.active && p3.ann.includes(a.body) && !BANNERS.includes(a.body)) {
    const r = await api('saveStudentAnnouncement', { data: { id: a.id, body: a.body, audience: a.audience, active: false } });
    if (r.ok === false) fail('retire banner', r);
  }
  for (const body of BANNERS) {
    if (p3.ann.includes(body)) continue;
    const r = await api('saveStudentAnnouncement', { data: { body, audience: 'both', active: true } });
    if (r.ok) p3.ann.push(body); else fail('announcement', r);
  }
  for (const m of members.slice(0, 14)) {
    const email = Object.keys(st.members).find(k => st.members[k] === m);
    if (!email || p3.subs.includes(email)) continue;
    const r = await api('addNewsletterSubscriber', { subEmail: email, subName: m.name });
    if (r.ok !== false) p3.subs.push(email); else fail('subscriber', r);
  }
  console.log('announcements:', p3.ann.length, '| newsletter subscribers:', p3.subs.length);

  // ── shift-swap board: instructors post shifts they need covered ──
  const posters = [['sarah.t@demo.kronara.app', 'Pole Foundations'], ['jessica.t@demo.kronara.app', 'Aerial Silks'], ['maya.t@demo.kronara.app', 'Strength & Spin'], ['alex.t@demo.kronara.app', 'Pole Flow']];
  for (const [email, cls] of posters) {
    if (p3.shifts >= Number(process.env.SEED_SHIFTS || 6)) break;
    for (let k = 0; k < 2 && p3.shifts < Number(process.env.SEED_SHIFTS || 6); k++) {
      const d = new Date(); d.setDate(d.getDate() + 3 + p3.shifts * 2);
      const r = await apiAs(email, '1234', 'postShift', { shifts: [{ location: 'Downtown Studio', shift_time: pick(['6:00 PM', '7:15 PM', '9:30 AM', '12:00 PM']), shift_date: ymd(d), class_name: cls, duration: 60, notes: pick(['Away that evening', 'Doctor appointment', 'Covering a workshop', '']), front_desk: false }] });
      if (r.ok !== false) p3.shifts++; else { fail('shift', r); break; }
    }
  }
  console.log('shift posts:', p3.shifts);

  // ── community feed (posted as members) ──
  const posts = ['Just landed my first invert today! Huge thanks to the Foundations crew.', 'Anyone up for a practice session after Saturday class?', 'The new aerial loft is gorgeous. Cannot wait for the showcase!', 'Reminder to stretch! Flexibility Flow on Sunday saved my hamstrings.', 'Lost a water bottle at Downtown on Tuesday, blue with stickers. Anyone seen it?'];
  for (let i = 0; i < posts.length; i++) {
    if (p3.feed.includes(i)) continue;
    const m = members[i]; if (!m || !m.pin) continue;
    const email = Object.keys(st.members).find(k => st.members[k] === m);
    const handle = m.name.toLowerCase().replace(/[^a-z]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 20);   // feed username: 3-20 chars, letters . _ -
    const fs = await apiAs(email, m.pin, 'm/feedSettings', { participate: true, displayName: handle });
    if (fs.ok === false) fail('feed settings ' + handle, fs);
    const r = await apiAs(email, m.pin, 'm/feedPost', { body: posts[i], audienceScope: 'whole_studio' });
    if (r.ok !== false) p3.feed.push(i); else fail('feed post', r);
  }
  console.log('feed posts:', p3.feed.length);

  saveState(st);
  console.log(fails.length ? '\nFAILURES (first few):\n' + fails.join('\n') : '\nno failures');
  await browser.close();
})().catch(e => { console.error('ERR', e.message); process.exit(1); });
