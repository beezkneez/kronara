// Phase 2 of seeding the demo tenant (demo.kronara.app): members, passes, class schedule, bookings, staff hours.
// Run by YOU (it writes to the live demo):   node seed-2-people-and-schedule.js     (from website-tools/)
// Safe to re-run: it checks what exists first. Aborts unless email test mode is ON.
// Fake member emails use example.com (a reserved domain that can never receive mail).
const crypto = require('crypto');
const { open, loadState, saveState, wait, must } = require('./seedlib');

const pw = () => 'Kr-' + crypto.randomBytes(6).toString('base64url').replace(/[-_]/g, 'x') + '7'; // app requires a digit
let seed = 20260929; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
const pick = a => a[Math.floor(rnd() * a.length)];
const ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const firstList = r => Object.values(r || {}).find(Array.isArray) || [];

const MEMBERS = ['Olivia Bennett', 'Noah Fischer', 'Amara Okafor', 'Liam Tremblay', 'Sofia Marquez', 'Ethan Nakamura', 'Chloe Dubois', 'Mateo Alvarez',
  'Hannah Kowalski', 'Jasmine Patel', 'Lucas Bergstrom', 'Zoe Whitfield', 'Isla MacLeod', 'Daniel Osei', 'Maya Rossi', 'Owen Hartley', 'Nadia Haddad',
  'Ruby Castellanos', 'Felix Andersson', 'Talia Brooks', 'Marcus Lindqvist', 'Aiko Tanaka', 'Grace Donnelly', 'Rafael Costa', 'Leila Rahimi',
  'Henry Beaumont', 'Imogen Clarke', 'Kwame Mensah'];
const CHILDREN = [['Ella Bennett', 0, '2015-04-02'], ['Theo Fischer', 1, '2014-09-18'], ['Mia Marquez', 4, '2016-01-25']];
// pass per member index
const passFor = i => i < 12 ? 'Unlimited Monthly' : i < 18 ? '8 Classes / Month' : i < 24 ? '10-Class Pack' : i < 26 ? '5-Class Pack' : i === 26 ? 'Single Drop-In' : null;

const STAFF = [ // existing demo instructors
  { email: 'sarah.t@demo.kronara.app', name: 'Sarah Mitchell', rate: 32, teaches: ['Pole Foundations', 'Flexibility Flow'] },
  { email: 'jessica.t@demo.kronara.app', name: 'Jessica Chen', rate: 38, teaches: ['Aerial Silks', 'Lyra Basics'] },
  { email: 'alex.t@demo.kronara.app', name: 'Alex Rivera', rate: 30, teaches: ['Pole Flow', 'Open Studio'] },
  { email: 'maya.t@demo.kronara.app', name: 'Maya Thompson', rate: 35, teaches: ['Pole Flow', 'Strength & Spin'] },
  { email: 'priya.t@demo.kronara.app', name: 'Priya Anand', rate: 28, teaches: ['Strength & Spin', 'Flexibility Flow'] },
];

// weekly timetable: [weekday 0=Sun, "HH:MM", class type, location, room, instructor index]
const D = 'Downtown Studio', K = 'Kingsway Studio';
const TIMETABLE = [
  [1, '18:00', 'Pole Foundations', D, 'Pole Room', 0], [1, '19:15', 'Aerial Silks', D, 'Aerial Loft', 1],
  [2, '09:30', 'Flexibility Flow', D, 'Pole Room', 4], [2, '18:00', 'Pole Flow', D, 'Pole Room', 2], [2, '19:15', 'Lyra Basics', D, 'Aerial Loft', 1], [2, '18:30', 'Strength & Spin', K, 'Flow Room', 3],
  [3, '12:00', 'Strength & Spin', D, 'Pole Room', 4], [3, '18:30', 'Pole Foundations', D, 'Pole Room', 0], [3, '19:45', 'Aerial Silks', D, 'Aerial Loft', 1],
  [4, '17:30', 'Pole Flow', D, 'Pole Room', 3], [4, '18:45', 'Flexibility Flow', D, 'Pole Room', 0], [4, '18:30', 'Flexibility Flow', K, 'Flow Room', 4],
  [5, '09:30', 'Strength & Spin', D, 'Pole Room', 3], [5, '17:30', 'Open Studio', D, 'Pole Room', 2],
  [6, '10:00', 'Pole Foundations', D, 'Pole Room', 0], [6, '11:15', 'Aerial Silks', D, 'Aerial Loft', 1], [6, '12:30', 'Lyra Basics', D, 'Aerial Loft', 1], [6, '10:00', 'Strength & Spin', K, 'Flow Room', 4],
  [0, '10:00', 'Flexibility Flow', D, 'Pole Room', 4], [0, '11:00', 'Open Studio', D, 'Aerial Loft', 2],
];
// The schedule window. Refresh the demo later by passing a new Monday, e.g.
//   SEED_START=2026-11-16 SEED_WEEKS=8 SEED_SERIES=2026-12-09 node seed-2-people-and-schedule.js
// (two weeks back and the rest forward, so the dashboard always has today's classes).
const WEEKS = Number(process.env.SEED_WEEKS || 6);
const ymdToDate = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const START = process.env.SEED_START ? ymdToDate(process.env.SEED_START) : new Date(2026, 8, 14);   // a Monday
const firstOnOrAfter = wd => { const d = new Date(START); while (d.getDay() !== wd) d.setDate(d.getDate() + 1); return d; };

(async () => {
  const st = loadState(); st.members = st.members || {}; st.staffPins = st.staffPins || {}; st.samples = st.samples || {};
  const { browser, api, apiAs } = await open('admin');
  const fails = []; const fail = (what, r) => { if (fails.length < 6) fails.push(what + ': ' + JSON.stringify(r).slice(0, 160)); };

  const dbg = await api('debugEmail');
  if (!dbg.report.settings.testModeEnabled) throw new Error('email test mode is OFF - refusing to seed (run seed-1 first)');
  console.log('test mode ON - ok');
  st.classTypes = st.classTypes || {}; st.passes = st.passes || {};
  if (!st.classTypes['Pole Flow'] || !st.passes['Unlimited Monthly']) throw new Error('seed-1 state missing - run seed-1-foundation.js first');

  // ── 1. members ──
  const existingMembers = firstList(await api('getMembersList'));
  const byEmail = new Map(existingMembers.map(m => [String(m.email || '').toLowerCase(), m.id]));
  let created = 0;
  for (let i = 0; i < MEMBERS.length; i++) {
    const name = MEMBERS[i]; const [f, l] = name.toLowerCase().split(' ');
    const email = `${f}.${l}@example.com`.replace(/[^a-z.@]/g, '');
    if (st.members[email] && st.members[email].id) continue;
    let id = byEmail.get(email); let pin = st.members[email] && st.members[email].pin;
    if (!id) {
      pin = pin || pw();
      const r = await api('adminSaveMember', { data: { name, email, pin, phone: '', sendWelcome: false, marketingOptIn: i % 3 !== 0, dateOfBirth: `${1978 + (i * 7) % 24}-0${1 + i % 9}-${10 + i % 18}` } });
      if (!r.ok) { fail('member ' + name, r); continue; }
      id = r.id; created++; if (!st.samples.member) st.samples.member = r;
    }
    st.members[email] = { id, pin, name, idx: i };
  }
  console.log('members created:', created, '| total tracked:', Object.keys(st.members).length);
  const byIdx = Object.values(st.members).sort((a, b) => a.idx - b.idx);

  // children
  st.children = st.children || [];
  for (const [name, parentIdx, dob] of CHILDREN) {
    if (st.children.includes(name) || !byIdx[parentIdx]) continue;
    const r = await api('addChildForMember', { parentMemberId: byIdx[parentIdx].id, name, dateOfBirth: dob });
    if (r.ok) st.children.push(name); else fail('child ' + name, r);
  }
  console.log('children:', st.children.length);

  // ── 2. passes ──
  st.granted = st.granted || {};
  let grants = 0;
  for (const m of byIdx) {
    // On a refresh (SEED_START), passes are renewed once per month so members can book this month's classes.
    const gKey = process.env.SEED_START ? m.id + '@' + ymd(new Date()).slice(0, 7) : m.id;
    const pn = passFor(m.idx); if (!pn || st.granted[gKey]) continue;
    const r = await api('adminGrantPass', { memberId: m.id, productId: st.passes[pn], reason: 'Demo data' });
    if (r.ok) { st.granted[gKey] = pn; grants++; } else fail('grant ' + m.idx, r);
  }
  console.log('passes granted:', grants);
  saveState(st);

  // ── 3. schedule ──
  const from = ymd(START), toD = new Date(START); toD.setDate(toD.getDate() + WEEKS * 7); const to = ymd(toD);
  const haveSess = firstList(await api('getAllClassSessions', { from, to }));
  const sessKey = s => `${String(s.sessionDate || s.session_date).slice(0, 10)}|${String(s.startTime || s.start_time || '').slice(0, 5)}|${s.location || ''}|${s.classTypeId || s.class_type_id}`;
  const have = new Set(haveSess.map(sessKey));
  let made = 0;
  for (const [wd, time, cls, loc, room, ii] of TIMETABLE) {
    const first = firstOnOrAfter(wd);
    const probe = `${ymd(first)}|${time}|${loc}|${st.classTypes[cls]}`;
    if (have.has(probe)) continue;
    const r = await api('scheduleClass', { data: { classTypeId: st.classTypes[cls], startDate: ymd(first), startTime: time, location: loc, room, instructorEmail: STAFF[ii].email, repeat: 'weekly', count: WEEKS, force: true } });
    if (r.ok) { made++; if (!st.samples.schedule) st.samples.schedule = r; } else fail(`schedule ${cls} ${time}`, r);
  }
  // beginner 6-week series, next Wednesday
  const seriesStart = process.env.SEED_SERIES ? ymdToDate(process.env.SEED_SERIES) : new Date(2026, 9, 7);   // a Wednesday
  if (!have.has(`${ymd(seriesStart)}|20:30|${D}|${st.classTypes['Beginner 6-Week Series']}`)) {
    const r = await api('scheduleClass', { data: { classTypeId: st.classTypes['Beginner 6-Week Series'], startDate: ymd(seriesStart), startTime: '20:30', location: D, room: 'Pole Room', instructorEmail: STAFF[0].email, count: 6, force: true } });
    if (r.ok) made++; else fail('series', r);
  }
  console.log('schedule rows created:', made);

  // ── 4. bookings ──
  const sessions = firstList(await api('getAllClassSessions', { from, to }));
  st.bookedSessions = st.bookedSessions || {};
  const pool = byIdx.map(m => m.id); let booked = 0, waitl = 0, skipped = 0, sessDone = 0;
  const todayStr = ymd(new Date());
  for (const s of sessions) {
    if (st.bookedSessions[s.id] && !process.env.SEED_REBOOK) continue;
    const cap = s.capacity || 10; const date = s.sessionDate || s.session_date;
    const past = String(date).slice(0, 10) < todayStr;
    const fill = past ? 0.45 + rnd() * 0.5 : 0.25 + rnd() * 0.65;
    let n = Math.max(2, Math.round(cap * fill)); if (rnd() < 0.08) n = cap + 2;   // a few full classes with a waitlist
    const shuffled = [...pool].sort(() => rnd() - 0.5).slice(0, Math.min(n, pool.length));
    for (const mid of shuffled) {
      let r = await api('adminAddToClass', { sessionId: s.id, memberId: mid, scope: 'single' });
      // A class their pass doesn't cover (e.g. before this month's renewal): let them in, recorded as demo data.
      if (r && r.needsPayment) r = await api('adminAddToClass', { sessionId: s.id, memberId: mid, scope: 'single', payment: { method: 'nopay', reason: 'Demo data' } });
      if (!r.ok) { fail('book', r); continue; }
      if (!st.samples.book) st.samples.book = r;
      if (r.status === 'waitlisted' || r.waitlisted) waitl++; else if (r.skipped) skipped++; else booked++;
    }
    st.bookedSessions[s.id] = true; sessDone++;
    if (sessDone % 20 === 0) { console.log('  booked sessions:', sessDone, '/', sessions.length); saveState(st); }
  }
  console.log('sessions filled:', sessDone, '| bookings ~', booked, '| waitlisted', waitl);
  saveState(st);

  // ── 5. staff hours (each instructor logs their own; one login attempt each, skipped if PIN unknown) ──
  st.hoursDone = st.hoursDone || {};
  for (const s of STAFF) {
    const hoursKey = s.email + '@' + ymd(new Date()).slice(0, 7);
    if (st.hoursDone[hoursKey] || (!process.env.SEED_START && st.hoursDone[s.email])) continue;
    const pin = st.staffPins[s.email] || '1234';
    let ok = 0, bad = null;
    for (let back = 1; back <= 42; back++) {
      const d = new Date(); d.setDate(d.getDate() - back);
      if (rnd() > 0.55) continue;                              // ~4 working days a week
      const lines = []; const nLines = 1 + Math.floor(rnd() * 3);
      const times = ['9:30 AM', '12:00 PM', '5:30 PM', '6:45 PM', '8:00 PM'].slice(0, nLines + 1);
      for (let k = 0; k < nLines; k++) lines.push({ classParty: pick(s.teaches), time: times[k], hours: pick([1, 1, 1.25, 1.5]), rate: s.rate });
      const r = await apiAs(s.email, pin, 'addEntriesBatch', { date: ymd(d), location: D, notes: '', lines });
      if (r.ok !== false) ok++;
      else { bad = r.reason; if (/credential|invalid/i.test(String(bad))) break; }
    }
    if (ok) st.hoursDone[hoursKey] = ok; else fail('hours ' + s.name, { reason: bad });
    console.log('hours', s.name, '->', ok, 'days logged');
    await wait(200);
  }

  saveState(st);
  console.log(fails.length ? '\nFAILURES (first few):\n' + fails.join('\n') : '\nno failures');
  await browser.close();
})().catch(e => { console.error('ERR', e.message); process.exit(1); });
