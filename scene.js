'use strict';
/* scene.js: the pictures, one worksheet step (Scene) and the wordless hint (Demo). */

/* ---------- pictures ---------- */
const PIPS = { 0: [], 1: [[0, 0]], 2: [[1, -1], [-1, 1]], 3: [[1, -1], [0, 0], [-1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]] };
const Art = {
  /* halves: [left, right] dots; or digit: the right half shows the number. Returns the dots' places. */
  domino(g, x, y, w, h, halves, digit) {
    el('rect', { x, y, width: w, height: h, rx: h * .16, fill: '#fff', stroke: C.line, 'stroke-width': 4 }, g);
    el('line', { x1: x + w / 2, x2: x + w / 2, y1: y + h * .08, y2: y + h * .92, stroke: C.line, 'stroke-width': 3 }, g);
    const dots = [], r = h * .085, dx = Math.min(h * .28, w * .21 - r);   // a tall domino: keep the dots off the edges
    halves.forEach((n, i) => PIPS[n].forEach(([a, b]) => {
      const p = { x: x + w * (.25 + .5 * i) + a * dx, y: y + h / 2 + b * h * .28, r };
      el('circle', { cx: p.x, cy: p.y, r, fill: C.dot }, g); dots.push(p);
    }));
    if (digit !== undefined) numberPaths(digit, x + w * .75, y + h * .2, h * .006).forEach(d => stroke(d, g, C.line, 6));
    return dots;
  },
  /* n: how many, or [upper row, lower row]. bug: a kind of bug, or one for each column; without it, dots; or bug(g, x, y, c) draws a thing. */
  tenFrame(g, x, y, c, n, bug) {
    const [up, low] = Array.isArray(n) ? n : [Math.min(n, 5), Math.max(0, n - 5)], dots = [];
    for (let i = 0; i < 10; i++) {
      const cx = x + (i % 5) * c, cy = y + (i > 4 ? c : 0), p = { x: cx + c / 2, y: cy + c / 2 };
      el('rect', { x: cx, y: cy, width: c, height: c, fill: '#fff', stroke: C.line, 'stroke-width': 3 }, g);
      if (i % 5 >= (i > 4 ? low : up)) continue;
      if (typeof bug === 'function') bug(g, p.x, p.y, c);
      else if (bug) Art.bugAt(g, Array.isArray(bug) ? bug[i % 5] : bug, p.x, p.y, c * .0088);
      else { p.r = c * .37; el('circle', { cx: p.x, cy: p.y, r: p.r, fill: C.dot }, g); }
      dots.push(p);
    }
    return dots;
  },
  /* A domino that stands: [upper, lower] dots. */
  dominoV(g, x, y, w, h, halves) {
    el('rect', { x, y, width: w, height: h, rx: w * .16, fill: '#fff', stroke: C.line, 'stroke-width': 4 }, g);
    el('line', { x1: x + w * .08, x2: x + w * .92, y1: y + h / 2, y2: y + h / 2, stroke: C.line, 'stroke-width': 3 }, g);
    const dots = [], r = w * .085;
    halves.forEach((n, i) => PIPS[n].forEach(([a, b]) => {
      const p = { x: x + w / 2 - a * w * .28, y: y + h * (.25 + .5 * i) + b * w * .28, r };
      el('circle', { cx: p.x, cy: p.y, r, fill: C.dot }, g); dots.push(p);
    }));
    return dots;
  },
  dog(g, x, y, k) {                                    // sits by its house
    const d = el('g', { transform: `translate(${x} ${y}) scale(${k})`, stroke: '#5a4632', 'stroke-width': 4, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, g);
    stroke('M38 30 C62 26 62 4 54 -6', d, '#5a4632', 9);
    el('path', { d: 'M-22 50 C-26 6 -8 -8 10 -8 C36 -6 46 26 42 50 Z', fill: '#e8c79a' }, d);
    el('path', { d: 'M-22 50 C-24 40 -4 40 -4 50 Z M14 50 C12 38 42 38 42 50 Z', fill: '#fff' }, d);
    el('ellipse', { cx: -8, cy: -30, rx: 28, ry: 25, fill: '#e8c79a' }, d);
    el('path', { d: 'M14 -50 C34 -52 36 -20 24 -10 C14 -14 10 -34 14 -50 Z', fill: '#a9764a' }, d);
    el('ellipse', { cx: -26, cy: -20, rx: 16, ry: 11, fill: '#fff' }, d);
    el('circle', { cx: -38, cy: -24, r: 5, fill: '#333' }, d); el('circle', { cx: -12, cy: -36, r: 3.5, fill: '#333', stroke: 'none' }, d);
    el('path', { d: 'M-14 -6 L20 -4', stroke: C.red, 'stroke-width': 9 }, d);
    return d;
  },
  shape(g, kind, x, y, s, fill) {                            // x, y: centre; s: size
    const a = { fill: fill || (kind === 'circle' ? '#9db8d2' : '#fff'), stroke: C.line, 'stroke-width': 4, 'stroke-linejoin': 'round' }, h = s / 2;
    if (kind === 'square') el('rect', { x: x - h, y: y - h, width: s, height: s, ...a }, g);
    if (kind === 'circle') el('circle', { cx: x, cy: y, r: h, ...a }, g);
    if (kind === 'triangle') el('polygon', { points: `${x},${y - h} ${x + h},${y + h} ${x - h},${y + h}`, ...a }, g);
    if (kind === 'star') el('polygon', { points: Array.from({ length: 10 }, (_, i) => { const r = (i % 2 ? .23 : .56) * s, t = (i * 36 - 90) * Math.PI / 180; return `${r1(x + r * Math.cos(t))},${r1(y + 3 + r * Math.sin(t))}`; }).join(' '), ...a }, g);
  },
  /* A bug drawn around 0,0 in a 100 x 100 box. */
  bug(g, kind) {
    const b = el('g', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g), both = f => { f(1); f(-1); };
    if (kind === 'L') {
      both(k => ['M18 -12 L36 -20', 'M24 6 L42 6', 'M20 22 L36 32'].forEach(d => stroke(d, el('g', { transform: `scale(${k} 1)` }, b), '#333', 5)));
      both(k => stroke('M6 -32 Q8 -42 18 -45', el('g', { transform: `scale(${k} 1)` }, b), '#333', 4));
      el('circle', { cx: 0, cy: -24, r: 14, fill: '#333' }, b);
      el('ellipse', { cx: 0, cy: 8, rx: 29, ry: 31, fill: '#e2574c', stroke: '#333', 'stroke-width': 4 }, b);
      el('line', { x1: 0, x2: 0, y1: -22, y2: 38, stroke: '#333', 'stroke-width': 4 }, b);
      both(k => [[14, -4, 5.5], [15, 17, 5.5]].forEach(([x, y, r]) => el('circle', { cx: k * x, cy: y, r, fill: '#333' }, b)));
    } else if (kind === 'Y') {                         // butterfly
      both(k => {
        const w = el('g', { transform: `scale(${k} 1)`, stroke: '#333', 'stroke-width': 4 }, b);
        el('path', { d: 'M3 -6 C10 -40 46 -44 46 -22 C46 -4 24 4 3 4 Z', fill: '#f5a03a' }, w);
        el('path', { d: 'M3 4 C22 4 38 14 34 28 C30 42 10 36 3 12 Z', fill: '#ffcb52' }, w);
        el('circle', { cx: 32, cy: -23, r: 5, fill: '#fff', stroke: 'none' }, w);
        stroke('M2 -20 Q6 -36 14 -42', w, '#333', 3);
      });
      el('ellipse', { cx: 0, cy: 3, rx: 5, ry: 24, fill: '#333' }, b);
    } else if (kind === 'B') {                         // beetle
      both(k => ['M14 -10 L32 -22 L34 -34', 'M20 6 L40 4', 'M18 22 L34 32 L34 44', 'M5 -34 Q8 -44 18 -46'].forEach(d => stroke(d, el('g', { transform: `scale(${k} 1)` }, b), '#333', 4.5)));
      el('circle', { cx: 0, cy: -28, r: 10, fill: '#333' }, b);
      el('ellipse', { cx: 0, cy: -14, rx: 17, ry: 10, fill: '#2f8f83', stroke: '#333', 'stroke-width': 4 }, b);
      el('ellipse', { cx: 0, cy: 14, rx: 21, ry: 29, fill: '#46b5a6', stroke: '#333', 'stroke-width': 4 }, b);
      el('line', { x1: 0, x2: 0, y1: -14, y2: 42, stroke: '#333', 'stroke-width': 4 }, b);
    } else if (kind === 'F') {                         // fly
      both(k => {
        const w = el('g', { transform: `scale(${k} 1)` }, b);
        ['M10 -10 L28 -24', 'M10 0 L30 -6', 'M8 14 L20 40'].forEach(d => stroke(d, w, '#333', 4));
        el('path', { d: 'M6 -8 C26 -8 48 10 44 26 C40 38 14 24 6 2 Z', fill: '#d5ebf7', stroke: '#333', 'stroke-width': 4 }, w);
      });
      el('ellipse', { cx: 0, cy: 18, rx: 11, ry: 22, fill: '#7d8b97', stroke: '#333', 'stroke-width': 4 }, b);
      el('circle', { cx: 0, cy: -8, r: 12, fill: '#5c6974', stroke: '#333', 'stroke-width': 4 }, b);
      both(k => el('circle', { cx: k * 8, cy: -27, r: 8, fill: '#d9534f', stroke: '#333', 'stroke-width': 3 }, b));
    } else if (kind === 'G') {                         // grasshopper, from the side
      ['M-14 12 L-20 34 L-28 34', 'M-2 14 L0 34 L-8 34', 'M-36 -8 Q-44 -26 -34 -36', 'M-32 -10 Q-32 -28 -20 -34'].forEach(d => stroke(d, b, '#33691e', 4.5));
      el('path', { d: 'M-24 -6 L40 2 Q48 6 40 10 L-20 14 Z', fill: '#a5d66b', stroke: '#33691e', 'stroke-width': 4 }, b);
      el('ellipse', { cx: -32, cy: 2, rx: 12, ry: 13, fill: '#7cb342', stroke: '#33691e', 'stroke-width': 4 }, b);
      el('circle', { cx: -36, cy: -2, r: 3.5, fill: '#222' }, b);
      stroke('M6 10 L24 -26 L38 34 L46 34', b, '#33691e', 8); stroke('M6 10 L24 -26', b, '#7cb342', 4);
    } else {
      both(k => ['M10 -8 L30 -30 L36 -46', 'M12 -4 L36 -12 L48 -28', 'M12 2 L36 8 L47 26', 'M10 8 L28 26 L32 46'].forEach(d => stroke(d, el('g', { transform: `scale(${k} 1)` }, b), '#5b4a7d', 5)));
      el('ellipse', { cx: 0, cy: 18, rx: 19, ry: 22, fill: '#8a75b5', stroke: '#5b4a7d', 'stroke-width': 4 }, b);
      el('circle', { cx: 0, cy: -10, r: 14, fill: '#8a75b5', stroke: '#5b4a7d', 'stroke-width': 4 }, b);
      both(k => el('circle', { cx: k * 5, cy: -14, r: 3, fill: '#fff' }, b));
    }
    return b;
  },
  /* Counting sticks around x, y: h high, d apart; every fifth one lies across. Returns a place on each stick for counting. */
  tally(g, x, y, h, n, d) {
    const groups = Math.ceil(n / 5), last = n % 5 || 5, w = Math.min(d * .62, h * .12), step = 3 * d + 2.6 * d, gw = z => 3 * d * Math.min(1, (z - 1) / 3), total = (groups - 1) * step + gw(last), out = [];
    const stick = (cx, cy, len, turn) => el('rect', { x: cx - w / 2, y: cy - len / 2, width: w, height: len, rx: w / 2, transform: `rotate(${r1(turn)} ${r1(cx)} ${r1(cy)})`, fill: '#eccb92', stroke: '#a17a3c', 'stroke-width': Math.min(4, w * .22) }, g);
    for (let i = 0; i < n; i++) {
      const j = i % 5, left = x - total / 2 + Math.floor(i / 5) * step;
      if (j < 4) { stick(left + j * d, y, h, 0); out.push({ x: left + j * d, y: y + (j % 2 ? -.02 : -.24) * h, small: Math.min(22, d * .62) }); continue; }
      const dx = 4.6 * d, dy = h * .62, len = Math.hypot(dx, dy);
      stick(left + 1.5 * d, y, len, -Math.atan2(dx, dy) * 180 / Math.PI);
      out.push({ x: left + 1.5 * d + dx * .42, y: y + dy * .42, small: Math.min(22, d * .62) });
    }
    return out;
  },
  wheel(g, x, y, r) {
    el('circle', { cx: x, cy: y, r, fill: '#fff', stroke: '#444', 'stroke-width': r * .2 }, g);
    for (let i = 0; i < 4; i++) { const t = i * Math.PI / 4, a = r * .85 * Math.cos(t), b = r * .85 * Math.sin(t); el('line', { x1: x - a, x2: x + a, y1: y - b, y2: y + b, stroke: '#9aa7b3', 'stroke-width': r * .06 }, g); }
    el('circle', { cx: x, cy: y, r: r * .16, fill: '#444' }, g);
    return { x, y, r };
  },
  /* A bike or a trike, 210 x 130 around x, y; returns the wheels. */
  bike(g, x, y, k) {
    const e = el('g', { transform: `translate(${x} ${y}) scale(${k})` }, g), W2 = [[-60, 25], [60, 25]];
    W2.forEach(([a, b]) => Art.wheel(e, a, b, 38));
    stroke('M-60 25 L-32 -24 L30 -24 L-12 28 Z M-12 28 L-38 -40 M60 25 L36 -46', e, '#2f6fb3', 8);
    stroke('M-54 -42 H-24 M36 -46 Q44 -56 58 -50', e, '#444', 9);
    el('circle', { cx: -12, cy: 28, r: 9, fill: '#444' }, e);
    return W2.map(([a, b]) => ({ x: x + a * k, y: y + b * k, r: 0 + 38 * k * .5 }));
  },
  trike(g, x, y, k) {
    const e = el('g', { transform: `translate(${x} ${y}) scale(${k})` }, g), W3 = [[-22, 22, 24], [-74, 40, 24], [58, 22, 42]];
    Art.wheel(e, ...W3[0]);
    stroke('M-74 40 L-22 22 M-48 31 C-40 -10 0 -10 42 -22 M58 22 L38 -46', e, '#d9534f', 9);
    Art.wheel(e, ...W3[1]); Art.wheel(e, ...W3[2]);
    stroke('M-62 -14 H-22 M-44 -12 L-40 8 M22 -52 Q38 -46 56 -54', e, '#444', 9);
    return [W3[1], W3[0], W3[2]].map(([a, b, r]) => ({ x: x + a * k, y: y + b * k, r: r * k * .5 }));
  },
  wear(g, kind, x, y, k, flip) {                       // a shoe, a mitten...: the left one, or the right one (flip)
    const e = el('g', { transform: `translate(${x} ${y}) scale(${flip ? -k : k} ${k})`, stroke: C.line, 'stroke-width': 4, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, g), p = (d, fill) => el('path', { d, fill }, e);
    if (kind === 'shoe') { p('M-62 -22 Q-60 -30 -48 -28 Q-30 -14 -8 -24 Q14 2 52 8 Q70 14 66 32 H-62 Z', '#e2574c'); p('M-66 28 H68 V42 H-66 Z', '#fff'); p('M-4 -14 L-16 0 M8 -4 L-4 10 M22 4 L12 16', 'none'); }
    if (kind === 'mitten') { p('M-30 30 V-20 C-30 -66 34 -66 34 -20 V-6 C40 -26 62 -22 58 -4 C54 14 40 20 34 30 Z', '#4a90e2'); p('M-36 30 H40 V54 H-36 Z', '#fff'); p('M-12 -22 H16 M2 -36 V-8', 'none'); }
    if (kind === 'sock') { p('M-34 -58 H12 V4 C22 14 62 18 60 38 C58 58 20 54 -4 44 C-34 32 -34 20 -34 0 Z', '#5cb85c'); p('M-34 -58 H12 V-40 H-34 Z', '#fff'); p('M-34 -22 H12 M-34 -4 H12', 'none'); }
    if (kind === 'boot') { p('M-40 -58 H12 V4 Q56 6 60 30 V40 H-40 Z', '#ffcb52'); p('M-44 40 H64 V54 H-44 Z', '#8a6a4f'); p('M-40 -40 H12', 'none'); }
    return e;
  },
  /* An open hand around x, y (about 200 x 250 at k = 1) with n coins or counters in it; returns their places. */
  hand(g, x, y, k, flip, n, item) {
    const e = el('g', { transform: `translate(${x} ${y}) scale(${flip ? -k : k} ${k})` }, g);
    const F = ['M-40 20 L-64 -72', 'M-14 0 L-22 -104', 'M16 0 L24 -104', 'M42 20 L66 -70', 'M42 62 L96 14', 'M0 90 L0 128'];
    for (const [c, a] of [['#8a6242', 5], ['#fbe0c6', 0]]) {
      F.forEach((d, i) => stroke(d, e, c, (i === 5 ? 74 : 34) + 2 * a, i === 5 ? { 'stroke-linecap': 'butt' } : {}));
      el('ellipse', { cx: 0, cy: 48, rx: 62 + a, ry: 60 + a, fill: c }, e);
    }
    return [[], [[0, 0]], [[-1, .5], [1, -.5]], [[0, -1], [-1, .8], [1, .8]], [[-1, -1], [1, -1], [-1, 1], [1, 1]], [[-1.25, -1.1], [1.25, -1.1], [0, 0], [-1.25, 1.1], [1.25, 1.1]]][n]
      .map(([a, b]) => { const p = { x: x + a * 24 * k, y: y + (48 + b * 24) * k, small: 19 * k }; item(g, p.x, p.y, 19 * k); return p; });
  },
  counter(g, x, y, r) { return el('circle', { cx: x, cy: y, r, fill: '#6f7f8d', stroke: C.line, 'stroke-width': 3 }, g); },
  penny(g, x, y, r) { el('circle', { cx: x, cy: y, r, fill: '#d08a55', stroke: '#7d4a25', 'stroke-width': r * .14 }, g); return el('circle', { cx: x, cy: y, r: r * .68, fill: '#e0a273', stroke: '#a7683b', 'stroke-width': r * .07 }, g); },
  nickel(g, x, y, r) { el('circle', { cx: x, cy: y, r, fill: '#cfd6dc', stroke: '#66737e', 'stroke-width': r * .12 }, g); numberPaths(5, x, y - r * .5, r * .01).forEach(d => stroke(d, g, '#66737e', r * .12)); },
  acorn(g, x, y, k) {
    const e = el('g', { transform: `translate(${x} ${y}) scale(${k})`, stroke: '#5a4026', 'stroke-width': 4, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, g);
    stroke('M2 -34 Q4 -46 14 -48', e, '#5a4026', 7);
    el('path', { d: 'M-32 -10 C-32 22 -12 34 0 48 C12 34 32 22 32 -10 Z', fill: '#f6dfae' }, e);
    el('path', { d: 'M-40 -8 C-40 -44 40 -44 40 -8 Q0 4 -40 -8 Z', fill: '#a9764a' }, e);
    return e;
  },
  squirrel(g, x, y, k) {                               // looks to the left
    const e = el('g', { transform: `translate(${x} ${y}) scale(${k})`, stroke: '#6b3f1f', 'stroke-width': 4, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, g), p = (d, fill) => el('path', { d, fill }, e);
    p('M18 50 C62 44 34 8 40 -12 C44 -28 62 -22 58 -6 C78 -30 58 -58 34 -48 C8 -36 26 4 10 34 Z', '#d98a4b');
    p('M-22 52 C-34 20 -14 -6 6 -4 C28 0 32 34 22 52 Z', '#c9783a');
    p('M-20 -30 L-14 -52 L-4 -34 Z', '#c9783a');
    el('ellipse', { cx: -16, cy: -18, rx: 24, ry: 19, fill: '#c9783a' }, e);
    el('ellipse', { cx: -6, cy: 30, rx: 12, ry: 17, fill: '#f6dfae', stroke: 'none' }, e);
    p('M-16 14 L-32 16 M22 52 H-26', 'none');
    el('circle', { cx: -22, cy: -22, r: 3.5, fill: '#222', stroke: 'none' }, e); el('circle', { cx: -40, cy: -15, r: 4, fill: '#222', stroke: 'none' }, e);
    return e;
  },
  frog(g, x, y, k, fill = '#fff') {                    // looks to the right; its fill can be changed as one
    const e = el('g', { transform: `translate(${x} ${y}) scale(${k})`, fill, stroke: '#333', 'stroke-width': 4, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, g), p = d => el('path', { d }, e);
    p('M22 8 L30 40 L46 42 M30 40 L24 46').setAttribute('fill', 'none');
    p('M-46 34 C-52 0 -14 -28 14 -34 C30 -52 48 -44 48 -30 C66 -24 66 -10 46 -4 C34 16 0 38 -46 34 Z');
    p('M-50 40 C-50 10 -22 4 -8 22 C-2 34 -14 40 -24 40 H-4 L4 46 H-50 Z');
    stroke('M34 -10 Q50 -8 60 -18', e, '#333', 4);
    el('circle', { cx: 36, cy: -34, r: 8, fill: '#fff' }, e); el('circle', { cx: 38, cy: -34, r: 3, fill: '#222', stroke: 'none' }, e);
    return e;
  },
  longPencil(g, x, y, len, h) {
    const e = el('g', { fill: '#fff', stroke: C.line, 'stroke-width': 4, 'stroke-linejoin': 'round' }, g), t = h * 1.1;
    el('path', { d: `M${x + 30} ${y} H${x + len - t} L${x + len} ${y + h / 2} L${x + len - t} ${y + h} H${x + 30} Z` }, e);
    el('path', { d: `M${x + 30} ${y} H${x + 14} Q${x} ${y} ${x} ${y + h / 2} Q${x} ${y + h} ${x + 14} ${y + h} H${x + 30} Z M${x + 48} ${y} V${y + h}`, }, e);
    el('path', { d: `M${x + len - t * .35} ${y + h * .32} L${x + len} ${y + h / 2} L${x + len - t * .35} ${y + h * .68} Z`, fill: '#444' }, e);
    return e;
  },
  truck(g, x, y) {                                     // 300 x 150, from its upper left corner
    const e = el('g', { transform: `translate(${x} ${y})`, fill: '#fff', stroke: C.line, 'stroke-width': 5, 'stroke-linejoin': 'round' }, g);
    el('path', { d: 'M6 62 H138 V14 Q138 6 146 6 H198 Q206 6 211 14 L232 60 L280 68 Q294 72 294 86 V118 H6 Z' }, e);
    el('path', { d: 'M156 56 V24 H192 L212 56 Z', fill: '#d5ebf7' }, e); el('path', { d: 'M138 62 V118', fill: 'none' }, e);
    for (const a of [66, 238]) { el('circle', { cx: a, cy: 120, r: 27, fill: '#444' }, e); el('circle', { cx: a, cy: 120, r: 11, fill: '#fff' }, e); }
    return e;
  },
  bus(g, x, y) {                                       // 560 x 210
    const e = el('g', { transform: `translate(${x} ${y})`, fill: '#fff', stroke: C.line, 'stroke-width': 5, 'stroke-linejoin': 'round' }, g);
    el('path', { d: 'M8 26 Q8 6 28 6 H446 Q462 6 464 24 L470 88 L536 98 Q552 102 552 118 V176 H8 Z' }, e);
    for (let i = 0; i < 6; i++) el('rect', { x: 28 + i * 60, y: 28, width: 48, height: 52, rx: 6, fill: '#d5ebf7' }, e);
    el('rect', { x: 398, y: 28, width: 46, height: 136, rx: 6, fill: '#d5ebf7' }, e); el('path', { d: 'M8 110 H392', fill: 'none' }, e);
    for (const a of [110, 478]) { el('circle', { cx: a, cy: 178, r: 32, fill: '#444' }, e); el('circle', { cx: a, cy: 178, r: 13, fill: '#fff' }, e); }
    return e;
  },
  bugAt(g, kind, x, y, k) { const e = el('g', { transform: `translate(${x} ${y}) scale(${k})` }, g); Art.bug(e, kind); return e; },
  /* A train of cubes; returns the cubes. */
  cubes(g, x, y, c, n, fill = '#fff') {
    if (n) el('rect', { x: x + n * c, y: y + c * .12, width: c * .22, height: c * .76, fill, stroke: C.line, 'stroke-width': 4, class: 'knob' }, g);
    return Array.from({ length: n }, (_, i) => {
      const node = el('rect', { x: x + i * c, y, width: c, height: c, fill, stroke: C.line, 'stroke-width': 4 }, g);
      return { node, x: x + (i + .5) * c, y: y + c / 2, r: c * .28, zone: { x: x + i * c, y, w: c, h: c } };
    });
  },
  crayon(g, x, y, color, w = 150) {                    // lies flat, its tip points left; x, y: middle of the left end
    const e = el('g', { transform: `translate(${x} ${y})`, stroke: C.line, 'stroke-width': 4, 'stroke-linejoin': 'round' }, g);
    el('path', { d: 'M34 -16 L6 -6 Q0 0 6 6 L34 16 Z', fill: color }, e);
    el('rect', { x: 34, y: -25, width: w - 34, height: 50, rx: 7, fill: color }, e);
    el('path', { d: `M52 -25 V25 M${w - 18} -25 V25`, fill: 'none' }, e);
    return e;
  },
  /* A white pencil, like the one the child holds; its tip is at 0,0. */
  pencil(g) {
    const p = el('g', { transform: 'rotate(-36)', stroke: '#6b7884', 'stroke-width': 4, 'stroke-linejoin': 'round' }, g);
    el('path', { d: 'M-8 14 L-17 50 V226 Q-17 242 0 242 Q17 242 17 226 V50 L8 14 Z', fill: '#fff' }, p);
    el('path', { d: 'M7 52 V228 Q15 226 15 216 V52 Z', fill: '#dde4ea', stroke: 'none' }, p);
    el('path', { d: 'M-17 50 H17', fill: 'none', 'stroke-width': 3 }, p);
    el('path', { d: 'M0 0 Q-3 0 -8 14 H8 Q3 0 0 0 Z', fill: '#6b7884' }, p);
    return p;
  },
};

/* ---------- one step of a page ---------- */
class Scene {
  constructor(build, saved = {}, onChange = () => {}) {
    this.svg = el('svg', { viewBox: `0 0 ${W} ${H}` });
    el('rect', { width: W, height: H, rx: 24, fill: '#fff' }, this.svg);
    this.art = el('g', {}, this.svg); this.lightLayer = el('g', { 'pointer-events': 'none' }, this.svg); this.lights = []; this.inkLayer = el('g', {}, this.svg); this.top = el('g', {}, this.svg);
    this.fx = el('g', { 'pointer-events': 'none' }, this.svg);
    this.goals = []; this.saved = saved; this.onChange = onChange;
    this.takers = [];                                  // who gets a finished stroke: fn(pts, path) -> true if taken
    this.grabs = [];                                   // who may be dragged: fn(point) -> { move, drop } or null
    this.cur = null; this.lastPen = -1e9; this.demo = null;
    build(this);
    for (const g of this.goals) if (saved[g.key]) { g.done = true; g.restore(saved[g.key]); }
    if (this.refresh) this.refresh();
    for (const [t, f] of [['pointerdown', this.down], ['pointermove', this.move], ['pointerup', this.up], ['pointercancel', this.up]]) this.svg.addEventListener(t, f.bind(this));
    for (const t of ['touchstart', 'touchmove']) this.svg.addEventListener(t, e => e.preventDefault(), { passive: false });
  }
  get done() { return this.goals.every(g => g.done); }

  /* A goal is one thing to do. demo(d) shows it; start() is where the child begins. */
  goal(g) { g.done = false; this.goals.push(g); return g; }
  finish(g, data = 1) {
    if (g.done) return;
    g.done = true; this.saved[g.key] = data;
    if (this.done) Sound.done(); else Sound.ok();
    if (this.refresh) this.refresh();                  // a step may show what is next
    this.onChange(this);
  }
  /* Keep half-done work or later changes. A key that is no goal starts with ~. */
  keep(key, data) { this.saved[key] = data; this.onChange(this); }

  /* ---------- dragging ----------
     o: from (centre), w, h: where it is taken; draw(g): the thing, around 0,0; off(): not now;
     moved(node, at): while it moves; drop(at): true if it fits there; lift(on): hide what was taken. */
  drag(o) {
    this.grabs.push(p => {
      if ((o.off && o.off()) || Math.abs(p.x - o.from.x) > o.w / 2 || Math.abs(p.y - o.from.y) > o.h / 2) return null;
      const g = el('g', {}, this.top), node = o.draw(g), dx = o.from.x - p.x, dy = o.from.y - p.y;
      const put = q => g.setAttribute('transform', `translate(${r1(q.x)} ${r1(q.y)})`);
      let at = { ...o.from };
      put(at); if (o.lift) o.lift(true);
      return {
        move: q => { at = { x: q.x + dx, y: q.y + dy }; put(at); if (o.moved) o.moved(node, at); },
        drop: cancelled => {
          if (!cancelled && o.drop(at)) { g.remove(); return; }
          const a = at, t0 = performance.now();        // not here: it glides back
          const step = () => { const t = Math.min(1, (performance.now() - t0) / 450); put({ x: a.x + (o.from.x - a.x) * t, y: a.y + (o.from.y - a.y) * t }); if (t < 1) requestAnimationFrame(step); else { g.remove(); if (o.lift) o.lift(false); } };
          step();
        },
      };
    });
  }

  /* ---------- finger and pencil ---------- */
  pt(e) {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(this.svg.getScreenCTM().inverse());
    return { x: p.x, y: p.y };
  }
  down(e) {
    if (e.button > 0) return;
    if (e.pointerType === 'pen') { this.lastPen = performance.now(); if (this.cur && !this.cur.pen) this.drop(true); }
    else if (e.pointerType === 'touch' && performance.now() - this.lastPen < 10000) return;   // the palm
    if (this.cur) return;
    this.stopHint();
    const p = this.pt(e);
    try { this.svg.setPointerCapture(e.pointerId); } catch (err) { /* made-up event */ }
    this.cur = { id: e.pointerId, pen: e.pointerType === 'pen', pts: [p], drag: null, path: null };
    for (const f of this.grabs) if ((this.cur.drag = f(p))) return;
    this.cur.path = this.ink([p]);
  }
  move(e) {
    const c = this.cur;
    if (!c || c.id !== e.pointerId) return;
    if (c.pen) this.lastPen = performance.now();
    if (c.drag) { c.drag.move(this.pt(e)); return; }
    const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
    for (const ev of evs.length ? evs : [e]) { const p = this.pt(ev); if (dist(p, c.pts[c.pts.length - 1]) > 1.5) c.pts.push(p); }
    c.path.setAttribute('d', ptsPath(c.pts));
  }
  up(e) { if (this.cur && this.cur.id === e.pointerId) { if (this.cur.drag && e.type === 'pointerup') this.cur.drag.move(this.pt(e)); this.drop(e.type === 'pointercancel'); } }
  drop(cancelled) {
    const c = this.cur; this.cur = null;
    if (c.drag) { c.drag.drop(cancelled); return; }
    if (cancelled) { c.path.remove(); return; }
    for (const f of this.takers) if (f(c.pts, c.path)) return;
    this.fade(c.path);
  }
  ink(pts, color = this.color || C.ink) { return stroke(ptsPath(pts), this.inkLayer, color, 11); }
  /* A wrong or stray mark is not punished: it just melts away. */
  fade(node, ms = 700) { node.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms, fill: 'forwards' }).onfinish = () => node.remove(); }

  /* ---------- a number to trace, or to write on an empty line (free) ---------- */
  number(o) {
    const { key, n, x, y, s, demo } = o;
    const ds = numberPaths(n, x, y, s), tmpl = ds.map(d => sample(d)), tol = Math.max(18, 13 * s);
    const xs = tmpl.flat().map(p => p.x), pad = 34;
    const zone = o.zone || { x: Math.min(...xs) - pad, y: y - 26, w: Math.max(...xs) - Math.min(...xs) + 2 * pad, h: 100 * s + 52 };
    const big = Math.max(1, s / 2.2);                  // very big numbers get bigger dots, not more of them
    let got = [], fails = 0, timer = 0, dots = null, free = !!o.free;
    const showDots = () => {
      free = false; dots = el('g', {}, this.art);
      ds.forEach(d => stroke(d, dots, '#8d9aa6', DOT_W * big, { 'stroke-dasharray': `0 ${r1(DOT * big)}` }));
      el('circle', { cx: tmpl[0][0].x, cy: tmpl[0][0].y, r: 4.5 * big, fill: C.go }, dots);
      this.light(goal => goal.key === key, ds, () => tmpl.map(t => got.length > 0 && covered([t], got.map(g => g.pts), tol)), big);
    };
    if (!free) showDots();
    const end = () => { if (dots) dots.setAttribute('opacity', .25); got.forEach(g => g.path.setAttribute('stroke', C.ok)); };
    const goal = this.goal({
      key, ds, start: () => tmpl[0][0],
      restore: list => { got = list.map(a => { const pts = a.map(([x, y]) => ({ x, y })); return { pts, path: this.ink(pts) }; }); end(); },
      demo: async d => { if (demo) await demo(d); for (const p of ds) await d.trace(p); await d.wait(900); },
    });
    const finish = () => { end(); this.finish(goal, got.map(g => g.pts.map(p => [r1(p.x), r1(p.y)]))); };
    this.takers.push((pts, path) => {
      const c = { x: pts.reduce((a, p) => a + p.x, 0) / pts.length, y: pts.reduce((a, p) => a + p.y, 0) / pts.length };
      if (goal.done || !inBox(zone, c)) return false;
      if (free) {
        got.push({ pts, path }); clearTimeout(timer);
        timer = setTimeout(() => {
          if (this.cur || !path.isConnected) return;   // still writing: the next stroke restarts the wait
          if (looksLike(n, got.map(g => g.pts))) return finish();
          got.forEach(g => this.fade(g.path)); got = [];
          if (++fails >= 2) showDots();                // two misses: help with the dotted number
        }, 1300);
        return true;
      }
      if (!strokeFits(tmpl, pts, tol)) return false;
      got.push({ pts, path });
      if (covered(tmpl, got.map(g => g.pts), tol)) {
        for (const g of [...got]) {                    // strokes that were not needed melt away
          const rest = got.filter(x => x !== g);
          if (rest.length && covered(tmpl, rest.map(x => x.pts), tol)) { got = rest; this.fade(g.path); }
        }
        finish();
      }
      return true;
    });
    return goal;
  }

  /* ---------- lines between things that go together ----------
     A, B: { n, dots, box, a } where n says what matches and a is the place where a line begins or ends.
     across: true when A is on the left and B on the right; else A is above B. example: a line already there. */
  match(A, B, { across = true, example } = {}) {
    const m = across ? 'x' : 'y', o = across ? 'y' : 'x';
    for (const z of [...A, ...B]) el('circle', { cx: z.a.x, cy: z.a.y, r: 9, fill: C.soft }, this.art);
    const partner = a => B.find(b => b.n === a.n), lineD = a => { const b = partner(a); return `M${a.a.x} ${a.a.y} L${b.a.x} ${b.a.y}`; };
    const around = z => { const x = Math.min(z.box.x, z.a.x) - 14, y = Math.min(z.box.y, z.a.y) - 9; return { x, y, w: Math.max(z.box.x + z.box.w, z.a.x) + 14 - x, h: Math.max(z.box.y + z.box.h, z.a.y) + 9 - y }; };
    for (const a of A) {
      if (a.n === example) { stroke(lineD(a), this.art, C.line, 7); continue; }
      a.goal = this.goal({
        key: 'm' + a.n, ds: [lineD(a)], start: () => a.a,
        restore: () => stroke(lineD(a), this.inkLayer, C.ok, 9),
        demo: async d => {
          const b = partner(a);
          d.spot(around(a), around(b));
          if (!a.n) await d.wait(700);                 // nothing to count: just look at the two empty places
          await d.count(a.dots); await d.count(b.dots);
          await d.trace(lineD(a)); Sound.ok(); await d.wait(1000);
        },
      });
    }
    const near = (list, p) => list.reduce((q, z) => Math.abs(z.a[o] - p[o]) < Math.abs(q.a[o] - p[o]) ? z : q);
    const lo = A[0].a[m] + (B[0].a[m] - A[0].a[m]) * .4, hi = A[0].a[m] + (B[0].a[m] - A[0].a[m]) * .6;
    this.takers.push((pts, path) => {
      let p = pts[0], q = pts[pts.length - 1];
      if (p[m] > q[m]) [p, q] = [q, p];
      if (p[m] > lo || q[m] < hi) return false;
      const a = near(A, p), b = near(B, q);
      if (a.n !== b.n || !a.goal || a.goal.done) return false;
      path.remove(); a.goal.restore(); this.finish(a.goal);
      return true;
    });
  }

  /* ---------- colouring ----------
     Which of these things did the stroke colour? A tap counts, and a few centimetres of scribble. */
  touched(things, pts) {
    const ink = dense(pts, 5), tap = lineLen(pts) < 25;
    return things.filter(t => { const n = ink.filter(p => inBox(t.zone, p)).length; return tap ? n : n > 8; });
  }

  /* ---------- the green line ----------
     Only after the help button, and only on the number it showed: when the pencil is done, a green line
     as thin as the dots draws itself over them in writing order; the whole number is green for a moment,
     then grey, then again, until the child has traced it. Strokes already traced are left out. It waits
     while the child draws. */
  light(isMine, ds, traced, big) {
    const g = el('g', { visibility: 'hidden' }, this.lightLayer);
    this.lights.push({ g, isMine, big, ds, traced, t0: 0, run: null });
  }
  startLights() {
    const STEP = 100, FULL = 500, REST = 200;          // ms: from one dot to the next, all green, all grey
    const frame = now => {
      if (!this.svg.isConnected) return;
      for (const l of this.lights) {
        l.goal = l.goal || this.goals.find(l.isMine);
        if (l.goal !== this.helped || l.goal.done || this.cur || this.demo) { l.run = null; l.g.setAttribute('visibility', 'hidden'); continue; }
        if (!l.run) {                                  // begin again, with what is still to trace
          const t = l.traced(), left = l.ds.filter((_, i) => !t[i]);
          l.g.replaceChildren();
          l.run = (left.length ? left : l.ds).map(d => { const p = stroke(d, l.g, C.go, DOT_W * l.big); return { p, L: p.getTotalLength() }; });
          l.ms = l.run.reduce((a, s) => a + s.L, 0) / (DOT * l.big) * STEP; l.t0 = now;
          l.g.setAttribute('visibility', 'visible');
        }
        if (now - l.t0 >= l.ms + FULL + REST) l.t0 = now;
        const t = now - l.t0;
        let far = t < l.ms + FULL ? t / STEP * DOT * l.big : -1;    // how much of the number is drawn
        for (const { p, L } of l.run) {
          p.setAttribute('visibility', far >= 0 ? 'inherit' : 'hidden');
          p.setAttribute('stroke-dasharray', `${r1(Math.min(L, Math.max(0, far)))} ${r1(L + 99)}`);
          far -= L;
        }
      }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  /* ---------- hint ---------- */
  hint(onEnd = () => {}) {
    this.stopHint();
    const g = this.goals.find(x => !x.done);
    if (!g) return false;
    this.helped = g;                                   // its green line runs from now on
    const d = this.demo = new Demo(this, onEnd);
    d.run(g);
    return true;
  }
  stopHint() { if (this.demo) this.demo.stop(); }
}

/* ---------- the hint: a white pencil does the first unfinished thing, then everything goes back ----------
   All it draws is in the fx layer, so nothing of the child's work changes. */
class Demo {
  constructor(scene, onEnd) { this.s = scene; this.g = scene.fx; this.onEnd = onEnd; this.dead = false; this.g.replaceChildren(); }
  stop() {
    if (this.dead) return;
    this.dead = true; this.g.replaceChildren();
    if (this.s.demo === this) this.s.demo = null;
    this.onEnd();
  }
  async run(goal) {
    try {
      this.under = el('g', {}, this.g); this.over = el('g', {}, this.g);
      this.penG = el('g', {}, this.g); Art.pencil(this.penG); this.pos = { x: W / 2, y: H + 40 }; this.put(this.pos);
      await goal.demo(this);
      this.under.replaceChildren(); this.over.replaceChildren(); this.penG.remove();
      // now you: a soft ring where to begin
      const p = goal.start(), ring = el('circle', { cx: p.x, cy: p.y, r: 30, fill: 'none', stroke: C.hint, 'stroke-width': 8 }, this.over);
      for (let i = 0; i < 3; i++) await this.tween(900, t => { ring.setAttribute('r', 22 + 34 * t); ring.setAttribute('opacity', 1 - t); });
      this.stop();
    } catch (e) { if (e !== 'stopped') { this.stop(); throw e; } }
  }
  tween(ms, f) {
    return new Promise((res, rej) => {
      const t0 = performance.now();
      const step = () => {
        if (this.dead) return rej('stopped');
        const t = Math.min(1, (performance.now() - t0) / ms);
        f(t); t < 1 ? requestAnimationFrame(step) : res();
      };
      requestAnimationFrame(step);
    });
  }
  wait(ms) { return this.tween(ms, () => {}); }
  put(p, k = 1) { this.pos = p; this.penG.setAttribute('transform', `translate(${r1(p.x)} ${r1(p.y)}) scale(${k})`); }
  async go(p, ms, also = () => {}) {                   // move the pencil
    const a = this.pos; ms = ms || Math.max(260, Math.min(900, dist(a, p) * 1.6));
    await this.tween(ms, t => { const e = t * t * (3 - 2 * t), q = { x: a.x + (p.x - a.x) * e, y: a.y + (p.y - a.y) * e }; this.put(q); also(q); });
  }
  async press() { await this.tween(180, t => this.put(this.pos, 1 - .1 * Math.sin(t * Math.PI))); }
  /* Everything but these boxes turns pale, so the eye goes to them. */
  spot(...boxes) {
    const hole = ({ x, y, w, h }) => `M${x} ${y} v${h} h${w} v${-h} Z`;
    this.under.replaceChildren();
    el('path', { d: `M0 0 H${W} V${H} H0 Z ` + boxes.map(hole).join(' '), 'fill-rule': 'evenodd', fill: '#fff', opacity: .72 }, this.under);
  }
  bubble(p, n, r = 24) {
    el('circle', { cx: p.x, cy: p.y, r, fill: C.hint }, this.over);
    numberPaths(n, p.x, p.y - r * .5, r * .01).forEach(d => stroke(d, this.over, '#fff', Math.max(3.5, r * .13)));
  }
  /* The pencil touches the things one by one: 1, 2, 3... */
  async count(items, from = 1, r = 24) {
    let n = from;
    for (const p of items) { const q = p.small || Math.max(r, p.r || 0); await this.go({ x: p.x + 6, y: p.y + q * .8 }, 330); this.bubble(p, n, q); Sound.count(n); n++; await this.press(); await this.wait(150); }
    await this.wait(250);
  }
  /* The pencil takes a thing (drawn around 0,0) and puts it somewhere; it stays there until the hint ends. */
  async carry(from, to, draw, ms = 1000) {
    await this.go(from); await this.press();
    const g = el('g', { transform: `translate(${from.x} ${from.y})` }, this.over); draw(g);
    await this.go(to, ms, q => g.setAttribute('transform', `translate(${r1(q.x)} ${r1(q.y)})`));
    await this.press();
    return g;
  }
  /* The pencil colours a thing: a short zigzag, then it is filled. */
  async fill(t, color) {
    const { x, y } = t, r = t.r;
    const z = stroke(`M${x - r} ${y - r * .7} L${x + r} ${y - r * .4} L${x - r} ${y} L${x + r} ${y + r * .4} L${x - r} ${y + r * .7}`, this.over, color, 14), L = z.getTotalLength();
    z.setAttribute('stroke-dasharray', `${L} ${L + 50}`); z.setAttribute('stroke-dashoffset', L);
    await this.go(z.getPointAtLength(0), 350);
    await this.tween(650, k => { z.setAttribute('stroke-dashoffset', L * (1 - k)); this.put(z.getPointAtLength(L * k)); });
    const c = el('g', { transform: t.node.parentNode.getAttribute('transform') || '' }); c.append(t.node.cloneNode(true)); c.firstChild.style.fill = color;
    this.over.replaceChild(c, z);
  }
  async trace(d, width = 11) {                         // the pencil draws a stroke
    const pts = sample(d), p = stroke(d, this.over, C.hint, width), L = p.getTotalLength();
    p.setAttribute('stroke-dasharray', `${L} ${L + 50}`); p.setAttribute('stroke-dashoffset', L); p.setAttribute('visibility', 'hidden');
    await this.go(pts[0]); await this.press(); p.setAttribute('visibility', 'visible');
    await this.tween(Math.max(500, L * 3.2), t => { p.setAttribute('stroke-dashoffset', L * (1 - t)); this.put(p.getPointAtLength(L * t)); });
    await this.wait(150);
  }
}
