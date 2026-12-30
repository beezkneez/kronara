// Seeds spin-demo.kronara.app with a believable spin studio, through the app's own admin API:
// a ride room with a 24-bike layout, ride types, passes, instructors, riders, five weeks of
// classes, bookings spread across the bikes, and instructor hours for payroll.
// Run by YOU or Claude (it writes to the live spin demo, nothing else):
//   SEED_BASE=https://spin-demo.kronara.app SEED_STATE=seed-spin.json node seed-spin.js
// Needs the admin session from:  node login-session.js https://spin-demo.kronara.app spin-admin
// Safe to re-run: it checks what exists first. Email test mode is switched ON before anything is
// created, and it stops if that fails. Fake emails use example.com (can never receive mail).
// Instructor passwords are random and kept only in shots-out/seed-spin.json (git-ignored).
const crypto = require('crypto');
const { open, loadState, saveState, wait, must, BASE } = require('./seedlib');
if (!/spin-demo\.kronara\.app/.test(BASE)) { console.error('Refusing: set SEED_BASE=https://spin-demo.kronara.app'); process.exit(1); }

const pw = () => 'Kr-' + crypto.randomBytes(6).toString('base64url').replace(/[-_]/g, 'x') + '7';
let seed = 20261230; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
const pick = a => a[Math.floor(rnd() * a.length)];
const ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const firstList = r => Object.values(r || {}).find(Array.isArray) || [];

const LOC = 'Downtown Ride Studio', ROOM = 'Ride Room';
// 4 rows x 6 bikes, numbered from the front-left; bike 22 is out of service.
const LAYOUT = { word: 'Bike', rows: 4, cols: 6, spots: [] };
for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) { const n = r * 6 + c + 1; LAYOUT.spots.push({ n, r, c, out: n === 22 }); }
const BIKES = LAYOUT.spots.filter(s => !s.out).length;   // 23

const CLASS_TYPES = [
  // name, duration, capacity, price $, colour, description
  ['Rhythm Ride',    45, BIKES, 26, '#D4AF5F', 'Ride to the beat: choreographed climbs and sprints set to a big playlist.'],
  ['HIIT Climb',     45, BIKES, 26, '#E0736F', 'Hard intervals and heavy climbs. Bring a towel.'],
  ['Endurance 60',   60, BIKES, 28, '#4F9DA6', 'A steady hour in your aerobic zone to build your base.'],
  ['Beginner Spin',  45, BIKES, 22, '#6FBF8E', 'Bike set-up, cadence and resistance, taught slowly. Perfect first ride.'],
  ['Recovery Ride',  30, BIKES, 18, '#8C7AE6', 'Easy spin and a long stretch for tired legs.'],
];
const PASSES = [
  // name, kind, credits, validityDays, price $, interval, description
  ['Unlimited Rides',  'membership', null, null, 159, 'month', 'Ride as often as you like, billed monthly.'],
  ['8 Rides / Month',  'membership',    8, null, 119, 'month', 'Eight rides every month.'],
  ['10-Ride Pack',     'pack',         10,  120, 219, null,    'Ten rides, valid for 120 days.'],
  ['Intro: 3 Rides',   'pack',          3,   30,  39, null,    'New riders only: three rides in your first month.'],
  ['Single Ride',      'dropin',        1,   30,  26, null,    'One ride, no commitment.'],
];
const STAFF = [
  { email: 'kai.brennan@example.com',   name: 'Kai Brennan',   rate: 45, teaches: ['Rhythm Ride', 'HIIT Climb'] },
  { email: 'tessa.morales@example.com', name: 'Tessa Morales', rate: 42, teaches: ['Rhythm Ride', 'Beginner Spin'] },
  { email: 'devon.price@example.com',   name: 'Devon Price',   rate: 48, teaches: ['HIIT Climb', 'Endurance 60'] },
  { email: 'lena.hoffman@example.com',  name: 'Lena Hoffman',  rate: 40, teaches: ['Recovery Ride', 'Endurance 60', 'Beginner Spin'] },
];
const RIDERS = ['Olivia Bennett', 'Noah Fischer', 'Amara Okafor', 'Liam Tremblay', 'Sofia Marquez', 'Ethan Nakamura', 'Chloe Dubois', 'Mateo Alvarez',
  'Hannah Kowalski', 'Jasmine Patel', 'Lucas Bergstrom', 'Zoe Whitfield', 'Isla MacLeod', 'Daniel Osei', 'Maya Rossi', 'Owen Hartley', 'Nadia Haddad',
  'Ruby Castellanos', 'Felix Andersson', 'Talia Brooks', 'Marcus Lindqvist', 'Aiko Tanaka', 'Grace Donnelly', 'Rafael Costa', 'Leila Rahimi',
  'Henry Beaumont', 'Imogen Clarke', 'Kwame Mensah', 'Priya Shah', 'Caleb Morrison', 'Elena Petrova', 'Jonah Fitzgerald', 'Sienna Laurent',
  'Arjun Mehta', 'Freya Lindgren', 'Gabriel Santos'];
const passFor = i => i < 14 ? 'Unlimited Rides' : i < 22 ? '8 Rides / Month' : i < 30 ? '10-Ride Pack' : i < 34 ? 'Intro: 3 Rides' : 'Single Ride';

// weekly timetable: [weekday 0=Sun, "HH:MM", class type, instructor index]
const TIMETABLE = [
  [1, '06:00', 'HIIT Climb', 2], [1, '12:00', 'Rhythm Ride', 1], [1, '17:30', 'Rhythm Ride', 0], [1, '18:45', 'Recovery Ride', 3],
  [2, '06:00', 'Endurance 60', 2], [2, '17:30', 'HIIT Climb', 0], [2, '18:45', 'Beginner Spin', 1],
  [3, '06:00', 'Rhythm Ride', 0], [3, '12:00', 'HIIT Climb', 2], [3, '17:30', 'Rhythm Ride', 1], [3, '18:45', 'Endurance 60', 3],
  [4, '06:00', 'HIIT Climb', 2], [4, '17:30', 'Rhythm Ride', 0], [4, '18:45', 'Recovery Ride', 3],
  [5, '06:00', 'Rhythm Ride', 1], [5, '12:00', 'Endurance 60', 2], [5, '17:00', 'HIIT Climb', 0],
  [6, '08:00', 'Rhythm Ride', 0], [6, '09:15', 'HIIT Climb', 2], [6, '10:30', 'Beginner Spin', 1],
  [0, '09:00', 'Endurance 60', 3], [0, '10:30', 'Recovery Ride', 3],
];
const WEEKS = Number(process.env.SEED_WEEKS || 6);
const ymdToDate = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const START = process.env.SEED_START ? ymdToDate(process.env.SEED_START) : new Date(2026, 11, 14);   // Monday 14 Dec 2026
const firstOnOrAfter = wd => { const d = new Date(START); while (d.getDay() !== wd) d.setDate(d.getDate() + 1); return d; };

(async () => {
  const st = loadState(); st.riders = st.riders || {}; st.staff = st.staff || {};
  const { browser, api, apiAs } = await open('spin-admin');
  const fails = []; const fail = (what, r) => { if (fails.length < 8) fails.push(what + ': ' + JSON.stringify(r).slice(0, 180)); };

  // 1. email safety first
  const before = await api('debugEmail');
  if (st.prevTestMode === undefined) st.prevTestMode = !!before.report.settings.testModeEnabled;
  must(await api('saveAdminSettings', { settings: { testModeEnabled: true, testModeAllowedEmails: '' } }), 'enable test mode');
  if (!(await api('debugEmail')).report.settings.testModeEnabled) throw new Error('test mode did not switch on - stopping before creating anything');
  console.log('email test mode ON'); saveState(st);

  // 2. location + room with the bike layout
  const L = (await api('getLocations')).locations || [];
  if (!L.some(l => l.name === LOC)) {
    const first = L.find(l => l.name === 'Anywhere') || L[0];
    must(await api('updateLocation', { locationId: first.id, name: LOC }), 'rename location');
  }
  let room = ((await api('getRooms')).rooms || []).find(r => r.name === ROOM && r.location === LOC);
  if (!room) { must(await api('saveRoom', { data: { name: ROOM, location: LOC } }), 'room'); room = ((await api('getRooms')).rooms || []).find(r => r.name === ROOM && r.location === LOC); }
  must(await api('saveRoomSpotLayout', { id: room.id, layout: LAYOUT }), 'bike layout');
  console.log('room', ROOM, 'with', LAYOUT.spots.length, 'bikes (1 out of service)');

  // 3. ride types
  st.classTypes = st.classTypes || {};
  const haveCT = (await api('getClassTypes')).classTypes || [];
  for (const [name, dur, cap, price, color, description] of CLASS_TYPES) {
    let id = (haveCT.find(c => c.name === name) || {}).id;
    if (!id) id = must(await api('saveClassType', { data: { name, kind: 'dropin', category: 'Spin', defaultDurationMin: dur, defaultCapacity: cap,
      defaultLocation: LOC, defaultRoom: ROOM, color, perClassPriceCents: price * 100, description } }), 'class type ' + name).id;
    st.classTypes[name] = id;
  }
  console.log('ride types:', Object.keys(st.classTypes).length);

  // 4. passes
  st.passes = st.passes || {};
  const haveP = (await api('getPassProducts')).products || [];
  for (const [name, kind, credits, validityDays, price, interval, description] of PASSES) {
    let id = (haveP.find(p => p.name === name) || {}).id;
    if (!id) id = must(await api('savePassProduct', { data: { name, kind, credits, validityDays, priceCents: price * 100,
      billingInterval: interval, billingIntervalCount: 1, description, isSelfServe: true, isActive: true } }), 'pass ' + name).id;
    st.passes[name] = id;
  }
  console.log('passes:', Object.keys(st.passes).length); saveState(st);

  // 5. instructors (random passwords, kept only in the git-ignored state file)
  for (const s of STAFF) {
    if (st.staff[s.email]) continue;
    const pin = pw();
    const r = await api('addStaffMember', { data: { name: s.name, email: s.email, pin, type: 'Employee' } });
    if (r.ok) st.staff[s.email] = { pin }; else fail('staff ' + s.name, r);
    const pr = await api('saveStaffPayRate', { targetEmail: s.email, label: 'Rides', keywords: 'ride, spin, climb', rate: s.rate });
    if (!pr.ok) fail('pay rate ' + s.name, pr);
  }
  console.log('instructors:', Object.keys(st.staff).length); saveState(st);

  // 6. riders + passes
  const existing = new Map(firstList(await api('getMembersList')).map(m => [String(m.email || '').toLowerCase(), m.id]));
  for (let i = 0; i < RIDERS.length; i++) {
    const name = RIDERS[i]; const [f, l] = name.toLowerCase().split(' ');
    const email = `${f}.${l}@example.com`.replace(/[^a-z.@]/g, '');
    if (st.riders[email]) continue;
    let id = existing.get(email), pin = null;
    if (!id) {
      pin = pw();
      const r = await api('adminSaveMember', { data: { name, email, pin, phone: '', sendWelcome: false, marketingOptIn: i % 3 !== 0 } });
      if (!r.ok) { fail('rider ' + name, r); continue; }
      id = r.id;
    }
    st.riders[email] = { id, pin, idx: i };
    const g = await api('adminGrantPass', { memberId: id, productId: st.passes[passFor(i)], reason: 'Demo data' });
    if (!g.ok) fail('grant ' + name, g);
  }
  console.log('riders:', Object.keys(st.riders).length); saveState(st);

  // 7. schedule
  const from = ymd(START), toD = new Date(START); toD.setDate(toD.getDate() + WEEKS * 7); const to = ymd(toD);
  const have = new Set(firstList(await api('getAllClassSessions', { from, to })).map(s => `${String(s.sessionDate || s.session_date).slice(0, 10)}|${String(s.startTime || s.start_time || '').slice(0, 5)}|${s.classTypeId || s.class_type_id}`));
  let made = 0;
  for (const [wd, time, cls, ii] of TIMETABLE) {
    const first = firstOnOrAfter(wd);
    if (have.has(`${ymd(first)}|${time}|${st.classTypes[cls]}`)) continue;
    const r = await api('scheduleClass', { data: { classTypeId: st.classTypes[cls], startDate: ymd(first), startTime: time, location: LOC, room: ROOM,
      instructorEmail: STAFF[ii].email, repeat: 'weekly', count: WEEKS, force: true } });
    if (r.ok) made++; else fail(`schedule ${cls} ${time}`, r);
  }
  console.log('weekly classes created:', made);

  // 8. bookings, then spread riders across the room (people favour the back rows and the aisle bikes)
  const sessions = firstList(await api('getAllClassSessions', { from, to }));
  st.booked = st.booked || {};
  const pool = Object.values(st.riders).map(r => r.id);
  const todayStr = ymd(new Date());
  const usable = LAYOUT.spots.filter(s => !s.out);
  const weight = s => 1 + s.r * 0.35 + (s.c === 0 || s.c === 5 ? 0.4 : 0) + (s.c === 2 || s.c === 3 ? 0.25 : 0);
  let done = 0, bookings = 0;
  for (const s of sessions) {
    if (st.booked[s.id]) continue;
    const date = String(s.sessionDate || s.session_date).slice(0, 10);
    if (/Christmas/i.test(s.closedReason || '')) continue;
    const past = date < todayStr, early = /^06|^12/.test(String(s.startTime || s.start_time));
    let fill = past ? 0.55 + rnd() * 0.4 : 0.35 + rnd() * 0.55; if (early) fill *= 0.8;
    let n = Math.max(4, Math.round(BIKES * fill)); if (!past && rnd() < 0.12) n = BIKES;   // some sold-out rides
    const riders = [...pool].sort(() => rnd() - 0.5).slice(0, Math.min(n, pool.length));
    for (const mid of riders) {
      let r = await api('adminAddToClass', { sessionId: s.id, memberId: mid, scope: 'single' });
      if (r && r.needsPayment) r = await api('adminAddToClass', { sessionId: s.id, memberId: mid, scope: 'single', payment: { method: 'nopay', reason: 'Demo data' } });
      if (r && r.ok) bookings++; else fail('book', r);
    }
    // spread: weighted shuffle of bikes, then move each rider onto theirs
    const map = await api('getSessionSpots', { sessionId: s.id });
    if (map.ok && map.on) {
      const order = [...usable].map(b => ({ n: b.n, k: Math.pow(rnd(), 1 / weight(b)) })).sort((a, b) => b.k - a.k).map(b => b.n);
      const people = (map.spots || []).filter(x => x.bookingId).map(x => x.bookingId);
      for (let i = 0; i < people.length; i++) await api('setSessionSpot', { sessionId: s.id, bookingId: people[i], spot: order[i] });
    }
    st.booked[s.id] = true; done++;
    if (done % 15 === 0) { console.log('  classes filled:', done, '/', sessions.length); saveState(st); }
  }
  console.log('classes filled:', done, '| bookings:', bookings); saveState(st);

  // 9. instructor hours for payroll (each instructor logs their own past rides)
  st.hours = st.hours || {};
  const sinceStart = Math.ceil((new Date() - START) / 86400000);
  for (const [ii, s] of STAFF.entries()) {
    if (st.hours[s.email] || !st.staff[s.email]) continue;
    // Admin-added staff start on a temporary password that opens only the
    // change screen: choose their own first, as a new hire would.
    if (!st.staff[s.email].own) {
      const np = pw();
      const c = await apiAs(s.email, st.staff[s.email].pin, 'changePin', { newPin: np, currentPin: st.staff[s.email].pin });
      if (c.ok) { st.staff[s.email] = { pin: np, own: true }; saveState(st); } else { fail('password ' + s.name, c); continue; }
    }
    let ok = 0;
    for (let back = 1; back <= sinceStart; back++) {
      const d = new Date(); d.setDate(d.getDate() - back);
      const mine = TIMETABLE.filter(t => t[0] === d.getDay() && t[3] === ii);
      if (!mine.length || /-12-25$/.test(ymd(d))) continue;
      const lines = mine.map(([, time, cls]) => {
        const [h, m] = time.split(':').map(Number);
        const label = (h % 12 || 12) + ':' + String(m).padStart(2, '0') + (h < 12 ? ' AM' : ' PM');
        return { classParty: cls, time: label, hours: CLASS_TYPES.find(c => c[0] === cls)[1] / 60, rate: s.rate };
      });
      const r = await apiAs(s.email, st.staff[s.email].pin, 'addEntriesBatch', { date: ymd(d), location: LOC, notes: '', lines });
      if (r.ok !== false) ok++; else { fail('hours ' + s.name, r); break; }
    }
    if (ok) st.hours[s.email] = ok; console.log('hours', s.name, '->', ok, 'days');
    await wait(150);
  }

  // 10. the shift board: instructors post rides they can't make, colleagues pick some up
  if (!st.shiftsPosted) {
    const notes = ['Away that weekend, can anyone take it?', 'Dentist, sorry! Happy to swap.', 'Family thing, would love cover.', 'Travelling, back the week after.', 'Need this one covered, thanks!'];
    const posted = [];
    const fmtT = t => { const [h, m] = t.split(':').map(Number); return (h % 12 || 12) + ':' + String(m).padStart(2, '0') + (h < 12 ? ' AM' : ' PM'); };
    const today = new Date();
    for (const [ii, s] of STAFF.entries()) {
      const mine = TIMETABLE.filter(t => t[3] === ii);
      const shifts = [];
      for (let k = 0; k < 3 && shifts.length < 2; k++) {
        const t = mine[(k * 2 + ii) % mine.length]; const d = new Date(today); d.setDate(d.getDate() + 2 + ii * 3 + k * 5);
        while (d.getDay() !== t[0]) d.setDate(d.getDate() + 1);
        if (/-12-25$|-01-01$/.test(ymd(d))) continue;
        shifts.push({ location: LOC, shift_time: fmtT(t[1]), shift_date: ymd(d), notes: notes[(ii + k) % notes.length], class_name: t[2], duration: CLASS_TYPES.find(c => c[0] === t[2])[1] / 60, front_desk: false });
      }
      const r = await apiAs(s.email, st.staff[s.email].pin, 'postShift', { shifts });
      if (r.ok) posted.push(...shifts.map(x => ({ ...x, by: s.email }))); else fail('post shifts ' + s.name, r);
    }
    console.log('shifts posted:', posted.length);
    // a few picked up by someone else
    const months = [...new Set(posted.map(x => x.shift_date.slice(0, 7)))];
    let open = [];
    for (const m of months) { const r = await api('getShiftPosts', { month: +m.slice(5), year: +m.slice(0, 4) }); open = open.concat(Object.values(r || {}).find(Array.isArray) || []); }
    open = open.filter(x => x.status === 'open');
    let claimed = 0;
    for (const x of open.slice(0, 3)) {
      const taker = STAFF.find(s => s.email !== String(x.poster_email || x.posted_by || '').toLowerCase() && st.staff[s.email]);
      const r = await apiAs(taker.email, st.staff[taker.email].pin, 'claimShift', { shiftId: x.id });
      if (r.ok) claimed++; else fail('claim', r);
    }
    console.log('picked up:', claimed);
    st.shiftsPosted = posted.length;
  }

  saveState(st);
  console.log(fails.length ? '\nFAILURES (first few):\n' + fails.join('\n') : '\nno failures');
  await browser.close();
})().catch(e => { console.error('ERR', e.message); process.exit(1); });
