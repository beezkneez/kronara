const { chromium } = require('playwright');
const { pathToFileURL } = require('url');
const path = require('path');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
  await p.goto(pathToFileURL(path.join(__dirname, 'og-card.html')).href); await p.waitForTimeout(1000);
  await p.screenshot({ path: '../docs/assets/og-image.png' }); await b.close();
})();
