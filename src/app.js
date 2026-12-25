import { initKit, scrubFilm, initFullView } from './kit.js';
import { PRODUCTS, paintLabel } from './products.js';
import { createStage } from './stage.js';
import { createDepthView } from './depthview.js';
initFullView();

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mobile = matchMedia('(max-width: 820px), (pointer: coarse)').matches;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
gsap.registerPlugin(ScrollTrigger);

let lenis = null;
if (!reduced) {
  lenis = new Lenis({ lerp: .1 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
}
const go = (y) => (lenis ? lenis.scrollTo(y, { duration: 1.3 }) : scrollTo(0, typeof y === 'number' ? y : y.offsetTop));
$$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => { const id = a.getAttribute('href'); const el = id === '#top' ? 0 : $(id); if (el !== null) { e.preventDefault(); go(el); } }));

// nav: hide on scroll down, light style outside the coloured stage
{
  const nav = $('[data-nav]'); let last = 0;
  addEventListener('scroll', () => { const y = scrollY; nav.classList.toggle('hide', y > last && y > 300); last = y; }, { passive: true });
  ScrollTrigger.create({ trigger: '[data-story]', start: 'top top', end: 'bottom top+=60', onToggle: (s) => nav.classList.toggle('light', !s.isActive) });
}

/* ---------- story: the range in 3D ---------- */
const copy = $('.copy'), dots = $('[data-dots]');
PRODUCTS.forEach((p, i) => {
  const st = document.createElement('div'); st.className = 'step'; st.dataset.s = i + 1;
  st.innerHTML = '<p class="eyebrow"></p><h2></h2><p class="lede"></p><div class="tags"></div><p class="size"></p>';
  $('.eyebrow', st).textContent = `${String(i + 1).padStart(2, '0')} / ${String(PRODUCTS.length).padStart(2, '0')} · ${p.name}`;
  $('h2', st).innerHTML = ''; $('h2', st).append(p.line, document.createElement('br'));
  const it = document.createElement('i'); it.textContent = p.it; $('h2', st).append(it);
  $('.lede', st).textContent = `Best for: ${p.tags.join(', ').toLowerCase()}.`;
  p.tags.forEach((t) => { const s = document.createElement('span'); s.textContent = t; $('.tags', st).append(s); });
  $('.size', st).textContent = p.size;
  $('.lede', st).remove();
  copy.append(st);
  const li = document.createElement('li'); const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', p.name); li.append(b); dots.append(li);
  b.addEventListener('click', () => { const s = $('[data-story]'); go(s.offsetTop + (s.offsetHeight - innerHeight) * ((i + 1) / PRODUCTS.length) + 2); });
});
const steps = $$('.copy .step');
const STEPS = steps.length; // hero + products
let stage = null, stageTried = false;
// the 3D packs are built after the first screen has opened (or as soon as you scroll near them)
// HD photo behind each drink, with the depth push-in (milk, mango, passion, water, yoghurt)
const BGS = { milk: [.62, .55], mango: [.55, .5], passion: [.5, .5], water: [.55, .5], yoghurt: [.6, .55] };
let bgView = null;
try { bgView = createDepthView($('.stage'), { mobile, amount: 1.1, vignette: .3, layers: PRODUCTS.map((p) => ({ src: `img/hd/iny-${p.id}.webp`, srcM: `img/hd/iny-${p.id}-m.webp`, depth: `img/hd/iny-${p.id}-depth.png`, focus: BGS[p.id] || [.5, .5] })) }); } catch (e) { console.warn(e); }
const ensureStage = () => { if (stageTried) return; stageTried = true;
  try { stage = createStage($('[data-canvas]'), { mobile, photoBg: !!bgView }); stage.setProduct(Math.max(0, cur - 1), true); stage.setLevel(.14); } catch (e) { console.warn(e); } };
const stageEl = $('.stage');
function showStep(k, instant) {
  steps.forEach((s, i) => {
    const on = i === k;
    if (instant || reduced) gsap.set(s, { autoAlpha: on ? 1 : 0, y: 0 });
    else if (on) gsap.fromTo(s.children, { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, stagger: .06, duration: .7, ease: 'power3.out', overwrite: true, onStart: () => gsap.set(s, { autoAlpha: 1 }) });
    else gsap.to(s, { autoAlpha: 0, duration: .3, overwrite: true, onComplete: () => gsap.set(s.children, { clearProps: 'all' }) });
  });
  const pi = Math.max(0, k - 1);
  stage && stage.setProduct(pi, instant);
  if (bgView) { if (instant) bgView.setImage(pi); else bgView.fadeTo(pi, 1100); bgView.preload(Math.min(PRODUCTS.length - 1, pi + 1)); }
  gsap.to(stageEl, { '--bg': PRODUCTS[pi].bg, duration: instant ? 0 : .9 });
  document.querySelector('meta[name="theme-color"]').setAttribute('content', PRODUCTS[pi].bg);
  $$('button', dots).forEach((b, i) => b.setAttribute('aria-current', i === k - 1 ? 'true' : 'false'));
}
gsap.set(steps, { autoAlpha: 0 }); showStep(0, true);
if (!reduced) gsap.from(steps[0].children, { autoAlpha: 0, y: 50, stagger: .1, duration: 1.1, ease: 'power3.out', delay: .2 });
let cur = 0;
ScrollTrigger.create({
  trigger: '[data-story]', start: 'top top', end: 'bottom bottom',
  onUpdate: (s) => {
    const kk = Math.min(STEPS - 1, Math.floor(s.progress * STEPS));
    if (kk !== cur) { cur = kk; showStep(kk); }
    stage && stage.setLevel(.14 + s.progress * .16);
    bgView && bgView.setZoom(((s.progress * STEPS) % 1) * .7);
    $('[data-hint]').style.opacity = s.progress > .03 ? 0 : 1;
  },
});
ScrollTrigger.create({ trigger: '[data-story]', start: 'top 300%', end: 'bottom top', onEnter: ensureStage, onEnterBack: ensureStage });
ScrollTrigger.create({ trigger: '[data-story]', start: 'top bottom', end: 'bottom top', onToggle: (s) => { if (s.isActive) ensureStage(); stage && (s.isActive ? stage.start() : stage.stop()); } });
{ const idle = window.requestIdleCallback || ((f) => setTimeout(f, 300)); const kick = () => setTimeout(() => idle(ensureStage, { timeout: 2500 }), 1500);
  if (document.readyState === 'complete') kick(); else addEventListener('load', kick, { once: true }); }

/* ---------- pour a glass ---------- */
{
  const cv = $('[data-glass]'), g = cv.getContext('2d'), W = cv.width, H = cv.height;
  const chips = $('[data-chips]'), status = $('[data-pour-status]'), hold = $('[data-hold]'), ring = $('[data-hold-ring]');
  const POUR = [PRODUCTS[0], PRODUCTS[1], PRODUCTS[2], PRODUCTS[3]];
  let drink = POUR[0], level = 0, pouring = false, stream = 0, t = 0, slosh = 0, running = false;
  POUR.forEach((p, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', i ? 'false' : 'true');
    const dot = document.createElement('i'); dot.style.background = p.id === 'water' ? '#bdefff' : p.id === 'milk' ? '#fff' : p.liquid;
    b.append(dot, p.short); chips.append(b);
    b.addEventListener('click', () => { drink = p; level = 0; slosh = 0; $$('button', chips).forEach((x) => x.setAttribute('aria-checked', x === b ? 'true' : 'false')); document.documentElement.style.setProperty('--accent', p.bg); say(); kick(); });
  });
  const ML = 300;
  function say() {
    const ml = Math.round(level * ML);
    status.textContent = level >= .999 ? `That's a full glass of ${drink.short.toLowerCase()}, ${ML} ml. Cheers.` : level > .88 ? `${ml} ml. Careful, nearly full.` : level ? `${ml} ml of ${drink.short.toLowerCase()}` : 'Empty glass, 0 ml';
  }
  // glass shape
  const top = 150, bot = 690, tw = 190, bw = 150, cx = W / 2;
  const xAt = (y, s) => cx + s * (bw + (tw - bw) * (bot - y) / (bot - top));
  function draw() {
    g.clearRect(0, 0, W, H);
    // shadow
    g.fillStyle = 'rgba(15,29,69,.08)'; g.beginPath(); g.ellipse(cx, bot + 18, bw + 30, 18, 0, 0, 7); g.fill();
    const surf = bot - (bot - top - 20) * level;
    // liquid
    if (level > 0) {
      g.save(); g.beginPath(); g.moveTo(xAt(top, -1), top); g.lineTo(xAt(bot, -1), bot); g.lineTo(xAt(bot, 1), bot); g.lineTo(xAt(top, 1), top); g.clip();
      const col = drink.id === 'milk' ? '#ffffff' : drink.id === 'water' ? 'rgba(160,226,255,.55)' : drink.liquid;
      g.fillStyle = col; g.beginPath(); g.moveTo(0, H);
      for (let x = 0; x <= W; x += 6) g.lineTo(x, surf + Math.sin(x * .03 + t * 4) * (3 + slosh * 10) + Math.sin(x * .07 - t * 6) * slosh * 5);
      g.lineTo(W, H); g.fill();
      if (drink.id === 'milk') { g.strokeStyle = 'rgba(15,29,69,.08)'; g.lineWidth = 2; g.stroke(); }
      // bubbles
      g.fillStyle = 'rgba(255,255,255,.6)';
      for (let i = 0; i < 14; i++) { const y = bot - ((t * 60 * (1 + i % 3) + i * 70) % Math.max(1, bot - surf)); g.beginPath(); g.arc(cx - 100 + (i * 37) % 200, y, 3 + (i % 3), 0, 7); g.fill(); }
      g.restore();
    }
    // stream
    if (stream > .01) {
      const col = drink.id === 'water' ? 'rgba(160,226,255,.85)' : drink.id === 'milk' ? '#fff' : drink.liquid;
      g.fillStyle = col; const w = 16 * stream;
      g.beginPath(); g.moveTo(cx - w / 2 + Math.sin(t * 20) * 1.5, 0); g.lineTo(cx + w / 2, 0); g.lineTo(cx + w * .35, surf); g.lineTo(cx - w * .35, surf); g.fill();
      if (drink.id === 'milk') { g.strokeStyle = 'rgba(15,29,69,.12)'; g.stroke(); }
    }
    // glass outline and shine
    g.strokeStyle = 'rgba(15,29,69,.55)'; g.lineWidth = 4; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(xAt(top, -1), top); g.lineTo(xAt(bot, -1), bot); g.lineTo(xAt(bot, 1), bot); g.lineTo(xAt(top, 1), top); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 10; g.lineCap = 'round';
    g.beginPath(); g.moveTo(xAt(top + 40, -1) + 24, top + 40); g.lineTo(xAt(bot - 60, -1) + 22, bot - 60); g.stroke();
    // measure marks
    g.fillStyle = 'rgba(15,29,69,.45)'; g.font = '600 18px Inter, sans-serif'; g.textAlign = 'left';
    [100, 200, 300].forEach((ml) => { const y = bot - (bot - top - 20) * (ml / ML); g.fillRect(xAt(y, 1) - 26, y, 18, 3); g.fillText(ml + '', xAt(y, 1) + 8, y + 6); });
  }
  function tick() {
    t += 1 / 60;
    if (pouring && level < 1) { level = Math.min(1, level + .0035); slosh = Math.min(1, slosh + .03); stream = Math.min(1, stream + .15); say(); }
    else { stream = Math.max(0, stream - .12); slosh *= .96; }
    if (level >= 1 && pouring) { pouring = false; hold.classList.remove('on'); }
    ring.style.transform = `scaleY(${level})`;
    draw();
    if (running || stream > .01 || slosh > .01) requestAnimationFrame(tick); else running = false;
  }
  function kick() { if (!running) { running = true; requestAnimationFrame(tick); } }
  const start = (e) => { e.preventDefault(); if (level >= 1) level = 0; pouring = true; hold.classList.add('on'); kick(); };
  const stop = () => { pouring = false; hold.classList.remove('on'); setTimeout(() => (running = false), 1200); };
  hold.addEventListener('pointerdown', start); hold.addEventListener('pointerup', stop); hold.addEventListener('pointerleave', stop); hold.addEventListener('pointercancel', stop);
  hold.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !pouring) start(e); });
  hold.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') stop(); });
  hold.addEventListener('contextmenu', (e) => e.preventDefault());
  draw();
}

/* ---------- farm to fridge: horizontal scroll ---------- */
if (!reduced && !mobile) {
  const track = $('[data-track]');
  gsap.to(track, {
    x: () => -(track.scrollWidth - innerWidth + innerWidth * .05), ease: 'none',
    scrollTrigger: { trigger: '.journey', start: 'top top', end: () => '+=' + (track.scrollWidth - innerWidth * .6), pin: '.journey-pin', scrub: true, invalidateOnRefresh: true }
  });
  $$('.panel').forEach((p) => gsap.from(p.querySelector('svg'), { scale: .4, autoAlpha: 0, duration: .8, ease: 'back.out(2)', scrollTrigger: { trigger: '.journey', start: 'top 60%' } }));
}

/* ---------- shelf ---------- */
{
  const shelf = $('[data-shelf]');
  // real pack photos for every product on the shelf
  const PHOTO = { milk: 'Inyange whole milk, 1 litre carton', mango: 'Inyange Premium mango nectar, 1 litre carton', water: 'Inyange natural mineral water bottle', yoghurt: 'Inyange strawberry yoghurt cup' };
  const items = [...PRODUCTS];
  items.splice(1, 0, { id: 'lowfat', name: 'Low fat milk', size: '1 L', bg: '#3fae4a' });
  PHOTO.lowfat = 'Inyange low fat milk, 1 litre carton'; PHOTO.passion = 'Inyange Premium passion fruit nectar, 1 litre carton';
  items.forEach((p) => {
    const a = document.createElement('article'); a.className = 'item'; a.style.background = p.bg;
    let cv;
    if (PHOTO[p.id]) { cv = new Image(); cv.src = `img/${p.id}.webp`; cv.alt = PHOTO[p.id]; cv.loading = 'lazy'; cv.decoding = 'async'; cv.className = 'pack ' + p.id; }
    else { cv = paintLabel(document.createElement('canvas'), p, { w: 256, h: 512 }); cv.setAttribute('aria-hidden', 'true'); }
    const h = document.createElement('h3'); h.textContent = p.name; const s = document.createElement('p'); s.textContent = p.size;
    a.append(cv, h, s); shelf.append(a);
    if (fine && !reduced) {
      a.addEventListener('mousemove', (e) => { const r = a.getBoundingClientRect(); gsap.to(a, { rotateY: ((e.clientX - r.left) / r.width - .5) * 12, rotateX: -((e.clientY - r.top) / r.height - .5) * 12, transformPerspective: 800, duration: .4 }); });
      a.addEventListener('mouseleave', () => gsap.to(a, { rotateX: 0, rotateY: 0, duration: .6 }));
    }
  });
  if (!reduced) gsap.from('.item', { y: 80, autoAlpha: 0, stagger: .08, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: shelf, start: 'top 85%' } });
}
if (!reduced) {
  $$('.pour h2, .all h2, .cta .big').forEach((h) => gsap.from(h, { y: 60, autoAlpha: 0, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: h, start: 'top 88%' } }));
}

/* peak kit: loader, curtain jumps, section wipes, cursor, magnetic, progress ring, F for full view */
initKit({ lenis: () => lenis, topLabel: 'Inyange', menuExtra: [['#range', 'Six families'], ['#contact', 'Contact']] });

/* hills-to-milk film, scrubbed by scroll, flashes into the blue of the range */
scrubFilm(document.querySelector('section[data-film]'), { src: 'media/hills-scrub.mp4', srcMobile: 'media/hills-scrub-m.mp4', flash: "#0d2a8a url('img/hd/iny-milk.webp') center / cover no-repeat", steps: [[0, .34], [.34, .66], [.66, .92]] });

/* Cook with Inyange: recipe list from the official site (names, product, time, servings) */
{
  const R = [
    ['Fluffy Butter Pancakes', 'Milk', 25, '4', 'Breakfast'], ['Creamy Scrambled Eggs', 'Butter', 10, '2', 'Breakfast'], ['Banana & Milk Porridge', 'Milk', 15, '2', 'Breakfast'],
    ['Golden French Toast', 'Milk', 15, '2', 'Breakfast'], ['Tropical Yoghurt Parfait', 'Yoghurt', 10, '2', 'Breakfast'],
    ['Creamy Isombe', 'Ghee', 90, '5–6', 'Meals'], ['Butter-Rich Ibitoki', 'Butter', 40, '4', 'Meals'], ['Vegetable Pilau with Ghee', 'Ghee', 45, '4', 'Meals'],
    ['Buttery Mashed Potatoes', 'Butter', 30, '4', 'Meals'], ['Delicious Peanut Sauce', 'Butter', 40, '4', 'Meals'],
    ['Soft Milk Mandazi', 'Milk', 65, '6', 'Snacks'], ['Homemade Banana Bread', 'Butter', 60, '8', 'Snacks'], ['Vanilla Butter Cupcakes', 'Butter', 35, '12', 'Snacks'],
    ['Soft Butter Chapati', 'Butter', 45, '6', 'Snacks'], ['Mango Banana Smoothie', 'Yoghurt', 5, '2', 'Drinks'], ['Passion Fruit Cooler', 'Passion fruit juice', 5, '2', 'Drinks'],
    ['Creamy Chocolate Milkshake', 'Chocolate milk', 5, '2', 'Drinks'], ['Lemon & Mint Refresher', 'Water', 10, '4', 'Drinks']
  ];
  const list = document.querySelector('[data-klist]'), tabs = [...document.querySelectorAll('[data-ktabs] button')];
  const show = (k) => {
    list.textContent = '';
    R.filter((r) => k === 'all' || r[4] === k).forEach(([n, p, m, s, c]) => {
      const li = document.createElement('li'); const b = document.createElement('b'); b.textContent = n;
      const sm = document.createElement('small'); sm.textContent = `${m} min · serves ${s} · ${c}`;
      const i = document.createElement('i'); i.textContent = 'Inyange ' + p.toLowerCase();
      li.append(b, sm, i); list.append(li);
    });
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) gsap.from(list.children, { y: 24, autoAlpha: 0, stagger: .03, duration: .5, ease: 'power3.out' });
  };
  tabs.forEach((t) => t.addEventListener('click', () => { tabs.forEach((x) => x.setAttribute('aria-selected', x === t ? 'true' : 'false')); show(t.dataset.k); }));
  show('all');
}

/* One bird: the egret flies along the pipe as you scroll; each bend is a family of drinks */
{
  const sec = document.querySelector('.egret');
  if (sec && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const flow = sec.querySelector('[data-eg-flow]'), bird = sec.querySelector('[data-eg-bird]'), flip = sec.querySelector('[data-eg-flip]');
    const stops = [...sec.querySelectorAll('[data-eg-stop]')], intro = sec.querySelector('[data-eg-intro]');
    const L = flow.getTotalLength();
    // the matching HD splash fills the blue behind the pipe at each stop
    let egView = null;
    try { egView = createDepthView(sec.querySelector('.eg-stage'), { mobile, amount: 1, vignette: .2, layers: ['mango', 'milk', 'yoghurt', 'water'].map((id) => ({ src: `img/hd/iny-${id}.webp`, srcM: `img/hd/iny-${id}-m.webp`, depth: `img/hd/iny-${id}-depth.png` })) }); } catch (e) { console.warn(e); }
    flow.style.strokeDasharray = `${L} ${L}`;
    const COL = ['#ff9f1c', '#fff4dc', '#ff7fa8', '#5fe0ff'], BG = ['#1f4fe0', '#2547c9', '#3a2fb8', '#0b67c9'];
    let cur = -1;
    const upd = (p) => {
      const d = Math.min(1, Math.max(0, (p - .06) / .88)) * L;
      flow.style.strokeDashoffset = L - d;
      const a = flow.getPointAtLength(Math.max(0, d - 1)), b = flow.getPointAtLength(Math.min(L, d + 1));
      const pt = flow.getPointAtLength(d), dx = b.x - a.x, dy = b.y - a.y;
      const ang = Math.atan2(dy, Math.abs(dx) < .01 ? .01 : dx) * 180 / Math.PI;
      bird.setAttribute('transform', `translate(${pt.x} ${pt.y - 26})`);
      flip.setAttribute('transform', dx < 0 ? `scale(-1 1) rotate(${-(180 - ang) * .25})` : `rotate(${ang * .25})`);
      intro.style.opacity = 1 - Math.min(1, Math.max(0, (p - .1) / .08));
      const k = p < .14 ? -1 : Math.min(3, Math.floor((p - .14) / .215));
      if (k !== cur) { cur = k; stops.forEach((s, i) => s.classList.toggle('on', i === k));
        const i = Math.max(0, k); sec.style.setProperty('--eg-c', COL[i]); sec.style.backgroundColor = BG[i];
        sec.classList.toggle('eg-photo', k >= 0); egView && egView.fadeTo(i, 900); }
      egView && egView.setZoom(Math.max(0, ((p - .14) / .215) % 1) * .6);
    };
    upd(0);
    ScrollTrigger.create({ trigger: sec, start: 'top top', end: 'bottom bottom', scrub: .4, onUpdate: (s) => upd(s.progress) });
  }
}
