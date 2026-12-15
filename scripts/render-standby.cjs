// Optional authoring tool. Rebuild the OBS fallback sheets from the procedural
// meshes with Playwright + Chromium. No real camera or image inputs are used.
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../public');
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
    args: ['--use-fake-device-for-media-stream'],
  });
  try {
    const page = await browser.newPage();
    await page.route('**/*', async (route) => {
      const url = new URL(route.request().url());
      if (url.origin !== 'http://localhost') return route.abort();
      if (url.pathname === '/')
        return route.fulfill({ contentType: 'text/html', body: '<title>MoriCam</title>' });
      if (!url.pathname.endsWith('.js')) return route.abort();
      return route.fulfill({ path: path.join(root, url.pathname), contentType: 'text/javascript' });
    });
    await page.goto('http://localhost');
    await page.evaluate(async () => {
      const { createStage } = await import('/animals.js');
      window.stage = createStage();
      window.pose = (await import('/standby.js')).idlePose;
    });
    const folder = path.join(root, 'idle');
    fs.mkdirSync(folder, { recursive: true });
    for (let pet = 0; pet < 4; pet++) {
      const encoded = await page.evaluate((i) => {
        const sheet = document.createElement('canvas');
        const size = 384;
        sheet.width = size * 8;
        sheet.height = size * 6;
        const c = sheet.getContext('2d');
        c.imageSmoothingQuality = 'high';
        for (let k = 0; k < 48; k++) {
          const tile = window.stage.paint(i, window.pose(k / 12));
          c.drawImage(tile, (k % 8) * size, Math.floor(k / 8) * size, size, size);
        }
        return sheet.toDataURL('image/webp', 0.945).split(',')[1];
      }, pet);
      fs.writeFileSync(path.join(folder, pet + '.webp'), Buffer.from(encoded, 'base64'));
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
