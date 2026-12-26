// Refresh fake staff hours on the demo tenant so current pay periods have data (seed-2 only logs once a month).
// Run by YOU (it writes to the live demo):  SEED_HOURS_FROM=2026-12-03 node seed-hours-refresh.js   (from website-tools/)
// Same method as seed-2 step 5: each fake instructor logs their own lines through the app API. Aborts unless email test mode is ON.
const { open, loadState, wait } = require('./seedlib');
let seed = 20261226; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
const pick = a => a[Math.floor(rnd() * a.length)];
const ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const D = 'Downtown Studio';
const STAFF = [
  { email: 'sarah.t@demo.kronara.app', rate: 32, teaches: ['Pole Foundations', 'Flexibility Flow'] },
  { email: 'jessica.t@demo.kronara.app', rate: 38, teaches: ['Aerial Silks', 'Lyra Basics'] },
  { email: 'alex.t@demo.kronara.app', rate: 30, teaches: ['Pole Flow', 'Open Studio'] },
  { email: 'maya.t@demo.kronara.app', rate: 35, teaches: ['Pole Flow', 'Strength & Spin'] },
  { email: 'priya.t@demo.kronara.app', rate: 28, teaches: ['Strength & Spin', 'Flexibility Flow'] },
];
(async () => {
  const st = loadState();
  const { browser, api, apiAs } = await open('admin');
  const dbg = await api('debugEmail');
  if (!dbg.report.settings.testModeEnabled) throw new Error('email test mode is OFF - refusing');
  if (!process.env.SEED_HOURS_FROM) throw new Error('set SEED_HOURS_FROM=YYYY-MM-DD (the day after the last logged hours)');
  const [fy, fm, fd] = process.env.SEED_HOURS_FROM.split('-').map(Number);
  const start = new Date(fy, fm - 1, fd), end = new Date(); end.setDate(end.getDate() - 1);
  for (const s of STAFF) {
    const pin = (st.staffPins || {})[s.email] || '1234';
    let ok = 0, bad = null;
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      if (d.getMonth() === 11 && d.getDate() === 25) continue;   // studio closed Christmas Day
      if (rnd() > 0.55) continue;
      const nLines = 1 + Math.floor(rnd() * 3);
      const times = ['9:30 AM', '12:00 PM', '5:30 PM', '6:45 PM', '8:00 PM'].slice(0, nLines + 1);
      const lines = []; for (let k = 0; k < nLines; k++) lines.push({ classParty: pick(s.teaches), time: times[k], hours: pick([1, 1, 1.25, 1.5]), rate: s.rate });
      const r = await apiAs(s.email, pin, 'addEntriesBatch', { date: ymd(d), location: D, notes: '', lines });
      if (r && r.ok !== false) ok++; else { bad = r && r.reason; if (/credential|invalid/i.test(String(bad))) break; }
    }
    console.log(s.email.split('@')[0], 'days logged:', ok, bad ? '(last problem: ' + String(bad).slice(0, 80) + ')' : '');
    await wait(200);
  }
  await browser.close();
})().catch(e => { console.error('ERR', e.message); process.exit(1); });
