import { background, idlePose } from './standby.js';
import { createBackdrop } from './backdrop.js';
import { createStage, pets } from './animals.js';
import { initTracking, pose } from './tracking.js';
const $ = (s) => document.querySelector(s),
  out = $('#out'),
  ctx = out.getContext('2d', { alpha: false }),
  W = 1280,
  H = 720;
const cam = document.createElement('video'),
  frame = document.createElement('canvas'),
  sample = document.createElement('canvas');
cam.playsInline = true;
cam.muted = true;
frame.width = W;
frame.height = H;
sample.width = 512;
sample.height = 288;
const raw = frame.getContext('2d', { alpha: false }),
  input = sample.getContext('2d', { willReadFrequently: true });
const key = location.hash.slice(1);
let stage,
  tracking,
  watching = false,
  sending = false,
  viewURL = '',
  pet = 0,
  phase = 'demo',
  epoch = 0,
  stream = null,
  prev = null,
  good = 0,
  lastVideo = -1,
  lastFresh = 0,
  count = 0,
  countAt = 0,
  eco = false,
  lastMsg = '',
  loopId,
  heartbeat,
  failed = false;
const params = { size: 100, x: 0, y: 0 },
  idle = { pitch: 0, yaw: 0, roll: 0, l: 0, r: 0, jaw: 0, smile: 0.15, brow: 0 };
const api = (path, body, animal = pet) =>
  fetch('/' + path, {
    method: 'POST',
    headers: { 'X-Mori-Key': key, 'X-Mori-Pet': String(animal) },
    body,
    cache: 'no-store',
  });
function error(m) {
  $('#fail').hidden = !m;
  $('#fail').textContent = m || '';
}
const toggle = $('#direct');
let direct = 'unavailable', nativeWindows = false;
toggle.onclick = async () => {
  toggle.disabled = true;
  try {
    const r = await api('direct/' + (direct === 'on' ? 'stop' : 'start'));
    if (!r.ok) throw Error();
    await ping();
  } catch {
    error('切换直连失败，请先检查本机服务。');
    toggle.disabled = false;
  }
};
function updateWatch(v) {
  watching = v;
  $('#connected').classList.toggle('live', v);
  const available = direct !== 'unavailable';
  toggle.hidden = $('#directHelp').hidden = !available;
  if (available) {
    $('#guideText').textContent = '接入说明';
    toggle.disabled = direct === 'starting' || !stage || phase === 'closed';
    toggle.classList.toggle('stop', direct === 'on');
    toggle.textContent = direct === 'on' ? '停止虚拟摄像头' :
      direct === 'starting' ? '正在连接…' : '启动虚拟摄像头';
    if (nativeWindows) {
      toggle.title = '只在本次使用期间启用 MoriCam 虚拟摄像头';
      $('#directHelp').textContent = '在主界面点「启动虚拟摄像头」，然后在腾讯会议的视频设置里选择名称以 MoriCam 开头的摄像头。无需安装 OBS。请先预览动画，再按需开启实体摄像头。点「停止虚拟摄像头」可移除本次设备。';
      $('#how ol').hidden = $('#copy').hidden = true;
      $('#connection').textContent = direct === 'on' ? '已启动 · 请在会议设置中选择 MoriCam' :
        direct === 'failed' ? '启动失败，请检查 Windows 相机权限和 MoriCam 组件' :
        direct === 'starting' ? '正在启动 Windows 虚拟摄像头…' : 'Windows 11 原生虚拟摄像头';
      return;
    }
    $('#connection').textContent = direct === 'on' ? '直连中 · 请在会议预览选择 OBS Virtual Camera' :
      direct === 'failed' ? '直连失败，请检查 OBS 相机扩展后重试' :
      v ? '纯净输出已连接' : '直连需启用 OBS 相机扩展，无需打开 OBS';
    return;
  }
  $('#connection').textContent = v ? '纯净输出已连接' : '等待 OBS 连接';
}
async function ping() {
  try {
    const r = await api('status');
    if (!r.ok) throw Error();
    const data = await r.json();
    viewURL = data.view;
    $('#drag').href = viewURL.replace(
      'view.html#',
      'view.html?layer-name=MoriCam&layer-width=1280&layer-height=720#',
    );
    nativeWindows = data.platform === 'windows';
    direct = data.direct || 'unavailable';
    if (nativeWindows && direct !== 'unavailable') {
      $('#quit p').textContent = '退出会停止虚拟摄像头并移除本次设备。';
      $('#how .fine').textContent = '保持 MoriCam 控制窗口打开。默认显示真实背景，虚拟背景也可能漏抠。';
    }
    updateWatch(data.watch);
    if (failed) {
      failed = false;
      error('');
    }
  } catch {
    direct = 'unavailable';
    updateWatch(false);
    failed = true;
    error('未连接到本机服务，请重新启动 MoriCam。');
  }
}
// Avoid JPEG work without a viewer. Ignore encodes from a previous camera session.
let outputGeneration = 0;
function publish() {
  if (!watching || sending || phase === 'closed') return;
  sending = true;
  const e = epoch,
    generation = outputGeneration,
    currentPet = pet;
  out.toBlob(
    async (b) => {
      try {
        if (e === epoch && generation === outputGeneration && b) await api('publish', b, currentPet);
      } catch {
        // The output page switches to its local animation until the link recovers.
      } finally {
        sending = false;
      }
    },
    'image/jpeg',
    0.9,
  );
}
function choose(i) {
  pet = i;
  document.querySelectorAll('.pet').forEach((a, k) => {
    a.classList.toggle('selected', i === k);
    a.setAttribute('aria-pressed', i === k);
  });
}
function quality(v) {
  eco = v;
  $('#eco').classList.toggle('active', v);
  $('#smooth').classList.toggle('active', !v);
}
let backdrop = null;
let mode = 'off';
let loadingBackdrop = false;
let backdropFailed = false;

function describeBackground() {
  if (phase !== 'live') {
    if (phase !== 'loading') $('#tip').textContent = mode === 'off'
      ? '开启后仅在本机处理画面。追踪中断时，动物会自动进入待机动画。'
      : '开启摄像头后生效。人像分割在本机运行，边缘可能漏出实景。';
    return;
  }
  $('#tip').textContent = mode === 'off'
    ? '失去追踪或检测到多人时，切换为动画。当前显示真实背景。'
    : '本机替换背景，边缘可能漏出实景。建议关闭会议软件的背景特效。';
}

async function loadModel(name) {
  const response = await fetch('/vendor/' + name, { headers: { 'X-Mori-Key': key } });
  if (!response.ok) throw Error('模型加载失败，首次使用需联网访问 Google 模型存储。请检查网络后重试。');
  return new Uint8Array(await response.arrayBuffer());
}

async function prepareBackdrop() {
  if (loadingBackdrop || backdrop || mode === 'off' || phase !== 'live') return;
  loadingBackdrop = true;
  try {
    const result = await createBackdrop(W, H, await loadModel("selfie.tflite"));
    if (mode === 'off' || phase !== 'live') result.close();
    else backdrop = result;
  } catch (err) {
    if (mode !== 'off' && phase === 'live') backdropFailed = true;
    console.error(err);
  } finally {
    loadingBackdrop = false;
  }
}

function releaseBackdrop() {
  backdrop?.close();
  backdrop = null;
  backdropFailed = false;
}

function selectBackground(next) {
  if (next === mode && !backdropFailed) return;
  mode = next;
  outputGeneration++;
  for (const button of document.querySelectorAll('[data-bg]')) {
    const selected = button.dataset.bg === mode;
    button.classList.toggle('active', selected);
    button.setAttribute('aria-pressed', String(selected));
  }
  if (mode === 'off' || backdropFailed) releaseBackdrop();
  if (phase === 'live') {
    cover('切换背景');
    api('clear').catch(() => {});
    prepareBackdrop();
  }
  describeBackground();
}

// These controls affect only the local preview and composed output.
function controls() {
  pets.forEach((p, i) => {
    const btn = document.createElement('button');
    btn.className = 'pet';
    btn.style.background = p.color;
    const image = new Image();
    image.alt = '';
    image.src = stage
      .paint(i, { ...idle, yaw: i % 2 ? -0.11 : 0.11, roll: i % 2 ? 0.05 : -0.05 })
      .toDataURL();
    btn.append(image, p.name);
    btn.onclick = () => choose(i);
    $('.animals').append(btn);
  });
  choose(0);
  for (const [k, title, min, max] of [
    ['size', '头套大小', 88, 145],
    ['x', '左右位置', -18, 18],
    ['y', '上下位置', -18, 18],
  ]) {
    const label = document.createElement('label'),
      slider = document.createElement('input'),
      read = document.createElement('output');
    slider.type = 'range';
    slider.min = min;
    slider.max = max;
    slider.value = params[k];
    slider.id = k;
    slider.setAttribute('aria-label', title);
    label.append(title, slider, read);
    $('#sliders').append(label);
    slider.oninput = () => {
      const n = +slider.value;
      params[k] = n;
      read.value = (k !== 'size' && n > 0 ? '+' : '') + n + '%';
      const pos = ((n - min) / (max - min)) * 100;
      slider.style.background =
        'linear-gradient(to right,#236449 ' + pos + '%,#dce4d9 ' + pos + '%)';
    };
    slider.oninput();
  }
  $('#reset').onclick = () => {
    for (const k in params) {
      const el = $('#' + k);
      el.value = k === 'size' ? 100 : 0;
      el.oninput();
    }
  };
  for (const button of document.querySelectorAll('[data-bg]'))
    button.onclick = () => selectBackground(button.dataset.bg);
  $('#eco').onclick = () => quality(true);
  $('#smooth').onclick = () => quality(false);
  $('#start').onclick = () => (phase === 'live' || phase === 'loading' ? stop() : start());
  $('#source').onchange = () => {
    if (phase === 'live') start();
  };
  $('#mirror').onchange = () => {
    out.style.transform = $('#mirror').checked && phase === 'live' ? 'scaleX(-1)' : '';
  };
  $('#guide').onclick = () => $('#how').showModal();
  $('#exit').onclick = () => $('#quit').showModal();
  document
    .querySelectorAll('dialog .close')
    .forEach((b) => (b.onclick = () => b.closest('dialog').close()));
  $('#end').onclick = async () => {
    stop();
    phase = 'closed';
    clearTimeout(loopId);
    clearInterval(heartbeat);
    $('#quit').close();
    cover('已停止');
    await api('exit').catch(() => {});
    $('main').textContent = 'MoriCam 已退出。可以关闭此窗口。';
    $('footer').hidden = true;
    toggle.disabled = $('#exit').disabled = $('#guide').disabled = true;
  };
  for (const b of [$('#copy'), $('#copy2')])
    b.onclick = async () => {
      if (!viewURL) await ping();
      if (!viewURL) return;
      try {
        await navigator.clipboard.writeText(viewURL);
        b.textContent = '已复制 ✓';
        setTimeout(() => (b.textContent = '复制 OBS 地址'), 2000);
      } catch {
        window.prompt('复制以下本机地址', viewURL);
      }
    };
  $('#drag').onclick = (e) => {
    e.preventDefault();
    $('#drag').textContent = '按住鼠标，拖到 OBS 里';
    setTimeout(() => ($('#drag').textContent = '⠿　拖到 OBS 预览区'), 2300);
  };
  $('#testView').onclick = () => {
    if (viewURL) window.open(viewURL, '_blank', 'noopener,noreferrer');
  };
  window.addEventListener('keydown', (e) => {
    if (
      e.metaKey ||
      e.ctrlKey ||
      e.altKey ||
      e.repeat ||
      $('dialog[open]') ||
      e.target.tagName === 'SELECT'
    )
      return;
    if (/^[1-4]$/.test(e.key)) choose(+e.key - 1);
    if (e.code === 'Escape' && (phase === 'live' || phase === 'loading')) stop();
  });
  window.addEventListener('pagehide', () => {
    stop();
    api('clear').catch(() => {});
  });
}
function status(s, live = false) {
  if (lastMsg === s) return;
  lastMsg = s;
  $('#state').textContent = s;
  $('#dot').classList.toggle('live', live);
}
function cover(reason) {
  // Draw a full opaque frame before attempting any WebGL work.
  background(ctx);
  if (stage) {
    try {
      head(idlePose(Date.now() / 1000));
    } catch {
      /* Keep the camera covered if the GPU is lost. */
    }
  }
  status('动画待机 · ' + reason);
  hideNotice();
  prev = null;
  good = 0;
}
function hideNotice() {
  $('#onstage').hidden = true;
}
function head(p) {
  const tex = stage.paint(pet, p),
    r = (p.size * params.size) / 100;
  const dx = (p.size * params.x) / 100,
    dy = (p.size * params.y) / 100;
  const cx = p.x + dx,
    cy = p.y + dy;
  ctx.drawImage(tex, cx - 1.48 * r, cy - 1.48 * r, r * 2.96, r * 2.96);
}
function standby() {
  background(ctx);
  head(idlePose(Date.now() / 1000));
}
function demo() {
  hideNotice();
  status(phase === 'demo' ? '效果演示' : '摄像头已关闭');
  standby();
}
async function refreshDevices() {
  if (!navigator.mediaDevices) return;
  const list = (await navigator.mediaDevices.enumerateDevices()).filter(
    (d) => d.kind === 'videoinput' && d.deviceId && !/OBS Virtual Camera|MoriCam/i.test(d.label),
  );
  const el = $('#source'),
    id = stream?.getVideoTracks()[0]?.getSettings().deviceId || el.value;
  el.replaceChildren(new Option('默认摄像头', ''));
  list.forEach((d, k) => el.add(new Option(d.label || '摄像头 ' + (k + 1), d.deviceId)));
  if (list.some((x) => x.deviceId === id)) el.value = id;
}
function release() {
  releaseBackdrop();
  const s = stream;
  stream = null;
  if (s) s.getTracks().forEach((t) => t.stop());
  cam.srcObject = null;
  raw.clearRect(0, 0, W, H);
  input.clearRect(0, 0, sample.width, sample.height);
}
function stop() {
  ++epoch;
  release();
  phase = 'paused';
  cover('摄像头已关闭');
  $('#mirror').onchange();
  $('#start span').textContent = '开启摄像头';
  $('#start').classList.remove('stop');
  $('#safe').textContent = '摄像头已关闭 · 仅显示演示动画';
  describeBackground();
  $('#source').disabled = false;
  api('clear').catch(() => {});
}
async function start() {
  const e = ++epoch,
    id = $('#source').value;
  release();
  phase = 'loading';
  cover('正在准备追踪…');
  error('');
  $('#start span').textContent = '取消开启';
  $('#start').classList.add('stop');
  $('#source').disabled = true;
  $('#safe').textContent = '正在准备本机摄像头';
  $('#tip').textContent = '只请求摄像头权限，不访问麦克风。';
  try {
    if (!tracking)
      tracking = loadModel("face.task").then(initTracking).catch((err) => {
        tracking = null;
        throw err;
      });
    const detector = await tracking;
    if (e !== epoch) return;
    const s = await navigator.mediaDevices.getUserMedia({
      video: {
        ...(id ? { deviceId: { exact: id } } : { facingMode: 'user' }),
        width: { ideal: W },
        height: { ideal: H },
        frameRate: { ideal: 30 },
      },
      audio: false,
    });
    if (e !== epoch) {
      s.getTracks().forEach((t) => t.stop());
      return;
    }
    stream = s;
    const track = s.getVideoTracks()[0];
    if (/OBS Virtual Camera|MoriCam/i.test(track.label))
      throw Error('请选用实体摄像头，避免画面循环。');
    track.onended = () => {
      if (e === epoch) {
        stop();
        error('摄像头已断开。');
      }
    };
    cam.srcObject = s;
    await cam.play();
    if (e !== epoch) return;
    lastVideo = -1;
    lastFresh = performance.now();
    prev = null;
    good = 0;
    tracker = detector;
    phase = 'live';
    $('#source').disabled = false;
    $('#mirror').onchange();
    $('#start span').textContent = '关闭摄像头';
    $('#safe').textContent = '单人追踪 · 按 Esc 停止采集';
    describeBackground();
    prepareBackdrop();
    refreshDevices().catch(() => {});
  } catch (ex) {
    if (e !== epoch) return;
    stop();
    const messages = {
      NotAllowedError: '摄像头权限未开启，请检查浏览器与系统隐私设置。',
      NotReadableError: '摄像头正在被其他程序使用或无法读取。',
      NotFoundError: '找不到摄像头，请连接设备后重试。',
      OverconstrainedError: '所选摄像头不可用，请切换设备。',
    };
    error(messages[ex.name] || '启动失败：' + ex.message);
    console.error(ex);
    refreshDevices().catch(() => {});
  }
}
let tracker;
function live(now) {
  // MediaStream currentTime may keep advancing when a camera stops delivering frames.
  const decoded = cam.getVideoPlaybackQuality?.().totalVideoFrames;
  const stamp = decoded > 0 ? decoded : cam.currentTime;
  if (
    cam.readyState < 2 ||
    !cam.videoWidth ||
    stamp === lastVideo ||
    stream?.getVideoTracks()[0]?.muted
  ) {
    if (now - lastFresh > 300) cover('等待摄像头画面');
    else return false;
    return true;
  }
  lastVideo = stamp;
  lastFresh = now;
  const ratio = Math.max(W / cam.videoWidth, H / cam.videoHeight),
    cw = ratio * cam.videoWidth,
    ch = ratio * cam.videoHeight;
  raw.drawImage(cam, (W - cw) / 2, (H - ch) / 2, cw, ch);
  input.drawImage(frame, 0, 0, sample.width, sample.height);
  const p = pose(tracker.detectForVideo(sample, now), W, H, prev);
  if (p.reason) {
    cover(p.reason);
    return true;
  }
  if (mode !== 'off' && (!backdrop || backdropFailed)) {
    cover(backdropFailed ? '背景加载失败，请检查网络后重选' : '正在准备虚拟背景');
    return true;
  }
  prev = p;
  if (++good < 3) {
    standby();
    status('动画待机 · 正在定位');
    return true;
  }
  let scene = frame;
  if (mode !== 'off') {
    scene = backdrop.paint(frame, now, mode);
    if (!scene) {
      cover('等待人像分割');
      return true;
    }
  }
  hideNotice();
  status('实时追踪', true);
  // The detection and composite always use the very same input frame.
  // An opaque underlay remains behind the head at all sizes and offsets.
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, H);
  ctx.ellipse(p.x, p.y, p.size * 0.84, p.size * 0.91, -p.roll, 0, 2 * Math.PI);
  ctx.clip('evenodd');
  ctx.drawImage(scene, 0, 0);
  ctx.restore();
  ctx.fillStyle = pets[pet].fur;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, p.size * 0.84 + 1, p.size * 0.91 + 1, -p.roll, 0, 2 * Math.PI);
  ctx.fill();
  head(p);
  return true;
}
function tick() {
  if (phase === 'closed') return;
  const now = performance.now(),
    fps = phase === 'live' ? (eco ? 15 : 30) : eco ? 12 : 24;
  try {
    let did = true;
    if (phase === 'live') did = live(now);
    else if (phase === 'loading') cover('正在准备追踪…');
    else demo();
    if (did) {
      publish();
      count++;
    }
    if (now - countAt >= 1000) {
      $('#fps').textContent = '720p  ·  ' + Math.round((count * 1000) / (now - countAt)) + ' FPS';
      countAt = now;
      count = 0;
    }
  } catch (e) {
    const liveFailure = phase === 'live';
    stop();
    error('渲染中断，请重新启动。' + e.message);
    console.error(e);
    if (!liveFailure) return;
  }
  loopId = setTimeout(tick, Math.max(1, 1000 / fps - performance.now() + now));
}
async function run() {
  await ping();
  if (failed) return;
  heartbeat = setInterval(ping, 1000);
  try {
    stage = createStage();

    controls();
    updateWatch(watching);
    refreshDevices().catch(() => {});
    countAt = performance.now();
    tick();
  } catch (e) {
    error('图形界面启动失败，请检查浏览器的 WebGL 2 支持。' + e.message);
    console.error(e);
  }
}
if (navigator.locks) {
  navigator.locks.request('moricam-ui', { ifAvailable: true }, async (lock) => {
    if (!lock) {
      $('main').textContent = 'MoriCam 已在其他窗口运行。请回到原窗口，或关闭原窗口后刷新此页。';
      $('footer').remove();
      $('#exit').remove();
      $('#guide').remove();
      return;
    }
    await run();
    await new Promise((resolve) => window.addEventListener('pagehide', resolve, { once: true }));
  });
} else run();
