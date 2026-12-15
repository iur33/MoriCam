import * as T from './vendor/three.module.min.js';
export const pets = [
  { name: '橘猫', color: '#ffdfac', fur: '#f2a254', light: '#fff0d8' },
  { name: '柴犬', color: '#f5c9a8', fur: '#d67a38', light: '#ffe5bd' },
  { name: '熊猫', color: '#c3dfce', fur: '#fff9ee', light: '#fff9ee' },
  { name: '水豚', color: '#e7d1bb', fur: '#bd814d', light: '#e1a368' },
];
const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));
const ink = '#35252a',
  black = '#2a252b',
  white = '#fffefa';
const sphere = new T.SphereGeometry(1, 30, 20),
  mats = new Map();
function mat(c) {
  if (!mats.has(c)) mats.set(c, new T.MeshStandardMaterial({ color: c, roughness: 0.68 }));
  return mats.get(c);
}
function blob(parent, c, x, y, z, w, h, d, rot = 0, geom = sphere) {
  const o = new T.Mesh(geom, mat(c));
  parent.add(o);
  o.position.set(x, y, z);
  o.scale.set(w, h, d);
  o.rotation.z = rot;
  return o;
}
function curve(parent, c, r, ...points) {
  const geom = new T.TubeGeometry(
    new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))),
    12,
    r,
    8,
    false,
  );
  const line = new T.Mesh(geom, mat(c));
  parent.add(line);
  for (const p of [points.at(0), points.at(-1)]) blob(parent, c, ...p, r, r, r);
  return line;
}
// Each animal has a shared head mesh layout with species-specific ears and markings.
function animal(i) {
  const group = new T.Group(),
    { fur, light } = pets[i],
    cat = i === 0,
    dog = i === 1,
    panda = i === 2,
    cap = i === 3;
  const geo = new T.SphereGeometry(1, 192, 140);
  const v = geo.attributes.position,
    colors = [];
  for (let j = 0; j < v.count; j++) {
    let x = v.getX(j),
      y = v.getY(j),
      z = v.getZ(j);
    const a = Math.abs(x),
      col = new T.Color(fur);
    const soft = (x) => T.MathUtils.smoothstep(x, -0.036, 0.036);
    if (!panda && !cap) {
      const edge = cat
        ? -0.35 + 0.25 * Math.exp(-x * x * 16)
        : -0.31 + 0.17 * Math.exp(-x * x * 20) + 0.13 * Math.exp(-((a - 0.68) ** 2) * 28);
      col.lerp(new T.Color(light), soft(edge - y) * clamp(z * 3 + 0.15));
    }
    if (cat) {
      let mark = Math.max(
        soft(0.084 - a - 0.14 * (0.94 - y)),
        soft(0.069 - Math.abs(a - 0.265 - 0.2 * (y - 0.64)) - 0.11 * (0.97 - y)),
      );
      col.lerp(new T.Color('#ce6c31'), mark * soft(y - (a < 0.15 ? 0.5 : 0.62)) * clamp(z * 3));
    }
    col.lerp(
      new T.Color('#ff8b80'),
      Math.exp(-((a - 0.565) ** 2 * 47 + (y + 0.213) ** 2 * 142)) *
        clamp(z * 3) *
        (cap ? 0.35 : 0.62),
    );
    colors.push(col.r, col.g, col.b);
    v.setXYZ(j, x * (1 - 0.09 * y + 0.045 * Math.cos(3 * y)), y * 0.94, z * 0.915);
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const head = new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.86 }));
  group.add(head);
  const eyes = [],
    brows = [];
  for (const s of [-1, 1]) {
    if (cat || dog) {
      const earGeo = new T.SphereGeometry(1, 36, 26),
        p = earGeo.attributes.position;
      for (let k = 0; k < p.count; k++) {
        const y = p.getY(k);
        p.setX(k, p.getX(k) * (1 - 0.57 * y));
        p.setZ(k, p.getZ(k) * (1 - 0.45 * y));
      }
      earGeo.computeVertexNormals();
      blob(group, fur, s * 0.655, 0.78, -0.055, 0.315, dog ? 0.57 : 0.55, 0.27, -s * 0.43, earGeo);
      blob(
        group,
        dog ? '#80423c' : '#eb8880',
        s * 0.687,
        0.805,
        0.083,
        0.194,
        0.38,
        0.167,
        -s * 0.43,
        earGeo,
      );
    } else {
      const x = cap ? 0.67 : 0.735,
        y = cap ? 0.732 : 0.72;
      blob(
        group,
        cap ? '#814d36' : black,
        s * x,
        y,
        -0.06,
        cap ? 0.167 : 0.305,
        cap ? 0.196 : 0.296,
        0.185,
        -s * 0.35,
      );
      blob(
        group,
        cap ? '#55302a' : '#49383c',
        s * x,
        y,
        0.038,
        cap ? 0.103 : 0.209,
        cap ? 0.134 : 0.2,
        0.098,
        -s * 0.35,
      );
    }
    if (panda) {
      const patch = blob(group, black, s * 0.433, -0.016, 0.773, 0.232, 0.316, 0.099, s * 0.61);
      patch.rotateY(s * 0.41);
    }
    const x = cap ? 0.51 : 0.413,
      z = panda ? 0.878 : cap ? 0.802 : 0.84;
    const pivot = new T.Group();
    group.add(pivot);
    pivot.position.set(s * x, 0.017, z);
    const w = cap ? 0.081 : 0.101;
    if (panda) blob(pivot, '#775951', 0, 0, -0.024, w * 1.19, 0.15, 0.08);
    blob(pivot, '#251b22', 0, 0, 0, w, 0.126, 0.08);
    blob(pivot, white, -0.026, 0.042, 0.073, 0.03, 0.03, 0.014);
    blob(pivot, '#ffdfbc', 0.03, -0.041, 0.072, 0.012, 0.012, 0.009);
    eyes.push(pivot);
    const brow = blob(
      group,
      dog ? light : panda ? black : cap ? '#693e2d' : '#a7522b',
      s * 0.413,
      0.277,
      0.796,
      dog ? 0.113 : 0.084,
      dog ? 0.056 : 0.027,
      0.035,
      s * 0.18,
    );
    brow.rotation.y = s * 0.44;
    brows.push(brow);
    if (cat) {
      for (let k = 0; k < 2; k++) {
        const y = -0.183 - k * 0.116;
        curve(
          group,
          '#865238',
          0.012,
          [s * 0.68, y, 0.684],
          [s * 0.916, y - 0.015, 0.55],
          [s * 1.115, y + 0.012 - k * 0.079, 0.468],
        );
      }
    }
  }
  if (cap) {
    blob(group, '#945433', 0, -0.205, 0.79, 0.416, 0.357, 0.194);
    blob(group, '#f28a18', 0, 1.035, -0.022, 0.232, 0.213, 0.22);
    blob(group, '#547e39', 0.12, 1.24, -0.032, 0.151, 0.058, 0.09, 0.39);
    blob(group, '#8c5827', 0, 1.228, 0, 0.026, 0.068, 0.027, 0.18);
    for (const s of [-1, 1])
      blob(group, ink, s * 0.068, -0.109, 0.98, 0.031, 0.053, 0.02, s * 0.34);
  } else {
    for (const s of [-1, 1]) {
      blob(group, light, s * 0.115, -0.188, 0.86, 0.191, 0.133, 0.119, s * 0.075);
      if (cat)
        for (const p of [
          [0.21, -0.165],
          [0.245, -0.21],
          [0.19, -0.229],
        ])
          blob(group, '#c68668', s * p[0], p[1], 0.962, 0.012, 0.012, 0.01);
    }
    blob(
      group,
      cat ? '#a44945' : ink,
      0,
      -0.102,
      0.979,
      dog ? 0.137 : 0.104,
      dog ? 0.088 : 0.072,
      0.074,
    );
    blob(group, cat ? '#ffb5a5' : '#735354', -0.022, -0.073, 1.044, 0.034, 0.013, 0.009);
    curve(group, ink, 0.014, [0, -0.146, 0.989], [0, -0.191, 0.99], [0, -0.223, 0.988]);
  }
  const mouth = new T.Group();
  group.add(mouth);
  mouth.position.set(0, -0.247, 0.957);
  blob(mouth, '#51212a', 0, -0.116, 0, 0.133, 0.155, 0.047);
  blob(mouth, '#f67e86', 0, -0.19, 0.031, 0.091, 0.071, 0.028);
  for (const s of [-1, 1])
    curve(
      group,
      ink,
      0.016,
      [0, -0.218, 0.996],
      [s * 0.071, -0.26, 0.994],
      [s * 0.148, -0.242, 0.988],
      [s * 0.173, -0.215, 0.973],
    );
  return {
    group,
    pose(e) {
      const open = clamp(e.jaw * 1.85 + 0.12 * e.smile);
      mouth.visible = open > 0.076;
      mouth.scale.set(0.87 + 0.4 * e.smile, open, 0.88);
      eyes.forEach((eye, k) => {
        eye.scale.y = Math.max(0.083, 1 - clamp((k ? e.l : e.r) * 1.33) - 0.19 * e.smile);
        eye.position.y = 0.017 + 0.025 * e.smile;
        brows[k].position.y = 0.277 + 0.057 * e.brow;
        brows[k].visible = !panda;
      });
    },
  };
}
export function createStage() {
  const renderer = new T.WebGLRenderer({
    alpha: true,
    antialias: true,
    preserveDrawingBuffer: true,
    powerPreference: 'low-power',
  });
  renderer.setSize(640, 640);
  renderer.setClearColor(0x000000, 0);
  const scene = new T.Scene(),
    cam = new T.OrthographicCamera(-1.48, 1.48, 1.48, -1.48, 0.1, 20);
  cam.position.z = 6;
  scene.add(new T.HemisphereLight(0xfffbf4, 0xffdecf, 1.67));
  for (const [color, intensity, x, y, z] of [
    [0xfff2db, 2.02, -4, 6, 5],
    [0xe0f2ff, 1.02, 4, 2, 2],
    [0xffebce, 2.4, 2, 3, -4],
  ]) {
    const sun = new T.DirectionalLight(color, intensity);
    sun.position.set(x, y, z);
    scene.add(sun);
  }
  const all = pets.map((_, i) => animal(i));
  all.forEach((a) => scene.add(a.group));
  function paint(i, e) {
    if (renderer.getContext().isContextLost()) throw Error('图形设备已断开，请刷新重试');
    all.forEach((a, k) => (a.group.visible = i === k));
    let a = all[i];
    a.pose(e);
    a.group.rotation.set(e.pitch, e.yaw, e.roll, 'YXZ');
    renderer.render(scene, cam);
    return renderer.domElement;
  }
  return { paint };
}
