// Phase 1 of seeding the demo tenant (demo.kronara.app) through the app's own admin API.
// Run by YOU (it writes to the live demo):   node website-tools/seed-1-foundation.js
// Order matters: email test mode is switched ON and verified before anything else is created.
const { open, loadState, saveState, must } = require('./seedlib');

const CLASS_TYPES = [
  // name, kind, category, duration, capacity, price $, color, description
  ['Pole Foundations',       'dropin', 'Pole',         60, 14, 24, '#C17F33', 'Build strength and confidence with the core pole moves.'],
  ['Pole Flow',              'dropin', 'Pole',         60, 12, 24, '#D9AE68', 'Link moves into smooth, musical sequences.'],
  ['Aerial Silks',           'dropin', 'Aerial',       75, 10, 28, '#6FBF8E', 'Climbs, wraps and drops on the silks.'],
  ['Lyra Basics',            'dropin', 'Aerial',       60,  8, 28, '#4F9DA6', 'Introduction to the aerial hoop.'],
  ['Flexibility Flow',       'dropin', 'Conditioning', 60, 16, 20, '#8C7AE6', 'Slow, deep stretching for splits and backbends.'],
  ['Strength & Spin',        'dropin', 'Conditioning', 45, 16, 20, '#E0736F', 'Conditioning circuit with a spinning-pole finish.'],
  ['Open Studio',            'dropin', 'Practice',     90,  8, 12, '#8792A2', 'Book a pole or apparatus for your own practice.'],
  ['Beginner 6-Week Series', 'course', 'Series',       60, 12,  0, '#B8914A', 'Six weeks from first spin to your first full routine.'],
];
const PASSES = [
  // name, kind, credits, validityDays, price $, interval, description
  ['Unlimited Monthly', 'membership', null, null, 139, 'month', 'Unlimited classes, billed monthly.'],
  ['8 Classes / Month', 'membership',    8, null,  99, 'month', 'Eight class credits every month.'],
  ['10-Class Pack',     'pack',         10,  120, 195, null,    'Ten credits, valid for 120 days.'],
  ['5-Class Pack',      'pack',          5,   60, 105, null,    'Five credits, valid for 60 days.'],
  ['Single Drop-In',    'dropin',        1,   30,  24, null,    'One class, no commitment.'],
  ['Open Studio Pass',  'pack',          4,   60,  40, null,    'Four open-studio practice sessions.'],
];

(async () => {
  const st = loadState();
  st.prev = { testModeEnabled: false, testModeAllowedEmails: '' };
  const { browser, api } = await open('admin');

  // 1. email safety first
  const cur = await api('debugEmail');
  console.log('test mode before:', cur.report.settings.testModeEnabled);
  must(await api('saveAdminSettings', { settings: { testModeEnabled: true, testModeAllowedEmails: '' } }), 'enable test mode');
  const chk = await api('debugEmail');
  if (!chk.report.settings.testModeEnabled) throw new Error('test mode did not switch on - stopping before creating anything');
  console.log('test mode ON');

  // 2. locations (rename the placeholders)
  const L = (await api('getLocations')).locations;
  const names = { 1: 'Downtown Studio', 2: 'Kingsway Studio' };
  for (const l of L) {
    if (names[l.id] && l.name !== names[l.id]) must(await api('updateLocation', { locationId: l.id, name: names[l.id] }), 'rename location ' + l.id);
  }
  st.locations = Object.values(names);
  console.log('locations:', st.locations.join(', '));

  // 3. rooms
  const haveRooms = ((await api('getRooms')).rooms || []).map(r => r.name + '|' + r.location);
  for (const [name, location] of [['Pole Room', 'Downtown Studio'], ['Aerial Loft', 'Downtown Studio'], ['Flow Room', 'Kingsway Studio']]) {
    if (!haveRooms.includes(name + '|' + location)) must(await api('saveRoom', { data: { name, location } }), 'room ' + name);
  }
  console.log('rooms ok');

  // 4. class types
  st.classTypes = st.classTypes || {};
  const haveCT = (await api('getClassTypes')).classTypes || [];
  for (const [name, kind, category, dur, cap, price, color, description] of CLASS_TYPES) {
    let id = (haveCT.find(c => c.name === name) || {}).id;
    if (!id) {
      const aerial = name.includes('Aerial') || name.includes('Lyra');
      id = must(await api('saveClassType', { data: {
        name, kind, category, defaultDurationMin: dur, defaultCapacity: cap,
        defaultLocation: 'Downtown Studio', defaultRoom: aerial ? 'Aerial Loft' : 'Pole Room',
        color, perClassPriceCents: price * 100, coursePriceCents: kind === 'course' ? 15000 : undefined, description,
      } }), 'class type ' + name).id;
    }
    st.classTypes[name] = id;
  }
  console.log('class types:', Object.keys(st.classTypes).length);

  // 5. pass products: archive the $0 placeholders (reversible), add ours
  const existing = (await api('getPassProducts')).products || [];
  st.archivedPlaceholders = st.archivedPlaceholders || [];
  for (const p of existing) {
    if (!PASSES.some(x => x[0] === p.name) && p.is_active !== false) {
      must(await api('setPassProductActive', { id: p.id, active: false }), 'archive ' + p.id);
      st.archivedPlaceholders.push(p.id);
    }
  }
  st.passes = st.passes || {};
  for (const [name, kind, credits, validityDays, price, interval, description] of PASSES) {
    let id = (existing.find(p => p.name === name) || {}).id;
    if (!id) {
      id = must(await api('savePassProduct', { data: {
        name, kind, credits, validityDays, priceCents: price * 100,
        billingInterval: interval, billingIntervalCount: 1, description, isSelfServe: true, isActive: true,
      } }), 'pass ' + name).id;
    }
    st.passes[name] = id;
  }
  console.log('passes:', Object.keys(st.passes).length, '| archived placeholders:', st.archivedPlaceholders.length);

  saveState(st);
  await browser.close();
})().catch(e => { console.error('ERR', e.message); process.exit(1); });
