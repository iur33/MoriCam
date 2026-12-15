// Render independent, camera-free animated WebP previews from the same 3D poses
// and meshes that run in MoriCam. Only documentation assets are written.
const { chromium } = require('playwright');
const sharp = require('sharp');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '../public');
const folder = path.resolve(__dirname, '../docs/animals');
const width = 400;
const height = 264;
const count = 60;
const animals = ['tabby', 'shiba', 'panda', 'capybara'];

async function run() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
    args: ['--use-fake-device-for-media-stream'],
  });
  try {
    const page = await browser.newPage();
    await page.route('**/*', (route) => {
      const url = new URL(route.request().url());
      if (url.origin !== 'http://localhost') return route.abort();
      if (url.pathname === '/')
        return route.fulfill({ contentType: 'text/html', body: '<title>MoriCam</title>' });
      if (!url.pathname.endsWith('.js')) return route.abort();
      return route.fulfill({ path: path.join(root, url.pathname), contentType: 'text/javascript' });
    });
    await page.goto('http://localhost');
    await page.evaluate(async ({ width, height }) => {
      const { createStage } = await import('/animals.js');
      const { idlePose } = await import('/standby.js');
      const stage = createStage();
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const c = canvas.getContext('2d', { alpha: false });
      c.imageSmoothingQuality = 'high';
      const colors = [
        ['#a5d8c9', '#e6f0c3'],
        ['#ffd6af', '#fff0cc'],
        ['#c2d2ee', '#e7ebfa'],
        ['#edc7c1', '#ffe2bf'],
      ];
      function star(x, y, r) {
        c.beginPath();
        c.moveTo(x, y - r);
        for (let i = 0; i < 4; ++i) {
          const a = i * Math.PI / 2;
          c.quadraticCurveTo(x, y, x + r * Math.cos(a), y + r * Math.sin(a));
        }
        c.fill();
      }
      window.renderFrame = (i, t) => {
        const p = idlePose(t + [0.05, 1.68, 3.32, 2.35][i]);
        const g = c.createLinearGradient(0, 0, width, height);
        colors[i].forEach((color, k) => g.addColorStop(k, color));
        c.fillStyle = g;
        c.fillRect(0, 0, width, height);
        c.fillStyle = 'rgba(255,255,245,.33)';
        c.beginPath();
        c.arc(200, 128, 112, 0, 2 * Math.PI);
        c.fill();
        c.fillStyle = '#fffff2';
        star(59, 90, 14);
        star(80, 68, 6);
        star(333, 175, 17);
        star(351, 154, 7);
        c.save();
        c.translate(200, 235);
        c.scale(1, 0.13);
        const shadow = c.createRadialGradient(0, 0, 0, 0, 0, 78);
        shadow.addColorStop(0, '#34443440');
        shadow.addColorStop(1, '#34443400');
        c.fillStyle = shadow;
        c.fillRect(-78, -78, 156, 156);
        c.restore();
        const size = [250, 248, 269, 257][i];
        const y = [138, 138, 132, 136][i] + (p.y - 366) * 0.42;
        c.drawImage(stage.paint(i, p), 200 - size / 2, y - size / 2, size, size);
        return canvas.toDataURL('image/png').split(',')[1];
      };
    }, { width, height });
    fs.mkdirSync(folder, { recursive: true });
    for (let i = 0; i < animals.length; ++i) {
      const frames = [];
      for (let f = 0; f < count; ++f) {
        const png = await page.evaluate(([k, t]) => window.renderFrame(k, t), [i, 4*f/count]);
        frames.push(await sharp(Buffer.from(png, 'base64')).removeAlpha().raw().toBuffer());
      }
      const delay = frames.map((_, j) => Math.round((j + 1)*4000/count) - Math.round(j*4000/count));
      await sharp(Buffer.concat(frames), {
        raw: { width, height: height * count, channels: 3, pageHeight: height },
      }).webp({ loop: 0, delay, quality: 87, effort: 4 }).toFile(path.join(folder, animals[i]+'.webp'));
    }
  } finally {
    await browser.close();
  }
}
run().catch((error) => { console.error(error); process.exitCode = 1; });
