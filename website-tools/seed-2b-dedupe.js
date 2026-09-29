// Removes the accidentally doubled class schedule on the demo tenant (demo.kronara.app).
// Run by YOU (it writes to the live demo):   node C:/dev/kronara-website/website-tools/seed-2b-dedupe.js
// For every time slot that has two identical classes, KEEPS the lower id and removes the higher one:
// its bookings are cancelled first (emails are suppressed by test mode), then the class is deleted.
// The duplicate beginner series is removed as a whole. Re-running is harmless.
const { open, loadState, saveState, must } = require('./seedlib');

(async () => {
  const { browser, api } = await open('admin');
  const dbg = await api('debugEmail');
  if (!dbg.report.settings.testModeEnabled) throw new Error('email test mode is OFF - refusing to cancel bookings (notifications could send)');
  console.log('test mode ON - ok');

  const list = (await api('getAllClassSessions', { from: '2026-09-14', to: '2026-10-26' })).sessions || [];
  const key = s => [String(s.session_date).slice(0, 10), String(s.start_time).slice(0, 5), s.location, s.class_type_id, s.room].join('|');
  const groups = {};
  list.forEach(s => (groups[key(s)] = groups[key(s)] || []).push(s));

  const losers = [], keepSeries = new Set();
  for (const g of Object.values(groups)) {
    if (g.length < 2) continue;
    g.sort((a, b) => a.id - b.id);
    if (g[0].series_id) keepSeries.add(g[0].series_id);
    losers.push(...g.slice(1));
  }
  console.log('sessions:', list.length, '| duplicates to remove:', losers.length);
  if (!losers.length) { console.log('nothing to do'); await browser.close(); return; }

  const loserSeries = [...new Set(losers.map(s => s.series_id).filter(Boolean))];
  if (loserSeries.some(id => keepSeries.has(id))) throw new Error('a series appears on both sides of the duplicates - stopping so nothing is deleted wrongly');

  let gone = 0; const errs = [];
  // 1. plain classes
  for (const s of losers.filter(x => !x.series_id)) {
    const c = await api('cancelClassSession', { id: s.id, reason: 'Duplicate demo data' });
    if (!c.ok && !/already cancelled/i.test(c.reason || '')) { errs.push('cancel ' + s.id + ': ' + c.reason); continue; }
    const d = await api('deleteClassSession', { id: s.id });
    if (d.ok) gone++; else errs.push('delete ' + s.id + ': ' + d.reason);
    if (gone % 25 === 0 && gone) console.log('  removed', gone);
  }
  // 2. duplicate series (whole course)
  for (const id of loserSeries) {
    const c = await api('cancelCourseSeries', { id, reason: 'Duplicate demo data' });
    if (!c.ok && !/already cancelled|not found/i.test(c.reason || '')) { errs.push('cancel series ' + id + ': ' + c.reason); continue; }
    const d = await api('deleteCourseSeries', { id });
    if (d.ok) { gone += losers.filter(x => x.series_id === id).length; console.log('  removed duplicate series', id); } else errs.push('delete series ' + id + ': ' + d.reason);
  }

  const after = (await api('getAllClassSessions', { from: '2026-09-14', to: '2026-10-26' })).sessions || [];
  console.log('removed:', gone, '| sessions now:', after.length, '(expected 123)');
  if (errs.length) console.log('ERRORS (first few):\n' + errs.slice(0, 6).join('\n'));
  await browser.close();
})().catch(e => { console.error('ERR', e.message); process.exit(1); });
