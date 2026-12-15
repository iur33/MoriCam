// Camera coordinates are never mirrored. The preview alone is mirrored by CSS.
import { FaceLandmarker, FilesetResolver } from './vendor/vision_bundle.mjs';
import { Matrix4, Euler } from './vendor/three.module.min.js';
export async function initTracking() {
  const wasm = await FilesetResolver.forVisionTasks('/vendor/wasm');
  return FaceLandmarker.createFromOptions(wasm, {
    baseOptions: { modelAssetPath: '/vendor/face.task', delegate: 'CPU' },
    runningMode: 'VIDEO',
    numFaces: 2,
    minFaceDetectionConfidence: 0.6,
    minFacePresenceConfidence: 0.67,
    minTrackingConfidence: 0.55,
    outputFaceBlendshapes: true,
    outputFacialTransformationMatrixes: true,
  });
}
export function pose(r, w, h, old) {
  if (r.faceLandmarks.length !== 1)
    return { reason: r.faceLandmarks.length ? '画面中有多人' : '请面对镜头' };
  const pts = r.faceLandmarks[0],
    m = r.facialTransformationMatrixes[0]?.data;
  if (!m || !pts.length) return { reason: '等待定位' };
  const rot = new Euler().setFromRotationMatrix(new Matrix4().fromArray(m), 'YXZ');
  const { x: pitch, y: yaw, z: roll } = rot;
  if (
    ![pitch, yaw, roll].every(Number.isFinite) ||
    Math.abs(yaw) > 1.02 ||
    Math.abs(pitch) > 0.85 ||
    Math.abs(roll) > 1.22
  )
    return { reason: '请转向镜头' };
  const at = (i) => ({ x: pts[i].x * w, y: pts[i].y * h });
  const up = at(10),
    dn = at(152),
    l = at(234),
    rt = at(454);
  const height = Math.hypot(up.x - dn.x, up.y - dn.y),
    width = Math.hypot(l.x - rt.x, l.y - rt.y);
  if (height < h * 0.13 || width < w * 0.044 || height > h * 1.06)
    return { reason: '请调整与镜头的距离' };
  const x = 0.32 * (up.x + dn.x) + 0.18 * (l.x + rt.x),
    y = 0.32 * (up.y + dn.y) + 0.18 * (l.y + rt.y);
  if (x < 0 || x > w || y < 0 || y > h) return { reason: '请回到画面中间' };
  const b = Object.fromEntries(
    r.faceBlendshapes[0].categories.map((c) => [c.categoryName, c.score]),
  );
  const next = {
    x,
    y,
    size: Math.max(0.73 * height, 0.85 * width),
    pitch,
    yaw,
    roll,
    l: b.eyeBlinkLeft,
    r: b.eyeBlinkRight,
    jaw: Math.max(0, (b.jawOpen - 0.015) * 1.6),
    smile: (b.mouthSmileLeft + b.mouthSmileRight) / 2,
    brow: b.browInnerUp,
  };
  if (!Object.values(next).every(Number.isFinite)) return { reason: '等待定位' };
  if (old && Math.hypot(old.x - x, old.y - y) < 0.23 * next.size) {
    for (const k in next) {
      const f = ['x', 'y'].includes(k) ? 0.82 : ['l', 'r', 'jaw'].includes(k) ? 0.77 : 0.57;
      next[k] = old[k] + (next[k] - old[k]) * f;
    }
  }
  return next;
}
