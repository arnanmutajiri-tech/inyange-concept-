import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

// The ingredients that float behind each drink: milk swirls, mango, passion fruit, ice, strawberries.
const rnd = (a, b) => a + Math.random() * (b - a);
const phys = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: .38, clearcoat: .45, clearcoatRoughness: .25, envMapIntensity: .7, ...o });

function blob(r, amp, color, o) {
  const g = new THREE.IcosahedronGeometry(r, 5), a = g.attributes.position, v = new THREE.Vector3();
  const s1 = rnd(0, 9), s2 = rnd(0, 9);
  for (let i = 0; i < a.count; i++) {
    v.fromBufferAttribute(a, i);
    const n = Math.sin(v.x * 4.1 + s1) * Math.sin(v.y * 3.7 + s2) * Math.sin(v.z * 4.6 + s1 * .5);
    v.multiplyScalar(1 + amp * n); a.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return new THREE.Mesh(g, phys(color, o));
}
function ribbon(color) {
  const pts = []; const k = rnd(0, 6);
  for (let i = 0; i < 7; i++) pts.push(new THREE.Vector3(i * .45 - 1.35, Math.sin(i * 1.1 + k) * .35, Math.cos(i * .9 + k) * .3));
  const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, .11, 16, false);
  return new THREE.Mesh(g, phys(color, { roughness: .22, clearcoat: .8 }));
}
function leaf(color = '#3a9e45', size = 1) {
  const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(.36, .45, 0, 1.15); s.quadraticCurveTo(-.36, .45, 0, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: .015, bevelEnabled: true, bevelSize: .025, bevelThickness: .02, bevelSegments: 2, curveSegments: 14 });
  g.center(); g.scale(size, size, size);
  const a = g.attributes.position; for (let i = 0; i < a.count; i++) a.setZ(i, a.getZ(i) + Math.pow(a.getY(i), 2) * .25);
  g.computeVertexNormals();
  return new THREE.Mesh(g, phys(color, { roughness: .5, clearcoat: .2, side: THREE.DoubleSide }));
}
function mangoCube() {
  return new THREE.Mesh(new RoundedBoxGeometry(.5, .5, .5, 3, .09), phys('#ff9a0a', { roughness: .22, clearcoat: .7, envMapIntensity: .45 }));
}
function mango() {
  const g = new THREE.SphereGeometry(.55, 40, 28); g.scale(.82, 1.05, .72);
  const a = g.attributes.position, c = []; const ca = new THREE.Color('#ffc21f'), cb = new THREE.Color('#ff5a1f'), cg = new THREE.Color('#7cb342'), t = new THREE.Color();
  for (let i = 0; i < a.count; i++) { const y = a.getY(i) / .58; t.copy(ca).lerp(cb, THREE.MathUtils.clamp(.5 - y * .6 + a.getX(i) * .5, 0, 1)); if (y > .75) t.lerp(cg, (y - .75) * 2); c.push(t.r, t.g, t.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  const m = new THREE.Mesh(g, phys('#ffffff', { vertexColors: true, roughness: .3, clearcoat: .6 }));
  const l = leaf('#3a9e45', .55); l.position.set(.12, .62, 0); l.rotation.z = -.8; m.add(l);
  return m;
}
function passionHalf() {
  const grp = new THREE.Group();
  const shell = new THREE.Mesh(new THREE.SphereGeometry(.5, 36, 18, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), phys('#4b1c6e', { side: THREE.DoubleSide, roughness: .55, clearcoat: .3 }));
  const rim = new THREE.Mesh(new THREE.TorusGeometry(.48, .035, 8, 48), phys('#f5ecd2', { roughness: .6 })); rim.rotation.x = Math.PI / 2;
  const pulp = new THREE.Mesh(new THREE.CircleGeometry(.46, 40), phys('#ffc21f', { roughness: .15, clearcoat: 1, transparent: true, opacity: .95 })); pulp.rotation.x = -Math.PI / 2; pulp.position.y = -.03;
  const seeds = new THREE.InstancedMesh(new THREE.SphereGeometry(.035, 8, 6), phys('#1b1208', { roughness: .2, clearcoat: 1 }), 26);
  const o = new THREE.Object3D();
  for (let i = 0; i < 26; i++) { const r = Math.sqrt(Math.random()) * .38, a = Math.random() * 6.28; o.position.set(Math.cos(a) * r, -.01, Math.sin(a) * r); o.scale.set(1, .6, 1.3); o.rotation.y = a; o.updateMatrix(); seeds.setMatrixAt(i, o.matrix); }
  grp.add(shell, rim, pulp, seeds);
  return grp;
}
function passionWhole() {
  const g = new THREE.SphereGeometry(.42, 36, 24); g.scale(1, 1.08, 1);
  return new THREE.Mesh(g, phys('#5a2382', { roughness: .45, clearcoat: .55, sheen: .5, sheenColor: new THREE.Color('#b07ad6') }));
}
function ice(mobile) {
  const m = phys('#e8fbff', { transparent: true, opacity: .5, roughness: .04, clearcoat: 1, envMapIntensity: 1.6, depthWrite: false });
  return new THREE.Mesh(new RoundedBoxGeometry(.6, .6, .6, 3, .1), m);
}
function bubble() {
  return new THREE.Mesh(new THREE.SphereGeometry(.2, 24, 16), phys('#ffffff', { transparent: true, opacity: .28, roughness: 0, clearcoat: 1, envMapIntensity: 1.4 }));
}
let berryTex;
function strawberry() {
  if (!berryTex) {
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256; const g = cv.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#ff3b4e'); gr.addColorStop(1, '#c2102a'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    g.fillStyle = '#ffe27a'; for (let y = 10; y < 250; y += 18) for (let x = (y / 18 % 2) * 9; x < 256; x += 18) { g.beginPath(); g.ellipse(x, y, 2.2, 3.4, 0, 0, 7); g.fill(); }
    berryTex = new THREE.CanvasTexture(cv); berryTex.colorSpace = THREE.SRGBColorSpace;
  }
  const prof = []; for (let i = 0; i <= 24; i++) { const t = i / 24; prof.push(new THREE.Vector2(Math.sin(Math.PI * Math.pow(t, .8)) * .42 * (1 - t * .25) + .001, t * .95 - .5)); }
  const m = new THREE.Mesh(new THREE.LatheGeometry(prof, 40), phys('#ffffff', { map: berryTex, roughness: .3, clearcoat: .8 }));
  m.rotation.z = Math.PI;
  for (let i = 0; i < 5; i++) { const l = leaf('#2f8f3a', .3); l.position.set(0, -.47, 0); l.rotation.set(Math.PI / 2 - .5, 0, i * 1.256); l.translateY(.12); m.add(l); }
  return m;
}
function dollop() {
  const prof = []; for (let i = 0; i <= 40; i++) { const t = i / 40; prof.push(new THREE.Vector2(.45 * Math.pow(1 - t, .9) * (1 + .12 * Math.sin(t * 22)) + .001, t * .7 - .3)); }
  const g = new THREE.LatheGeometry(prof, 48), a = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i); const ang = (v.y + .3) * 4; const c = Math.cos(ang), s = Math.sin(ang); a.setXYZ(i, v.x * c - v.z * s, v.y, v.x * s + v.z * c); }
  g.computeVertexNormals();
  return new THREE.Mesh(g, phys('#fff4e3', { roughness: .3, clearcoat: .5, sheen: .6, sheenColor: new THREE.Color('#ffffff') }));
}

const SETS = {
  milk: (m) => [...Array(8)].map(() => { const b = blob(rnd(.2, .45), .32, '#ffffff', { roughness: .15, clearcoat: 1 }); b.scale.set(1, rnd(1.1, 1.6), 1); return b; }).concat([ribbon('#ffffff'), ribbon('#fdfbf6')]),
  mango: (m) => [...Array(6)].map(mangoCube).concat([mango(), mango(), mango(), leaf('#3a9e45', .8), leaf('#4caf50', .7)]),
  passion: (m) => [passionHalf(), passionHalf(), passionHalf(), passionWhole(), passionWhole(), passionWhole(), leaf('#3a9e45', .8), blob(.25, .1, '#ffc21f', { roughness: .1, clearcoat: 1 }), blob(.18, .1, '#ffc21f', { roughness: .1, clearcoat: 1 })],
  water: (m) => [...Array(5)].map(() => ice(m)).concat([...Array(8)].map(bubble)),
  yoghurt: (m) => [...Array(5)].map(strawberry).concat([dollop(), dollop(), dollop(), leaf('#2f8f3a', .6)])
};

// spots around the pack: mostly behind it, a few in front at the edges for depth
function spots(n, mobile, opts) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const front = i % 5 === 4 && !opts.back[i];
    let x, y, z, tries = 0;
    do {
      const a = (i / n) * Math.PI * 2 + rnd(-.3, .3), r = front ? rnd(2.2, 3) : rnd(1.3, 2.9);
      x = Math.cos(a) * r * (mobile ? .8 : 1.15); y = Math.sin(a) * r * .85; z = front ? rnd(1.2, 2.4) : rnd(-3.2, -.6);
      tries++;
    } while (((!front && Math.abs(x) < .9 && Math.abs(y) < 1.5) || (!mobile && x < -1.6)) && tries < 30);
    if (!mobile && x < -1.6) x = -1.6 + rnd(0, .3);
    out.push(new THREE.Vector3(x, y, z));
  }
  return out;
}

export function createFloaters(parent, products, { mobile }) {
  const root = new THREE.Group(); parent.add(root);
  const built = {};
  function build(id) {
    if (built[id]) return built[id];
    const g = new THREE.Group(); g.visible = false; root.add(g);
    let items = SETS[id] ? SETS[id](mobile) : [];
    if (mobile) items = items.filter((_, i) => i % 3 !== 2);
    const where = spots(items.length, mobile, { back: items.map((m) => m.geometry && m.geometry.type === 'TubeGeometry') });
    const list = items.map((mesh, i) => {
      const sc = mesh.scale.clone().multiplyScalar(where[i].z > 0 ? .85 : 1);
      g.add(mesh);
      return { mesh, home: where[i], sc, rs: new THREE.Vector3(rnd(-.4, .4), rnd(-.5, .5), rnd(-.3, .3)), ph: rnd(0, 6.28), rot: new THREE.Euler(rnd(0, 6), rnd(0, 6), rnd(0, 6)) };
    });
    return (built[id] = { g, list, k: { v: 0 } });
  }
  let cur = null;
  function show(id, instant) {
    const next = build(id), prev = cur; cur = next;
    if (prev && prev !== next) {
      gsap.killTweensOf(prev.k);
      if (instant) { prev.k.v = 0; prev.g.visible = false; }
      else gsap.to(prev.k, { v: 0, duration: .5, ease: 'power2.in', onComplete: () => (prev.g.visible = false) });
    }
    next.g.visible = true;
    gsap.killTweensOf(next.k);
    if (instant) next.k.v = 1; else gsap.fromTo(next.k, { v: 0 }, { v: 1, duration: 1.4, ease: 'expo.out', delay: .35 });
  }
  const tmp = new THREE.Vector3();
  function update(t, dt, mx, my) {
    for (const id in built) {
      const set = built[id]; if (!set.g.visible) continue;
      const k = set.k.v;
      set.list.forEach((it, i) => {
        const d = (it.home.z + 4) / 6; // depth: far moves less
        tmp.copy(it.home).multiplyScalar(.25 + .75 * k);
        it.mesh.position.set(tmp.x + Math.sin(t * .6 + it.ph) * .12 - mx * d * .5, tmp.y + Math.sin(t * .8 + it.ph * 1.3) * .18 + my * d * .35, tmp.z);
        it.mesh.rotation.set(it.rot.x + t * it.rs.x, it.rot.y + t * it.rs.y, it.rot.z + t * it.rs.z);
        const pop = Math.min(1, Math.max(0, k * 1.6 - (i % 6) * .08));
        it.mesh.scale.copy(it.sc).multiplyScalar(pop + 1e-4);
      });
    }
  }
  return { show, update, root };
}
