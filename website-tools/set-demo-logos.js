// Gives the demo tenant (demo.kronara.app) a see-through Kronara logo that blends into the bar:
// dark letters for light themes, light letters for dark themes (Staff -> Look & feel -> Logo / Logo for dark themes).
// Clears the member-app-only logo so the member app follows those two.
// NOTE: brand settings only save for a Kronara operator (superuser); with the demo admin login the
// brand step is skipped, so set brandLogoUrl / brandLogoUrlDark to the uploaded /nl-img/<id> URLs another way.
// Run by YOU (it writes to the live demo):  node set-demo-logos.js   (from website-tools/)
const fs = require('fs'), path = require('path');
const { open } = require('./seedlib');
(async () => {
  const { browser, api } = await open('admin');
  const up = async f => {
    const r = await api('uploadNewsletterImage', { mime: 'image/png', dataB64: fs.readFileSync(path.join(__dirname, 'demo-assets', f)).toString('base64'), name: f });
    if (!r || !r.ok) throw new Error('upload ' + f + ': ' + JSON.stringify(r).slice(0, 160)); return r.url;
  };
  const light = await up('kronara-logo-light-bar.png'), dark = await up('kronara-logo-dark-bar.png');
  const s = await api('saveAdminSettings', { settings: { brandLogoUrl: light, brandLogoUrlDark: dark } });
  console.log('brand logos:', s && s.ok !== false ? 'saved' : JSON.stringify(s).slice(0, 160));
  const p = await api('saveStudioPreferences', { data: { memberAppLogoUrl: '' } });
  console.log('member app logo cleared:', p && p.ok !== false ? 'yes' : JSON.stringify(p).slice(0, 160));
  await browser.close();
})().catch(e => { console.error('ERR', e.message); process.exit(1); });
