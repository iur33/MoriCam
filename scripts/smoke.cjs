const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
    args: [
      '--use-fake-device-for-media-stream',
      '--disable-background-timer-throttling',
      '--disable-backgrounding-occluded-windows',
      '--disable-renderer-backgrounding',
    ],
  });
  try {
    const ui = await browser.newPage({ viewport: { width: 1320, height: 850 } });
    const view = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    const errors = [];
    let modelRequests = 0;
    ui.on('request', (r) => {
      if (r.url().endsWith('/selfie.tflite')) modelRequests++;
    });
    for (const page of [ui, view]) {
      page.on('pageerror', (e) => errors.push(e.message));
      page.setDefaultTimeout(9000);
    }
    if (process.env.MORICAM_TEST_IMAGE) {
      await ui.route('**/fixture.jpg', (r) =>
        r.fulfill({
          path: path.resolve(process.env.MORICAM_TEST_IMAGE),
          contentType: 'image/jpeg',
        }),
      );
    }
    await ui.addInitScript(() => {
      window.mode = 'face';
      navigator.mediaDevices.getUserMedia = async () => {
        const im = new Image();
        im.src = '/fixture.jpg';
        await im.decode();
        const surface = document.createElement('canvas');
        surface.width = 1280;
        surface.height = 720;
        const c = surface.getContext('2d');
        function draw() {
          if (window.mode === 'stall') return;
          c.fillStyle = '#726c63';
          c.fillRect(0, 0, 1280, 720);
          if (window.mode === 'face') c.drawImage(im, 230, 0, 820, 1024);
          if (window.mode === 'two') {
            c.drawImage(im, 0, 0, 600, 750);
            c.drawImage(im, 640, 0, 600, 750);
          }
        }
        draw();
        setInterval(draw, 33);
        window.fakeStream = surface.captureStream(30);
        return window.fakeStream;
      };
    });
    await ui.goto(process.env.MORICAM_TEST_URL);
    await ui.waitForSelector('.pet');
    assert.equal(await ui.locator('.pet').count(), 4);
    await ui.waitForFunction(() => document.querySelector('#state').textContent === '效果演示');
    if (process.env.MORICAM_PREVIEW) await ui.screenshot({ path: process.env.MORICAM_PREVIEW });
    await ui.keyboard.press('4');
    await view.goto(await ui.locator('#drag').getAttribute('href'));
    const connected = 'canvas[data-mode="connected"][data-pet="3"]';
    await view.waitForSelector(connected);
    async function animated(page, selector) {
      const frame = () =>
        page.locator(selector).evaluate((c) => {
          const t = document.createElement('canvas');
          t.width = 64;
          t.height = 36;
          const x = t.getContext('2d');
          x.drawImage(c, 0, 0, 64, 36);
          const data = x.getImageData(0, 0, 64, 36).data;
          return [data[0], data[1], t.toDataURL()];
        });
      const a = await frame();
      await wait(540);
      const b = await frame();
      assert.ok(a[0] > 150 && a[1] > 190, 'expected standby backdrop');
      assert.notEqual(a[2], b[2], 'motion stopped');
    }
    if (process.env.MORICAM_TEST_IMAGE) {
      await ui.locator('#start').click();
      const live = async () =>
        ui.waitForFunction(() => document.querySelector('#state').textContent === '实时追踪');
      await live();
      assert.equal(modelRequests, 0, 'default mode must skip segmentation');
      for (const [name, red] of [['mint', 182], ['blue', 31], ['off', 114]]) {
        await ui.locator('[data-bg="' + name + '"]').click();
        await live();
        await ui.waitForFunction((red) => {
          const ctx = document.querySelector('#out').getContext('2d');
          return Math.abs(ctx.getImageData(2, 2, 1, 1).data[0] - red) < 8;
        }, red);
        if (name === 'blue' && process.env.MORICAM_BG_PREVIEW)
          await ui.screenshot({ path: process.env.MORICAM_BG_PREVIEW });
        console.log(name, 'background OK');
      }
      assert.equal(modelRequests, 1, 'presets share the same segmenter');
      for (const mode of ['blank', 'two', 'stall']) {
        await ui.evaluate((m) => (window.mode = m), mode);
        await ui.waitForFunction(() =>
          document.querySelector('#state').textContent.startsWith('动画待机'),
        );
        await animated(ui, '#out');
        await ui.evaluate(() => (window.mode = 'face'));
        await live();
        console.log(mode, 'standby and recovery OK');
      }
      // A missing model must never silently restore the room.
      await ui.route('**/selfie.tflite', (route) => route.abort());
      await ui.locator('[data-bg="blue"]').click();
      await ui.waitForFunction(() => document.querySelector('#state').textContent.includes('背景加载失败'));
      await animated(ui, '#out');
      await ui.locator('[data-bg="off"]').click();
      await live();
      console.log('model failure covered and manual recovery OK');
      await ui.keyboard.press('Escape');
      assert.equal(await ui.evaluate(() => window.fakeStream.getTracks()[0].readyState), 'ended');
    }
    await view.context().setOffline(true);
    await view.waitForSelector('canvas[data-mode="standby"][data-pet="3"]');
    await animated(view, 'canvas');
    await view.context().setOffline(false);
    await view.waitForSelector(connected);
    console.log('OBS page offline animation and recovery OK');
    await ui.close();
    await view.waitForSelector('canvas[data-mode="standby"][data-pet="3"]');
    await animated(view, 'canvas');
    console.log('controller closed, animated standby OK');
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
