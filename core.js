'use strict';
/* core.js: SVG helpers, digits as pen strokes, sounds, handwriting checks, saved work.
   Every screen is 1200 x 800 units, scaled to fit. */
const NS = 'http://www.w3.org/2000/svg', W = 1200, H = 800;
const C = { line: '#44525f', dot: '#2f3a44', soft: '#b9c5cf', ink: '#2f6fd0', ok: '#3f9f55', hint: '#f59a23', go: '#3f9f55',
  yellow: '#ffd23f', blue: '#4a90e2', orange: '#f5862b', red: '#e5484d', green: '#55b45c' };

function el(tag, attrs = {}, parent) {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}
const r1 = v => Math.round(v * 10) / 10;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const inBox = (z, p, pad = 0) => p.x >= z.x - pad && p.x <= z.x + z.w + pad && p.y >= z.y - pad && p.y <= z.y + z.h + pad;
const mid = z => ({ x: z.x + z.w / 2, y: z.y + z.h / 2 });

/* ---------- digits: centre lines in writing order and direction, y 0 (top) to 100 ---------- */
const DIGITS = {
  0: { w: 56, s: ['M28 0 C-9 0 -9 100 28 100 C65 100 65 0 28 0'] },
  1: { w: 0, s: ['M0 0 L0 100'] },
  2: { w: 56, s: ['M3 24 C6 -8 54 -8 54 26 C54 48 22 72 2 100 L56 100'] },
  3: { w: 56, s: ['M4 14 C14 -6 52 -4 50 24 C49 44 32 48 22 48 C36 48 56 52 56 74 C56 106 12 108 2 84'] },
  4: { w: 60, s: ['M4 0 L4 58 L60 58', 'M42 0 L42 100'] },
  5: { w: 56, s: ['M8 0 L6 44 C22 32 56 36 56 68 C56 104 14 108 2 86', 'M8 0 L52 0'] },
  6: { w: 56, s: ['M44 2 C16 16 2 44 2 70 C2 110 54 110 54 72 C54 40 8 40 3 72'] },
  7: { w: 56, s: ['M2 0 L56 0 L18 100'] },
  8: { w: 56, s: ['M50 14 C40 -6 6 -4 6 22 C6 48 54 46 54 74 C54 108 2 108 2 74 C2 46 50 48 50 22 C50 18 50 16 50 14'] },
  9: { w: 54, s: ['M52 22 C48 -8 2 -6 2 26 C2 58 50 56 52 24 L52 100'] },
};
const ALT = { 4: ['M40 0 L2 62 L60 62', 'M40 0 L40 100'], 7: ['M2 0 L56 0 L18 100', 'M14 50 L50 50'], 9: ['M52 22 C48 -8 2 -6 2 26 C2 58 50 56 52 24 L30 100'] };
const place = (d, ox, oy, s) => { let i = 0; return d.replace(/-?\d*\.?\d+/g, m => r1((i++ % 2 ? oy : ox) + m * s)); };
/* The strokes of a number, centred on cx, top at y. */
function numberPaths(n, cx, y, s) {
  const ds = [...String(n)].map(c => DIGITS[c]), gap = 34;
  let x = cx - (ds.reduce((a, d) => a + d.w, 0) + gap * (ds.length - 1)) * s / 2;
  return ds.flatMap(d => { const r = d.s.map(p => place(p, x, y, s)); x += (d.w + gap) * s; return r; });
}
const stroke = (d, parent, color, width, extra = {}) =>
  el('path', { d, fill: 'none', stroke: color, 'stroke-width': width, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', ...extra }, parent);
function sample(d, step = 6) {
  const p = el('path', { d }), L = p.getTotalLength(), n = Math.max(2, Math.ceil(L / step)), out = [];
  for (let i = 0; i <= n; i++) { const q = p.getPointAtLength(L * i / n); out.push({ x: q.x, y: q.y }); }
  return out;
}
const DOT = 14, DOT_W = 7;                             // dotted numbers: distance between the dots, width of a dot
const ptsPath = pts => 'M' + pts.map(p => r1(p.x) + ' ' + r1(p.y)).join(' L') + (pts.length === 1 ? ` L${r1(pts[0].x + .1)} ${r1(pts[0].y)}` : '');
const lineLen = pts => pts.reduce((a, p, i) => a + (i ? dist(p, pts[i - 1]) : 0), 0);
function dense(pts, step) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], n = Math.ceil(dist(a, b) / step);
    for (let j = 1; j <= n; j++) out.push({ x: a.x + (b.x - a.x) * j / n, y: a.y + (b.y - a.y) * j / n });
  }
  return out;
}

/* ---------- handwriting ---------- */
/* Tracing. Each stroke is judged alone: one that runs off the dots is refused (it fades away),
   the good ones add up until the whole number is covered. */
function strokeFits(tmpl, pts, tol) {
  const ink = dense(pts, 5), all = tmpl.flat();
  const off = ink.filter(q => !all.some(p => dist(p, q) < tol * 1.2)).length;
  const len = tmpl.reduce((a, s) => a + lineLen(s), 0);
  return off / ink.length < 0.25 && lineLen(pts) < 2.2 * len + 60;
}
function covered(tmpl, strokes, tol) {
  const ink = strokes.flatMap(s => dense(s, 5));
  return tmpl.every(s => s.filter(p => ink.some(q => dist(p, q) < tol)).length / s.length > 0.8);
}
/* Free writing: compare the shape with every digit; the wanted one must be (nearly) the closest. */
function normal(strokes) {
  const p = strokes.flatMap(s => dense(s, 4));
  const xs = p.map(q => q.x), ys = p.map(q => q.y), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const k = 100 / Math.max(x1 - x0, y1 - y0, 1);
  const all = p.map(q => ({ x: (q.x - (x0 + x1) / 2) * k, y: (q.y - (y0 + y1) / 2) * k })), n = Math.ceil(all.length / 90);
  return all.filter((_, i) => i % n === 0);
}
let shapes = null;
function digitScores(strokes) {
  shapes = shapes || Object.keys(DIGITS).flatMap(c => [DIGITS[c].s, ALT[c]].filter(Boolean).map(s => ({ c, p: normal(s.map(d => sample(d, 4))) })));
  const ink = normal(strokes), far = (a, b) => a.reduce((s, p) => s + Math.min(...b.map(q => dist(p, q))), 0) / a.length;
  const out = {};
  for (const t of shapes) out[t.c] = Math.min(out[t.c] ?? 1e9, far(ink, t.p) + far(t.p, ink));
  return out;
}
/* Two tall marks beside each other with a gap: this is 18, not 8. */
function sideBySide(strokes) {
  const span = (list, k) => { const v = list.flat().map(p => p[k]); return [Math.min(...v), Math.max(...v)]; };
  const [top, bottom] = span(strokes, 'y'), h = bottom - top, all = [...strokes].sort((a, b) => span([a], 'x')[0] - span([b], 'x')[0]);
  return all.some((_, i) => {
    if (!i) return false;
    const a = all.slice(0, i), b = all.slice(i), tall = z => { const [y0, y1] = span(z, 'y'); return y1 - y0 > .55 * h; };
    return span(b, 'x')[0] - span(a, 'x')[1] > .07 * h && tall(a) && tall(b);
  });
}
function looksLike(n, strokes, min = 60) {
  if (n > 9) {                                         // two digits: some strokes on the left, the others on the right
    const at = s => (Math.min(...s.map(p => p.x)) + Math.max(...s.map(p => p.x))) / 2, all = [...strokes].sort((a, b) => at(a) - at(b));
    return all.some((_, i) => i > 0 && looksLike(Math.floor(n / 10), all.slice(0, i), 30) && looksLike(n % 10, all.slice(i), 30));
  }
  if (strokes.reduce((a, s) => a + lineLen(s), 0) < min || sideBySide(strokes)) return false;
  const s = digitScores(strokes), best = Math.min(...Object.values(s));
  return s[n] < 26 && s[n] <= best * 1.15;
}

/* ---------- quiet sounds, no words ---------- */
const Sound = (() => {
  let ctx = null, on = true;
  try { on = localStorage.getItem('math.sound') !== 'off'; } catch (e) { /* private mode */ }
  const wake = () => { try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state !== 'running') ctx.resume(); } catch (e) { /* no sound */ } };
  for (const t of ['pointerup', 'click']) document.addEventListener(t, wake, true);
  function note(f, at = 0, dur = 0.35, vol = 0.12) {
    if (!on || !ctx) return;
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at;
    o.frequency.value = f; o.connect(g); g.connect(ctx.destination);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.start(t); o.stop(t + dur + 0.05);
  }
  const SCALE = [262, 294, 330, 349, 392, 440, 494, 523, 587, 659];
  return {
    count: n => note(SCALE[(n - 1) % 10]),
    bug: b => note(b === 'L' ? 523 : 330, 0, 0.3),
    ok: () => { note(392); note(523, 0.12, 0.5); },
    done: () => { note(392, 0.1); note(494, 0.25); note(587, 0.4); note(784, 0.55, 0.9); },
    get on() { return on; },
    toggle() { on = !on; try { localStorage.setItem('math.sound', on ? 'on' : 'off'); } catch (e) { /* private mode */ } },
  };
})();

/* ---------- saved work: for each step, the finished goals and the child's strokes ---------- */
const Work = {
  key: (page, step) => `math.work.${page}.${step}`,
  load(page, step) { try { return JSON.parse(localStorage.getItem(this.key(page, step))) || {}; } catch (e) { return {}; } },
  save(page, step, data) { try { localStorage.setItem(this.key(page, step), JSON.stringify(data)); } catch (e) { /* not kept */ } },
  clear(page, step) { try { localStorage.removeItem(this.key(page, step)); } catch (e) { /* not kept */ } },
};
