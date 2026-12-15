import { background, idlePose } from './standby.js';

const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d', { alpha: false });
const key = location.hash.slice(1);
let id = '',
  last = 0,
  pet = 0,
  idle = true;

// OBS may disable WebGL. Preload compressed, camera-free animation frames
// while the server is available. Decode only the current animal on demand.
const sheets = [0, 1, 2, 3].map((i) => {
  const img = new Image();
  img.src = '/idle/' + i + '.webp';
  return img;
});
function standby() {
  const t = Date.now() / 1000;
  const frame = Math.floor(t * 12) % 48;
  const im = sheets[pet];
  background(ctx);
  canvas.dataset.mode = 'standby';
  canvas.dataset.pet = String(pet);
  if (!im.naturalWidth) return;
  const size = im.naturalWidth / 8;
  const p = idlePose(frame / 12),
    r = p.size * 1.48;
  ctx.drawImage(
    im,
    (frame % 8) * size,
    Math.floor(frame / 8) * size,
    size,
    size,
    p.x - r,
    p.y - r,
    2 * r,
    2 * r,
  );
}
standby();
setInterval(() => {
  if (idle || performance.now() - last > 850) {
    idle = true;
    standby();
  }
}, 1000 / 12);

async function pull() {
  let delay = 0;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 1800);
  const start = performance.now();
  try {
    const res = await fetch('/latest', {
      headers: { 'X-Mori-Key': key, 'X-Frame': id },
      cache: 'no-store',
      signal: controller.signal,
    });
    if (!res.ok) throw Error();
    id = res.headers.get('X-Frame');
    if (res.status === 204) {
      idle = true;
      standby();
    } else {
      const im = await createImageBitmap(await res.blob());
      try {
        if (performance.now() - start > 850) return;
        const choice = res.headers.get('X-Mori-Pet');
        if (/^[0-3]$/.test(choice)) pet = Number(choice);
        ctx.drawImage(im, 0, 0, 1280, 720);
        canvas.dataset.mode = 'connected';
        canvas.dataset.pet = String(pet);
        last = performance.now();
        idle = false;
      } finally {
        im.close();
      }
    }
  } catch {
    idle = true;
    standby();
    delay = 900;
  } finally {
    clearTimeout(timeout);
    setTimeout(pull, delay);
  }
}
pull();
