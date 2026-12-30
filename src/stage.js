import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { PRODUCTS, paintLabel } from './products.js';
import { createFloaters } from './floaters.js';

const bgFrag = `
precision highp float; varying vec2 vUv;
uniform vec3 uBg, uLiq; uniform float uLevel, uTime, uAspect, uSplash, uFlood, uModeA, uModeB, uMix;
float hash(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float v=0., a=.5; for(int i=0;i<5;i++){ v+=a*vn(p); p*=2.03; a*=.5; } return v; }
// one mood per drink: 0 milk cream silk, 1 mango sun rays, 2 passion bokeh, 3 water caustics, 4 yoghurt marble
vec3 mood(float m, vec3 col, vec2 uv, vec2 p, float t){
  if (m < .5) {
    vec2 q = p*1.6 + vec2(fbm(p*1.3+t*.05), fbm(p*1.3-t*.04+4.))*1.8;
    float n = fbm(q + t*.03);
    float silk = smoothstep(.45,.75,n);
    col = mix(col, vec3(1.,.99,.96), silk*.7);
    col += vec3(1.)*.12*smoothstep(.02,.0,abs(n-.6));
  } else if (m < 1.5) {
    vec2 c = uv - vec2(.7,.62); c.x *= uAspect;
    float a = atan(c.y,c.x), r = length(c);
    float rays = smoothstep(.3,1.,sin(a*13. + t*.15 + sin(a*3.)*.6));
    col += vec3(1.,.86,.35)*rays*.22*smoothstep(1.3,.1,r);
    col += vec3(1.,.95,.6)*.35*smoothstep(.45,.0,r);
  } else if (m < 2.5) {
    for(int i=0;i<14;i++){ float fi=float(i);
      vec2 c = vec2(hash(vec2(fi,1.))*uAspect, fract(hash(vec2(fi,2.)) + t*.012*(1.+hash(vec2(fi,4.)))));
      float r = .04+.09*hash(vec2(fi,3.));
      float d = length(p-c);
      col += vec3(1.,.8,.3)*.16*smoothstep(r,r*.7,d)*(.5+.5*sin(t+fi)); }
    col = mix(col, col*vec3(.75,.6,1.), .25*smoothstep(.3,1.,length(uv-.5)));
  } else if (m < 3.5) {
    vec2 q = p*3.; float c = 0.;
    for(int i=0;i<3;i++){ q += vec2(sin(q.y*1.7+t*.6), cos(q.x*1.5-t*.5))*.45; c += .5/(1.+20.*abs(sin(q.x)+cos(q.y))); }
    col += vec3(.85,1.,1.)*c*.28;
    col += vec3(1.)*.06*sin(uv.y*40.+t)*smoothstep(.3,.9,uv.y);
  } else {
    float n = fbm(p*1.4 + t*.03);
    float band = sin(p.x*3.5 + p.y*1.5 + n*7.);
    col = mix(col, vec3(1.,.95,.9), .45*smoothstep(.55,.95,band));
    col = mix(col, vec3(.86,.2,.36), .25*smoothstep(-.6,-.95,band));
  }
  return col;
}
void main(){
  vec2 uv = vUv; vec2 p = vec2(uv.x*uAspect, uv.y);
  vec3 col = uBg * (1.08 - .25*length(uv-vec2(.62,.62)));
  col += vec3(1.)*.08*smoothstep(.9,.0,length((uv-vec2(.7,.75))*vec2(uAspect*.6,1.)));
  float t = uTime;
  col = mix(mood(uModeA, col, uv, p, t), mood(uModeB, col, uv, p, t), uMix);
  float L = mix(uLevel, 1.3, uFlood);
  float w1 = L + .022*sin(p.x*3.1 + t*1.3) + .012*sin(p.x*7.3 - t*2.1) + uSplash*.04*sin(p.x*11.+t*6.)*exp(-pow((uv.x-.68)*3.,2.));
  float w2 = L - .03 + .018*sin(p.x*2.3 - t*1.1 + 1.7) + .01*sin(p.x*9.1 + t*1.7);
  vec3 liq = uLiq;
  vec3 back = mix(uBg, liq, .55);
  col = mix(col, back, smoothstep(w1+.003, w1-.003, uv.y));
  col = mix(col, liq, smoothstep(w2+.003, w2-.003, uv.y));
  col += vec3(1.)*.35*smoothstep(.008,.0,abs(uv.y-w2))*.6;
  // bubbles in the liquid
  for(int i=0;i<18;i++){
    float fi=float(i);
    float x = hash(vec2(fi,3.))*uAspect;
    float y = fract(hash(vec2(fi,7.)) + t*(.03+.04*hash(vec2(fi,9.))))*w2;
    float r = .004+.008*hash(vec2(fi,5.));
    float d = length(p-vec2(x+.01*sin(t*2.+fi),y));
    col = mix(col, vec3(1.), .5*smoothstep(r,r*.6,d)*step(uv.y,w2));
  }
  gl_FragColor = vec4(col,1.);
}`;

function labelTex(p, w, h, rep = 1) {
  const t = new THREE.CanvasTexture(paintLabel(document.createElement('canvas'), p, { w, h }));
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (rep > 1) { t.wrapS = THREE.RepeatWrapping; t.repeat.x = rep; }
  return t;
}

const loader = new THREE.TextureLoader();
function photoTex(name, offset = 0) {
  const t = loader.load(`img/tex/${name}.webp`);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (offset) { t.wrapS = THREE.RepeatWrapping; t.offset.x = offset; }
  return t;
}
// 1 litre carton built from the real pack photos (front + side)
const BRIK = { milk: { side: 'milk-side', top: 0xf4f6fb, cap: 0xffffff, sideCol: 0x2b62c4 }, mango: { side: 'mango-side', top: 0xefe3cc, cap: 0xffffff, sideCol: 0xf0b25a }, passion: { side: null, top: 0xf3eefb, cap: 0x2346c9, sideCol: 0x8b5fd8 } };
function makeBrik(p) {
  const cfg = BRIK[p.id], g = new THREE.Group();
  const coat = { roughness: .5, clearcoat: .35, clearcoatRoughness: .3, envMapIntensity: .55 };
  const face = new THREE.MeshPhysicalMaterial({ map: photoTex(`${p.id}-front`), ...coat });
  const side = new THREE.MeshPhysicalMaterial(cfg.side ? { map: photoTex(cfg.side), ...coat } : { color: cfg.sideCol, ...coat });
  const top = new THREE.MeshPhysicalMaterial({ color: cfg.top, ...coat });
  const H = 2.25, W = 1, D = .62;
  const body = new THREE.Mesh(new THREE.BoxGeometry(W, H, D, 1, 1, 1), [side, side, top, top, face, face]);
  g.add(body);
  // folded top seam and cap
  const seam = new THREE.Mesh(new THREE.BoxGeometry(W * .98, .035, D * .2), top); seam.position.set(0, H / 2 + .017, 0); g.add(seam);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(.14, .15, .13, 32), new THREE.MeshPhysicalMaterial({ color: cfg.cap, roughness: .3, clearcoat: .8 }));
  cap.position.set(.22, H / 2 + .065, .08); g.add(cap);
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(.17, .17, .025, 32), cap.material); ring.position.set(.22, H / 2 + .012, .08); g.add(ring);
  g.position.y = -.1; g.scale.setScalar(1.02);
  return g;
}

function makeCarton(p) {
  const g = new THREE.Group();
  const label = labelTex(p, 512, 1024);
  const side = new THREE.MeshPhysicalMaterial({ color: p.label, roughness: .35, clearcoat: .6, clearcoatRoughness: .3 });
  const face = new THREE.MeshPhysicalMaterial({ map: label, roughness: .35, clearcoat: .6, clearcoatRoughness: .3 });
  const white = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .4, clearcoat: .5 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(1, 2, 1), [side, side, white, white, face, face]);
  g.add(body);
  // gable roof
  const slope = new THREE.PlaneGeometry(1, .745);
  [-1, 1].forEach((s) => {
    const m = new THREE.Mesh(slope, white); m.position.set(0, 1 + .27, s * .25); m.rotation.x = -s * .738; m.material.side = THREE.DoubleSide; g.add(m);
  });
  const tri = new THREE.Shape(); tri.moveTo(-.5, 0); tri.lineTo(.5, 0); tri.lineTo(0, .55); tri.lineTo(-.5, 0);
  [-1, 1].forEach((s) => { const m = new THREE.Mesh(new THREE.ShapeGeometry(tri), white); m.rotation.y = Math.PI / 2; m.position.set(s * .5, 1, 0); g.add(m); });
  const fin = new THREE.Mesh(new THREE.BoxGeometry(1.02, .16, .05), white); fin.position.y = 1.6; g.add(fin);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(.13, .13, .12, 32), new THREE.MeshPhysicalMaterial({ color: p.accent, roughness: .3 }));
  cap.position.set(.2, 1.36, .22); cap.rotation.x = .74; g.add(cap);
  g.position.y = -.25;
  return g;
}

// Inyange water: shape and print both traced from Arnan's product photo
const BOTTLE = [[0.0,-1.2],[0.1135,-1.2],[0.251,-1.1667],[0.3134,-1.1333],[0.3404,-1.1],[0.3588,-1.0667],[0.3713,-1.0333],[0.3796,-1.0],[0.3851,-0.9667],[0.3863,-0.9333],[0.3827,-0.9],[0.3782,-0.8667],[0.3879,-0.8333],[0.3869,-0.8],[0.3799,-0.7667],[0.3687,-0.7333],[0.3599,-0.7],[0.3519,-0.6667],[0.347,-0.6333],[0.3415,-0.6],[0.3371,-0.5667],[0.336,-0.5333],[0.3332,-0.5],[0.3333,-0.4667],[0.334,-0.4333],[0.3361,-0.4],[0.3381,-0.3667],[0.342,-0.3333],[0.3453,-0.3],[0.3499,-0.2667],[0.3557,-0.2333],[0.362,-0.2],[0.3696,-0.1667],[0.3769,-0.1333],[0.3861,-0.1],[0.3826,-0.0667],[0.381,-0.0333],[0.3807,0.0],[0.3804,0.0333],[0.382,0.0667],[0.3793,0.1],[0.3795,0.1333],[0.3807,0.1667],[0.3793,0.2],[0.3787,0.2333],[0.3791,0.2667],[0.38,0.3],[0.3801,0.3333],[0.3808,0.3667],[0.3798,0.4],[0.3876,0.4333],[0.3929,0.4667],[0.3913,0.5],[0.389,0.5333],[0.3843,0.5667],[0.3763,0.6],[0.3626,0.6333],[0.357,0.6667],[0.3479,0.7],[0.3319,0.7333],[0.3153,0.7667],[0.2937,0.8],[0.2712,0.8333],[0.2447,0.8667],[0.2155,0.9],[0.1835,0.9333],[0.1464,0.9667],[0.1341,1.0],[0.1546,1.0333],[0.1511,1.0667],[0.1563,1.1],[0.1563,1.1333],[0.156,1.1667],[0.155,1.1987],[0.0,1.1987]];
function makeBottle(p) {
  const g = new THREE.Group();
  const geo = new THREE.LatheGeometry(BOTTLE.map(([x, y]) => new THREE.Vector2(x, y)), 96, Math.PI);
  const pos = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setY(i, (pos.getY(i) + 1.2) / 2.4);
  const tex = photoTex('water-wrap'); tex.anisotropy = 8;
  g.add(new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ map: tex, roughness: .1, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: .55, sheen: .3 })));
  g.scale.setScalar(1.08);
  return g;
}

function makeCup(p) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(.75, .58, 1.2, 64, 1, true), new THREE.MeshPhysicalMaterial({ map: photoTex('yog-band', .25), roughness: .45, clearcoat: .35, envMapIntensity: .6, side: THREE.DoubleSide }));
  g.add(body);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(.76, .04, 12, 64), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .3 })); rim.rotation.x = Math.PI / 2; rim.position.y = .6; g.add(rim);
  const lid = new THREE.Mesh(new THREE.CircleGeometry(.77, 64), new THREE.MeshPhysicalMaterial({ map: photoTex('yog-lid'), roughness: .35, metalness: .15, clearcoat: .7 })); lid.rotation.x = -Math.PI / 2; lid.position.y = .62; g.add(lid);
  const base = new THREE.Mesh(new THREE.CircleGeometry(.58, 48), new THREE.MeshPhysicalMaterial({ color: 0xffffff })); base.rotation.x = Math.PI / 2; base.position.y = -.6; g.add(base);
  g.rotation.x = .25; g.scale.setScalar(1.15);
  return g;
}

export function createStage(canvas, { mobile, photoBg = false }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: photoBg, powerPreference: 'high-performance' });
  const sharp = () => renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.5 : 2)); sharp(); addEventListener('tvslow', sharp);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.autoClear = false;

  const bgScene = new THREE.Scene(), bgCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const bgU = { uBg: { value: new THREE.Color(PRODUCTS[0].bg) }, uLiq: { value: new THREE.Color(PRODUCTS[0].liquid) }, uLevel: { value: .16 }, uFlood: { value: 0 }, uTime: { value: 0 }, uAspect: { value: 1 }, uSplash: { value: 0 }, uModeA: { value: 0 }, uModeB: { value: 0 }, uMix: { value: 0 } };
  bgScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: bgU, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position,1.); }', fragmentShader: bgFrag, depthWrite: false, toneMapped: false })));

  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture;
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(-3, 4, 5); scene.add(key);
  const rim = new THREE.DirectionalLight(0xffffff, 1.2); rim.position.set(4, 2, -4); scene.add(rim);
  const camera = new THREE.PerspectiveCamera(32, 1, .1, 50); camera.position.set(0, 0, 8.5);

  const holder = new THREE.Group(); scene.add(holder);
  const spinner = new THREE.Group(); holder.add(spinner);
  const objs = PRODUCTS.map((p) => { const o = p.shape === 'carton' ? makeBrik(p) : p.shape === 'bottle' ? makeBottle(p) : makeCup(p); o.visible = false; spinner.add(o); return o; });
  objs[0].visible = true;
  // with photo backgrounds the fruit is already in the picture, so the 3D floaters stay off
  const floaters = photoBg ? { show() {}, update() {}, root: new THREE.Object3D() } : createFloaters(scene, PRODUCTS, { mobile });
  floaters.show(PRODUCTS[0].id, true);

  // splash droplets
  const N = 90, drops = new THREE.InstancedMesh(new THREE.SphereGeometry(.06, 10, 8), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .1, clearcoat: 1 }), N);
  const dState = Array.from({ length: N }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), life: 0, s: 1 }));
  drops.count = N; holder.add(drops);
  const m4 = new THREE.Object3D();
  function splash(color) {
    drops.material.color.set(color);
    dState.forEach((d) => { d.p.set((Math.random() - .5) * .6, -1.1, (Math.random() - .5) * .6); d.v.set((Math.random() - .5) * 3.2, 2.5 + Math.random() * 3.5, (Math.random() - .5) * 2); d.life = 1; d.s = .5 + Math.random() * 1.2; });
    gsap.fromTo(bgU.uSplash, { value: 1 }, { value: 0, duration: 1.6, ease: 'power2.out' });
  }

  let current = 0, busy = null;
  function setProduct(i, instant) {
    if (i === current) return;
    const p = PRODUCTS[i], prev = current; current = i;
    const bc = new THREE.Color(p.bg), lq = new THREE.Color(p.liquid);
    gsap.killTweensOf([bgU.uBg.value, bgU.uLiq.value, bgU.uFlood, bgU.uMix]);
    floaters.show(p.id, instant);
    bgU.uModeA.value = bgU.uMix.value > .5 ? bgU.uModeB.value : bgU.uModeA.value; bgU.uModeB.value = i; bgU.uMix.value = 0;
    if (instant) { bgU.uBg.value.copy(bc); bgU.uLiq.value.copy(lq); bgU.uFlood.value = 0; bgU.uMix.value = 1; }
    else {
      // the next drink floods the screen, the colours swap under it, then it drains
      gsap.timeline()
        .to(bgU.uLiq.value, { r: lq.r, g: lq.g, b: lq.b, duration: .25 }, 0)
        .to(bgU.uFlood, { value: 1, duration: .6, ease: 'power2.in' }, 0)
        .add(() => bgU.uBg.value.copy(bc), .6)
        .to(bgU.uMix, { value: 1, duration: .5, ease: 'none' }, .45)
        .to(bgU.uFlood, { value: 0, duration: 1.1, ease: 'power3.out' }, .8);
    }
    if (busy) busy.kill();
    if (instant) { objs.forEach((o, k) => (o.visible = k === i)); return; }
    busy = gsap.timeline()
      .to(spinner.scale, { x: .001, y: .001, z: .001, duration: .35, ease: 'power2.in' }, 0)
      .to(spinner.rotation, { y: spinner.rotation.y + Math.PI * 1.5, duration: .9, ease: 'power3.inOut' }, 0)
      .add(() => { objs.forEach((o, k) => (o.visible = k === i)); splash(p.liquid); }, .35)
      .to(spinner.scale, { x: 1, y: 1, z: 1, duration: .6, ease: 'back.out(2.2)' }, .35);
  }

  let drag = null, vel = 0, tiltX = 0, tiltY = 0, mx = 0, my = 0, level = .16;
  canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect(); mx = (e.clientX - r.left) / r.width - .5; my = (e.clientY - r.top) / r.height - .5;
    if (drag) { vel = (e.clientX - drag.x) * .012; spinner.rotation.y += vel; drag.x = e.clientX; }
  });
  addEventListener('pointerup', () => (drag = null));

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    bgU.uAspect.value = w / h;
    const narrow = w < 820;
    holder.position.set(narrow ? 0 : 1.55 * Math.min(1.4, w / h), narrow ? .9 : -.05, 0);
    holder.scale.setScalar(narrow ? .78 : 1);
    camera.position.z = narrow ? 10 : 8.5;
    floaters.root.position.copy(holder.position); floaters.root.scale.setScalar(narrow ? .7 : 1);
  }
  resize(); addEventListener('resize', resize);

  let running = false, raf = 0, last = performance.now(), t = 0;
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now; t += dt;
    bgU.uTime.value = t; bgU.uLevel.value += (level - bgU.uLevel.value) * .05;
    if (!drag) { vel *= .94; spinner.rotation.y += vel + dt * .25; }
    tiltX += (my * .25 - tiltX) * .05; tiltY += (mx * .35 - tiltY) * .05;
    holder.rotation.x = tiltX; holder.rotation.z = -tiltY * .3;
    holder.children[0].position.y = Math.sin(t * 1.3) * .08;
    floaters.update(t, dt, mx, my);
    let alive = 0;
    dState.forEach((d, k) => {
      if (d.life > 0) { d.v.y -= 9 * dt; d.p.addScaledVector(d.v, dt); d.life -= dt * .8; alive++; }
      m4.position.copy(d.p); m4.scale.setScalar(d.life > 0 ? d.s * Math.min(1, d.life * 2) : 0); m4.updateMatrix(); drops.setMatrixAt(k, m4.matrix);
    });
    drops.instanceMatrix.needsUpdate = true;
    renderer.clear(); if (!photoBg) renderer.render(bgScene, bgCam); renderer.clearDepth(); renderer.render(scene, camera);
    if (running) raf = requestAnimationFrame(frame);
  }
  return {
    setProduct, setLevel(v) { level = v; },
    start() { if (!running) { running = true; last = performance.now(); raf = requestAnimationFrame(frame); } },
    stop() { running = false; cancelAnimationFrame(raf); },
    render() { frame(performance.now()); }
  };
}
