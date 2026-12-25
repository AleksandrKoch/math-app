'use strict';
/* pages.js: the worksheets. A page is a list of steps; a step is a function that draws on a Scene
   and declares its goals. Page ids are save keys: never rename them.
   text: what to do, for the adult (our own words); one line for each step, the last one also serves the steps after it. */

/* Page 3, step 1: a line from each ten-frame to the domino with as many dots. */
function matchFrames(left, right, example) {
  return s => {
    const rowY = i => 26 + i * 154, c = 66, w = 280, h = 132;
    s.match(
      left.map((n, i) => { const x = 60, y = rowY(i); return { n, dots: Art.tenFrame(s.art, x, y, c, n), box: { x, y, w: 5 * c, h: 2 * c }, a: { x: x + 5 * c + 22, y: y + c } }; }),
      right.map((n, i) => { const x = 850, y = rowY(i); return { n, dots: Art.domino(s.art, x, y, w, h, [n, 0], n), box: { x, y, w, h }, a: { x: x - 22, y: y + h / 2 } }; }),
      { example });
  };
}
/* Page 3, step 2: trace the number beside each domino, twice. */
function traceUnderDominoes(nums) {
  return s => nums.forEach((n, i) => {
    const x = 120 + i * 240, w = 190, h = 95, y = 50;
    const dots = Art.domino(s.art, x - w / 2, y, w, h, [n, 0], n);
    if (i) el('line', { x1: x - 120, x2: x - 120, y1: 40, y2: 760, stroke: '#dde4ea', 'stroke-width': 3 }, s.art);
    [220, 500].forEach((ty, j) => s.number({
      key: `t${n}${j}`, n, x, y: ty, s: 2.2,
      demo: async d => { d.spot({ x: x - 115, y: 20, w: 230, h: 760 }); await d.count(dots, 1, 20); },
    }));
  });
}

/* Page 11: go on with the pattern. L ladybug, S spider; unit is the part that repeats. */
function pattern(unit) {
  return s => {
    const row = Array.from({ length: 12 }, (_, i) => unit[i % unit.length]);
    const cell = 94, x0 = 36, y = 190, cx = i => x0 + cell * (i + .5), cy = y + cell / 2, k = .84;
    const bugAt = (g, b, x, yy, size = k) => Art.bugAt(g, b, x, yy, size);
    const piles = { L: { x: 420, y: 590 }, S: { x: 780, y: 590 } };
    for (const b of ['L', 'S']) {
      const p = piles[b];
      for (const o of [14, 7, 0]) el('rect', { x: p.x - 85 + o, y: p.y - 85 + o, width: 170, height: 170, rx: 20, fill: '#fff', stroke: C.soft, 'stroke-width': 3 }, s.art);
      bugAt(s.art, b, p.x, p.y, 1.4);
    }
    const boxes = [];
    row.forEach((b, i) => {
      if (i < 8) { bugAt(s.art, b, cx(i), cy); return; }
      const box = { b, x: cx(i), y: cy };
      el('rect', { x: cx(i) - 43, y: cy - 43, width: 86, height: 86, rx: 12, fill: '#f6f9fb', stroke: C.line, 'stroke-width': 3 }, s.art);
      box.goal = s.goal({
        key: 'b' + i, start: () => piles[b],
        restore: () => bugAt(s.inkLayer, b, cx(i), cy),
        demo: async d => {
          const n = unit.length;                       // play the pattern: one frame for each time it repeats
          for (let a = 0; a <= i; a += n) {
            const to = Math.min(a + n, 12);
            el('rect', { x: x0 + a * cell + 3, y: y - 16, width: (to - a) * cell - 6, height: cell + 32, rx: 22, fill: 'none', stroke: a / n % 2 ? C.ink : C.hint, 'stroke-width': 7 }, d.under);
            for (let j = a; j < Math.min(to, i); j++) {
              await d.go({ x: cx(j), y: cy + 34 }, 240); Sound.bug(row[j]);
              const pop = bugAt(d.over, row[j], cx(j), cy);
              await d.tween(260, t => pop.setAttribute('transform', `translate(${cx(j)} ${cy}) scale(${k * (1 + .28 * Math.sin(t * Math.PI))})`));
              pop.remove();
            }
          }
          await d.wait(300);
          await d.go(piles[b]); await d.press();
          const m = bugAt(d.over, b, piles[b].x, piles[b].y);
          await d.go({ x: cx(i), y: cy }, 1100, p => m.setAttribute('transform', `translate(${p.x} ${p.y}) scale(${k})`));
          Sound.bug(b); await d.press(); await d.wait(1000);
        },
      });
      boxes.push(box);
    });
    s.grabs.push(p => {
      const b = ['L', 'S'].find(q => Math.abs(p.x - piles[q].x) < 105 && Math.abs(p.y - piles[q].y) < 105);
      if (!b) return null;
      let at = p;
      const e = bugAt(s.top, b, p.x, p.y, 1.15);
      return {
        move: q => { at = q; e.setAttribute('transform', `translate(${r1(q.x)} ${r1(q.y)}) scale(1.15)`); },
        drop: cancelled => {
          const box = cancelled ? null : boxes.reduce((m, z) => dist(z, at) < dist(m, at) ? z : m);
          if (box && dist(box, at) < 75 && !box.goal.done && box.b === b) { e.remove(); box.goal.restore(); s.finish(box.goal); return; }
          const a = at, t0 = performance.now();        // not here: it glides back to its pile
          const step = () => { const t = Math.min(1, (performance.now() - t0) / 450); e.setAttribute('transform', `translate(${a.x + (piles[b].x - a.x) * t} ${a.y + (piles[b].y - a.y) * t}) scale(1.15)`); t < 1 ? requestAnimationFrame(step) : e.remove(); };
          step();
        },
      };
    });
  };
}

/* Page 63: shapes and one circle more. rows: how many shapes in each row; free: no dotted answer. */
function addCircle(kind, rows, free) {
  return s => {
    const n = rows.reduce((a, b) => a + b, 0), size = 100, gap = 122, w = Math.max(...rows), items = [], top = 400 - (rows.length - 1) * gap / 2;
    rows.forEach((c, r) => { for (let i = 0; i < c; i++) { const p = { x: 95 + i * gap, y: top + r * gap }; Art.shape(s.art, kind, p.x, p.y, size); items.push(p); } });
    const circle = { x: 95 + w * gap, y: 400 };
    Art.shape(s.art, 'circle', circle.x, circle.y, size);
    const y = 305, k = 1.9, my = y + 50 * k, X = { a: 660, plus: 770, b: 850, eq: 935, c: 1075 };
    stroke(`M${X.plus - 24} ${my} h48 M${X.plus} ${my - 24} v48 M${X.eq - 22} ${my - 11} h44 M${X.eq - 22} ${my + 11} h44`, s.art, C.line, 7);
    stroke(`M${X.c - 80} ${y + 100 * k + 32} h160`, s.art, C.line, 5);
    const eq = { x: 590, y: 240, w: 600, h: 330 };
    s.number({ key: 'a', n, x: X.a, y, s: k, demo: async d => { d.spot({ x: 30, y: top - 70, w: w * gap + 4, h: rows.length * gap + 18 }, { x: X.a - 80, y: 260, w: 150, h: 280 }); await d.count(items, 1, 30); } });
    s.number({ key: 'b', n: 1, x: X.b, y, s: k, demo: async d => { d.spot({ x: circle.x - 64, y: 336, w: 128, h: 128 }, { x: X.b - 50, y: 260, w: 90, h: 280 }); await d.count([circle], 1, 30); } });
    s.number({ key: 'c', n: n + 1, x: X.c, y, s: k, free, zone: { x: X.c - 110, y: y - 50, w: 225, h: 100 * k + 110 },
      demo: async d => { d.spot({ x: 30, y: top - 70, w: (w + 1) * gap + 14, h: rows.length * gap + 18 }, eq); await d.count([...items, circle], 1, 30); } });
  };
}

/* Page 67: an X on the domino with more dots, then trace both numbers. */
function moreDots(a, b) {
  return s => {
    const w = 440, h = 220, y = 40, sum = z => z[0] + z[1], xs = [80, 680];
    const D = [a, b].map((z, i) => ({ n: sum(z), dots: Art.domino(s.art, xs[i], y, w, h, z), box: { x: xs[i], y, w, h }, got: [] }));
    const big = D[0].n > D[1].n ? D[0] : D[1], m = mid(big.box);
    const X = [`M${m.x - 110} ${m.y - 85} L${m.x + 110} ${m.y + 85}`, `M${m.x + 110} ${m.y - 85} L${m.x - 110} ${m.y + 85}`];
    const goal = s.goal({
      key: 'x', start: () => ({ x: m.x - 110, y: m.y - 85 }),
      restore: list => (list === 1 ? X.forEach(d => stroke(d, s.inkLayer, C.ok, 12)) : list.forEach(p => s.ink(p.map(([x, y]) => ({ x, y })), C.ok))),
      demo: async d => {                               // dots stand in two rows, one under another: the longer row wins
        const most = Math.max(D[0].n, D[1].n), at = (r, i) => ({ x: 600 + (i - (most - 1) / 2) * 66, y: 345 + r * 76 }), col = ['#5b9bd5', C.hint];
        el('rect', { x: 0, y: 290, width: W, height: H - 290, fill: '#fff' }, d.under);
        d.penG.setAttribute('visibility', 'hidden');
        for (const [r, z] of D.entries()) for (const [i, p] of z.dots.entries()) {
          const c = el('circle', { cx: p.x, cy: p.y, r: 22, fill: col[r] }, d.over), q = at(r, i);
          el('circle', { cx: p.x, cy: p.y, r: 22, fill: col[r], opacity: .45 }, d.under);
          Sound.count(i + 1);
          await d.tween(330, t => { c.setAttribute('cx', p.x + (q.x - p.x) * t); c.setAttribute('cy', p.y + (q.y - p.y) * t); });
        }
        await d.wait(300);
        const few = Math.min(D[0].n, D[1].n), r = D.indexOf(big);
        for (let i = 0; i < few; i++) el('line', { x1: at(0, i).x, x2: at(0, i).x, y1: 372, y2: 394, stroke: C.soft, 'stroke-width': 5 }, d.over);
        const A = at(r, few), B = at(r, most - 1);
        const f = el('rect', { x: A.x - 34, y: A.y - 34, width: B.x - A.x + 68, height: 68, rx: 34, fill: 'none', stroke: C.ok, 'stroke-width': 7 }, d.over);
        for (let i = 0; i < 2; i++) await d.tween(600, t => f.setAttribute('opacity', 1 - .7 * Math.sin(t * Math.PI)));
        d.penG.setAttribute('visibility', 'visible'); d.put(B);
        for (const p of X) await d.trace(p, 13);
        Sound.ok(); await d.wait(1100);
      },
    });
    s.takers.push((pts, path) => {
      if (goal.done) return false;
      const c = mid({ x: Math.min(...pts.map(p => p.x)), y: Math.min(...pts.map(p => p.y)), w: Math.max(...pts.map(p => p.x)) - Math.min(...pts.map(p => p.x)), h: Math.max(...pts.map(p => p.y)) - Math.min(...pts.map(p => p.y)) });
      const z = D.find(q => inBox(q.box, c, 30));
      if (!z) return false;
      const len = lineLen(pts), tap = len < 25;
      z.got.push({ pts, path });
      if (!tap && z.got.length < 2 && len < 700) return true;            // half an X: wait for the other line
      const all = z.got; z.got = [];
      if (z !== big) { all.forEach(g => s.fade(g.path)); return true; }
      if (tap) { all.forEach(g => g.path.remove()); goal.restore(1); s.finish(goal); return true; }
      all.forEach(g => g.path.setAttribute('stroke', C.ok));
      s.finish(goal, all.map(g => g.pts.map(p => [r1(p.x), r1(p.y)])));
      return true;
    });
    D.forEach((z, i) => s.number({
      key: 'n' + i, n: z.n, x: mid(z.box).x, y: 520, s: 2.2,
      demo: async d => { d.spot({ x: xs[i] - 14, y: 26, w: w + 28, h: 750 }); await d.count(z.dots); },
    }));
  };
}

/* Pages 1, 2, 31, 33: count what is in the frame (a kind of bug) or on the domino ([left, right]),
   then trace the number a few times. solid: a finished number stands first. */
function countAndTrace(what, n, times, solid = true) {
  return s => {
    let dots, box;
    if (typeof what === 'string') { const c = 118; box = { x: 600 - 2.5 * c, y: 50, w: 5 * c, h: 2 * c }; dots = Art.tenFrame(s.art, box.x, box.y, c, n, what); }
    else { box = { x: 370, y: 50, w: 460, h: 236 }; dots = Art.domino(s.art, box.x, box.y, box.w, box.h, what); }
    const k = n > 9 ? 1.95 : 2.7, all = times + (solid ? 1 : 0), gap = 1080 / all, X = i => 60 + gap * (i + .5), y = 430 + (270 - 100 * k) / 2;
    if (solid) numberPaths(n, X(0), y, k).forEach(d => stroke(d, s.art, C.line, 13));
    for (let i = 1; i <= times; i++) { const x = X(solid ? i : i - 1); s.number({
      key: 't' + i, n, x, y, s: k,
      demo: async d => {
        d.spot({ x: box.x - 16, y: box.y - 16, w: box.w + 32, h: box.h + 32 }, { x: x - 105, y: y - 30, w: 210, h: 100 * k + 60 });
        if (!n) await d.wait(700);
        await d.count(dots, 1, 26);
      },
    }); }
  };
}

/* Pages 4 and 34: bugs above, dominoes below: a line between equal numbers, then trace the number on each
   domino. nums: a number is written on its domino; [left, right] dots: the number stands beside. */
function bugBoxes(boxes, nums, example) {
  const SPOTS = { 6: [[-.55, -1], [.55, -1], [-.55, 0], [.55, 0], [-.55, 1], [.55, 1]], 7: [[-.55, -1], [.55, -1], [-1.1, 0], [0, 0], [1.1, 0], [-.55, 1], [.55, 1]],
    8: [-1.15, -.38, .38, 1.15].flatMap((x, i) => [[x, i % 2 ? -.95 : -.6], [x, i % 2 ? .6 : .95]]),
    0: [], 1: [[0, 0]], 2: [[0, -1], [0, 1]], 3: [[-1, -.8], [1, -.25], [-.2, 1]], 4: PIPS[4], 5: PIPS[5] };
  return s => {
    const X = i => 30 + i * 390, w = 360, bh = 310, dy = 540, dh = 230;
    const A = boxes.map(([kind, n], i) => {
      const box = { x: X(i), y: 20, w, h: bh };
      el('rect', { x: box.x, y: box.y, width: w, height: bh, rx: 18, fill: '#fff', stroke: C.line, 'stroke-width': 3 }, s.art);
      const dots = SPOTS[n].map(([a, b]) => ({ x: box.x + w / 2 + a * 108, y: box.y + bh / 2 + b * (n > 4 ? 92 : 76) }));
      dots.forEach(p => Art.bugAt(s.art, kind, p.x, p.y, n > 5 ? .92 : n === 5 ? 1.15 : 1.3));
      return { n, dots, box, a: { x: box.x + w / 2, y: box.y + bh + 22 } };
    });
    const B = nums.map((z, i) => {
      const box = { x: X(i), y: dy, w, h: dh }, a = { x: box.x + w / 2, y: dy - 22 };
      if (Array.isArray(z)) return { n: z[0] + z[1], dots: Art.domino(s.art, box.x, dy + 58, 228, 114, z), box, a, tx: box.x + 296 };
      return { n: z, dots: Art.domino(s.art, box.x, dy, w, dh, [z, 0]), box, a, tx: box.x + w * .75 };
    });
    s.match(A, B, { across: false, example });
    B.forEach(b => s.number({
      key: 't' + b.n, n: b.n, x: b.tx, y: dy + 30, s: 1.7, zone: { x: b.box.x + w / 2 - 10, y: dy - 6, w: w / 2 + 24, h: dh + 20 },
      demo: async d => { d.spot({ x: b.box.x - 10, y: dy - 10, w: w + 20, h: dh + 20 }); if (!b.n) await d.wait(700); await d.count(b.dots); },
    }));
  };
}

/* Page 5. sets: { shape, n }. Shapes stand in one row, five of them in two. */
function shapeSet(g, shape, n, x, y, size, gap) {      // x, y: the middle
  const rows = n > 4 ? [3, n - 3] : [n];
  return rows.flatMap((c, r) => Array.from({ length: c }, (_, i) => {
    const p = { x: x + (i - (c - 1) / 2) * gap, y: y + (r - (rows.length - 1) / 2) * gap * .95 };
    if (shape === 'rectangle') el('rect', { x: p.x - size, y: p.y - size / 2, width: size * 2, height: size, fill: '#9db8d2', stroke: C.line, 'stroke-width': 4 }, g);
    else Art.shape(g, shape, p.x, p.y, size, '#9db8d2');
    return p;
  }));
}
function matchSets(sets, nums, example) {
  return s => {
    const y = i => 26 + i * 154, h = 132;
    s.match(
      sets.map(([shape, n], i) => { const box = { x: 40, y: y(i), w: 430, h }; return { n, box, dots: shapeSet(s.art, shape, n, 255, y(i) + h / 2, n > 4 ? 56 : 84, n > 4 ? 70 : 104), a: { x: 492, y: y(i) + h / 2 } }; }),
      nums.map((n, i) => {
        const box = { x: 900, y: y(i), w: 200, h };
        el('rect', { x: box.x, y: box.y, width: box.w, height: h, rx: 20, fill: '#fff', stroke: C.line, 'stroke-width': 4 }, s.art);
        numberPaths(n, 1000, y(i) + 21, .9).forEach(d => stroke(d, s.art, C.line, 9));
        return { n, box, dots: [], a: { x: 878, y: y(i) + h / 2 } };
      }), { example });
  };
}
function traceSets(sets) {
  return s => sets.forEach(([shape, n], i) => {
    const x = 120 + i * 240, dots = shapeSet(s.art, shape, n, x, 90, n > 3 ? 42 : 56, n > 3 ? 52 : 68);
    if (i) el('line', { x1: x - 120, x2: x - 120, y1: 30, y2: 770, stroke: '#dde4ea', 'stroke-width': 3 }, s.art);
    [185, 390, 595].forEach((y, j) => s.number({ key: `t${n}${j}`, n, x, y, s: 1.65,
      demo: async d => { d.spot({ x: x - 115, y: 10, w: 230, h: 780 }); await d.count(dots, 1, 22); } }));
  });
}
/* Pages 5, 7, 32, 41, 42: numbers to trace, with a domino under each one if dominoes gives them. */
function traceRow(nums, dominoes) {
  return s => nums.forEach((n, i) => {
    const col = nums.length > 6 ? 5 : 3, gap = 1180 / nums.length, x = dominoes ? 10 + gap * (i + .5) : 1140 / col * (i % col + .5) + 30, y = dominoes ? 130 : 60 + Math.floor(i / col) * 380, k = dominoes ? 2.4 : 3, w = 174, h = 87;
    const dots = dominoes ? Art.domino(s.art, x - w / 2, 540, w, h, dominoes[i]) : [];
    s.number({ key: 't' + n, n, x, y, s: k, demo: async d => {
      if (!dominoes) return;
      d.spot({ x: x - 96, y: 90, w: 192, h: 570 }); await d.count(dots, 1, 20);
    } });
  });
}

/* Page 6, step 1: take the crayon of the same colour and colour the cubes. */
function colorTrains(trains) {
  return s => {
    const c = 112, x0 = 210, y = i => 24 + i * 154;
    let pick = null;
    const pens = {}, T = trains.map(([color, n], i) => {
      Art.crayon(s.art, 24, y(i) + c / 2, C[color], 130);          // which colour
      const g = el('g', {}, s.art), cubes = Art.cubes(g, x0, y(i), c, n), knob = g.querySelector('.knob');
      const p = pens[color] = { x: 985, y: y(i) + c / 2 }; p.g = Art.crayon(s.art, p.x, p.y, C[color], 180);
      const t = { color, cubes, left: new Set(cubes) };
      t.put = q => { q.node.style.fill = C[color]; t.left.delete(q); if (!t.left.size) knob.style.fill = C[color]; };
      t.goal = s.goal({
        key: color, taps: () => [{ x: p.x + 90, y: p.y }, ...cubes], start: () => (pick === color ? [...t.left][0] : { x: p.x + 60, y: p.y }),
        restore: () => cubes.forEach(t.put),
        demo: async d => {
          d.spot({ x: 10, y: y(i) - 12, w: x0 + 5 * c + 40, h: c + 24 }, { x: 930, y: y(i) - 12, w: 260, h: c + 24 });
          await d.go({ x: p.x + 60, y: p.y }); await d.press();
          for (const q of [...t.left]) await d.fill(q, C[color]);
          Sound.ok(); await d.wait(1000);
        },
      });
      return t;
    });
    const choose = color => {
      pick = color; s.color = C[color];
      for (const k in pens) pens[k].g.setAttribute('transform', `translate(${pens[k].x - (k === color ? 50 : 0)} ${pens[k].y})`);
    };
    s.grabs.push(p => {
      const k = Object.keys(pens).find(q => (p.x > 915 || p.x < 170) && Math.abs(p.y - pens[q].y) < 76);
      if (!k) return null;
      choose(k); Sound.count(1);
      return { move() {}, drop() {} };
    });
    s.takers.push((pts, path) => {
      const t = T.find(q => q.color === pick && !q.goal.done), hit = t ? s.touched([...t.left], pts) : [];
      if (!hit.length) return false;                   // another colour, or outside: it melts away
      hit.forEach(t.put); s.fade(path, 250);
      if (!t.left.size) s.finish(t.goal); else Sound.count(t.cubes.length - t.left.size);
      return true;
    });
  };
}
/* Page 6, step 2: the coloured trains and the dominoes. An empty row goes with the empty domino. */
function matchTrains(rows, nums, example) {
  return s => {
    const y = i => 14 + i * 130, c = 84, w = 240, h = 112;
    s.match(
      rows.map(([color, n], i) => {
        const box = { x: 40, y: y(i), w: 460, h };
        el('rect', { x: box.x, y: box.y, width: box.w, height: h, rx: 14, fill: '#f6f9fb' }, s.art);
        return { n, box, dots: n ? Art.cubes(s.art, 54, y(i) + 14, c, n, C[color]).map(({ x, y, r }) => ({ x, y, r })) : [], a: { x: 524, y: y(i) + h / 2 } };
      }),
      nums.map((n, i) => {
        const box = { x: 900, y: y(i), w, h }, dots = Art.domino(s.art, 900, y(i), w, h, [0, n]);
        numberPaths(n, 960, y(i) + 22, .68).forEach(d => stroke(d, s.art, C.line, 7));
        return { n, box, dots, a: { x: 876, y: y(i) + h / 2 } };
      }), { example });
  };
}
/* Page 6, step 3: trace the number on each domino. */
function traceOnDominoes(nums) {
  return s => nums.forEach((n, i) => {
    const w = 370, h = 300, x = 25 + (i % 3) * 390, y = 60 + Math.floor(i / 3) * 370, dots = Art.domino(s.art, x, y, w, h, [0, n]);
    s.number({ key: 't' + n, n, x: x + w / 4, y: y + 40, s: 2.2, demo: async d => {
      d.spot({ x: x - 8, y: y - 8, w: w + 16, h: h + 16 }); if (!n) await d.wait(700); await d.count(dots, 1, 28);
    } });
  });
}

/* Page 7: colour so many shapes and no more. turns: how each shape is turned, in degrees. */
function colorSome(shape, n, turns) {
  return s => {
    const total = turns.length, gap = 1140 / total, size = Math.min(140, gap - 26), color = C.blue, y = 560;
    // the task without words: the number and a coloured shape
    el('rect', { x: 430, y: 40, width: 340, height: 230, rx: 28, fill: '#f6f9fb' }, s.art);
    numberPaths(n, 520, 75, 1.6).forEach(d => stroke(d, s.art, C.line, 13));
    const draw = (g, x, yy, k, fill, turn = 0) => {
      const e = el('g', { transform: `rotate(${turn} ${x} ${yy})` }, g);
      if (shape === 'rectangle') el('rect', { x: x - k * .62, y: yy - k * .42, width: k * 1.24, height: k * .84, fill, stroke: C.line, 'stroke-width': 4 }, e);
      else Art.shape(e, shape, x, yy, k, fill);
      return e.firstChild;
    };
    draw(s.art, 670, 155, 100, color);
    const things = turns.map((t, i) => { const x = 30 + gap * (i + .5); return { i, x, y, r: size * .24, node: draw(s.art, x, y, size, '#fff', t), zone: { x: x - gap / 2 + 4, y: y - size * .7, w: gap - 8, h: size * 1.4 } }; });
    const on = new Set();
    const put = t => { t.node.style.fill = color; on.add(t); };
    s.color = color;
    const goal = s.goal({
      key: 'c', taps: () => things.slice(total - n), start: () => things.find(t => !on.has(t)),
      restore: list => list.forEach(i => put(things[i])),
      demo: async d => {
        d.spot({ x: 420, y: 30, w: 360, h: 250 }, { x: 15, y: y - size, w: 1170, h: size * 2 });
        await d.go({ x: 540, y: 250 }); await d.press(); await d.wait(300);
        let k = 0;
        for (const t of on) { d.bubble(t, ++k, 28); Sound.count(k); await d.wait(300); }
        for (const t of things.filter(q => !on.has(q)).slice(0, n - on.size)) { await d.fill(t, color); d.bubble(t, ++k, 28); Sound.count(k); await d.wait(250); }
        Sound.ok(); await d.wait(1200);
      },
    });
    s.takers.push((pts, path) => {
      if (goal.done) return false;
      const hit = s.touched(things.filter(t => !on.has(t)), pts).slice(0, 1);   // one stroke, one shape: so they get counted
      if (!hit.length) return false;
      hit.forEach(put); s.fade(path, 250);
      if (on.size === n) s.finish(goal, [...on].map(t => t.i)); else Sound.count(on.size);
      return true;
    });
  };
}

/* Page 15: big numbers between writing lines. */
function writingLines(nums) {
  return s => nums.forEach((n, i) => {
    const x = 1200 / nums.length * (i + .5), k = 4.6, y = 170, half = nums.length > 1 ? 185 : 420;
    for (const [dy, dash] of [[0, ''], [50, '26 18'], [100, '']]) el('line', { x1: x - half, x2: x + half, y1: y + dy * k, y2: y + dy * k, stroke: dash ? '#c5d0d9' : '#9aa8b4', 'stroke-width': 4, 'stroke-dasharray': dash || 'none' }, s.art);
    s.number({ key: 't' + n, n, x, y, s: k });
  });
}

/* Pages 21 and 71: bingo. A card with bugs (or dots), a board with numbers: touch the number that tells how many.
   The cards come in a fixed order; the last one makes three in a row. */
function bingo(board, deck, bugs = ['F', 'Y', 'B', 'G', 'S']) {
  return s => {
    const c = 104, fx = 36, fy = 296, size = 196, bx = 586, by = 106;
    const P = n => { const i = board.indexOf(n); return { x: bx + size * (i % 3 + .5), y: by + size * (Math.floor(i / 3) + .5) }; };
    board.forEach(n => {
      const p = P(n);
      el('rect', { x: p.x - size / 2, y: p.y - size / 2, width: size, height: size, fill: '#fff', stroke: C.line, 'stroke-width': 4 }, s.art);
      numberPaths(n, p.x, p.y - 55, 1.1).forEach(d => stroke(d, s.art, C.line, 12));
    });
    const chip = (g, n) => el('circle', { cx: P(n).x, cy: P(n).y, r: 74, fill: '#f28b82', opacity: .75 }, g);
    const card = el('g', {}, s.art);
    let dots = [];
    const goals = deck.map(n => s.goal({
      key: 'k' + n, n, taps: () => [P(n)], start: () => P(n), restore: () => chip(s.inkLayer, n),
      demo: async d => {
        d.spot({ x: fx - 14, y: fy - 14, w: 5 * c + 28, h: 2 * c + 28 }, { x: bx - 8, y: by - 8, w: 3 * size + 16, h: 3 * size + 16 });
        await d.count(dots, 1, 28); await d.go(P(n)); await d.press(); chip(d.over, n); Sound.ok(); await d.wait(1100);
      },
    }));
    s.refresh = () => {
      const g = goals.find(x => !x.done);
      card.replaceChildren(); dots = Art.tenFrame(card, fx, fy, c, (g || goals[goals.length - 1]).n, bugs);
      if (g) return;
      const line = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]].find(l => l.every(i => deck.includes(board[i])));
      const a = P(board[line[0]]), b = P(board[line[2]]);
      stroke(`M${a.x} ${a.y} L${b.x} ${b.y}`, s.inkLayer, C.ok, 16);
    };
    s.takers.push((pts, path) => {
      const g = goals.find(x => !x.done), m = pts[Math.floor(pts.length / 2)];
      if (!g || Math.abs(m.x - P(g.n).x) > size / 2 || Math.abs(m.y - P(g.n).y) > size / 2) return false;
      path.remove(); g.restore(); s.finish(g);
      return true;
    });
  };
}

/* Page 29: two cards with butterflies; put the one with less to the left, with more to the right, equal ones in the middle. */
function moreLess(a, b) {
  return s => {
    const sum = z => z[0] + z[1], c = 80, small = .8, box = i => ({ x: 24 + i * 392, y: 330, w: 368, h: 450 });
    const few = [[0, 0]], many = [[-1, -.5], [0, -.5], [1, -.5], [-1, .5], [0, .5], [1, .5]];
    ['less', 'same', 'more'].forEach((word, i) => {    // the words are in the book, too
      const z = box(i), m = z.x + z.w / 2;
      el('rect', { x: z.x, y: z.y, width: z.w, height: z.h, rx: 22, fill: '#f6f9fb', stroke: C.line, 'stroke-width': 3 }, s.art);
      if (i === 1) { for (const k of [-1, 1]) Art.bugAt(s.art, 'Y', m + k * 62, z.y + 52, .6); stroke(`M${m - 16} ${z.y + 44} h32 M${m - 16} ${z.y + 60} h32`, s.art, C.line, 6); }
      else (i ? many : few).forEach(([x, y]) => Art.bugAt(s.art, 'Y', m + x * 56, z.y + 52 + y * 46, i ? .46 : .6));
      el('text', { x: m, y: z.y + 128, 'text-anchor': 'middle', 'font-size': 32, 'font-family': '"Avenir Next", "Segoe UI", sans-serif', fill: C.line }, s.art).textContent = word;
    });
    const to = sum(a) === sum(b) ? [1, 1] : sum(a) < sum(b) ? [0, 2] : [2, 0];
    const draw = (g, z, k = 1) => { const e = el('g', { transform: `scale(${k})` }, g); el('rect', { x: -2.5 * c - 10, y: -c - 10, width: 5 * c + 20, height: 2 * c + 20, rx: 10, fill: '#fff', stroke: C.soft, 'stroke-width': 3 }, e); Art.tenFrame(e, -2.5 * c, -c, c, z, 'Y'); return e; };
    const cards = [a, b].map((z, i) => {
      const home = { x: i ? 890 : 310, y: 160 }, t = box(to[i]), at = { x: t.x + t.w / 2, y: t.y + 225 + (to[i] === 1 ? i * 150 : 60) };
      const g = el('g', { transform: `translate(${home.x} ${home.y})` }, s.art); draw(g, z);
      const dots = Array.from({ length: 10 }, (_, j) => j).filter(j => j % 5 < z[j > 4 ? 1 : 0]).map(j => ({ x: home.x + (j % 5 - 2) * c, y: home.y + (j > 4 ? .5 : -.5) * c }));
      return { z, home, at, g, dots, t };
    });
    cards.forEach((q, i) => {
      const lift = on => q.g.setAttribute('visibility', on ? 'hidden' : 'visible');
      q.goal = s.goal({
        key: 'c' + i, drag: () => [q.home, mid(q.t)], start: () => q.home,
        restore: () => { lift(true); draw(el('g', { transform: `translate(${q.at.x} ${q.at.y})` }, s.inkLayer), q.z, small); },
        demo: async d => {
          for (const w of cards) if (!w.goal.done) await d.count(w.dots, 1, 26);
          await d.wait(300); d.over.replaceChildren();
          el('rect', { x: q.home.x - 215, y: q.home.y - 95, width: 430, height: 190, fill: '#fff' }, d.under);
          await d.carry(q.home, q.at, g => draw(g, q.z, .9)); Sound.ok(); await d.wait(1200);
        },
      });
      s.drag({ from: q.home, w: 430, h: 190, draw: g => draw(g, q.z, .9), lift, off: () => q.goal.done, drop: p => { if (!inBox(q.t, p, 20)) return false; q.goal.restore(); s.finish(q.goal); return true; } });
    });
  };
}

/* Page 32: ten-frames with two rows and dominoes with both halves. */
function matchFrames2(left, right, example) {
  return s => {
    const y = i => 26 + i * 154, c = 66, sum = z => z[0] + z[1];
    s.match(
      left.map((z, i) => ({ n: sum(z), dots: Art.tenFrame(s.art, 50, y(i), c, z), box: { x: 50, y: y(i), w: 5 * c, h: 2 * c }, a: { x: 402, y: y(i) + c } })),
      right.map((z, i) => {
        numberPaths(sum(z), 1110, y(i) + 21, .9).forEach(d => stroke(d, s.art, C.line, 9));
        return { n: sum(z), dots: Art.domino(s.art, 770, y(i), 270, 132, z), box: { x: 770, y: y(i), w: 390, h: 132 }, a: { x: 748, y: y(i) + 66 } };
      }), { example });
  };
}

/* Page 37: lay as many toothpicks as the number says; every fifth one goes across, like a gate. */
function toothpicks(n) {
  return s => {
    const slot = i => { const j = i % 5, x = 130 + Math.floor(i / 5) * 320; return j < 4 ? { x: x + j * 58, y: 280, r: 0 } : { x: x + 87, y: 280, r: -50 }; };
    const pick = (g, r, ghost) => el('rect', { x: -10, y: -150, width: 20, height: 300, rx: 10, transform: `rotate(${r})`, fill: ghost ? 'none' : '#eccb92', stroke: ghost ? C.soft : '#a17a3c', 'stroke-width': ghost ? 3 : 4, 'stroke-dasharray': ghost ? '10 9' : 'none' }, g);
    const at = (g, p) => el('g', { transform: `translate(${p.x} ${p.y})` }, g), card = { x: 30, y: 60, w: 830, h: 600 }, pile = { x: 1030, y: 360 };
    el('rect', { x: card.x, y: card.y, width: card.w, height: card.h, rx: 24, fill: '#fff', stroke: C.line, 'stroke-width': 4 }, s.art);
    numberPaths(n, 770, 470, 1.6).forEach(d => stroke(d, s.art, C.line, 14));
    [-62, -38, -14, 12, 36, 60].forEach((x, i) => pick(at(s.art, { x: pile.x + x, y: pile.y }), [-6, 4, -3, 5, -4, 3][i]));
    const ghosts = Array.from({ length: n }, (_, i) => pick(at(s.art, slot(i)), slot(i).r, true));
    const goals = ghosts.map((ghost, i) => s.goal({
      key: 's' + i, drag: () => [pile, { x: 400, y: 300 }], start: () => pile,
      restore: () => { ghost.remove(); pick(at(s.inkLayer, slot(i)), slot(i).r); },
      demo: async d => {
        for (let j = i; j < n; j++) {
          const p = slot(j);
          await d.carry(pile, p, g => pick(g, p.r), 700); d.bubble({ x: p.x + (p.r ? 95 : 0), y: p.r ? 372 : 170 }, j + 1, 22); Sound.count(j + 1);
        }
        await d.wait(1200);
      },
    }));
    s.drag({ from: pile, w: 230, h: 380, draw: g => pick(g, 0), off: () => s.done, drop: p => { const g = goals.find(x => !x.done); if (!g || !inBox(card, p, 30)) return false; g.restore(); s.finish(g); return true; } });
  };
}

/* Do two lines cross like an X? Both must go on past the crossing. */
function crossing(a, b) {
  const A = dense(a, 6), B = dense(b, 6), ends = [A[0], A[A.length - 1], B[0], B[B.length - 1]];
  const side = (p, q, r) => Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x));
  for (let i = 1; i < A.length; i++) for (let j = 1; j < B.length; j++) {
    const [p, q, r, t] = [A[i - 1], A[i], B[j - 1], B[j]];
    if (side(p, q, r) !== side(p, q, t) && side(r, t, p) !== side(r, t, q) && ends.every(e => dist(e, p) > 12)) return true;
  }
  return false;
}
/* Page 40: which bug wins? Touch the wheel, it stops on a bug, draw an X in the next box of that bug.
   One line of the X waits for the other; the X of the child stays.
   wheel: the six parts from the top, clockwise. The first full column wins. */
function bugRace(wheel) {
  return s => {
    const R = 280, O = { x: 330, y: 400 }, ROWS = 5, cw = 150, ch = 116, gx = 790, gy = 40;
    const st = s.saved.g || s.saved['~s'] || { S: 0, L: 0, now: -1, turn: 0 };
    if (!st.x) st.x = { S: [], L: [] };                // the lines of each X
    const W0 = el('g', {}, s.art), xy = (a, r) => ({ x: O.x + r * Math.sin(a * Math.PI / 180), y: O.y - r * Math.cos(a * Math.PI / 180) });
    const parts = wheel.map((b, i) => {
      const p = xy(i * 60 - 30, R), q = xy(i * 60 + 30, R), m = xy(i * 60, R * .68);
      const e = el('path', { d: `M${O.x} ${O.y} L${r1(p.x)} ${r1(p.y)} A${R} ${R} 0 0 1 ${r1(q.x)} ${r1(q.y)} Z`, fill: '#fff', stroke: C.line, 'stroke-width': 4 }, W0);
      Art.bugAt(W0, b, m.x, m.y, 1.1);
      return e;
    });
    const arrow = el('g', {}, W0);
    el('path', { d: `M-8 30 L-8 -120 L-24 -114 L0 -160 L24 -114 L8 -120 L8 30 Z`, fill: C.hint, stroke: C.line, 'stroke-width': 4, 'stroke-linejoin': 'round' }, arrow);
    el('circle', { r: 15, fill: C.line }, arrow);
    const point = (node, deg) => node.setAttribute('transform', `translate(${O.x} ${O.y}) rotate(${r1(deg)})`);
    const col = b => ({ x: gx + (b === 'L' ? cw : 0), y: gy, w: cw, h: ch * (ROWS + 1) }), cell = (b, i) => ({ x: col(b).x + cw / 2, y: gy + ch * (ROWS - 1 - i + .5) });
    for (const b of ['S', 'L']) {
      for (let i = 0; i < ROWS; i++) { const p = cell(b, i); el('rect', { x: p.x - cw / 2, y: p.y - ch / 2, width: cw, height: ch, fill: '#fff', stroke: C.line, 'stroke-width': 3 }, s.art); }
      const p = cell(b, -1); el('rect', { x: p.x - cw / 2, y: p.y - ch / 2, width: cw, height: ch, fill: '#f6f9fb', stroke: C.line, 'stroke-width': 5 }, s.art); Art.bugAt(s.art, b, p.x, p.y, .95);
    }
    const X = p => [`M${p.x - 34} ${p.y - 34} L${p.x + 34} ${p.y + 34}`, `M${p.x + 34} ${p.y - 34} L${p.x - 34} ${p.y + 34}`];
    const cross = (b, i) => (st.x[b][i] ? st.x[b][i].forEach(l => s.ink(l.map(([x, y]) => ({ x, y })), C.ok)) : X(cell(b, i)).forEach(d => stroke(d, s.inkLayer, C.ok, 11)));
    let half = null;                                   // the first line of an X
    for (const b of ['S', 'L']) for (let i = 0; i < st[b]; i++) cross(b, i);
    const show = () => parts.forEach((e, i) => e.setAttribute('fill', i === st.now ? '#ffe9b8' : '#fff'));
    point(arrow, st.turn); show();
    let busy = false;
    const spin = (node, from, to, tween) => tween(1500, t => point(node, from + (to - from) * (1 - (1 - t) ** 3)));
    const goal = s.goal({
      key: 'g', next: () => (busy ? null : st.now < 0 ? O : { ...cell(wheel[st.now], st[wheel[st.now]]), ds: X(cell(wheel[st.now], st[wheel[st.now]])) }), start: () => goal.next() || O,
      restore: () => { const b = st.S >= ROWS ? 'S' : 'L', z = col(b); el('rect', { x: z.x, y: z.y, width: z.w, height: z.h, rx: 12, fill: 'none', stroke: C.ok, 'stroke-width': 10 }, s.inkLayer); },
      demo: async d => {
        let k = st.now;
        if (k < 0) {                                   // a copy of the wheel turns, the real one stays as it is
          const w = W0.cloneNode(true); d.over.append(w);
          await d.go({ x: O.x + 60, y: O.y + 60 }); await d.press();
          k = 2; await spin(w.lastChild, st.turn, 360 * 3 + 120, (ms, f) => d.tween(ms, f));
          w.children[k * 2].setAttribute('fill', '#ffe9b8'); Sound.bug(wheel[k]); await d.wait(500);
        }
        const b = wheel[k], z = col(b), f = el('rect', { x: z.x, y: z.y, width: z.w, height: z.h, rx: 12, fill: 'none', stroke: C.hint, 'stroke-width': 9 }, d.over);
        for (let i = 0; i < 2; i++) await d.tween(500, t => f.setAttribute('opacity', 1 - .7 * Math.sin(t * Math.PI)));
        for (const q of X(cell(b, st[b]))) await d.trace(q);
        await d.wait(1000);
      },
    });
    const save = () => s.keep('~s', { ...st });
    s.takers.push((pts, path) => {
      if (goal.done || busy) return false;
      const m = mid({ x: Math.min(...pts.map(p => p.x)), y: Math.min(...pts.map(p => p.y)), w: Math.max(...pts.map(p => p.x)) - Math.min(...pts.map(p => p.x)), h: Math.max(...pts.map(p => p.y)) - Math.min(...pts.map(p => p.y)) });
      if (st.now < 0) {
        if (dist(m, O) > R + 20) return false;
        path.remove(); busy = true;
        const k = Math.floor(Math.random() * 6), to = 360 * 4 + k * 60 + (Math.random() - .5) * 40, from = st.turn;
        const t0 = performance.now(), step = () => {
          const t = Math.min(1, (performance.now() - t0) / 1500);
          point(arrow, from + (to - from) * (1 - (1 - t) ** 3));
          if (t < 1) { requestAnimationFrame(step); return; }
          busy = false; st.now = k; st.turn = to % 360; show(); Sound.bug(wheel[k]);
          if (s.svg.isConnected) save();
        };
        step();
        return true;
      }
      const b = wheel[st.now], c = cell(b, st[b]);
      if (lineLen(pts) < 35 || !inBox({ x: c.x - cw / 2, y: c.y - ch / 2, w: cw, h: ch }, m, 20)) return false;
      const first = half;
      half = { pts, path };
      if (!first) return true;
      if (!crossing(first.pts, pts)) { s.fade(first.path); return true; }              // no X yet: the new line waits
      half = null;
      for (const l of [first, { path }]) l.path.setAttribute('stroke', C.ok);
      st.x[b][st[b]] = [first.pts, pts].map(l => l.map(p => [r1(p.x), r1(p.y)]));
      st[b]++; st.now = -1; show();
      if (st[b] === ROWS) { goal.restore(); s.finish(goal, { ...st }); } else { Sound.count(st[b]); save(); }
      return true;
    });
  };
}

/* Page 41: draw so many things, one in each box. Any drawing is good. */
const LINES = {
  bug: ['M0 -25 C34 -25 34 38 0 38 C-34 38 -34 -25 0 -25', 'M0 -25 L0 38', 'M-14 -27 C-14 -46 14 -46 14 -27', 'M-25 0 L-42 -6', 'M25 0 L42 -6', 'M-23 22 L-40 30', 'M23 22 L40 30'],
  dot: ['M-10 -12 L12 -12 L-16 0 L16 0 L-12 12 L10 12'], line: ['M0 -38 L0 38'],
  egg: ['M0 -40 C22 -40 32 0 32 12 C32 50 -32 50 -32 12 C-32 0 -22 -40 0 -40'],
  heart: ['M0 -16 C-10 -42 -44 -38 -42 -8 C-40 14 -14 28 0 42 C14 28 40 14 42 -8 C44 -38 10 -42 0 -16'],
};
function drawSome(kind, n) {
  return s => {
    el('rect', { x: 430, y: 40, width: 340, height: 230, rx: 28, fill: '#f6f9fb' }, s.art);
    numberPaths(n, 520, 75, 1.6).forEach(d => stroke(d, s.art, C.line, 13));
    const wide = kind === 'dot' ? 26 : 7;
    LINES[kind].forEach(d => stroke(place(d, 675, 155, 1.35), s.art, C.line, kind === 'dot' ? 34 : 8));
    const gap = 1160 / n, w = Math.min(300, gap - 14), y = 530;
    for (let i = 0; i < n; i++) {
      const x = 20 + gap * (i + .5), z = { x: x - w / 2, y: y - Math.max(w, 200) / 2, w, h: Math.max(w, 200) }, k = w / 112, ds = LINES[kind].map(d => place(d, x, y, k));
      const frame = el('rect', { x: z.x, y: z.y, width: z.w, height: z.h, rx: 16, fill: '#fff', stroke: C.soft, 'stroke-width': 4, 'stroke-dasharray': '14 10' }, s.art);
      let got = [], timer = 0;
      const data = () => got.map(g => g.map(p => [r1(p.x), r1(p.y)]));
      const goal = s.goal({
        key: 'd' + i, ds, slow: true, start: () => { const p = sample(ds[0])[0]; return p; },
        restore: list => { if (!got.length) { got = list.map(a => a.map(([x, y]) => ({ x, y }))); got.forEach(p => s.ink(p)); } frame.setAttribute('stroke', C.ok); frame.setAttribute('stroke-dasharray', 'none'); },
        demo: async d => { d.spot({ x: 420, y: 30, w: 360, h: 250 }, { x: z.x - 6, y: z.y - 6, w: z.w + 12, h: z.h + 12 }); await d.go({ x: 675, y: 200 }); await d.press(); await d.wait(300); for (const p of ds) await d.trace(p, wide * Math.min(1.6, k)); Sound.ok(); await d.wait(1000); },
      });
      s.takers.push(pts => {
        const c = { x: pts.reduce((a, p) => a + p.x, 0) / pts.length, y: pts.reduce((a, p) => a + p.y, 0) / pts.length };
        if (!inBox(z, c)) return false;
        got.push(pts);
        if (goal.done) { s.keep(goal.key, data()); return true; }                      // more lines later are welcome
        clearTimeout(timer);
        timer = setTimeout(() => {
          if (!s.svg.isConnected || goal.done || (kind !== 'dot' && got.reduce((a, g) => a + lineLen(g), 0) < 50)) return;
          goal.restore(data()); s.finish(goal, data());
        }, 1000);
        return true;
      });
    }
  };
}

/* Page 42, step 2: numbers above, standing dominoes below. */
function matchNumbers(nums, dominoes, example) {
  return s => {
    const x = i => 12 + i * 131, w = 116, h = 232;
    s.match(
      nums.map((n, i) => { numberPaths(n, x(i) + w / 2, 40, 1.3).forEach(d => stroke(d, s.art, C.line, 11)); return { n, dots: [], box: { x: x(i), y: 30, w, h: 150 }, a: { x: x(i) + w / 2, y: 206 } }; }),
      dominoes.map((z, i) => ({ n: z[0] + z[1], dots: Art.dominoV(s.art, x(i), 540, w, h, z), box: { x: x(i), y: 540, w, h }, a: { x: x(i) + w / 2, y: 514 } })),
      { across: false, example });
  };
}
/* Page 42, step 3: join the dots in the order of the numbers. The first line is there. It becomes a house for the dog. */
function dotToDot(s) {
  const P = [[170, 700], [170, 330], [485, 90], [800, 330], [800, 700], [590, 700], [590, 480], [380, 480], [380, 700]].map(([x, y]) => ({ x, y }));
  const label = [[0, 26], [-50, -40], [0, -78], [52, -30], [52, -20], [0, 26], [44, -26], [-44, -26], [0, 26]];
  const house = el('g', { visibility: 'hidden' }, s.art), line = i => `M${P[i].x} ${P[i].y} L${P[i + 1].x} ${P[i + 1].y}`;
  el('path', { d: 'M170 700 V330 H800 V700 Z', fill: '#ffe2a8' }, house); el('path', { d: 'M170 330 L485 90 L800 330 Z', fill: '#e58a7b' }, house); el('path', { d: 'M380 700 V480 H590 V700 Z', fill: '#8a6a4f' }, house);
  Art.dog(s.art, 1010, 570, 2.4);
  stroke(line(0), s.art, C.line, 8);
  P.forEach((p, i) => { el('circle', { cx: p.x, cy: p.y, r: 11, fill: C.dot }, s.art); numberPaths(i + 1, p.x + label[i][0], p.y + label[i][1], .56).forEach(d => stroke(d, s.art, C.line, 6)); });
  const goals = P.slice(1, -1).map((_, j) => { const i = j + 1; return s.goal({
    key: 'l' + (i + 1), ds: [line(i)], start: () => P[i], restore: () => stroke(line(i), s.inkLayer, C.ok, 10),
    demo: async d => { for (const k of [i, i + 1]) { await d.go({ x: P[k].x + 6, y: P[k].y + 18 }, 500); d.bubble(P[k], k + 1, 26); Sound.count(k + 1); await d.press(); await d.wait(250); } await d.trace(line(i)); await d.wait(900); },
  }); });
  s.refresh = () => { if (s.done) { house.setAttribute('visibility', 'visible'); stroke(`M${P[8].x} ${P[8].y} L${P[0].x} ${P[0].y}`, s.inkLayer, C.ok, 10); } };
  s.takers.push((pts, path) => {
    const now = () => goals.findIndex(g => !g.done) + 1, ink = dense(pts, 5), first = now();   // the line goes from P[now] to P[now + 1]
    if (!first) return false;
    const done = i => { goals[i - 1].restore(); s.finish(goals[i - 1]); };
    if (dist(pts[0], P[first + 1]) < 50 && dist(pts[pts.length - 1], P[first]) < 50) { path.remove(); done(first); return true; }   // drawn backwards
    let on = false, any = false;                       // one long line may join many dots
    for (const p of ink) {
      const i = now();
      if (!i) break;
      if (dist(p, P[i]) < 50) on = true;
      if (on && dist(p, P[i + 1]) < 50) { done(i); any = true; }
    }
    if (any) s.fade(path, 250);
    return any;
  });
}

/* Pages 44 and 45: the butterfly made of pattern blocks. way: which blocks fill one wing (right one, side 1). */
const BLOCKS = { hexagon: C.yellow, trapezoid: C.red, triangle: C.green, square: C.orange, rhombus: C.blue, thin: '#f3ead6' };
const Q = Math.sqrt(3) / 2, X0 = .5, X1 = .5 + Q, X2 = .5 + 2 * Q, X3 = .5 + 3 * Q;
const WINGS = [
  [['hexagon', [[X2, 0], [X3, .5], [X3, 1.5], [X2, 2], [X1, 1.5], [X1, .5]]], ['rhombus', [[X2, -1], [X3, -.5], [X3, .5], [X2, 0]]], ['rhombus', [[X1, -.5], [X2, -1], [X2, 0], [X1, .5]]],
    ['trapezoid', [[X0, 0], [X1, -.5], [X1, 1.5], [X0, 1]]], ['rhombus', [[X0, 1], [X1, 1.5], [X1, 2.5], [X0, 2]]], ['rhombus', [[X0, 2], [X1, 2.5], [X1, 3.5], [X0, 3]]], ['trapezoid', [[X1, 1.5], [X2, 2], [X2, 3], [X1, 3.5]]]],
  [['hexagon', [[X2, -1], [X3, -.5], [X3, .5], [X2, 1], [X1, .5], [X1, -.5]]], ['hexagon', [[X1, 1.5], [X2, 2], [X2, 3], [X1, 3.5], [X0, 3], [X0, 2]]], ['rhombus', [[X2, 1], [X3, .5], [X3, 1.5], [X2, 2]]],
    ['rhombus', [[X1, .5], [X2, 1], [X2, 2], [X1, 1.5]]], ['trapezoid', [[X0, 0], [X1, -.5], [X1, 1.5], [X0, 1]]], ['triangle', [[X0, 1], [X1, 1.5], [X0, 2]]]],
];
function butterfly(way, x, y, u) {                     // all its blocks: { kind, pts around c, c }
  const flip = ([k, p]) => [k, p.map(([a, b]) => [-a, b])], ant = ['thin', [[0, 0], [0, -1], [.5, -1 - Q], [.5, -Q]]];
  const all = [ant, flip(ant), ...[0, 1, 2].map(i => ['square', [[-.5, i], [.5, i], [.5, i + 1], [-.5, i + 1]]]), ['triangle', [[-.5, 3], [.5, 3], [0, 3 + Q]]], ...WINGS[way], ...WINGS[way].map(flip)];
  return all.map(([kind, p]) => {
    const m = [0, 1].map(j => p.reduce((a, q) => a + q[j], 0) / p.length);
    return { kind, c: { x: x + m[0] * u, y: y + m[1] * u }, pts: p.map(q => [(q[0] - m[0]) * u, (q[1] - m[1]) * u]) };
  });
}
const poly = (g, b, fill, k = 1, attrs = {}) => el('polygon', { points: b.pts.map(p => p.map(v => r1(v * k)).join()).join(' '), fill, stroke: C.line, 'stroke-width': 4, 'stroke-linejoin': 'round', ...attrs }, g);
const atC = (g, p) => el('g', { transform: `translate(${r1(p.x)} ${r1(p.y)})` }, g);
function fillButterfly(way, tint) {
  return s => {
    const blocks = butterfly(way, 415, 252, 126), pal = {};
    blocks.forEach((b, i) => { b.i = i; b.slot = poly(atC(s.art, b.c), b, tint ? BLOCKS[b.kind] : '#fff', 1, { 'fill-opacity': tint ? .22 : 1 }); });
    Object.keys(BLOCKS).forEach((kind, i) => {
      const p = pal[kind] = { x: 925 + (i % 2) * 175, y: 140 + Math.floor(i / 2) * 260 }, one = blocks.find(b => b.kind === kind);
      el('rect', { x: p.x - 80, y: p.y - 118, width: 160, height: 236, rx: 20, fill: '#f6f9fb' }, s.art);
      poly(atC(s.art, p), one, BLOCKS[kind], .62);
      const near = q => blocks.filter(b => b.kind === kind && !b.goal.done).sort((a, b) => dist(a.c, q) - dist(b.c, q))[0];
      s.drag({ from: p, w: 160, h: 236, off: () => !near(p), draw: g => poly(g, near(p), BLOCKS[kind], .8, { opacity: .92 }),
        moved: (node, at) => { const b = near(at); node.setAttribute('points', b.pts.map(v => v.map(r1).join()).join(' ')); },   // it turns by itself to fit
        drop: at => { const b = near(at); if (dist(b.c, at) > 80) return false; b.goal.restore(); s.finish(b.goal); return true; } });
    });
    blocks.forEach(b => { b.goal = s.goal({
      key: 'b' + b.i, drag: () => [pal[b.kind], b.c], start: () => pal[b.kind],
      restore: () => poly(atC(s.inkLayer, b.c), b, BLOCKS[b.kind]),
      demo: async d => {
        const f = poly(atC(d.over, b.c), b, 'none', 1, { stroke: C.hint, 'stroke-width': 9 });
        for (let i = 0; i < 2; i++) await d.tween(500, t => f.setAttribute('opacity', 1 - .7 * Math.sin(t * Math.PI)));
        await d.carry(pal[b.kind], b.c, g => poly(g, b, BLOCKS[b.kind]), 1200); Sound.ok(); await d.wait(1100);
      },
    }); });
  };
}
function countBlocks(way) {                            // how many of each block, and how many in all
  return s => {
    const blocks = butterfly(way, 270, 180, 82);
    blocks.forEach(b => poly(atC(s.art, b.c), b, BLOCKS[b.kind], 1, { 'stroke-width': 3 }));
    Object.keys(BLOCKS).forEach((kind, i) => {
      const x = 555 + (i % 3) * 214, y = 20 + Math.floor(i / 3) * 385, mine = blocks.filter(b => b.kind === kind);
      el('rect', { x, y, width: 204, height: 372, rx: 18, fill: '#fff', stroke: C.soft, 'stroke-width': 3 }, s.art);
      poly(atC(s.art, { x: x + 102, y: y + 74 }), mine[0], BLOCKS[kind], .78, { 'stroke-width': 3 });
      stroke(`M${x + 34} ${y + 344} h136`, s.art, C.line, 5);
      s.number({ key: kind, n: mine.length, x: x + 102, y: y + 158, s: 1.6, free: true, zone: { x: x - 2, y: y + 130, w: 208, h: 244 },
        demo: async d => { await d.count(mine.map(b => b.c), 1, 20); } });
    });
    s.number({ key: 'all', n: blocks.length, x: 270, y: 590, s: 1.6, demo: async d => { await d.count(blocks.map(b => b.c), 1, 18); } });
  };
}

/* ---------- Unit 3 ---------- */
/* The numbers from 0 to 10 in a row, small, to look at; with a domino above each one. Returns their places. */
function helpRow(s, dominoes, y = 14) {
  const Z = [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [4, 1], [3, 3], [4, 3], [4, 4], [5, 4], [5, 5]];
  return Z.map((z, i) => {
    const x = 70 + i * 106;
    if (dominoes) Art.domino(s.art, x - 45, y, 90, 45, z);
    numberPaths(i, x, y + (dominoes ? 56 : 6), .42).forEach(d => stroke(d, s.art, '#7b8894', 5));
    return { x, y: y + (dominoes ? 77 : 27) };
  });
}
/* A number sentence. parts: '+', '-', '=', '¢' or { n, key, mode, demo }; mode: print, trace or write (on a line, or in a box).
   xs: the middle of each part; without it the sentence stands around cx. */
function equation(s, parts, { cx = 600, y, k, xs, box }) {
  const wide = p => k * (p === '¢' ? 46 : typeof p === 'string' ? 66 : p.mode === 'write' ? 140 : p.n > 9 ? 125 : 85);
  let x = cx - parts.reduce((a, p) => a + wide(p), 0) / 2;
  const my = y + 50 * k, a = 12 * k;
  parts.forEach((p, i) => {
    const w = wide(p), c = xs ? xs[i] : x + w / 2;
    x += w;
    if (typeof p === 'string') { stroke({ '+': `M${c - a} ${my} h${2 * a} M${c} ${my - a} v${2 * a}`, '-': `M${c - a} ${my} h${2 * a}`, '=': `M${c - a} ${my - a / 2} h${2 * a} M${c - a} ${my + a / 2} h${2 * a}`, '¢': `M${c + a} ${my - a} C${c - 2 * a} ${my - 2.4 * a} ${c - 2 * a} ${my + 2.4 * a} ${c + a} ${my + a} M${c - a * .1} ${my - 2.3 * a} V${my + 2.3 * a}` }[p], s.art, C.line, 7); return; }
    if (p.mode === 'print') { numberPaths(p.n, c, y, k).forEach(d => stroke(d, s.art, p.color || C.line, 6 * k)); return; }
    if (box) el('rect', { x: c - 80, y: y - 30, width: 160, height: 100 * k + 60, rx: 10, fill: '#fff', stroke: C.line, 'stroke-width': 4 }, s.art);
    else if (p.mode === 'write' || p.line) stroke(`M${c - 50 * k} ${y + 100 * k + 30} h${100 * k}`, s.art, C.line, 5);
    s.number({ key: p.key, n: p.n, x: c, y, s: k, free: p.mode === 'write', demo: p.demo, zone: p.mode === 'write' ? { x: c - 72 * k, y: y - 45, w: 144 * k, h: 100 * k + 100 } : undefined });
  });
}

/* Page 49: number cards on the left, stick cards on the right; put each number on the card with as many sticks. */
function cardPairs(nums, sticks) {
  return s => {
    const w = 164, h = 236, at = (x0, i) => ({ x: x0 + (i % 3) * 182, y: 140 + Math.floor(i / 3) * 260 });
    const face = (g, p, fill, line = C.line) => el('rect', { x: p.x - w / 2, y: p.y - h / 2, width: w, height: h, rx: 14, fill, stroke: line, 'stroke-width': 4 }, g);
    const num = (g, n, x, y, k) => numberPaths(n, x, y - 50 * k, k).forEach(d => stroke(d, g, C.line, 9 * Math.max(.6, k)));
    const T = {};
    sticks.forEach((n, i) => { const p = at(740, i); face(s.art, p, '#fff'); T[n] = { p, dots: Art.tally(s.art, p.x, p.y - 26, 130, n, 15), box: { x: p.x - w / 2, y: p.y - h / 2, w, h } }; });
    nums.forEach((n, i) => {
      const p = at(96, i), t = T[n], g = el('g', {}, s.art);
      face(s.art, p, '#f3f6f8', '#dde4ea'); s.art.append(g);
      const card = (q, k = 1) => { const e = el('g', { transform: `scale(${k})` }, q); face(e, { x: 0, y: 0 }, '#e3edf6'); num(e, n, 0, 0, 1.3); return e; };
      g.setAttribute('transform', `translate(${p.x} ${p.y})`); card(g);
      const lift = on => g.setAttribute('visibility', on ? 'hidden' : 'visible');
      const goal = s.goal({
        key: 'p' + n, drag: () => [p, t.p], start: () => p,
        restore: () => { lift(true); face(s.inkLayer, t.p, 'none', C.ok).setAttribute('stroke-width', 8); num(s.inkLayer, n, t.p.x, t.p.y + 82, .5); },
        demo: async d => {
          d.spot({ x: p.x - 90, y: p.y - 126, w: 180, h: 252 }, { x: t.p.x - 90, y: t.p.y - 126, w: 180, h: 252 });
          await d.go({ x: p.x + 20, y: p.y + 60 }); await d.press(); await d.count(t.dots, 1, 14);
          await d.carry(p, { x: t.p.x, y: t.p.y + 60 }, q => card(q, .6)); Sound.ok(); await d.wait(1200);
        },
      });
      s.drag({ from: p, w, h, draw: q => card(q, .8), lift, off: () => goal.done, drop: q => { if (!inBox(t.box, q, 8)) return false; goal.restore(); s.finish(goal); return true; } });
    });
  };
}
/* Page 49, the cards face down: turn one number and one card with sticks. A pair stays open, others turn back. */
function memory(nums, sticks) {
  return s => {
    const n0 = nums.length, w = 200, h = 300, X = i => 600 + (i - (n0 - 1) / 2) * 228, open = [null, null];
    const back = (g, r) => { el('rect', { x: -w / 2, y: -h / 2, width: w, height: h, rx: 18, fill: r ? '#f3d9a4' : '#a9c6e2', stroke: C.line, 'stroke-width': 4 }, g); el('rect', { x: -w / 2 + 18, y: -h / 2 + 18, width: w - 36, height: h - 36, rx: 10, fill: 'none', stroke: '#fff', 'stroke-width': 5 }, g); };
    const face = (g, r, n, line = C.line) => {
      el('rect', { x: -w / 2, y: -h / 2, width: w, height: h, rx: 18, fill: '#fff', stroke: line, 'stroke-width': line === C.line ? 4 : 9 }, g);
      if (r) return Art.tally(g, 0, 0, 170, n, 18);
      numberPaths(n, 0, -85, 1.7).forEach(d => stroke(d, g, C.line, 13)); return [];
    };
    const rows = [nums, sticks].map((list, r) => list.map((n, i) => { const p = { x: X(i), y: r ? 590 : 210 }, g = atC(s.art, p); back(g, r); return { n, r, p, g }; }));
    const card = (r, n) => rows[r].find(c => c.n === n), show = (c, line) => { c.g.replaceChildren(); face(c.g, c.r, c.n, line); };
    const goals = {};
    let busy = false;
    nums.forEach(n => {
      const A = card(0, n), B = card(1, n);
      goals[n] = s.goal({
        key: 'q' + n, taps: () => [A.p, B.p], start: () => A.p, restore: () => { show(A, C.ok); show(B, C.ok); },
        demo: async d => {
          for (const c of [A, B]) {
            await d.go({ x: c.p.x + 30, y: c.p.y + 60 }); await d.press();
            const g = atC(d.over, c.p), dots = face(g, c.r, n, C.hint); Sound.bug('S'); await d.wait(600);
            await d.count(dots.map(q => ({ ...q, x: q.x + c.p.x, y: q.y + c.p.y })), 1, 16);
          }
          Sound.ok(); await d.wait(1200);
        },
      });
    });
    s.takers.push((pts, path) => {
      const m = pts[Math.floor(pts.length / 2)], c = rows.flat().find(q => Math.abs(q.p.x - m.x) < w / 2 && Math.abs(q.p.y - m.y) < h / 2);
      if (!c || busy || goals[c.n].done || open[c.r]) return false;
      path.remove(); show(c); open[c.r] = c; Sound.bug('S');
      const [a, b] = open;
      if (!a || !b) return true;
      if (a.n === b.n) { open.fill(null); goals[a.n].restore(); s.finish(goals[a.n]); return true; }
      busy = true;
      setTimeout(() => { for (const q of [a, b]) { q.g.replaceChildren(); back(q.g, q.r); } open.fill(null); busy = false; }, 1700);
      return true;
    });
  };
}
/* Page 53: count the sticks, write the number. */
function countSticks(n, free) {
  return s => {
    helpRow(s, true);
    const dots = Art.tally(s.art, 380, 460, 380, n, 50);
    stroke('M800 690 h200', s.art, C.line, 5);
    s.number({ key: 'n', n, x: 900, y: 330, s: 3, free, zone: { x: 730, y: 230, w: 340, h: 540 }, demo: async d => { d.spot({ x: 60, y: 210, w: 640, h: 500 }, { x: 740, y: 260, w: 320, h: 480 }); await d.count(dots, 1, 20); } });
  };
}
/* Page 54: ten-frames and sticks. Page 65: numbers and ten-frames. */
function matchSticks(frames, sticks) {
  return s => {
    const y = i => 26 + i * 154, c = 66;
    s.match(
      frames.map((n, i) => ({ n, dots: Art.tenFrame(s.art, 60, y(i), c, n), box: { x: 60, y: y(i), w: 330, h: 132 }, a: { x: 414, y: y(i) + 66 } })),
      sticks.map((n, i) => ({ n, dots: Art.tally(s.art, 960, y(i) + 66, 128, n, 26), box: { x: 800, y: y(i), w: 320, h: 132 }, a: { x: 778, y: y(i) + 66 } })));
  };
}
function numbersToFrames(nums, frames, example) {
  return s => {
    const y = i => 26 + i * 154, c = 66;
    s.match(
      nums.map((n, i) => { numberPaths(n, 190, y(i) + 11, 1.1).forEach(d => stroke(d, s.art, C.line, 11)); return { n, dots: [], box: { x: 90, y: y(i), w: 200, h: 132 }, a: { x: 320, y: y(i) + 66 } }; }),
      frames.map((n, i) => ({ n, dots: Art.tenFrame(s.art, 800, y(i), c, n), box: { x: 800, y: y(i), w: 330, h: 132 }, a: { x: 776, y: y(i) + 66 } })), { example });
  };
}
/* Page 55: things that come in pairs. */
function pairs(left, right) {
  const ALL = ['', 'shoe', 'mitten', 'sock', 'boot'];
  return s => {
    const y = i => 14 + i * 196, side = (list, x, ax, flip) => list.map((n, i) => { Art.wear(s.art, ALL[n], x, y(i) + 92, 1.25, flip); return { n, dots: [], box: { x: x - 110, y: y(i), w: 220, h: 184 }, a: { x: ax, y: y(i) + 92 } }; });
    s.match(side(left, 200, 350, false), side(right, 1000, 850, true));
  };
}

/* Page 56: how many bikes, how many wheels? */
function bikesAndWheels(n) {
  return s => {
    const top = n > 3 ? Math.ceil(n / 2) : n, spots = Array.from({ length: n }, (_, i) => (i < top ? { x: 600 + (i - (top - 1) / 2) * 330, y: n > 3 ? 105 : 200 } : { x: 600 + (i - top - (n - top - 1) / 2) * 330, y: 325 }));
    const k = n > 3 ? 1.25 : 1.5, wheels = spots.flatMap(p => Art.bike(s.art, p.x, p.y, k));
    const Y = 505, ask = (key, m, x, draw, items) => {
      draw(x - 130);
      stroke(`M${x} 745 h200`, s.art, C.line, 5);
      s.number({ key, n: m, x: x + 100, y: Y, s: 2, free: true, zone: { x: x - 10, y: 450, w: 225, h: 335 }, demo: async d => { d.spot({ x: 20, y: 6, w: 1160, h: 440 }, { x: x - 225, y: 470, w: 440, h: 310 }); await d.count(items, 1, 26); } });
    };
    ask('b', n, 270, x => Art.bike(s.art, x, 610, .85), spots);
    ask('w', 2 * n, 840, x => Art.wheel(s.art, x, 620, 56), wheels);
  };
}
/* Pages 56 and 75: a row of numbers, some are missing. by: from one number to the next; bikes: a bike above each number. */
function numberStrip(by, given, bikes) {
  return s => {
    const cols = bikes ? 5 : 10, w = 1160 / cols, h = bikes ? 190 : 200, k = bikes ? 1.15 : .95;
    const P = Array.from({ length: 10 }, (_, i) => ({ n: (i + 1) * by, x: 20 + w * (i % cols + .5), y: bikes ? 270 + Math.floor(i / cols) * 390 : 400 }));
    P.forEach((p, i) => {
      if (bikes) p.wheels = Art.bike(s.art, p.x, p.y - 172, .85);
      el('rect', { x: p.x - w / 2, y: p.y - h / 2, width: w, height: h, fill: given.includes(p.n) ? '#f6f9fb' : '#fff', stroke: C.line, 'stroke-width': 4 }, s.art);
      if (given.includes(p.n)) { const z = !bikes && p.n > 9 ? .75 * k : k; numberPaths(p.n, p.x, p.y - 50 * z, z).forEach(d => stroke(d, s.art, C.line, 9)); return; }
      s.number({
        key: 'c' + p.n, n: p.n, x: p.x, y: p.y - 50 * k, s: k, free: true, zone: { x: p.x - w / 2, y: p.y - h / 2, w, h },
        demo: async d => {                             // from the beginning, step by step
          for (const q of P.slice(0, i + 1)) {
            const at = bikes ? { x: q.x, y: q.y - 178 } : { x: q.x, y: q.y - 135 };
            await d.go({ x: at.x + 6, y: at.y + 22 }, 260);
            if (bikes) for (const v of q.wheels) el('circle', { cx: v.x, cy: v.y, r: v.r + 6, fill: 'none', stroke: C.hint, 'stroke-width': 6 }, d.over);
            d.bubble(at, q.n, 30); Sound.count(Math.ceil(q.n / by)); await d.press(); await d.wait(120);
          }
          await d.wait(300);
        },
      });
    });
  };
}

/* Page 59: butterflies fly away one by one. Touch one, it flies off; then touch the number that tells how many are left. */
function countdown(from, to) {
  return s => {
    const spots = Array.from({ length: from }, (_, i) => ({ x: 160 + (i % 5) * 220, y: (from > 5 ? 130 : 230) + Math.floor(i / 5) * 210 + (i % 2) * 36, k: 1.5 }));
    const cell = n => ({ x: 70 + n * 106, y: 680 }), C1 = 100;
    for (let n = 0; n <= 10; n++) { const p = cell(n); el('rect', { x: p.x - C1 / 2, y: p.y - 70, width: C1, height: 140, rx: 14, fill: '#f6f9fb', stroke: C.soft, 'stroke-width': 3 }, s.art); numberPaths(n, p.x, p.y - 40, .8).forEach(d => stroke(d, s.art, C.line, 9)); }
    spots.forEach(p => { p.e = Art.bugAt(s.art, 'Y', p.x, p.y, p.k); });
    let flown = null, busy = false;                    // the one that flew away in this turn
    const left = () => spots.filter(p => !p.gone);
    const mark = (g, n, color) => el('rect', { x: cell(n).x - C1 / 2, y: cell(n).y - 70, width: C1, height: 140, rx: 14, fill: 'none', stroke: color, 'stroke-width': 9 }, g);
    const fly = (e, p, tween) => tween(1100, t => { e.setAttribute('transform', `translate(${r1(p.x + 260 * t)} ${r1(p.y - (p.y + 120) * t * t + 40 * Math.sin(t * 9))}) scale(${p.k})`); });
    const goals = [];
    for (let n = from - 1; n >= to; n--) goals.push(s.goal({
      key: 'n' + n, n, start: () => (flown ? cell(n) : left()[0]), next: () => (busy ? null : flown ? cell(n) : left()[0]),
      restore: i => { const p = spots[i - 1]; p.gone = true; p.e.setAttribute('visibility', 'hidden'); s.inkLayer.replaceChildren(); mark(s.inkLayer, n, C.ok); },
      demo: async d => {
        let rest = left();
        if (!flown) {
          const p = rest[0]; rest = rest.slice(1);
          await d.go({ x: p.x + 10, y: p.y + 30 }); await d.press();
          el('rect', { x: p.x - 82, y: p.y - 82, width: 164, height: 164, fill: '#fff' }, d.under);
          await fly(Art.bugAt(d.over, 'Y', p.x, p.y, p.k), p, (ms, f) => d.tween(ms, f)); await d.wait(300);
        }
        await d.count(rest, 1, 28); if (!n) await d.wait(700);
        await d.go(cell(n)); await d.press(); mark(d.over, n, C.hint); Sound.ok(); await d.wait(1200);
      },
    }));
    s.takers.push((pts, path) => {
      const g = goals.find(x => !x.done), m = pts[Math.floor(pts.length / 2)];
      if (!g || busy) return false;
      if (!flown) {
        const p = left().find(q => dist(q, m) < 95);
        if (!p) return false;
        path.remove(); busy = true; Sound.bug('L');
        const t0 = performance.now();
        fly(p.e, p, (ms, f) => { const step = () => { const t = Math.min(1, (performance.now() - t0) / ms); f(t); if (t < 1) requestAnimationFrame(step); else { p.e.setAttribute('visibility', 'hidden'); p.gone = true; flown = p; busy = false; } }; step(); });
        return true;
      }
      if (Math.abs(m.x - cell(g.n).x) > 53 || Math.abs(m.y - 680) > 85) return false;
      const i = spots.indexOf(flown) + 1;
      path.remove(); flown = null; g.restore(i); s.finish(g, i);
      return true;
    });
  };
}

/* Page 61: cubes and one cube more. */
function addCube(n) {
  return s => {
    helpRow(s, false, 20);
    const c = 108, x = 600 - (n + 1) * c / 2, A = Art.cubes(s.art, x, 190, c, n), B = Art.cubes(s.art, x + n * c, 190, c, 1, '#9db8d2'), all = [...A, ...B];
    equation(s, [{ n, mode: 'print' }, '+', { n: 1, mode: 'print' }, '=', { n: n + 1, key: 'c', mode: 'write', demo: async d => { d.spot({ x: x - 20, y: 170, w: (n + 1) * c + 60, h: 150 }, { x: 130, y: 380, w: 940, h: 390 }); await d.count(all, 1, 30); } }], { y: 460, k: 2.1 });
  };
}
/* Pages 62 and 64: one is crossed out, how many are left? places: where they are; out: which one is crossed out. */
function takeAway(kind, places, out, k, modes, at) {
  return s => {
    const items = places.map(([x, y]) => ({ x, y })), n = items.length, r = 46 * k, o = items[out], rest = items.filter(p => p !== o);
    items.forEach(p => Art.bugAt(s.art, kind, p.x, p.y, k));
    stroke(`M${o.x - r} ${o.y - r} L${o.x + r} ${o.y + r} M${o.x + r} ${o.y - r} L${o.x - r} ${o.y + r}`, s.art, C.line, 11);
    if (at.help) helpRow(s, false, 20);
    const xs = items.map(p => p.x), ys = items.map(p => p.y), pic = { x: Math.min(...xs) - r - 14, y: Math.min(...ys) - r - 14 };
    pic.w = Math.max(...xs) + r + 14 - pic.x; pic.h = Math.max(...ys) + r + 14 - pic.y;
    const eq = at.zone, show = list => async d => { d.spot(pic, eq); await d.count(list, 1, 28); };
    equation(s, [{ n, key: 'a', mode: modes[0], demo: show(items) }, '-', { n: 1, key: 'b', mode: modes[0], demo: show([o]) }, '=', { n: n - 1, key: 'c', mode: modes[1], line: true, demo: show(rest) }], at);
  };
}
const spidersMinus = (rows, free) => takeAway('S', rows.flatMap((c, r) => Array.from({ length: c }, (_, i) => [100 + i * 135, 400 + (r - (rows.length - 1) / 2) * 150])), rows.reduce((a, b) => a + b, 0) - 1, 1.25, ['trace', free ? 'write' : 'trace'], { cx: 850, y: 322, k: 1.55, zone: { x: 480, y: 240, w: 710, h: 330 } });
const FLIGHT = [[0, 10], [1, -18], [2, 14], [3, -12], [4, 8]];
const butterfliesMinus = (n, out) => { const up = n > 5 ? Math.ceil(n / 2) : n; return takeAway('Y', Array.from({ length: n }, (_, i) => { const r = i < up ? 0 : 1, c = r ? n - up : up, j = r ? i - up : i; return [600 + (j - (c - 1) / 2) * 200, (n > 5 ? 183 : 260) + r * 170 + FLIGHT[j][1]]; }), out, 1.45, ['print', 'write'], { y: 525, k: 1.75, help: true, zone: { x: 130, y: 460, w: 940, h: 320 } }); };

/* Page 66, step 1: how many wheels? Draw a circle around the ten-frame with as many dots. */
function circleFrame(n, frames) {
  return s => {
    const bikes = Array.from({ length: n }, (_, i) => ({ x: 600 + (i - (n - 1) / 2) * 420, y: 130 })), wheels = bikes.flatMap(p => Art.bike(s.art, p.x, p.y, 1.35));
    equation(s, bikes.flatMap((_, i) => (i ? ['+', { n: 2, mode: 'print' }] : [{ n: 2, mode: 'print' }])).concat(['=', { n: 2 * n, mode: 'print' }]), { y: 285, k: 1.25 });
    const F = frames.map((z, i) => { const p = { x: 210 + i * 390, y: 630 }; return { n: z[0] + z[1], p, dots: Art.tenFrame(s.art, p.x - 140, p.y - 56, 56, z) }; }), T = F.find(f => f.n === 2 * n);
    ringMarks(s, F.map(f => ({ p: f.p, rx: 177, ry: 105, key: f === T ? 'o' : '' })), { show: async d => { await d.count(wheels, 1, 28); await d.count(T.dots, 1, 20); } });
  };
}
/* Page 66: write how many wheels each one has, then all together. */
function wheelSum(kind, n) {
  return s => {
    const each = kind === 'bike' ? 2 : 3, gap = n > 2 ? 310 : 400, X = i => 600 + (i - n / 2) * gap, parts = [], xs = [], W1 = [];
    const demo = i => async d => { d.spot({ x: X(i) - 160, y: 60, w: 320, h: 330 }, { x: X(i) - 100, y: 440, w: 200, h: 320 }); await d.count(W1[i], 1, 28); };
    for (let i = 0; i < n; i++) { W1.push(Art[kind](s.art, X(i), 230, n > 2 ? 1.2 : 1.4)); if (i) { parts.push('+'); xs.push(X(i) - gap / 2); } parts.push({ n: each, key: 'a' + i, mode: 'write', demo: demo(i) }); xs.push(X(i)); }
    parts.push('=', { n: each * n, key: 'all', mode: 'write', demo: async d => { await d.count(W1.flat(), 1, 28); } }); xs.push(X(n) - gap / 2, X(n));
    equation(s, parts, { y: 505, k: 1.7, xs, box: true });
  };
}
/* Page 66, the last one: a dot in the ten-frame for each wheel, then write how many. */
function wheelsInFrame(kinds) {
  return s => {
    const wheels = kinds.flatMap((k, i) => Art[k](s.art, 600 + (i - (kinds.length - 1) / 2) * 370, 150, 1.4)), c = 112, x0 = 70, y0 = 450, n = wheels.length;
    Art.tenFrame(s.art, x0, y0, c, 0);
    const P = i => ({ x: x0 + (i % 5 + .5) * c, y: y0 + (Math.floor(i / 5) + .5) * c }), dot = (g, i) => el('circle', { cx: P(i).x, cy: P(i).y, r: c * .36, fill: C.dot }, g);
    const goals = wheels.map((v, i) => s.goal({
      key: 'd' + i, taps: () => [P(i)], start: () => P(i), restore: () => dot(s.inkLayer, i),
      demo: async d => {
        for (let j = 0; j < i; j++) d.bubble(wheels[j], j + 1, 26);
        for (let j = i; j < n; j++) { await d.go({ x: wheels[j].x + 6, y: wheels[j].y + 20 }, 400); d.bubble(wheels[j], j + 1, 26); Sound.count(j + 1); await d.press(); await d.go(P(j), 400); await d.press(); dot(d.over, j); }
        await d.wait(1000);
      },
    }));
    s.takers.push((pts, path) => {
      const g = goals.find(x => !x.done), m = pts[Math.floor(pts.length / 2)];
      if (!g || !inBox({ x: x0, y: y0, w: 5 * c, h: 2 * c }, m, 10)) return false;
      path.remove(); g.restore(); Sound.count(goals.indexOf(g) + 1); s.finish(g);
      return true;
    });
    stroke('M830 725 h220', s.art, C.line, 5);
    s.number({ key: 'n', n, x: 940, y: 455, s: 2.4, free: true, zone: { x: 760, y: 390, w: 360, h: 400 }, demo: async d => { await d.count(goals.map((_, i) => P(i)), 1, 28); } });
  };
}

/* Page 68: count the cubes, write the numbers, draw an X on the longer train. trains: [white, grey] cubes. */
function longerTrain(trains, dotted) {
  return s => {
    const c = 84, x0 = 40, Y = i => 130 + i * 390, sum = z => z[0] + z[1];
    const T = trains.map((z, i) => { const cubes = [...Art.cubes(s.art, x0, Y(i), c, z[0]), ...Art.cubes(s.art, x0 + z[0] * c, Y(i), c, z[1], '#9aa7b3')]; return { n: sum(z), cubes, box: { x: x0, y: Y(i), w: sum(z) * c, h: c } }; });
    el('line', { x1: 30, x2: 1170, y1: 400, y2: 400, stroke: '#dde4ea', 'stroke-width': 4 }, s.art);
    T.forEach((t, i) => {
      const y = Y(i) - 58;
      stroke(`M930 ${y + 235} h190`, s.art, C.line, 5);
      s.number({ key: 'n' + i, n: t.n, x: 1025, y, s: 2, free: !(dotted && !i), zone: { x: 860, y: y - 60, w: 330, h: 330 }, demo: async d => { d.spot({ x: 20, y: Y(i) - 40, w: 830, h: 170 }, { x: 870, y: y - 40, w: 310, h: 300 }); await d.count(t.cubes, 1, 26); } });
    });
    const [big, few] = T[0].n > T[1].n ? T : [T[1], T[0]];
    xMark(s, { key: 'x', box: big.box, show: async d => {                                            // the cubes that reach further
      const a = x0 + few.n * c, f = el('rect', { x: a, y: big.box.y - 8, width: (big.n - few.n) * c + 8, height: c + 16, rx: 10, fill: 'none', stroke: C.hint, 'stroke-width': 9 }, d.over);
      stroke(`M${a} ${Y(0) - 60} V${Y(1) + c + 60}`, d.over, C.hint, 5, { 'stroke-dasharray': '14 12' });
      for (let i = 0; i < 3; i++) await d.tween(600, t => f.setAttribute('opacity', 1 - .7 * Math.sin(t * Math.PI)));
    } });
  };
}

/* Page 75: go on with the pattern of shapes (S square, C circle, T triangle) or cubes (W white, G grey). */
function shapePattern(unit, given, blanks) {
  return s => {
    const n = given + blanks, cube = 'WG'.includes(unit[0]), w = Math.min(130, 1160 / (cube ? n + .3 : n)), x0 = 600 - (cube ? n + .25 : n) * w / 2, y = 230, kind = i => unit[i % unit.length], X = i => ({ x: x0 + (i + .5) * w, y }), kinds = [...new Set(unit)];
    const draw = (g, k, z) => { const e = el('g', {}, g); if (cube) el('rect', { x: -z / 2, y: -z / 2, width: z, height: z, fill: k === 'W' ? '#fff' : '#9aa7b3', stroke: C.line, 'stroke-width': 4 }, e); else Art.shape(e, { S: 'square', C: 'circle', T: 'triangle' }[k], 0, 0, z, { S: '#fff', C: '#9db8d2', T: '#ffe08a' }[k]); return e; };
    const size = cube ? w : w * .74, pile = {}, boxes = [];
    kinds.forEach((k, i) => { const p = pile[k] = { x: 600 + (i - (kinds.length - 1) / 2) * 340, y: 590 }; el('rect', { x: p.x - 105, y: p.y - 105, width: 210, height: 210, rx: 22, fill: '#f6f9fb', stroke: C.soft, 'stroke-width': 3 }, s.art); draw(atC(s.art, p), k, 120); });
    if (cube) el('rect', { x: x0 + n * w, y: y - w * .38, width: w * .22, height: w * .76, fill: '#fff', stroke: C.line, 'stroke-width': 4 }, s.art);
    for (let i = 0; i < n; i++) {
      const p = X(i), k = kind(i);
      if (i < given) { draw(atC(s.art, p), k, size); continue; }
      el('rect', { x: p.x - w / 2 + (cube ? 0 : 5), y: p.y - w / 2 + (cube ? 0 : 5), width: w - (cube ? 0 : 10), height: w - (cube ? 0 : 10), rx: cube ? 0 : 12, fill: '#fff', stroke: C.line, 'stroke-width': 3, 'stroke-dasharray': '12 9' }, s.art);
      boxes.push({ k, p, goal: s.goal({
        key: 'b' + i, drag: () => [pile[k], p], start: () => pile[k], restore: () => draw(atC(s.inkLayer, p), k, size),
        demo: async d => {
          const u = unit.length;
          for (let a = 0; a <= i; a += u) {            // one frame for each time it repeats
            const to = Math.min(a + u, n);
            el('rect', { x: x0 + a * w + 3, y: y - w / 2 - 16, width: (to - a) * w - 6, height: w + 32, rx: 20, fill: 'none', stroke: a / u % 2 ? C.ink : C.hint, 'stroke-width': 7 }, d.under);
            for (let j = a; j < Math.min(to, i); j++) {
              await d.go({ x: X(j).x, y: y + 34 }, 220); Sound.bug(kind(j) === unit[0] ? 'L' : 'S');
              const pop = draw(atC(d.over, X(j)), kind(j), size);
              await d.tween(220, t => pop.setAttribute('transform', `scale(${1 + .22 * Math.sin(t * Math.PI)})`)); pop.remove();
            }
          }
          await d.wait(250); await d.carry(pile[k], p, g => draw(g, k, size)); Sound.ok(); await d.wait(1000);
        },
      }) });
    }
    for (const k of kinds) s.drag({ from: pile[k], w: 210, h: 210, draw: g => draw(g, k, size * 1.1), off: () => s.done, drop: at => {
      const b = boxes.reduce((a, z) => (dist(z.p, at) < dist(a.p, at) ? z : a));
      if (b.k !== k || b.goal.done || dist(b.p, at) > 85) return false;
      b.goal.restore(); s.finish(b.goal); return true;
    } });
  };
}
/* Page 76: trace three numbers, then write them again from the least to the most. shown: the answer is already there. */
function inOrder(nums, shown) {
  return s => {
    const H1 = helpRow(s, true), X = i => 220 + i * 380, k = 1.9, sorted = [...nums].sort((a, b) => a - b);
    nums.forEach((n, i) => s.number({ key: 't' + n, n, x: X(i), y: 175, s: k }));
    sorted.forEach((n, i) => {
      el('rect', { x: X(i) - 150, y: 455, width: 300, height: 300, rx: 16, fill: shown ? '#f6f9fb' : '#fff', stroke: C.line, 'stroke-width': 4 }, s.art);
      if (shown) { numberPaths(n, X(i), 510, k).forEach(d => stroke(d, s.art, C.line, 12)); return; }
      s.number({
        key: 'w' + i, n, x: X(i), y: 510, s: k, free: true, zone: { x: X(i) - 170, y: 440, w: 340, h: 330 },
        demo: async d => {                             // walk along the numbers; the first of the three goes first
          for (const m of sorted.slice(0, i + 1)) {
            const p = H1[m], q = { x: X(nums.indexOf(m)), y: 270 };
            await d.go({ x: p.x + 4, y: p.y + 14 }); el('rect', { x: p.x - 50, y: 8, width: 100, height: 112, rx: 12, fill: 'none', stroke: C.hint, 'stroke-width': 7 }, d.over);
            await d.press(); await d.wait(200); await d.go({ x: q.x, y: q.y + 60 }); el('rect', { x: q.x - 115, y: 155, width: 230, height: 240, rx: 24, fill: 'none', stroke: m === n ? C.hint : C.soft, 'stroke-width': 8 }, d.over);
            Sound.count(sorted.indexOf(m) + 1); await d.press(); await d.wait(300);
          }
        },
      });
    });
  };
}

/* ---------- Unit 4 ---------- */
const COL = { ...C, brown: '#a87449', black: '#5d6266' };
const bounds = pts => { const xs = pts.map(p => p.x), ys = pts.map(p => p.y), x = Math.min(...xs), y = Math.min(...ys); return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y }; };
const flat = pts => pts.map(p => [r1(p.x), r1(p.y)]), unflat = l => l.map(([x, y]) => ({ x, y }));

/* An X on a thing: two lines that cross. o: key, box, r (half its size), color, show(d): what the hint shows first. */
function xMark(s, { key, box, r = 78, pad = 45, color = C.ok, show }) {
  const m = mid(box), X = [`M${m.x - r} ${m.y - r} L${m.x + r} ${m.y + r}`, `M${m.x + r} ${m.y - r} L${m.x - r} ${m.y + r}`];
  let half = null;
  const goal = s.goal({
    key, ds: X, start: () => ({ x: m.x - r, y: m.y - r }), restore: list => list.forEach(l => s.ink(unflat(l), color)),
    demo: async d => { await show(d); for (const p of X) await d.trace(p); Sound.ok(); await d.wait(1200); },
  });
  s.takers.push((pts, path) => {
    if (goal.done || lineLen(pts) < 35 || !inBox(box, mid(bounds(pts)), pad)) return false;
    const first = half; half = { pts, path }; path.setAttribute('stroke', color);
    if (!first) return true;
    if (!crossing(first.pts, pts)) { s.fade(first.path); return true; }
    s.finish(goal, [first, half].map(l => flat(l.pts)));
    return true;
  });
  return goal;
}
/* Circles around things. items: { p, rx, ry, key }; without a key it must stay outside. One line may go round several. */
function ringMarks(s, items, { color = C.ok, show }) {
  const turns = (pts, p) => Math.abs(pts.slice(1).reduce((a, q, i) => { const t = Math.atan2(q.y - p.y, q.x - p.x) - Math.atan2(pts[i].y - p.y, pts[i].x - p.x); return a + (t > Math.PI ? t - 2 * Math.PI : t < -Math.PI ? t + 2 * Math.PI : t); }, 0));
  const mine = items.filter(t => t.key);
  for (const t of mine) {
    const { x, y } = t.p, a = t.rx * 1.33, ring = `M${x} ${y - t.ry} C${x - a} ${y - t.ry} ${x - a} ${y + t.ry} ${x} ${y + t.ry} C${x + a} ${y + t.ry} ${x + a} ${y - t.ry} ${x} ${y - t.ry}`;
    t.goal = s.goal({
      key: t.key, ds: [ring], start: () => ({ x, y: y - t.ry }), restore: list => { if (list !== 1) s.ink(unflat(list), color); },
      demo: async d => { await show(d, t); await d.trace(ring); Sound.ok(); await d.wait(1200); },
    });
  }
  s.takers.push((pts, path) => {
    const ink = dense(pts, 6), got = mine.filter(t => !t.goal.done && turns(ink, t.p) > 5);      // all the way round
    if (!got.length || items.some(t => !t.key && turns(ink, t.p) > 3)) return false;
    path.setAttribute('stroke', color);
    got.forEach((t, i) => s.finish(t.goal, i ? 1 : flat(pts)));
    return true;
  });
}
/* Crayons and things to colour. pens: { color, x, y }; the first one is in the hand already if hold is true.
   groups: { key, color, things, n, multi, demo, then }: n of the things get this colour; multi: one stroke may colour many. */
function painter(s, pens, groups, { hold, show = async () => {} } = {}) {
  let pick = null;
  const on = new Map(), W3 = 190;
  pens.forEach(p => { p.g = hold ? null : Art.crayon(s.art, p.x, p.y, COL[p.color], W3); });
  const choose = c => { pick = c; s.color = COL[c]; if (!hold) pens.forEach(p => p.g.setAttribute('transform', `translate(${p.x} ${p.y - (p.color === c ? 26 : 0)})`)); };
  if (hold) choose(pens[0].color);
  for (const q of groups) {
    q.n = q.n || q.things.length;
    const pen = pens.find(p => p.color === q.color), tip = { x: pen.x + 80, y: pen.y }, mine = () => q.things.filter(t => on.get(t) === q), free = () => q.things.filter(t => !on.has(t)), need = () => free().slice(0, q.n - mine().length);
    q.put = t => { t.node.style.fill = COL[q.color]; on.set(t, q); }; q.free = free; q.mine = mine;
    q.goal = s.goal({
      key: q.key, taps: () => [...(hold ? [] : [tip]), ...need()], start: () => (pick === q.color ? need()[0] : tip),
      restore: list => { list.forEach(i => q.put(q.things[i])); if (q.then) q.then(); },
      demo: q.demo || (async d => {
        await show(d, q);
        await d.go(tip); await d.press();
        let k = mine().length;
        for (const t of need()) { await d.fill(t, COL[q.color]); if (q.n > 1) { d.bubble(t, ++k, 24); Sound.count(k); } }
        Sound.ok(); await d.wait(1100);
      }),
    });
  }
  if (!hold) s.grabs.push(p => {
    const c = pens.find(z => p.x > z.x - 30 && p.x < z.x + W3 + 20 && Math.abs(p.y - z.y) < 55);
    if (!c) return null;
    choose(c.color); Sound.count(1);
    return { move() {}, drop() {} };
  });
  s.takers.push((pts, path) => {
    for (const q of groups) {
      if (q.color !== pick || q.goal.done) continue;
      const hit = s.touched(q.free(), pts).slice(0, q.multi ? 99 : 1);
      if (!hit.length) continue;
      hit.forEach(q.put); s.fade(path, 250);
      if (q.mine().length >= q.n) { if (q.then) q.then(); s.finish(q.goal, q.mine().map(t => q.things.indexOf(t))); } else Sound.count(q.mine().length);
      return true;
    }
    return false;                                      // another colour, or outside: it melts away
  });
}
/* A small picture of the task: bars with a colour, an X or a circle. bars: { len, fill, x, ring }. */
function legend(s, bars) {
  const h = bars.length * 48 + 16, w = 420, top = 12;
  el('rect', { x: 600 - w / 2, y: top, width: w, height: h, rx: 22, fill: '#f6f9fb' }, s.art);
  bars.forEach((b, i) => {
    const y = top + 32 + i * 48, x = 600 - 160, L = b.len * 320;
    el('rect', { x, y: y - 11, width: L, height: 22, rx: 5, fill: b.fill || '#fff', stroke: C.line, 'stroke-width': 3 }, s.art);
    if (b.x) stroke(`M${x + L / 2 - 17} ${y - 17} l34 34 m0 -34 l-34 34`, s.art, b.x, 6);
    if (b.ring) el('ellipse', { cx: x + L / 2, cy: y, rx: L / 2 + 16, ry: 22, fill: 'none', stroke: b.ring, 'stroke-width': 5 }, s.art);
  });
}
/* A wheel of six parts to spin. label(g, i, p): draws what stands in a part. */
function spinner(s, O, R, label) {
  const W0 = el('g', {}, s.art), xy = (a, r) => ({ x: O.x + r * Math.sin(a * Math.PI / 180), y: O.y - r * Math.cos(a * Math.PI / 180) }), parts = [];
  for (let i = 0; i < 6; i++) {
    const p = xy(i * 60 - 30, R), q = xy(i * 60 + 30, R);
    parts.push(el('path', { d: `M${O.x} ${O.y} L${r1(p.x)} ${r1(p.y)} A${R} ${R} 0 0 1 ${r1(q.x)} ${r1(q.y)} Z`, fill: '#fff', stroke: C.line, 'stroke-width': 4 }, W0));
  }
  for (let i = 0; i < 6; i++) label(W0, i, xy(i * 60, R * .7));
  const arrow = el('g', {}, W0), k = R / 280, ease = t => 1 - (1 - t) ** 3;
  el('path', { d: 'M-8 30 L-8 -100 L-24 -94 L0 -140 L24 -94 L8 -100 L8 30 Z', fill: C.hint, stroke: C.line, 'stroke-width': 4, 'stroke-linejoin': 'round' }, arrow);
  el('circle', { r: 15, fill: C.line }, arrow);
  const point = (node, deg) => node.setAttribute('transform', `translate(${O.x} ${O.y}) rotate(${r1(deg)}) scale(${r1(k)})`);
  const me = {
    turn: 0, set(turn) { me.turn = turn; point(arrow, turn); }, show(i) { parts.forEach((e, j) => e.setAttribute('fill', i === j ? '#ffe9b8' : '#fff')); },
    spin(i, then) {
      const from = me.turn, to = 360 * 4 + i * 60 + (Math.random() - .5) * 40, t0 = performance.now();
      const step = () => { const t = Math.min(1, (performance.now() - t0) / 1500); point(arrow, from + (to - from) * ease(t)); if (t < 1) requestAnimationFrame(step); else { me.turn = to % 360; me.show(i); then(); } };
      step();
    },
    async demo(d, i) {                                 // a copy turns, the real one stays as it is
      const w = W0.cloneNode(true); d.over.append(w);
      await d.go({ x: O.x + R * .25, y: O.y + R * .25 }); await d.press();
      await d.tween(1500, t => point(w.lastChild, me.turn + (360 * 3 + i * 60 - me.turn) * ease(t)));
      w.children[i].setAttribute('fill', '#ffe9b8'); await d.wait(500);
    },
    hit: p => dist(p, O) < R + 15,
  };
  me.set(0);
  return me;
}

/* Page 79: spin a number, double it, touch the double on the next wheel; the bike rides there. back: from the last wheel to the first. */
function doubleRide(back) {
  const WHEELS = [[2, 6, 10, 4], [8, 0, 2, 4], [2, 10, 6, 0], [8, 4, 0, 10], [2, 8, 10, 6]], AT = [[560, 660], [560, 390], [790, 150], [1050, 390], [1050, 660]], SPIN = [0, 4, 2, 5, 1, 3];
  return s => {
    const O = { x: 220, y: 230 }, R = 200, r = 118, way = back ? [4, 3, 2, 1, 0] : [0, 1, 2, 3, 4];
    const V = WHEELS.map((nums, i) => ({ x: AT[i][0], y: AT[i][1], nums, at: nums.map((n, j) => ({ n, x: AT[i][0] + (j % 2 ? 56 : -56), y: AT[i][1] + (j > 1 ? 50 : -50) })) }));
    way.slice(1).forEach((b, i) => {                   // arrows from wheel to wheel
      const p = V[way[i]], q = V[b], L = dist(p, q), ux = (q.x - p.x) / L, uy = (q.y - p.y) / L, m = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }, z = Math.min(22, L / 2 - r - 4);
      stroke(`M${m.x - ux * z} ${m.y - uy * z} L${m.x + ux * z} ${m.y + uy * z} M${m.x + ux * z - (ux + uy) * 14} ${m.y + uy * z - (uy - ux) * 14} L${m.x + ux * z} ${m.y + uy * z} L${m.x + ux * z - (ux - uy) * 14} ${m.y + uy * z - (uy + ux) * 14}`, s.art, C.line, 8);
    });
    V.forEach(v => {
      v.ring = el('circle', { cx: v.x, cy: v.y, r, fill: '#fff', stroke: '#444', 'stroke-width': 14 }, s.art);
      for (let i = 0; i < 8; i++) { const a = (i + .5) * Math.PI / 8, c = (r - 8) * Math.cos(a), t = (r - 8) * Math.sin(a); el('line', { x1: v.x - c, x2: v.x + c, y1: v.y - t, y2: v.y + t, stroke: '#e3e9ee', 'stroke-width': 3 }, s.art); }
      v.at.forEach(p => numberPaths(p.n, p.x, p.y - 23, .46).forEach(d => stroke(d, s.art, C.line, 7)));
    });
    const sp = spinner(s, O, R, (g, i, p) => numberPaths(SPIN[i], p.x, p.y - 32, .64).forEach(d => stroke(d, g, C.line, 9)));
    const side = el('g', {}, s.art), rider = el('g', {}, s.art), pips = g => (st.k < 0 ? [] : Art.domino(g, 60, 520, 320, 160, [SPIN[st.k], SPIN[st.k]]));
    const st = { k: -1, turn: 0, ...(s.saved['~s'] || {}) }; if (st.k >= 0) sp.show(st.k); sp.set(st.turn);
    let busy = false;
    const goals = way.slice(1).map((w, i) => s.goal({
      key: 'w' + i, w, start: () => goals[i].next() || O, restore: () => {},
      next: () => { if (busy) return null; return st.k < 0 ? O : V[w].at.find(p => p.n === 2 * SPIN[st.k]); },
      demo: async d => {
        let k = st.k, dots = pips(d.under);
        if (k < 0) { k = SPIN.findIndex(n => n && n < 5 && V[w].nums.includes(2 * n)); await sp.demo(d, k); dots = Art.domino(d.over, 60, 520, 320, 160, [SPIN[k], SPIN[k]]); await d.wait(300); }
        await d.count(dots, 1, 17); if (!dots.length) await d.wait(700);
        const p = V[w].at.find(q => q.n === 2 * SPIN[k]);
        await d.go({ x: p.x + 6, y: p.y + 10 }); await d.press(); el('circle', { cx: p.x, cy: p.y, r: 40, fill: 'none', stroke: C.hint, 'stroke-width': 8 }, d.over); Sound.ok(); await d.wait(1200);
      },
    }));
    s.refresh = () => {                                // the bike stands on the last wheel it came to
      const i = goals.filter(g => g.done).length, v = V[way[i]];
      rider.replaceChildren(); Art.bike(rider, v.x, v.y - 4, .4);
      V.forEach(q => q.ring.setAttribute('stroke', way.indexOf(V.indexOf(q)) <= i ? C.ok : '#444'));
      if (st.k >= 0 && i < 4) V[way[i + 1]].ring.setAttribute('stroke', C.hint);
      side.replaceChildren(); pips(side);
    };
    const save = () => s.keep('~s', { ...st });
    s.takers.push((pts, path) => {
      const g = goals.find(x => !x.done), m = pts[Math.floor(pts.length / 2)];
      if (!g || busy) return false;
      if (st.k < 0) {
        if (!sp.hit(m)) return false;
        const can = [0, 1, 2, 3, 4, 5].filter(i => V[g.w].nums.includes(2 * SPIN[i]));              // the double is always on the next wheel
        const i = can[Math.floor(Math.random() * can.length)];
        path.remove(); busy = true; sp.spin(i, () => { busy = false; st.k = i; st.turn = sp.turn; s.refresh(); Sound.count(SPIN[i] + 1); if (s.svg.isConnected) save(); });
        return true;
      }
      if (dist(m, g.next()) > 48) return false;
      path.remove(); st.k = -1; sp.show(-1); s.finish(g); save();
      return true;
    });
  };
}

/* Numbers one under another: a, + b, a line, the answer. */
function sumColumn(s, a, b, { cx, y, k, mode = 'write', demo }) {
  numberPaths(a, cx, y, k).forEach(d => stroke(d, s.art, C.line, 6 * k)); numberPaths(b, cx, y + 118 * k, k).forEach(d => stroke(d, s.art, C.line, 6 * k));
  stroke(`M${cx - 98 * k} ${y + 168 * k} h${28 * k} M${cx - 84 * k} ${y + 154 * k} v${28 * k}`, s.art, C.line, 8);
  stroke(`M${cx - 110 * k} ${y + 236 * k} h${190 * k}`, s.art, C.line, 7);
  s.number({ key: 'c', n: a + b, x: cx, y: y + 256 * k, s: k, free: mode === 'write', zone: mode === 'write' ? { x: cx - 120 * k, y: y + 240 * k, w: 240 * k, h: 150 * k } : undefined, demo });
}
const wheelIn = (g, x, y, c) => Art.wheel(g, x, y, c * .36), pennyIn = (g, x, y, c) => Art.penny(g, x, y, c * .38);
/* Pages 80, 94, 98: with things in a ten-frame, a in the upper row and b in the lower one, or only with numbers. */
function columnSum(a, b, item, mode) {
  return s => {
    if (item) {
      const c = 124, dots = Art.tenFrame(s.art, 50, 276, c, [a, b], item);
      sumColumn(s, a, b, { cx: 960, y: 60, k: 1.75, mode, demo: async d => { await d.count(dots, 1, 30); } });
      return;
    }
    sumColumn(s, a, b, { cx: 760, y: 60, k: 1.75, demo: async d => {                                 // as many dots as each number says
      const all = [];
      for (const [n, y] of [[a, 147], [b, 354]]) {
        await d.go({ x: 700, y }); await d.press();
        for (let i = 0; i < n; i++) { const p = { x: 460 - i * 95, y }; el('circle', { cx: p.x, cy: y, r: 32, fill: C.blue }, d.over); all.push(p); await d.wait(220); }
      }
      await d.count(all, 1, 32);
    } });
  };
}

/* Page 81: trace the numbers, then write each one again below. */
function traceAndWrite(nums) {
  return s => {
    const gap = 1160 / nums.length, k = 1.7;
    nums.forEach((n, i) => {
      const x = 20 + gap * (i + .5), z = { x: x - gap / 2 + 6, y: 420, w: gap - 12, h: 300 };
      el('rect', { ...{ x: z.x, y: z.y }, width: z.w, height: z.h, rx: 14, fill: '#fff', stroke: C.line, 'stroke-width': 4 }, s.art);
      const col = { x: z.x - 4, y: 60, w: z.w + 8, h: 680 };
      s.number({ key: 't' + n, n, x, y: 110, s: k, demo: async d => { d.spot(col); } });
      s.number({ key: 'w' + n, n, x, y: 485, s: k, free: true, zone: z, demo: async d => { d.spot(col); await d.go({ x: x + 40, y: 290 }); await d.press(); await d.wait(250); } });
    });
  };
}
/* A line with ticks and arrows at both ends. */
function tickLine(s, xs, y) {
  stroke(`M30 ${y} H1170 M52 ${y - 16} L30 ${y} L52 ${y + 16} M1148 ${y - 16} L1170 ${y} L1148 ${y + 16}`, s.art, C.line, 7);
  xs.forEach(x => stroke(`M${x} ${y - 24} V${y + 24}`, s.art, C.line, 7));
}
/* Pages 81 and 82: some numbers are missing, on a number line or on cards. The hint walks from the first one. */
function missing(vals, given, { cards, trace = [] } = {}) {
  return s => {
    const by = vals[1] - vals[0], P = vals.map((n, i) => (cards ? { n, x: 20 + 193.3 * (i % 6 + .5), y: i > 5 ? 610 : 230 } : { n, x: 100 + i * 1000 / (vals.length - 1), y: 340 })), w = cards ? 178 : 150, h = cards ? 230 : 190;
    if (!cards) tickLine(s, P.map(p => p.x), 520);
    P.forEach((p, i) => {
      const k = (cards ? 1.5 : 1.25) * (p.n > 9 ? (cards ? .68 : .78) : 1), y = p.y - 50 * k, has = given.includes(p.n), z = { x: p.x - w / 2, y: p.y - h / 2, w, h };
      if (cards || !has) el('rect', { x: z.x, y: z.y, width: w, height: h, rx: 12, fill: has ? '#f6f9fb' : '#fff', stroke: cards ? C.line : C.soft, 'stroke-width': 4 }, s.art);
      if (has) { numberPaths(p.n, p.x, y, k).forEach(d => stroke(d, s.art, C.line, 10)); return; }
      s.number({ key: 'c' + p.n, n: p.n, x: p.x, y, s: k, free: !trace.includes(p.n), zone: z, demo: async d => {
        for (const q of P.slice(0, i + 1)) {
          const at = cards ? { x: q.x, y: q.y - 150 } : { x: q.x, y: 590 };
          await d.go({ x: at.x + 6, y: at.y + 22 }, 280); d.bubble(at, q.n, 32); Sound.count(Math.floor((q.n - vals[0]) / by) + 1); await d.press(); await d.wait(130);
        }
        await d.wait(300);
      } });
    });
  };
}
/* Page 82: circle numbers on the line. more, less: than this number; between: two numbers; next: one more than this. */
function circleOnLine({ more, less, between, next }) {
  return s => {
    const X = i => 90 + i * 102, Y = 430, ref = between || [more ?? less ?? next], is = n => (more !== undefined ? n > more : less !== undefined ? n < less : between ? n > between[0] && n < between[1] : n === next + 1);
    tickLine(s, Array.from({ length: 11 }, (_, i) => X(i)), 540);
    ref.forEach(n => el('rect', { x: X(n) - 42, y: Y - 58, width: 84, height: 116, rx: 16, fill: '#cfe3f7' }, s.art));
    const arrow = (a, b, y) => { const z = Math.sign(b - a) * 34; stroke(`M${a} ${y} H${b} M${b - z} ${y - 30} L${b} ${y} L${b - z} ${y + 30}`, s.art, '#5b9bd5', 14); }, down = n => stroke(`M${X(n)} 230 V350`, s.art, '#5b9bd5', 6, { 'stroke-dasharray': '4 16' });
    ref.forEach(down);
    if (more !== undefined) arrow(X(more), 1160, 230);
    if (less !== undefined) arrow(X(less), 40, 230);
    if (between) { arrow(X(between[0]) - 90, X(between[0]) + 40, 230); arrow(X(between[1]) + 90, X(between[1]) - 40, 230); }
    if (next !== undefined) { const a = X(next), b = X(next + 1); stroke(`M${a} 230 Q${(a + b) / 2} 120 ${b} 330 M${b - 34} 306 L${b} 334 L${b + 14} 294`, s.art, '#5b9bd5', 12); stroke(`M${a - 20} 100 h44 M${a + 2} 78 v44`, s.art, '#5b9bd5', 10); numberPaths(1, a + 56, 65, .7).forEach(d => stroke(d, s.art, '#5b9bd5', 10)); }
    for (let i = 0; i < 11; i++) numberPaths(i, X(i), Y - 38, i > 9 ? .6 : .76).forEach(d => stroke(d, s.art, C.line, 9));
    ringMarks(s, Array.from({ length: 11 }, (_, i) => ({ p: { x: X(i), y: Y }, rx: 46, ry: 62, key: is(i) ? 'o' + i : '' })), { show: async (d, t) => {
      for (const n of ref) { await d.go({ x: X(n) + 8, y: Y + 30 }); await d.press(); const f = el('rect', { x: X(n) - 42, y: Y - 58, width: 84, height: 116, rx: 16, fill: 'none', stroke: C.hint, 'stroke-width': 8 }, d.over); await d.tween(600, q => f.setAttribute('opacity', 1 - .7 * Math.sin(q * Math.PI))); }
      const from = ref[0], z = Math.sign((t.p.x - X(from)));
      for (let x = X(from) + z * 102; z * (t.p.x - x) >= -1; x += z * 102) await d.go({ x, y: 562 }, 300);
    } });
  };
}

/* Pages 83 and 84: colour the cubes as the number sentence says: a red ones, b blue ones. */
function colorSum(a, b) {
  return s => {
    const n = a + b, c = 140, cubes = Art.cubes(s.art, 600 - n * c / 2, 60, c, n);
    equation(s, [{ n: a, mode: 'print', color: C.red }, '+', { n: b, mode: 'print', color: C.blue }, '=', { n, mode: 'print' }], { y: 290, k: 2 });
    const pens = [{ color: 'red', x: 290, y: 670 }, { color: 'blue', x: 720, y: 670 }];
    painter(s, pens, [{ key: 'a', color: 'red', things: cubes.slice(0, a) }, { key: 'b', color: 'blue', things: cubes.slice(a) }].filter(q => q.things.length), { show: async (d, q) => {
      const x = q.key === 'a' ? 600 - 2 * 151 - 0 : 600, f = el('rect', { x: x - 80, y: 270, width: 160, height: 240, rx: 24, fill: 'none', stroke: C.hint, 'stroke-width': 8 }, d.over);
      await d.go({ x: x + 40, y: 460 }); await d.tween(700, t => f.setAttribute('opacity', 1 - .7 * Math.sin(t * Math.PI)));
    } });
  };
}
/* Pages 83, 84, 96: things in two hands and the sum below. modes: for a, b and the sum; cross: a blue X on the hand with fewer. */
function handsSum(a, b, modes = ['trace', 'trace', 'write'], item = Art.penny, cross) {
  return s => {
    const xs = [230, 415, 600, 785, 970], H1 = Art.hand(s.art, xs[0], 200, 1.4, false, a, item), H2 = Art.hand(s.art, xs[2], 200, 1.4, true, b, item);
    const spot = x => [{ x: x - 170, y: 20, w: 340, h: 400 }, { x: x - 130, y: 440, w: 260, h: 340 }], show = (list, x) => async d => { d.spot(...spot(x)); if (!list.length) await d.wait(900); await d.count(list, 1, 24); };
    equation(s, [{ n: a, key: 'a', mode: modes[0], demo: show(H1, xs[0]) }, '+', { n: b, key: 'b', mode: modes[1], demo: show(H2, xs[2]) }, '=', { n: a + b, key: 'c', mode: modes[2], demo: async d => { await d.count([...H1, ...H2], 1, 24); } }], { y: 490, k: 1.8, xs });
    if (cross && a !== b) { const w = a < b ? 0 : 2; fewer(s, [H1, H2], { x: xs[w] - 105, y: 90, w: 210, h: 260 }); }
  };
}
function fewer(s, lists, box) {
  xMark(s, { key: 'x', box, r: 105, pad: 60, color: C.blue, show: async d => {
    for (const l of lists) { l.forEach((p, i) => d.bubble(p, i + 1, p.small)); await d.wait(900); }
    const f = el('rect', { x: box.x - 50, y: 16, width: box.w + 100, height: 400, rx: 30, fill: 'none', stroke: C.hint, 'stroke-width': 8 }, d.over);
    for (let i = 0; i < 2; i++) await d.tween(600, t => f.setAttribute('opacity', 1 - .7 * Math.sin(t * Math.PI)));
  } });
}
/* Page 92: how many in each hand? Then a blue X on the hand with fewer. first: dotted numbers, and the X is there already. */
function twoHands(a, b, first) {
  return s => {
    const X = [330, 870], lists = [a, b].map((n, i) => Art.hand(s.art, X[i], 200, 1.4, i > 0, n, Art.penny));
    [a, b].forEach((n, i) => {
      const z = { x: X[i] - 170, y: 450, w: 340, h: 320 };
      el('rect', { x: z.x, y: z.y, width: z.w, height: z.h, rx: 18, fill: '#fff', stroke: C.line, 'stroke-width': 4 }, s.art);
      s.number({ key: 'n' + i, n, x: X[i], y: 505, s: 2.1, free: !first, zone: z, demo: async d => { d.spot({ x: X[i] - 190, y: 16, w: 380, h: 764 }); if (!n) await d.wait(900); await d.count(lists[i], 1, 24); } });
    });
    const x = X[a < b ? 0 : 1];
    if (first) stroke(`M${x - 105} 115 l210 210 m0 -210 l-210 210`, s.art, C.blue, 12); else fewer(s, lists, { x: x - 105, y: 90, w: 210, h: 260 });
  };
}

/* Page 86: nuts for the squirrel. b more, or out crossed out; write how many. */
function nuts(a, b, out) {
  return s => {
    const put = (n, cx) => { const cols = n > 4 ? 3 : Math.min(2, n), rows = Math.ceil(n / cols); return Array.from({ length: n }, (_, i) => { const p = { x: cx + (i % cols - (cols - 1) / 2) * 116, y: 400 + (Math.floor(i / cols) - (rows - 1) / 2) * 140 }; Art.acorn(s.art, p.x, p.y, 1.15); return p; }); };
    let items, x = 640;
    if (b) { items = [...put(a, 150), ...put(b, 470)]; stroke('M292 400 h44 M314 378 v44', s.art, C.line, 9); }
    else { const all = put(a, 330), k = all.slice(a - out); items = all.slice(0, a - out); k.forEach(p => stroke(`M${p.x - 50} ${p.y - 54} l100 108 m0 -108 l-100 108`, s.art, C.line, 11)); }
    stroke(`M${x - 22} 388 h44 M${x - 22} 412 h44`, s.art, C.line, 9);
    const z = { x: 715, y: 250, w: 240, h: 300 };
    el('rect', { x: z.x, y: z.y, width: z.w, height: z.h, rx: 14, fill: '#fff', stroke: C.line, 'stroke-width': 5 }, s.art);
    Art.squirrel(s.art, 1065, 420, 1.9);
    s.number({ key: 'c', n: items.length, x: 835, y: 300, s: 2, free: true, zone: z, demo: async d => { await d.count(items, 1, 28); } });
  };
}
/* Page 87: the forest. Spin, then squirrels hop on the nuts (+) or away (-), until there are ten. */
function forest(s) {
  const OPS = [1, 2, 3, -1, -2, -3], O = { x: 600, y: 400 }, R = 190, N = Array.from({ length: 10 }, (_, i) => ({ x: 114 + (i % 5) * 238, y: i < 5 ? 105 : 700 }));
  for (const [x, w, c] of [[30, 34, '#e4e0d8'], [230, 52, '#efece6'], [420, 30, '#e4e0d8'], [760, 40, '#efece6'], [930, 56, '#e4e0d8'], [1130, 34, '#efece6']]) el('rect', { x, y: 0, width: w, height: H, fill: c }, s.art);
  N.forEach((p, i) => { Art.acorn(s.art, p.x - 40, p.y, 1.5); numberPaths(i + 1, p.x - 40, p.y - 6, i > 8 ? .42 : .5).forEach(d => stroke(d, s.art, C.line, 7)); });
  const sign = (g, op, x, y, k) => { stroke(`M${x - 46 * k} ${y} h${36 * k}` + (op > 0 ? ` M${x - 28 * k} ${y - 18 * k} v${36 * k}` : ''), g, op > 0 ? C.ok : C.red, 9 * k); numberPaths(Math.abs(op), x + 26 * k, y - 32 * k, .64 * k).forEach(d => stroke(d, g, C.line, 9 * k)); };
  const sp = spinner(s, O, R, (g, i, p) => sign(g, OPS[i], p.x, p.y, .85));
  const st = { at: 5, k: -1, todo: 0, turn: 0, spins: 0, ...(s.saved.g || s.saved['~s'] || {}) }, team = el('g', {}, s.art), side = el('g', {}, s.art), sq = (g, p) => Art.squirrel(g, p.x + 62, p.y + 4, .95);
  let busy = false;
  const draw = () => {
    team.replaceChildren(); for (let i = 0; i < st.at; i++) sq(team, N[i]);
    side.replaceChildren(); sp.show(st.k);
    if (st.k >= 0) { sign(side, OPS[st.k], 960, 340, 1.5); for (let i = 0; i < st.todo; i++) Art.squirrel(side, 880 + i * 90, 470, .75); }      // how many still have to hop
  };
  sp.set(st.turn);
  const goal = s.goal({
    key: 'g', next: () => (busy ? null : st.k < 0 ? O : OPS[st.k] > 0 ? N[st.at] : N[st.at - 1]), start: () => goal.next() || O, restore: () => {},
    demo: async d => {
      let k = st.k, todo = st.todo, at = st.at;
      if (k < 0) { k = at < 9 ? 1 : 0; todo = OPS[k]; await sp.demo(d, k); }
      for (; todo; todo--) {
        if (OPS[k] > 0) { const p = N[at++]; await d.carry({ x: 960, y: 480 }, { x: p.x + 62, y: p.y + 4 }, g => Art.squirrel(g, 0, 0, .95), 900); Sound.count(at); }
        else { const p = N[--at]; await d.go({ x: p.x + 62, y: p.y + 20 }); await d.press(); el('rect', { x: p.x + 8, y: p.y - 70, width: 112, height: 140, fill: '#fff', opacity: .9 }, d.over); Sound.count(at + 1); await d.wait(400); }
      }
      Sound.ok(); await d.wait(1200);
    },
  });
  draw();
  const save = () => s.keep('~s', { ...st });
  s.takers.push((pts, path) => {
    const m = pts[Math.floor(pts.length / 2)];
    if (goal.done || busy) return false;
    if (st.k < 0) {
      if (!sp.hit(m)) return false;
      // more plus than minus, and only plus after eight turns: so the game comes to its end
      const can = OPS.flatMap((op, i) => (st.at + op > 10 || st.at + op < 1 || (op < 0 && st.spins > 7) ? [] : op > 0 ? [i, i, i] : [i])), i = can[Math.floor(Math.random() * can.length)];
      path.remove(); busy = true; sp.spin(i, () => { busy = false; st.k = i; st.todo = Math.abs(OPS[i]); st.turn = sp.turn; st.spins++; draw(); Sound.bug('L'); if (s.svg.isConnected) save(); });
      return true;
    }
    const plus = OPS[st.k] > 0, i = N.findIndex(p => Math.abs(p.x - m.x) < 118 && Math.abs(p.y - m.y) < 100);
    if (i < 0 || (plus ? i < st.at : i >= st.at)) return false;
    path.remove(); st.at += plus ? 1 : -1; Sound.count(Math.max(1, st.at));
    if (!--st.todo) st.k = -1;
    draw();
    if (st.at === 10 && st.k < 0) s.finish(goal, { ...st }); else save();
    return true;
  });
}

/* The hint for longer and shorter: a dashed line at the end of each thing. ends: { x, y0, y1 }. */
const showEnds = (ends, box) => async d => {
  for (const e of ends) { stroke(`M${e.x} ${e.y0} V${e.y1}`, d.over, C.hint, 5, { 'stroke-dasharray': '14 12' }); await d.go({ x: e.x, y: (e.y0 + e.y1) / 2 }); await d.wait(250); }
  if (box) { const f = el('rect', { x: box.x - 12, y: box.y - 12, width: box.w + 24, height: box.h + 24, rx: 14, fill: 'none', stroke: C.hint, 'stroke-width': 8 }, d.over); for (let i = 0; i < 2; i++) await d.tween(550, t => f.setAttribute('opacity', 1 - .7 * Math.sin(t * Math.PI))); }
};
const paintable = (node, box, r = Math.min(box.h * .3, 60)) => ({ node, ...mid(box), r, zone: box, box });
/* Page 91: a red X on the longer pencil, the shorter one green. */
function pencils(s) {
  const L = [900, 620], box = i => ({ x: 60, y: 200 + i * 200, w: L[i], h: 90 }), P = L.map((l, i) => Art.longPencil(s.art, 60, box(i).y, l, 90)), ends = L.map((l, i) => ({ x: 60 + l, y0: 170, y1: 520 }));
  legend(s, [{ len: 1, x: C.red }, { len: .65, fill: C.green }]);
  xMark(s, { key: 'x', box: box(0), r: 75, color: C.red, show: showEnds(ends, box(0)) });
  painter(s, [{ color: 'green', x: 505, y: 690 }], [{ key: 'g', color: 'green', things: [paintable(P[1], box(1))] }], { show: showEnds(ends, box(1)) });
}
/* Page 91: the longer car yellow, a circle around the shorter one. */
function cars(s) {
  const t = { x: 70, y: 330, w: 300, h: 150 }, b = { x: 560, y: 270, w: 560, h: 210 };
  legend(s, [{ len: 1, fill: C.yellow }, { len: .5, ring: C.ok }]);
  Art.truck(s.art, t.x, t.y); const bus = Art.bus(s.art, b.x, b.y);
  const width = z => async d => { for (const q of [t, b]) { stroke(`M${q.x} 520 H${q.x + q.w}`, d.over, C.hint, 12); await d.go({ x: q.x, y: 520 }, 400); await d.go({ x: q.x + q.w, y: 520 }, q.w * 2); } await d.wait(400); await showEnds([], z)(d); };
  ringMarks(s, [{ p: mid(t), rx: 205, ry: 135, key: 'o' }, { p: mid(b) }], { show: width(t) });
  painter(s, [{ color: 'yellow', x: 505, y: 700 }], [{ key: 'y', color: 'yellow', things: [paintable(bus, b)] }], { show: width(b) });
}
/* Pages 91 and 92: colour the longest ribbon and the shortest one. */
function ribbons(lens, long, short) {
  return s => {
    const max = Math.max(...lens), min = Math.min(...lens), box = i => ({ x: 60, y: 200 + i * 140, w: lens[i] * 1060, h: 90 }), ends = lens.map((l, i) => ({ x: 60 + l * 1060, y0: 180, y1: 600 }));
    legend(s, lens.map(len => ({ len, fill: len === max ? COL[long] : len === min ? COL[short] : '#fff' })));
    const T = lens.map((_, i) => { const b = box(i); return paintable(el('rect', { x: b.x, y: b.y, width: b.w, height: b.h, rx: 8, fill: '#fff', stroke: C.line, 'stroke-width': 4 }, s.art), b); });
    const pens = [{ color: long, x: 290, y: 710 }, { color: short, x: 720, y: 710 }];
    painter(s, pens, [{ key: 'l', color: long, things: [T[lens.indexOf(max)]] }, { key: 's', color: short, things: [T[lens.indexOf(min)]] }], { show: (d, q) => showEnds(ends, q.things[0].box)(d) });
  };
}

/* Page 93: colour how far the frog jumped each time. */
const JUMPS = [8, 12, 9];
function jumps(s) {
  const w = 76, x0 = 180, Y = i => 120 + i * 250, cells = i => Array.from({ length: 13 }, (_, j) => {
    const b = { x: x0 + j * w, y: Y(i), w, h: 100 }, node = el('rect', { x: b.x, y: b.y, width: w, height: 100, fill: '#fff', stroke: C.line, 'stroke-width': 3 }, s.art);
    numberPaths(j + 1, b.x + w / 2, b.y + 30, j > 8 ? .36 : .42).forEach(d => stroke(d, s.art, C.line, 5));
    return paintable(node, b, 24);
  });
  painter(s, [{ color: 'green', x: 0, y: 0 }], JUMPS.map((n, i) => {
    const all = cells(i), y = Y(i) + 50;
    el('rect', { x: 24, y: Y(i) - 14, width: 124, height: 128, rx: 18, fill: '#f6f9fb' }, s.art); numberPaths(n, 86, Y(i) + 3, n > 9 ? .8 : .95).forEach(d => stroke(d, s.art, C.line, 11));
    const frog = Art.frog(s.art, x0 - 20, Y(i) - 44, .72, '#9ccf8a'), end = x0 + (n - .5) * w;
    return { key: 'j' + i, color: 'green', things: all.slice(0, n), multi: true, then: () => frog.setAttribute('transform', `translate(${end} ${Y(i) - 44}) scale(.72)`), demo: async d => {
      d.spot({ x: 10, y: Y(i) - 100, w: 1180, h: 240 });
      const f = el('path', { d: `M${x0} ${y} H${x0 + n * w - 20}`, fill: 'none', stroke: C.green, 'stroke-width': 62, opacity: .7 }, d.over), L = n * w - 20;
      f.setAttribute('stroke-dasharray', `0 ${L + 9}`); await d.go({ x: x0, y }); await d.press();
      let k = 0;
      await d.tween(n * 380, t => { f.setAttribute('stroke-dasharray', `${r1(L * t)} ${L + 9}`); d.put({ x: x0 + L * t, y }); const c = Math.min(n, Math.floor(t * n) + 1); if (c > k) { k = c; Sound.count(k); } });
      d.bubble({ x: end, y: Y(i) - 44 }, n, 34); Sound.ok(); await d.wait(1200);
    } };
  }), { hold: true });
}
/* Page 93: which jump was the longest, which one the shortest? A circle around its number. */
function whichJump(long) {
  return s => {
    const w = 74, x0 = 215, Y = i => 260 + i * 185, best = long ? Math.max(...JUMPS) : Math.min(...JUMPS);
    legend(s, JUMPS.map(n => ({ len: n / 13, fill: '#b5dcae', ring: n === best ? C.ok : '' })));
    const items = JUMPS.map((n, i) => {
      for (let j = 0; j < 13; j++) el('rect', { x: x0 + j * w, y: Y(i) - 40, width: w, height: 80, fill: j < n ? '#8fcb86' : '#fff', stroke: C.line, 'stroke-width': 3 }, s.art);
      numberPaths(n, 110, Y(i) - 45, .9).forEach(d => stroke(d, s.art, C.line, 11));
      return { p: { x: 110, y: Y(i) }, rx: 82, ry: 76, key: n === best ? 'o' : '' };
    });
    ringMarks(s, items, { show: showEnds(JUMPS.map(n => ({ x: x0 + n * w, y0: 205, y1: 690 })), { x: x0, y: Y(JUMPS.indexOf(best)) - 40, w: best * w, h: 80 }) });
  };
}

/* Page 94: colour a frogs one way and b another way, then the number sentence. */
function frogs(a, ca, b, cb, mode) {
  return s => {
    const T = Array.from({ length: 5 }, (_, i) => { const x = 130 + i * 235; return paintable(Art.frog(s.art, x, 285, 1.6), { x: x - 105, y: 190, w: 210, h: 180 }, 40); });
    const pens = [{ color: ca, x: 270, y: 85 }, { color: cb, x: 790, y: 85 }];
    pens.forEach((p, i) => { el('rect', { x: p.x - 130, y: 16, width: 350, height: 134, rx: 22, fill: '#f6f9fb' }, s.art); numberPaths(i ? b : a, p.x - 70, 38, .95).forEach(d => stroke(d, s.art, C.line, 11)); });
    const G = [{ key: 'a', color: ca, things: T, n: a }, { key: 'b', color: cb, things: T, n: b }];
    painter(s, pens, G, { show: async (d, q) => { const p = pens[q.key === 'a' ? 0 : 1]; d.spot({ x: p.x - 134, y: 12, w: 358, h: 142 }, { x: 10, y: 180, w: 1180, h: 200 }); await d.go({ x: p.x - 50, y: 120 }); await d.press(); await d.wait(300); } });
    const count = i => async d => { const l = i === 2 ? T : G[i].mine(); await d.count(l.length ? l : T.slice(i ? a : 0, i ? 5 : a), 1, 30); };
    equation(s, [{ n: a, key: 'n', mode, demo: count(0) }, '+', { n: b, key: 'm', mode, demo: count(1) }, '=', { n: 5, key: 'c', mode: 'write', demo: count(2) }], { y: 480, k: 1.9 });
  };
}

/* Page 95: how many pennies are in each frame? Then a line to "less" or "more". first: dotted numbers, the lines are there. */
function lessMore(a, b, first) {
  return s => {
    const c = 80, X = [24, 624], F = [a, b].map((n, i) => {
      const box = { x: X[i], y: 50, w: 5 * c, h: 2 * c }, dots = Art.tenFrame(s.art, box.x, box.y, c, n, pennyIn), z = { x: X[i] + 412, y: 40, w: 136, h: 180 };
      el('rect', { x: z.x, y: z.y, width: z.w, height: z.h, rx: 12, fill: '#fff', stroke: C.line, 'stroke-width': 4 }, s.art);
      s.number({ key: 'n' + i, n, x: z.x + z.w / 2, y: n > 9 ? 80 : 68, s: n > 9 ? .95 : 1.25, free: !first, zone: z, demo: async d => { d.spot({ x: X[i] - 14, y: 30, w: 575, h: 200 }); await d.count(dots, 1, 26); } });
      return { n, dots, box, a: { x: X[i] + 200, y: 250 } };
    });
    const W2 = ['less', 'more'].map((word, i) => {
      const m = 300 + i * 600, n = i ? Math.max(a, b) : Math.min(a, b);
      el('rect', { x: m - 170, y: 590, width: 340, height: 180, rx: 22, fill: '#f6f9fb', stroke: C.line, 'stroke-width': 3 }, s.art);
      (i ? [[-2, 0], [-1, 0], [0, 0], [1, 0], [2, 0], [-1.5, 1], [-.5, 1], [.5, 1], [1.5, 1]] : [[-.5, .5], [.5, .5]]).forEach(([x, y]) => Art.penny(s.art, m + x * 52, 624 + y * 46, 20));
      el('text', { x: m, y: 752, 'text-anchor': 'middle', 'font-size': 36, 'font-family': '"Avenir Next", "Segoe UI", sans-serif', fill: C.line }, s.art).textContent = word;
      return { n, dots: [], box: { x: m - 170, y: 590, w: 340, h: 180 }, a: { x: m, y: 566 } };
    });
    if (first) for (const f of F) { const w = W2.find(q => q.n === f.n); stroke(`M${f.a.x} ${f.a.y} L${w.a.x} ${w.a.y}`, s.art, C.line, 7); }
    else s.match(F, W2, { across: false });
  };
}
/* Page 97: pennies in the upper and the lower row. */
function centSum(a, b) {
  return s => {
    const c = 136, dots = Art.tenFrame(s.art, 600 - 2.5 * c, 40, c, [a, b], pennyIn);
    equation(s, [{ n: a, mode: 'print' }, '¢', '+', { n: b, mode: 'print' }, '¢', '=', { n: a + b, key: 'c', mode: 'write', demo: async d => { await d.count(dots, 1, 34); } }, '¢'], { y: 460, k: 1.85 });
  };
}
/* Page 98: a nickel is five, then count on with the pennies. */
function nickelAnd(n) {
  return s => {
    const five = { x: 260, y: 210 }, P = Array.from({ length: n }, (_, i) => ({ x: 520 + i * 160, y: i % 2 ? 260 : 170 }));
    Art.nickel(s.art, five.x, five.y, 92); P.forEach(p => Art.penny(s.art, p.x, p.y, 62));
    equation(s, [{ n: 5, mode: 'print' }, '+', { n, mode: 'print' }, '=', { n: 5 + n, key: 'c', mode: 'write', demo: async d => { await d.go({ x: five.x + 20, y: five.y + 40 }); await d.press(); d.bubble(five, 5, 60); Sound.count(5); await d.wait(700); await d.count(P, 6, 34); } }, '¢'], { y: 450, k: 1.95 });
  };
}

const SETS = [['rectangle', 1], ['square', 2], ['circle', 3], ['star', 4], ['triangle', 5]];
const PAGES = [
  { id: '1', text: ['Count the butterflies in the frame. Trace the number.'],
    steps: [0, 1, 2, 3, 4].map(n => countAndTrace('Y', n, 3)) },
  { id: '2', text: ['Count the dots on the domino. Trace the number.'],
    steps: [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [1, 4]].map(z => countAndTrace(z, z[0] + z[1], 4)) },
  { id: '3', text: ['Draw a line from each frame to the domino with the same number of dots.', 'Count the dots on each domino. Trace the numbers.'],
    steps: [matchFrames([1, 2, 3, 4, 5], [4, 3, 2, 1, 5], 1), traceUnderDominoes([4, 3, 2, 1, 5])] },
  { id: '4', text: ['Count the bugs in each box. Draw a line to the domino with the same number, then trace the numbers.'],
    steps: [bugBoxes([['G', 2], ['', 0], ['B', 1]], [0, 1, 2], 2), bugBoxes([['L', 5], ['B', 3], ['F', 4]], [3, 4, 5])] },
  { id: '5', text: ['Count the shapes in each row. Draw a line to the number that tells how many.', 'Count the shapes. Trace the number three times.', 'Trace the numbers.'],
    steps: [matchSets(SETS, [3, 1, 4, 2, 5], 1), traceSets([SETS[2], SETS[0], SETS[3], SETS[1], SETS[4]]), traceRow([0, 1, 2, 3, 4, 5], [0, 1, 2, 3, 4, 5].map(n => [0, n]))] },
  { id: '6', text: ['Take the crayon of the same color and color the cubes: yellow, blue, orange, red, green.', 'Count the cubes. Draw a line to the domino with the same number.', 'Trace the numbers.'],
    steps: [colorTrains([['yellow', 3], ['blue', 5], ['orange', 2], ['red', 1], ['green', 4]]),
      matchTrains([['yellow', 3], ['blue', 5], ['orange', 2], ['', 0], ['red', 1], ['green', 4]], [0, 1, 2, 3, 4, 5], 3), traceOnDominoes([0, 1, 2, 3, 4, 5])] },
  { id: '7', text: ['Color 5 squares.', 'Color 4 rectangles.', 'Color 2 triangles.', 'Color 3 circles.', 'Trace the numbers.'],
    steps: [colorSome('square', 5, [0, 0, 0, 0, 0, 0, 0]), colorSome('rectangle', 4, [0, 0, 0, 0, 0]), colorSome('triangle', 2, [90, 0, 180, -75]), colorSome('circle', 3, [0, 0, 0, 0, 0]),
      ...[1, 2, 3].map(() => traceRow([0, 1, 2, 3, 4, 5]))] },
  { id: '11', text: ['Look at how the pattern repeats. Drag the bugs into the empty boxes to continue it.'],
    steps: [pattern('LS'), pattern('LLSS'), pattern('LLS'), pattern('LSS')] },
  { id: '15', text: ['Trace the numbers. Start at the green dot.'],
    steps: [[1, 2, 3], [4, 5, 6], [7, 8, 9], [10]].map(writingLines) },
  { id: '21', text: ['Bingo: count the bugs on the card. Touch the same number on the board. Three in a row wins.'],
    steps: [bingo([6, 10, 7, 4, 9, 8, 2, 3, 5], [3, 7, 4, 10, 2, 5]), bingo([3, 7, 9, 10, 2, 5, 8, 6, 4], [8, 5, 7, 3, 6, 2])] },
  { id: '29', text: ['Count the butterflies on both cards. Which has more, which has less? Drag the cards to their boxes.'],
    steps: [[[2, 3], [5, 1]], [[4, 4], [3, 0]], [[4, 0], [5, 4]], [[5, 2], [3, 4]], [[5, 5], [3, 3]], [[5, 3], [4, 5]], [[2, 2], [5, 0]]].map(([a, b]) => moreLess(a, b)) },
  { id: '31', text: ['Count the ladybugs in the frame. Trace the number.'],
    steps: [5, 6, 7, 8, 9].map(n => countAndTrace('L', n, 4, false)) },
  { id: '32', text: ['Draw a line from each frame to the domino with the same number of dots.', 'Count the dots. Trace the numbers.'],
    steps: [matchFrames2([[3, 2], [3, 3], [4, 3], [4, 4], [5, 4]], [[4, 3], [3, 3], [3, 2], [5, 4], [4, 4]], 5), traceRow([7, 6, 5, 9, 8], [[4, 3], [3, 3], [3, 2], [5, 4], [4, 4]])] },
  { id: '33', text: ['Count the dots on the domino. Trace the number.'],
    steps: [[4, 1], [3, 3], [4, 3], [4, 4], [5, 4], [5, 5]].map(z => countAndTrace(z, z[0] + z[1], 4)) },
  { id: '34', text: ['Count the bugs in each box. Draw a line to the domino with the same number, then trace the numbers.'],
    steps: [bugBoxes([['L', 5], ['B', 3], ['F', 4]], [[4, 0], [4, 1], [3, 0]], 5), bugBoxes([['G', 6], ['Y', 7], ['B', 8]], [[4, 3], [3, 3], [4, 4]])] },
  { id: '37', text: ['Read the number. Drag as many toothpicks to the card. The fifth one goes across, like a gate.'],
    steps: [4, 5, 6, 7, 8, 9].map(toothpicks) },
  { id: '40', text: ['Touch the wheel to spin it. Draw an X in the next empty box, from the bottom up, above the bug it stops on. Which bug fills its column first?'],
    steps: ['SSLLLL', 'SSLLLL', 'SSSLLL', 'SSSLLL'].map(w => bugRace([...w])) },
  { id: '41', text: ['Trace the numbers.', 'Draw 3 bugs, one in each box.', 'Draw 4 dots, one in each box.', 'Draw 5 lines, one in each box.', 'Draw 6 eggs, one in each box.', 'Draw 7 hearts, one in each box.'],
    steps: [traceRow([3, 4, 5, 6, 7, 8], [[3, 0], [4, 0], [5, 0], [3, 3], [4, 3], [4, 4]]), drawSome('bug', 3), drawSome('dot', 4), drawSome('line', 5), drawSome('egg', 6), drawSome('heart', 7)] },
  { id: '42', text: ['Trace the numbers.', 'Draw a line from each number to the domino with as many dots.', 'Connect the dots in order from 1 to 9 to make a picture.'],
    steps: [traceRow([1, 2, 3, 4, 5, 6, 7, 8, 9]), matchNumbers([1, 2, 3, 4, 5, 6, 7, 8, 9], [[4, 0], [3, 0], [1, 0], [2, 0], [4, 3], [4, 4], [5, 0], [5, 4], [3, 3]], 1), dotToDot] },
  { id: '44', text: ['Fill the butterfly: drag each block to a place with the same shape.', 'Count each kind of block in the butterfly and write the number. Then trace how many there are in all.'],
    steps: [fillButterfly(0, true), countBlocks(0)] },
  { id: '45', text: ['Fill the butterfly in another way: drag each block to a place with the same shape.', 'Count each kind of block in the butterfly and write the number. Then trace how many there are in all.'],
    steps: [fillButterfly(1, false), countBlocks(1)] },
  { id: '49', text: ['Drag each number to the card with as many sticks.', 'Find the pairs: turn over one number and one card with sticks. If they do not match, they turn back.'],
    steps: [cardPairs([3, 7, 4, 5, 9, 2, 1, 6, 8], [6, 3, 9, 5, 4, 7, 2, 8, 1]), memory([3, 1, 5], [5, 3, 1]), memory([4, 6, 2, 7], [2, 7, 4, 6]), memory([5, 8, 3, 9], [9, 5, 8, 3])] },
  { id: '53', text: ['Count the sticks. Write the number. The row above helps.'],
    steps: [3, 4, 6, 2, 7, 5].map((n, i) => countSticks(n, i > 0)) },
  { id: '54', text: ['Draw a line from each frame to the sticks with the same number.'],
    steps: [matchSticks([9, 7, 10, 8, 6], [7, 9, 8, 10, 6])] },
  { id: '55', text: ['These things come in pairs. Draw a line between the two that belong together. Then look for pairs at home.'],
    steps: [pairs([1, 2, 3, 4], [3, 1, 4, 2])] },
  { id: '56', text: ['How many bikes? How many wheels? Write the numbers.', 'How many bikes? How many wheels? Write the numbers.', 'How many bikes? How many wheels? Write the numbers.', 'How many bikes? How many wheels? Write the numbers.', 'How many bikes? How many wheels? Write the numbers.', 'Count the wheels by twos. Write the missing numbers.'],
    steps: [...[1, 2, 3, 4, 5].map(bikesAndWheels), numberStrip(2, [2, 4, 10, 16], true)] },
  { id: '59', text: ['Touch a butterfly, it flies away. How many are left? Touch that number.'],
    steps: [countdown(10, 5), countdown(5, 0)] },
  { id: '61', text: ['Count the cubes and add one. Write the answer on the line.'],
    steps: [3, 2, 4, 1, 7, 5, 8].map(addCube) },
  { id: '62', text: ['One butterfly is crossed out. Count the ones that are left. Write the answer on the line.'],
    steps: [[10, 5], [8, 4], [4, 0], [6, 4], [7, 3], [2, 0]].map(([n, out]) => butterfliesMinus(n, out)) },
  { id: '63', text: ['Count the shapes and add one circle. Trace the numbers and the answer.', 'Count the shapes and add one circle. Trace the numbers and the answer.', 'Count the shapes and add one circle. Trace the numbers and the answer.', 'Count the shapes and add one circle. Trace the numbers, then write the answer on the line.'],
    steps: [addCircle('square', [2]), addCircle('square', [2, 2]), addCircle('star', [3, 3]), addCircle('triangle', [3], true), addCircle('square', [2, 3], true)] },
  { id: '64', text: ['One spider is crossed out. How many are left? Trace the numbers.', 'One spider is crossed out. How many are left? Trace the numbers.', 'One spider is crossed out. How many are left? Trace the numbers, then write the answer on the line.'],
    steps: [spidersMinus([2]), spidersMinus([3]), spidersMinus([2, 2], true), spidersMinus([2, 3], true), spidersMinus([3, 3], true)] },
  { id: '65', text: ['Draw a line from each number to the frame with as many dots.'],
    steps: [numbersToFrames([10, 4, 6, 2, 8], [4, 2, 8, 6, 10], 10)] },
  { id: '66', text: ['How many wheels are there? Draw a circle around the frame with as many dots.', 'How many wheels does each bike have? Write the numbers, then write how many there are in all.', 'How many wheels does each trike have? Write the numbers, then write how many there are in all.', 'Put a dot in the frame for each wheel. Write how many wheels there are.'],
    steps: [circleFrame(2, [[1, 1], [2, 2], [4, 4]]), wheelSum('bike', 3), wheelSum('trike', 2), wheelsInFrame(['bike', 'bike', 'trike'])] },
  { id: '67', text: ['Put an X on the domino with more dots. Trace both numbers.'],
    steps: [moreDots([3, 0], [4, 1]), moreDots([4, 0], [2, 0]), moreDots([3, 3], [1, 0]), moreDots([0, 0], [2, 0]),
    moreDots([4, 3], [4, 1]), moreDots([4, 0], [3, 3]), moreDots([3, 3], [4, 4]), moreDots([5, 5], [5, 4])] },
  { id: '68', text: ['Trace the numbers.', 'Count the cubes. Write how many. Draw an X on the longer train.'],
    steps: [traceRow([3, 4, 5, 6, 7, 8, 9], [[3, 0], [4, 0], [5, 0], [3, 3], [4, 3], [4, 4], [5, 4]]), longerTrain([[4, 0], [5, 2]], true), longerTrain([[5, 4], [5, 1]]), longerTrain([[3, 0], [5, 0]])] },
  { id: '71', text: ['Bingo: count the dots on the card. Touch the same number on the board. Three in a row wins.'],
    steps: [bingo([2, 9, 5, 7, 10, 4, 3, 6, 8], [9, 4, 3, 8, 10, 7], null), bingo([4, 3, 6, 9, 8, 2, 5, 7, 10], [5, 4, 2, 7, 6, 8], null)] },
  { id: '75', text: ['Look at how the pattern repeats. Drag the shapes into the empty boxes to continue it.', 'Look at how the pattern repeats. Drag the shapes into the empty boxes to continue it.', 'Look at how the pattern repeats. Drag the shapes into the empty boxes to continue it.', 'Look at how the pattern repeats. Drag the cubes into the empty places to continue it.', 'Write the missing numbers.'],
    steps: [shapePattern('SC', 6, 2), shapePattern('SSC', 6, 3), shapePattern('TS', 6, 2), shapePattern('WG', 6, 4), numberStrip(1, [1, 3, 4, 5, 7, 8, 10])] },
  { id: '76', text: ['Trace the numbers. Below, they stand in order.', 'Trace the numbers. Then write them in order, from the least to the most.'],
    steps: [inOrder([5, 6, 4], true), ...[[8, 6, 7], [4, 2, 3], [3, 1, 2], [10, 8, 9], [7, 9, 8]].map(z => inOrder(z))] },
  { id: '79', text: ['Spin the wheel. Double the number, the domino helps. Touch the double on the next bike wheel, and the bike rides there.', 'Now the bike rides back. Spin the wheel, double the number, touch the double on the next bike wheel.'],
    steps: [doubleRide(false), doubleRide(true)] },
  { id: '80', text: ['Count the wheels in both rows. Trace the answer.', 'Count the wheels in both rows. Write the answer under the line.'],
    steps: [columnSum(1, 1, wheelIn, 'trace'), ...[3, 4, 2, 4, 5].map(n => columnSum(n, n, wheelIn))] },
  { id: '81', text: ['Trace each number. Then write it again in the box below.', 'Trace each number. Then write it again in the box below.', 'Write the missing numbers on the number line.'],
    steps: [traceAndWrite([0, 1, 2, 3, 4, 5]), traceAndWrite([6, 7, 8, 9, 10]), missing([0, 1, 2, 3, 4, 5, 6], [0, 1, 2, 4, 6], { trace: [3] }), missing([4, 5, 6, 7, 8, 9, 10], [4, 6, 7, 9, 10]), missing([15, 16, 17, 18, 19, 20, 21], [16, 19]), missing([0, 2, 4, 6, 8, 10, 12], [0, 2, 4, 8, 12])] },
  { id: '82', text: ['Write the missing numbers on the cards.', 'Circle the numbers that are greater than 7.', 'Circle the numbers that are less than 4.', 'Circle the number between 6 and 8.', 'Circle the number that is 1 more than 5.', 'Write the missing numbers on the cards.'],
    steps: [missing([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10], [0, 2, 6, 9], { cards: true }), circleOnLine({ more: 7 }), circleOnLine({ less: 4 }), circleOnLine({ between: [6, 8] }), circleOnLine({ next: 5 }),
      missing([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10], [0, 3, 5, 8], { cards: true }), missing([11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21], [11, 13, 16, 17, 20], { cards: true })] },
  { id: '83', text: [...Array(4).fill('Take a crayon and color the cubes to match the number sentence: first the red ones, then the blue ones.'), ...Array(3).fill('Count what is in each hand. Trace the numbers, then write how many there are in all.'), 'Count what is in each hand. Write the numbers and trace how many there are in all.'],
    steps: [colorSum(1, 3), colorSum(2, 2), colorSum(4, 0), colorSum(3, 1), ...[[3, 1], [2, 2], [0, 4]].map(([a, b]) => handsSum(a, b, undefined, Art.counter)), handsSum(1, 3, ['write', 'write', 'trace'], Art.counter)] },
  { id: '84', text: [...Array(4).fill('Take a crayon and color the cubes to match the number sentence: first the red ones, then the blue ones.'), ...Array(3).fill('Count what is in each hand. Trace the numbers, then write how many there are in all.'), 'Count what is in each hand. Write the numbers and trace how many there are in all.'],
    steps: [colorSum(1, 4), colorSum(5, 0), colorSum(2, 3), colorSum(4, 1), ...[[3, 2], [4, 1], [0, 5]].map(([a, b]) => handsSum(a, b, undefined, Art.counter)), handsSum(2, 3, ['write', 'write', 'trace'], Art.counter)] },
  { id: '86', text: [...Array(3).fill('How many nuts does the squirrel get in all? Write the number in the box.'), 'Some nuts are crossed out. How many are left for the squirrel? Write the number in the box.'],
    steps: [nuts(3, 2), nuts(4, 1), nuts(1, 2), nuts(6, 0, 2), nuts(4, 0, 1), nuts(6, 0, 1)] },
  { id: '87', text: ['Spin the wheel. Plus: touch empty nuts, and squirrels hop on. Minus: touch squirrels, and they hop away. Get ten squirrels.'],
    steps: [forest] },
  { id: '91', text: ['Draw an X on the longer pencil. Color the shorter pencil green.', 'Draw a circle around the shorter car. Color the longer one yellow.', 'Color the longest ribbon blue and the shortest ribbon red.'],
    steps: [pencils, cars, ribbons([.6, 1, .36], 'blue', 'red')] },
  { id: '92', text: ['Count the pennies in each hand. Trace the numbers. The hand with fewer pennies has an X.', ...Array(3).fill('Count the pennies in each hand. Write the numbers. Then draw an X on the hand with fewer pennies.'), 'Color the longest ribbon green and the shortest ribbon brown.'],
    steps: [twoHands(4, 2, true), twoHands(3, 5), twoHands(0, 3), twoHands(2, 1), ribbons([1, .49, .67], 'green', 'brown')] },
  { id: '93', text: ['How far did the frog jump? Color as many boxes as the number says.', 'Which jump was the longest? Draw a circle around its number.', 'Which jump was the shortest? Draw a circle around its number.'],
    steps: [jumps, whichJump(true), whichJump(false)] },
  { id: '94', text: ['Color 2 frogs green and 3 frogs brown. Trace the numbers and write how many there are in all.', 'Color 4 frogs red and 1 frog blue. Write the number sentence.', 'Color 3 frogs yellow and 2 frogs black. Write the number sentence.', 'Add. Write the answer under the line.'],
    steps: [frogs(2, 'green', 3, 'brown', 'trace'), frogs(4, 'red', 1, 'blue', 'write'), frogs(3, 'yellow', 2, 'black', 'write'), ...[[1, 2], [3, 1], [4, 1], [2, 2], [3, 2], [4, 2]].map(([a, b]) => columnSum(a, b))] },
  { id: '95', text: ['Count the pennies in each frame. Trace the numbers. The lines show which has less and which has more.', 'Count the pennies in each frame and write the numbers. Then draw a line from each frame to "less" or "more".'],
    steps: [lessMore(8, 7, true), lessMore(6, 9), lessMore(10, 5)] },
  { id: '96', text: ['Trace how many pennies are in each hand. Write how many there are in all. Then draw an X on the hand with fewer pennies.', 'Trace how many pennies are in each hand. Write how many there are in all. Then draw an X on the hand with fewer pennies.', 'Trace how many pennies are in each hand. Write how many there are in all. Then draw an X on the hand with fewer pennies.', 'Trace how many pennies are in each hand. Write how many there are in all. Then draw an X on the hand with fewer pennies.', 'Trace how many pennies are in each hand. Write how many there are in all. Both hands have the same.', 'Trace how many pennies are in each hand. Write how many there are in all. Then draw an X on the hand with fewer pennies.'],
    steps: [[1, 2], [3, 1], [0, 4], [4, 1], [2, 2], [3, 2]].map(([a, b]) => handsSum(a, b, undefined, Art.penny, true)) },
  { id: '97', text: ['Count the pennies in both rows. Write how many cents there are.'],
    steps: [[2, 3], [3, 2], [5, 0], [4, 1], [1, 4], [0, 5]].map(([a, b]) => centSum(a, b)) },
  { id: '98', text: [...Array(6).fill('Count the pennies in both rows. Write the answer under the line.'), 'The big coin is 5 cents. Count on with the pennies. Write how many cents there are.'],
    steps: [...[1, 2, 3, 4, 4, 5].map(n => columnSum(n, n, pennyIn)), nickelAnd(4), nickelAnd(3)] },
];
