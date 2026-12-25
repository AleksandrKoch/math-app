'use strict';
/* app.js: the contents, the worksheet screen and the router: #/ and #/<page>/<step>. */
const $ = id => document.getElementById(id);
const icon = d => `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ICON = {
  home: icon('<path d="M7 23 L24 8 L41 23 M12 20 V40 H36 V20"/>'),
  reset: icon('<path d="M11 15 A17 17 0 1 1 7 27 M10 5 V16 H21"/>'),
  prev: icon('<path d="M30 9 L15 24 L30 39"/>'), next: icon('<path d="M18 9 L33 24 L18 39"/>'),
  /* The sign "help" of American Sign Language, drawn by us: a fist with the thumb up on an open palm, both go up. */
  hint: `<svg viewBox="0 0 274 400" fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round" stroke-linejoin="round">
    <text x="137" y="74" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="98" fill="currentColor" stroke="none">help</text>
    <path fill="#fff" d="M270 235 H196 L150 262 L60 281 C46 279 42 287 52 292 C90 306 140 312 196 309 C222 304 232 284 264 280"/>
    <path fill="#fff" d="M4 225 C44 227 62 212 78 196 C90 184 100 176 108 170 C119 154 122 140 121 124 C122 111 136 111 139 124 C143 140 142 154 139 167 H178 C191 170 191 187 182 191 C199 193 201 211 189 216 C200 221 198 237 187 241 C196 248 190 262 176 264 C166 272 150 270 138 270 C96 270 54 272 10 285"/>
    <path d="M182 191 C168 191 154 196 143 203 M189 216 C172 216 156 222 143 231 M187 241 C172 243 158 246 146 252"/>
    <path stroke-dasharray="13 14" stroke-width="6" d="M137 180 V238 L148 264"/>
    <path fill="#fff" d="M208 254 C190 256 182 270 164 273 C142 275 122 280 119 290 C119 299 132 299 144 296 C164 292 184 292 206 289"/>
    <path fill="currentColor" stroke-width="5" d="M143 396 L145 345 L136 347 L149 323 L161 347 L152 345 L149 396 Z"/></svg>`,
  task: icon('<path d="M9 13 H39 M9 24 H39 M9 35 H27"/>'),
  on: icon('<path d="M6 19 V29 H13 L23 38 V10 L13 19 Z M31 18 Q35 24 31 30 M37 12 Q45 24 37 36"/>'),
  off: icon('<path d="M6 19 V29 H13 L23 38 V10 L13 19 Z M32 19 L42 29 M42 19 L32 29"/>'),
  star: '<svg class="star" viewBox="0 0 48 48"><path d="M24 4 L30 18 L45 19 L33 29 L37 44 L24 36 L11 44 L15 29 L3 19 L18 18 Z" fill="#ffc94d" stroke="#d79a1c" stroke-width="2.5" stroke-linejoin="round"/></svg>',
};
let scene = null;
/* The finished steps are kept as a list, so the contents need not build every step. */
const Done = {
  all() { try { return JSON.parse(localStorage.getItem('math.done')) || {}; } catch (e) { return {}; } },
  set(id, step, v) { const a = this.all(); (a[id] = a[id] || {})[step] = v; try { localStorage.setItem('math.done', JSON.stringify(a)); } catch (e) { /* not kept */ } },
  has(id, step) { return !!(this.all()[id] || {})[step]; },
};

function showHome() {
  $('home').replaceChildren(...PAGES.map(p => {
    const b = document.createElement('button');
    b.className = 'card'; b.setAttribute('aria-label', 'Page ' + p.id);
    const pic = new Scene(p.steps[0]).svg; pic.style.pointerEvents = 'none';
    b.append(pic);
    b.insertAdjacentHTML('beforeend', `<b>${p.id}</b>` + (p.steps.every((_, i) => Done.has(p.id, i)) ? ICON.star : ''));
    const first = p.steps.findIndex((_, i) => !Done.has(p.id, i));
    b.onclick = () => { location.hash = `#/${p.id}/${Math.max(0, first)}`; };
    return b;
  }));
}
function refresh(page, step) {
  $('dots').replaceChildren(...page.steps.map((_, i) => { const d = document.createElement('i'); if (Done.has(page.id, i)) d.classList.add('done'); if (i === step) d.classList.add('cur'); return d; }));
  $('bNext').classList.toggle('ready', scene.done);
}
function showPage(page, step) {
  scene = new Scene(page.steps[step], Work.load(page.id, step), s => {
    Work.save(page.id, step, s.saved);
    if (s.done) Done.set(page.id, step, 1);
    refresh(page, step);
  });
  $('stage').replaceChildren(scene.svg);
  scene.startLights();
  $('task').textContent = page.text[Math.min(step, page.text.length - 1)];
  refresh(page, step);
  const i = PAGES.indexOf(page), to = (p, n) => { location.hash = p ? `#/${p.id}/${n}` : '#/'; };
  $('bNext').onclick = () => (step + 1 < page.steps.length ? to(page, step + 1) : to(PAGES[i + 1], 0));
  $('bPrev').onclick = () => (step ? to(page, step - 1) : to(PAGES[i - 1], i ? PAGES[i - 1].steps.length - 1 : 0));
  $('bReset').onclick = () => { scene.stopHint(); Work.clear(page.id, step); Done.set(page.id, step, 0); showPage(page, step); };
  $('bHint').onclick = () => {
    if (scene.demo) { scene.stopHint(); scene.helped = null; return; }
    if (scene.hint(() => $('bHint').classList.remove('on'))) $('bHint').classList.add('on');
  };
}
function route() {
  if (scene) { scene.stopHint(); scene = null; }
  const [, id, n] = location.hash.split('/'), page = PAGES.find(p => p.id === id);
  $('home').hidden = !!page; $('page').hidden = !page;
  if (page) showPage(page, Math.min(page.steps.length - 1, Math.max(0, parseInt(n, 10) || 0))); else showHome();
}
$('bHome').innerHTML = ICON.home; $('bReset').innerHTML = ICON.reset; $('bPrev').innerHTML = ICON.prev; $('bNext').innerHTML = ICON.next;
$('bHint').innerHTML = ICON.hint; $('bTask').innerHTML = ICON.task;
$('bTask').onclick = () => { $('bTask').classList.toggle('on', $('task').classList.toggle('show')); };
const soundIcon = () => { $('bSound').innerHTML = Sound.on ? ICON.on : ICON.off; };
$('bSound').onclick = () => { Sound.toggle(); soundIcon(); };
$('bHome').onclick = () => { location.hash = '#/'; };
soundIcon();
window.addEventListener('hashchange', route);
document.addEventListener('gesturestart', e => e.preventDefault());
route();
