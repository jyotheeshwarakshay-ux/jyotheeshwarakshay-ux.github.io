/* 3D schematics, one per project. Shapes are illustrations, not study data. */
import * as THREE from './vendor/three.module.min.js';

export { THREE };
export const VIEWS = [
  ['Identifiability', 'kss', 0.42],
  ['TMDD approximations', 'approx', 0.1],
  ['Whole-body PBPK', 'pbpk', 0.55],
  ['Bone QSP', 'bone', 0.3],
  ['Population PK', 'vpc', 0.18],
];

export function makeStage(canvas, reduced, options = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, ...options });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#ffffff');
  const camera = new THREE.PerspectiveCamera(30, 1.4, 0.1, 100);
  scene.add(new THREE.HemisphereLight('#ffffff', '#b9b4c8', 1.7));
  const sun = new THREE.DirectionalLight('#ffffff', 1.6); sun.position.set(3, 5, 6); scene.add(sun);
  const stage = new THREE.Group(); scene.add(stage);
  let animate = () => {};

  return {
    renderer,
    show(i) {
      stage.traverse((o) => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose?.(); }); stage.clear();
      animate = build(VIEWS[i][1], stage, reduced);
    },
    size() {
      const w = canvas.clientWidth, h = canvas.clientHeight; if (!w) return;
      renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    },
    draw(age, pitch, yaw, scale = 1) {
      animate(age); stage.rotation.set(pitch, yaw, 0); stage.scale.setScalar(scale);
      camera.position.set(0, 0.2, Math.max(11.5, 15 / camera.aspect)); camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
    },
  };
}

function build(name, g, reduced) { return BUILD[name](g, reduced); }

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const mat = (color, extra = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.28, metalness: 0.1, clearcoat: 1, ...extra });
function mesh(g, geo, material, x = 0, y = 0, z = 0) { const m = new THREE.Mesh(geo, material); m.position.set(x, y, z); g.add(m); return m; }
const ball = (g, r, color, x, y, z, extra) => mesh(g, new THREE.SphereGeometry(r, 36, 24), mat(color, extra), x, y, z);
const tube = (g, points, r, color) => mesh(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 140, r, 14), mat(color));
function label(g, s, x, y, z, color = '#1d1d1f', h = 0.27) {
  const c = document.createElement('canvas'), k = c.getContext('2d'), font = "600 56px -apple-system, 'Plex Sans', sans-serif";
  k.font = font; c.width = Math.ceil(k.measureText(s).width) + 24; c.height = 80; k.font = font; k.fillStyle = color; k.textBaseline = 'middle'; k.fillText(s, 12, 42);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true })); sp.scale.set((h * c.width) / 80, h, 1); sp.position.set(x, y, z); sp.renderOrder = 10; g.add(sp); return sp;
}
const floor = (g, y) => { const grid = new THREE.GridHelper(8, 16, '#d8d8de', '#ececf0'); grid.position.y = y; g.add(grid); };
function antibody(g, s = 1) {
  const a = new THREE.Group(); g.add(a);
  const arm = (x, y, rz, c) => { mesh(a, new THREE.CapsuleGeometry(0.1, 0.45, 6, 14), mat(c), x, y, 0).rotation.z = rz; };
  arm(0, -0.3, 0, '#ff7e6b'); arm(-0.26, 0.22, 0.65, '#6a7bf0'); arm(0.26, 0.22, -0.65, '#6a7bf0'); a.scale.setScalar(s); return a;
}

const BUILD = {
  kss(g) {                                              // a long flat valley: many answers fit about equally well
    const height = (x, z) => 0.3 * z * z + 0.012 * Math.pow(x, 4) * 0.35 + 0.08 * Math.sin(x * 2.2) - 1.2;
    const geo = new THREE.PlaneGeometry(6.4, 3.6, 90, 60); geo.rotateX(-Math.PI / 2);
    const p = geo.attributes.position, colors = [], low = new THREE.Color('#2b4fd8'), high = new THREE.Color('#d9c8ff'), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) { const y = height(p.getX(i), p.getZ(i)); p.setY(i, y); c.copy(low).lerp(high, Math.min(1, (y + 1.3) / 1.7)); colors.push(c.r, c.g, c.b); }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3)); geo.computeVertexNormals();
    mesh(g, geo, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.5 }));
    const runs = [-2.4, -1.2, 0.2, 1.3, 2.3].map((end, i) => ({ end, i, m: ball(g, 0.17, '#ff9f0a', 0, 0, 0) }));
    label(g, 'likelihood surface', -1.8, 1.55, 0, '#6e6e73'); label(g, 'Kss', 2.2, -0.15, 1.9, '#1d1d1f', 0.36);
    return (t) => runs.forEach(({ end, i, m }) => {
      const k = Math.min(1, ((t + i * 0.3) % 6) / 3), e = 1 - Math.pow(1 - k, 3), x = end * e + (i - 2) * 0.15 * (1 - e), z = (i % 2 ? 1.5 : -1.5) * (1 - e);
      m.position.set(x, height(x, z) + 0.17, z);
    });
  },
  approx(g) {
    floor(g, -1.6);
    const bend = (u) => Math.pow(Math.max(0, u - 0.65), 2);
    const full = (u) => 0.7 * Math.exp(-16 * u) + 1.9 * (1 - u) - 5 * bend(u) - 0.6;
    const lines = [['Full TMDD', '#1d1d1f', 0.07, 0, full], ['QSS', '#0a84ff', 0.05, -0.7, (u) => full(u) - 0.2 * Math.exp(-16 * u) + 0.06 * u], ['Michaelis–Menten', '#ff7a00', 0.05, 0.7, (u) => full(u) - 0.7 * Math.exp(-16 * u) + 2.6 * bend(u)]];
    const beads = lines.map(([name, color, r, z, f], i) => {
      const pts = Array.from({ length: 34 }, (_, n) => V(-3 + (n / 33) * 6, f(n / 33), z)); tube(g, pts, r, color);
      label(g, name, -1.6 + i * 1.7, 2.15 - i * 0.35, z, color);
      return { curve: new THREE.CatmullRomCurve3(pts), m: ball(g, 0.14, color, 0, 0, 0) };
    });
    return (t) => beads.forEach((b) => b.curve.getPointAt((t * 0.14) % 1, b.m.position));
  },
  pbpk(g) {
    const blood = ball(g, 0.62, '#e0456b', 0, 0, 0); label(g, 'Blood', 0, 0, 0.8, '#ffffff');
    const flows = ['Lung', 'Heart', 'Liver', 'Kidney', 'Bone', 'Skin', 'Muscle', 'Gut'].map((n, i) => {
      const a = (i / 8) * Math.PI * 2, p = V(Math.cos(a) * 2.5, Math.sin(a * 2) * 0.35, Math.sin(a) * 2.5), bone = n === 'Bone';
      ball(g, bone ? 0.42 : 0.3, bone ? '#ff9f0a' : '#5e7ce6', p.x, p.y, p.z); label(g, n, p.x, p.y + 0.6, p.z, bone ? '#b45f00' : '#424245');
      const curve = new THREE.QuadraticBezierCurve3(V(0, 0, 0), p.clone().multiplyScalar(0.5).setY(p.y * 0.5 + 0.35), p);
      mesh(g, new THREE.TubeGeometry(curve, 40, 0.035, 8), mat('#ff8aa5', { transparent: true, opacity: 0.45 }));
      return { curve, drops: [0, 1, 2].map((k) => ({ m: ball(g, 0.07, '#e0456b', 0, 0, 0), k: k / 3 + i * 0.09 })) };
    });
    return (t) => { blood.scale.setScalar(1 + Math.pow(Math.max(0, Math.sin(t * 4)), 6) * 0.09); flows.forEach((f) => f.drops.forEach((d) => f.curve.getPointAt((t * 0.3 + d.k) % 1, d.m.position))); };
  },
  bone(g) {
    for (let x = 0; x < 16; x++) for (let z = 0; z < 5; z++) for (let y = 0; y < 2; y++) {
      if (y === 0 && Math.hypot(x - 10.5, z - 2) < 2.4) continue;
      mesh(g, new THREE.BoxGeometry(0.36, 0.36, 0.36), mat('#e3d3b4', { roughness: 0.75, clearcoat: 0 }), x * 0.38 - 2.85, -1.35 - y * 0.38, z * 0.38 - 0.76);
    }
    const oc = ball(g, 0.62, '#ff6b5e', 1.15, -0.7, 0, { transparent: true, opacity: 0.9 }); oc.scale.set(1.35, 0.8, 1);
    [[-0.3, 0.1], [0.25, 0.14], [0, -0.18]].forEach(([x, y]) => ball(g, 0.13, '#7a1f4f', 1.15 + x, -0.7 + y, 0.62));
    ball(g, 0.6, '#2fc2a5', -1.9, -0.45, 0).scale.set(1.25, 0.8, 1);
    label(g, 'Osteoblast', -1.9, 0.4, 0, '#12806c'); label(g, 'Osteoclast', 1.6, 0.15, 0.6, '#c2352a'); label(g, 'RANKL', -0.6, 1.0, 0, '#b45f00'); label(g, 'Denosumab', 1.6, 2.0, 0, '#3f4fc0'); label(g, 'Bone', -3.3, -1.0, 1.2, '#6e6e73');
    const signals = Array.from({ length: 6 }, (_, i) => ({ i, m: mesh(g, new THREE.IcosahedronGeometry(0.16, 0), mat('#ffae1a')), a: antibody(g, 0.55) }));
    return (t) => signals.forEach(({ i, m, a }) => {
      const k = (t * 0.13 + i / 6) % 1, x = -1.7 + k * 2.6, y = -0.1 + Math.sin(k * Math.PI) * (0.55 + (i % 3) * 0.28), z = (i % 3 - 1) * 0.55;
      m.position.set(x, y, z); m.rotation.set(t + i, t * 0.7, 0);
      const caught = Math.min(1, Math.max(0, (k - 0.25) / 0.3));
      a.position.set(x + (1 - caught) * 0.9, y + 0.34 + (1 - caught) * 1.5, z); a.rotation.z = Math.PI; a.visible = k > 0.1;
    });
  },
  vpc(g, reduced) {
    floor(g, -1.6); const pk = (u) => (Math.exp(-2.4 * u) - Math.exp(-16 * u)) * 3.7 - 1.55;
    [[1, '#1d1d1f', 0.05, 0], [1.4, '#6a7bf0', 0.035, -0.55], [0.62, '#6a7bf0', 0.035, 0.55]].forEach(([k, c, r, z]) => tube(g, Array.from({ length: 40 }, (_, i) => V(-3 + (i / 39) * 6, (pk(i / 39) + 1.55) * k - 1.55, z)), r, c));
    const pts = Array.from({ length: 90 }, (_, i) => { const u = ((i * 37) % 90) / 90; return ball(g, 0.07, '#ff9f0a', -3 + u * 6, (pk(u) + 1.55) * (1 + Math.sin(i * 12.9) * 0.45) - 1.55, Math.sin(i * 7.7) * 0.6); });
    label(g, 'concentration', -2.4, 2, 0, '#6e6e73'); label(g, 'time', 2.6, -1.85, 1.2, '#6e6e73');
    return (t) => { const n = reduced ? 90 : Math.floor((t * 22) % 130); pts.forEach((p, i) => { p.visible = i < n; }); };
  },
};
