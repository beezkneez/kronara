const { chromium } = require('playwright');
const { spawn } = require('child_process');
const FF = require('ffmpeg-static');
const size = process.argv[2] || 'v'; const H = size === 's' ? 1080 : 1920; const FPS = 30;
const out = process.argv[3];
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: H } });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('requestfailed', r => errs.push('fail ' + r.url()));
  await p.goto('file:///' + __dirname.replace(/\\/g, '/') + '/comp.html?size=' + size); await p.evaluate(() => window.ready); await p.waitForTimeout(500);
  const total = await p.evaluate(() => window.TOTAL); const n = Math.round(total * FPS);
  const ff = spawn(FF, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-preset', 'slow', '-movflags', '+faststart', out]);
  for (let i = 0; i < n; i++) { await p.evaluate(s => { window.seek(s); }, i / FPS); const buf = await p.screenshot({ type: 'jpeg', quality: 93 }); if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r)); if ([60, 200, 300, 600, 1050, 1250].includes(i)) require('fs').writeFileSync(`f${size}${i}.jpg`, buf); }
  ff.stdin.end(); await new Promise(r => ff.on('close', r)); await b.close();
  console.log(size, 'seconds', total.toFixed(1), 'frames', n, 'errors', JSON.stringify(errs));
})();
