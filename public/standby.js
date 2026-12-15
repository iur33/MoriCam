// The preview and the OBS fallback share the same scene and motion.
const W = 1280,
  H = 720;
const bg = document.createElement('canvas');
bg.width = W;
bg.height = H;
function makeBg() {
  const c = bg.getContext('2d'),
    grad = c.createLinearGradient(100, 0, 960, H);
  grad.addColorStop(0, '#b6dbcd');
  grad.addColorStop(1, '#f6efbf');
  c.fillStyle = grad;
  c.fillRect(0, 0, W, H);
  c.fillStyle = '#fcffe851';
  c.beginPath();
  c.arc(640, 375, 311, 0, Math.PI * 2);
  c.fill();
  for (const [x, y, r] of [
    [238, 226, 32],
    [289, 280, 12],
    [993, 450, 39],
    [1080, 178, 14],
    [311, 548, 16],
    [1035, 397, 13],
  ]) {
    c.fillStyle = '#ffffe9';
    c.beginPath();
    c.moveTo(x, y - r);
    c.quadraticCurveTo(x + r * 0.12, y - r * 0.11, x + r, y);
    c.quadraticCurveTo(x + r * 0.12, y + r * 0.11, x, y + r);
    c.quadraticCurveTo(x - r * 0.12, y + r * 0.11, x - r, y);
    c.quadraticCurveTo(x - r * 0.12, y - r * 0.11, x, y - r);
    c.fill();
  }
  c.save();
  c.translate(640, 651);
  c.scale(1, 0.11);
  const shade = c.createRadialGradient(0, 0, 0, 0, 0, 205);
  shade.addColorStop(0, '#34543937');
  shade.addColorStop(1, '#34543900');
  c.fillStyle = shade;
  c.fillRect(-205, -205, 410, 410);
  c.restore();
}

makeBg();
export function background(ctx) {
  ctx.drawImage(bg, 0, 0);
}

// All frequencies are multiples of the base so the 4-second cycle loops cleanly.
export function idlePose(t) {
  const a = (t * Math.PI) / 2;
  const blink = Math.pow(Math.max(0, Math.cos(a - 1.35)), 115);
  return {
    x: 640,
    y: 366 + 7 * Math.sin(2 * a),
    size: 244,
    yaw: 0.33 * Math.sin(a),
    pitch: 0.085 * Math.cos(2 * a + 0.25),
    roll: 0.085 * Math.sin(a - 0.3),
    l: blink,
    r: blink,
    jaw: Math.max(0, 0.18 * Math.sin(5 * a) * Math.sin(a) + 0.06),
    brow: 0.26 + 0.22 * Math.sin(2 * a),
    smile: 0.32,
  };
}
