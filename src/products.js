export const PRODUCTS = [
  { id: 'milk', name: 'Fresh whole milk', short: 'Milk', shape: 'carton', size: '500 ml · 1 L', bg: '#2b6cff', liquid: '#ffffff', label: '#1f4fd1', accent: '#8fd3ff',
    line: 'Cold, creamy and', it: 'straight from the hills.', tags: ['Breakfast', 'Chai', 'After football'] },
  { id: 'mango', name: 'Mango juice', short: 'Mango', shape: 'carton', size: '500 ml · 1 L', bg: '#ff8f1c', liquid: '#ffc21f', label: '#ff7a00', accent: '#3fae4a',
    line: 'Sunshine you', it: 'can drink.', tags: ['Lunch box', 'Hot afternoons', 'Party'] },
  { id: 'passion', name: 'Passion fruit juice', short: 'Passion', shape: 'carton', size: '500 ml · 1 L', bg: '#6d2db3', liquid: '#ffcf3d', label: '#5a1f99', accent: '#ffcf3d',
    line: 'Sweet, sharp and', it: 'very Rwandan.', tags: ['With brochettes', 'Weekends', 'Visitors'] },
  { id: 'water', name: 'Mineral water', short: 'Water', shape: 'bottle', size: '500 ml · 1.5 L', bg: '#0fa3c4', liquid: '#c9f3ff', label: '#0b7fa0', accent: '#ffffff',
    line: 'Clean water,', it: 'nothing added.', tags: ['Gym', 'Long drives', 'Every day'] },
  { id: 'yoghurt', name: 'Strawberry yoghurt', short: 'Yoghurt', shape: 'cup', size: '150 g · 500 g', bg: '#ef8aa5', liquid: '#fff4e3', label: '#d65a7f', accent: '#ffe08a',
    line: 'Thick, smooth', it: 'and a little sweet.', tags: ['Breakfast', 'With fruit', 'Dessert'] }
];

// Draws a label for any product onto a canvas (used for 3D textures and the shelf).
export function paintLabel(cv, p, { w = 512, h = 1024 } = {}) {
  cv.width = w; cv.height = h;
  const g = cv.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
  // colour field with a wave edge
  g.fillStyle = p.label;
  g.beginPath(); g.moveTo(0, h * .46);
  for (let x = 0; x <= w; x += 8) g.lineTo(x, h * .46 + Math.sin(x / w * Math.PI * 2) * h * .025);
  g.lineTo(w, h); g.lineTo(0, h); g.fill();
  // wordmark
  g.fillStyle = p.label; g.textAlign = 'center';
  g.font = `${w * .2}px Serif, Georgia, serif`;
  g.fillText('Inyange', w / 2, h * .2);
  g.font = `600 ${w * .045}px Inter, sans-serif`; g.fillStyle = '#5d6788';
  g.fillText('MADE IN RWANDA', w / 2, h * .26);
  // illustration
  const cx = w / 2, cy = h * .66;
  if (p.id === 'milk') {
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(cx, cy, w * .26, w * .3, 0, 0, 7); g.fill();
    g.fillStyle = p.accent; g.beginPath(); g.ellipse(cx, cy + w * .06, w * .2, w * .14, 0, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(cx - w * .08, cy - w * .1, w * .05, 0, 7); g.fill();
  } else if (p.id === 'mango') {
    g.fillStyle = '#ffc21f'; g.beginPath(); g.ellipse(cx, cy, w * .22, w * .28, -.5, 0, 7); g.fill();
    g.fillStyle = '#ff5a1f'; g.beginPath(); g.ellipse(cx + w * .06, cy + w * .06, w * .14, w * .18, -.5, 0, 7); g.fill();
    g.fillStyle = p.accent; g.beginPath(); g.ellipse(cx + w * .12, cy - w * .27, w * .1, w * .04, -.6, 0, 7); g.fill();
  } else if (p.id === 'passion') {
    g.fillStyle = '#2a0b4d'; g.beginPath(); g.arc(cx, cy, w * .27, 0, 7); g.fill();
    g.fillStyle = '#ffcf3d'; g.beginPath(); g.arc(cx, cy, w * .2, 0, 7); g.fill();
    g.fillStyle = '#1a1a1a';
    for (let i = 0; i < 26; i++) { const a = i * 2.4, r = w * .03 + (i % 7) * w * .022; g.beginPath(); g.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, w * .012, 0, 7); g.fill(); }
  } else if (p.id === 'water') {
    g.fillStyle = 'rgba(255,255,255,.95)';
    g.beginPath(); g.moveTo(cx, cy - w * .3); g.bezierCurveTo(cx + w * .26, cy, cx + w * .2, cy + w * .26, cx, cy + w * .26); g.bezierCurveTo(cx - w * .2, cy + w * .26, cx - w * .26, cy, cx, cy - w * .3); g.fill();
    g.fillStyle = '#8fe6ff'; g.beginPath(); g.arc(cx - w * .06, cy + w * .06, w * .06, 0, 7); g.fill();
  } else {
    g.fillStyle = '#fff4e3'; g.beginPath(); g.arc(cx, cy, w * .26, 0, 7); g.fill();
    g.fillStyle = p.accent; for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(cx - w * .1 + i * w * .1, cy - w * .02, w * .03, w * .1, .3 * i, 0, 7); g.fill(); }
  }
  g.fillStyle = '#fff'; g.font = `${w * .095}px Serif, Georgia, serif`;
  g.fillText(p.name, w / 2, h * .93, w * .9);
  return cv;
}
