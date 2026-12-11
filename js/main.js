import { DIVISIONS, PRODUCTS, AWARDS, DOCS, CONTACT } from './data.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const div = Object.fromEntries(DIVISIONS.map((d, i) => [d.id, { ...d, i }]));
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const range = (x, a, b) => clamp((x - a) / (b - a));
const smooth = (t) => t * t * (3 - 2 * t);
const lerp = (a, b, t) => a + (b - a) * t;
const keys = (pts, x) => {   // piecewise-linear keyframes [[x, y], ...]
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; return lerp(y0, y1, smooth((x - x0) / (x1 - x0))); }
  return pts[pts.length - 1][1];
};
$('#yr').textContent = new Date().getFullYear();
$$('[data-count]').forEach(el => { el.textContent = PRODUCTS.length; });

/* ───────── The four kingdoms: every product belongs to exactly one ───────── */
const KINGDOMS = [
  { id: 'people', name: 'People', divs: ['nutra', 'seasoning', 'pharma'],
    line: 'Ingredients for the companies that make supplements, tonics, tablets, capsules, fortified foods and savoury flavours.',
    cap: 'Rendered illustration of red blood cells, not microscopy. Our oral-grade iron complexes go into formulations for iron deficiency.',
    field: { s: 2.9, mix: [0, 0, 1], pan: [.3, .1] } },
  { id: 'animals', name: 'Animals', divs: ['feed'],
    line: 'Protein Digest, chelated minerals, ready multi-mineral premixes and yeast products for cattle and poultry feed.',
    cap: 'Rendered illustration of yeast cells, not microscopy. Mineral-enriched and inactive yeasts are part of our feed range.',
    field: { s: 2.9, mix: [1, 0, 0], pan: [.1, .4] } },
  { id: 'plants', name: 'Plants', divs: ['agri'],
    line: 'ECOCERT-approved amino acid fertilisers, micronutrient chelates, bio-stimulant foliar sprays and root-zone oxygen for crops.',
    cap: 'Rendered illustration of leaf venation. Our foliar sprays are applied to the leaf; our fertilisers to the soil.',
    field: { s: .3, mix: [.55, .35, 0], pan: [.42, .18] } },
  { id: 'microbes', name: 'Microbes', divs: ['media'],
    line: 'Peptones, tryptone, pancreatic digests and extracts — the organic nitrogen in the culture media microorganisms are grown on.',
    cap: 'Rendered illustration of rod-shaped bacteria, not microscopy. Laboratories grow them on media made with peptones like ours.',
    field: { s: 2.9, mix: [.08, .92, 0], pan: [.6, .2] } },
];
const kingdomOf = (divId) => KINGDOMS.find(k => k.divs.includes(divId));

/* ───────── Specimen dish: the client's own photo, cropped to the real powder ───────── */
function dish(p) {
  const d = div[p.div];
  const vars = `--p1:${d.powder[0]};--p2:${d.powder[1]}`;
  if (!p.img) return `<span class="dish" style="${vars}" aria-hidden="true"></span>`;
  const at = p.at ? ` style="left:${p.at[0]}%;top:${p.at[1]}%"` : '';
  return `<span class="dish"${p.crop ? ` data-crop="${p.crop}"` : ''} style="${vars}"><img src="${p.img}"${at} alt="" loading="lazy" decoding="async" onerror="this.remove()"></span>`;
}

/* ───────── Bar, menu ───────── */
const bar = $('.bar'), menu = $('#menu'), menuBtn = $('.bar-menu');
function setMenu(open) {
  menuBtn.setAttribute('aria-expanded', String(open));
  $('.bar-menu-label').textContent = open ? 'Close' : 'Menu';
  root.classList.toggle('menu-open', open);
  $('#main').inert = open; $('.foot').inert = open;
  document.body.style.overflow = open ? 'hidden' : '';
  if (open) { menu.hidden = false; requestAnimationFrame(() => menu.classList.add('is-open')); setTimeout(() => $('#menu a').focus(), reduced ? 0 : 350); }
  else { menu.classList.remove('is-open'); setTimeout(() => { if (!menu.classList.contains('is-open')) menu.hidden = true; }, reduced ? 0 : 800); }
}
menuBtn.addEventListener('click', () => setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'));
menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.classList.contains('is-open')) { setMenu(false); menuBtn.focus(); } });

const DAY = new Set(['making', 'company', 'contact']);
function updateBar() {
  const probe = bar.offsetHeight / 2, navY = bar.offsetHeight + 12;
  let under = null, cur = null;
  for (const el of $$('main > section, .foot')) {
    const r = el.getBoundingClientRect();
    if (r.top <= probe && r.bottom > probe) under = el;
    if (r.top <= navY && r.bottom > navY) cur = el.id;
  }
  const inJourney = under && under.id === 'journey';
  bar.classList.toggle('is-day', !!under && DAY.has(under.id));
  bar.classList.toggle('is-solid', !inJourney && !(under && DAY.has(under.id)));
  $$('.bar-nav a').forEach(a => a.toggleAttribute('aria-current', a.getAttribute('href') === '#' + cur));
}
addEventListener('scroll', updateBar, { passive: true }); addEventListener('resize', updateBar);

/* ───────── Product sheet ───────── */
const sheet = $('#sheet');
let sheetList = PRODUCTS, sheetIdx = 0, opener = null;
function fillSheet(p) {
  const d = div[p.div];
  sheet.style.setProperty('--p1', d.powder[0]);
  $('#shVisual').innerHTML = dish(p) + (p.img ? '' : '<p class="sh-ph">No product photograph published yet. The colour is the division’s typical powder.</p>');
  $('#shDiv').textContent = `${kingdomOf(p.div).name} · ${d.name}`;
  $('#sh-name').textContent = p.name;
  $('#shSum').textContent = p.summary;
  $('#shSpecs').innerHTML = p.specs.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('');
  $('#shUses').innerHTML = p.uses.map(u => `<li>${esc(u)}</li>`).join('');
  $('#shPrev').hidden = $('#shNext').hidden = sheetList.length < 2;
  $('.sh-body').scrollTop = 0;
}
function openSheet(id, from, list) {
  sheetList = list && list.length ? list : PRODUCTS;
  sheetIdx = Math.max(0, sheetList.findIndex(p => p.id === id));
  opener = from;
  if (from) { const r = from.getBoundingClientRect(); sheet.style.setProperty('--ox', `${r.left + 26}px`); sheet.style.setProperty('--oy', `${r.top + r.height / 2}px`); }
  fillSheet(sheetList[sheetIdx]);
  sheet.showModal(); document.body.style.overflow = 'hidden';
  $('#shClose').focus();
}
const step = (n) => { sheetIdx = (sheetIdx + n + sheetList.length) % sheetList.length; fillSheet(sheetList[sheetIdx]); };
$('#shPrev').addEventListener('click', () => step(-1));
$('#shNext').addEventListener('click', () => step(1));
sheet.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1); });
$('#shClose').addEventListener('click', () => sheet.close());
sheet.addEventListener('close', () => { document.body.style.overflow = ''; opener && opener.isConnected && opener.focus({ preventScroll: true }); });
$('#shEnq').addEventListener('click', (e) => { e.preventDefault(); enquireAbout(sheetList[sheetIdx].id); sheet.close(); });

/* ───────── Quality docs, ledger, form ───────── */
$('#docs').innerHTML = DOCS.map(([t, s]) => `<li><b>${esc(t)}</b><span>${esc(s)}</span></li>`).join('');
$('#ledger').innerHTML = AWARDS.slice().reverse().map(a => {
  const [by, why] = a.from.split(' — ');
  return `<tr><td>${a.year}</td><td>${esc(a.name)}</td><td>${esc(by)}${why ? `. ${esc(why[0].toUpperCase() + why.slice(1))}.` : ''}</td></tr>`;
}).join('');
const pick = $('#pick');
KINGDOMS.forEach(k => k.divs.forEach(id => {
  const g = document.createElement('optgroup'); g.label = `${k.name} — ${div[id].name}`;
  PRODUCTS.filter(p => p.div === id).forEach(p => g.append(new Option(p.name, p.id))); pick.append(g);
}));
$('#docPick').innerHTML = DOCS.map(([t]) => `<label><input type="checkbox" name="docs" value="${esc(t)}">${esc(t.replace('Material Safety Data Sheet', 'MSDS').replace('Certificate of Analysis', 'CoA'))}</label>`).join('');
function goToForm() {
  $('#contact').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
  setTimeout(() => $('#form [name=name]').focus({ preventScroll: true }), reduced ? 0 : 900);
}
function enquireAbout(id) {
  pick.value = id;
  $$('#docPick input').forEach(i => { i.checked = ['Certificate of Analysis', 'Material Safety Data Sheet'].includes(i.value); });
  goToForm();
}
$('[data-all-docs]').addEventListener('click', (e) => { e.preventDefault(); $$('#docPick input').forEach(i => { i.checked = true; }); goToForm(); });
const form = $('#form'), err = $('#formErr');
const openUrl = (u) => (window.__openUrl ? window.__openUrl(u) : (location.href = u));   // single exit point (QA can observe it)
function compose() {
  const f = new FormData(form), prod = PRODUCTS.find(p => p.id === f.get('product')), docs = f.getAll('docs');
  const opt = (k, l) => (f.get(k) || '').trim() ? `${l}: ${f.get(k).trim()}` : null;
  const lines = [opt('name', 'Name'), opt('company', 'Company'), opt('email', 'Email'), opt('phone', 'Phone'), opt('country', 'Country'),
    `Ingredient: ${prod ? prod.name : 'Not decided'}`, docs.length ? `Documents requested: ${docs.join(', ')}` : null, '', (f.get('msg') || '').trim()].filter(x => x !== null);
  return { subject: `Enquiry: ${prod ? prod.name : 'Chaitanya ingredients'}${(f.get('company') || '').trim() ? ' — ' + f.get('company').trim() : ''}`, body: lines.join('\n') };
}
function validate() {
  let first = null;
  ['name', 'email', 'msg'].forEach(n => {
    const el = form.elements[n], v = el.value.trim();
    const bad = !v || (n === 'email' && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v));
    el.setAttribute('aria-invalid', String(bad)); if (bad && !first) first = el;
  });
  if (first) { err.textContent = 'Add your name, a valid email address and a few words about what you need.'; err.hidden = false; first.focus(); return false; }
  err.hidden = true; return true;
}
form.addEventListener('submit', (e) => {
  e.preventDefault(); if (!validate()) return;
  const { subject, body } = compose();
  openUrl(`mailto:${CONTACT.emailPrimary}?cc=${CONTACT.emailAlt}&subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`);
});
form.addEventListener('input', (e) => { if (e.target.getAttribute('aria-invalid') === 'true' && e.target.value.trim()) e.target.setAttribute('aria-invalid', 'false'); });
$('#wa').addEventListener('click', (e) => {
  const f = new FormData(form); if (!(f.get('msg') || '').trim() && !f.get('product')) return;
  e.preventDefault(); window.open(`https://wa.me/${CONTACT.whatsapp}?text=${encodeURIComponent(compose().body)}`, '_blank', 'noopener');
});

/* ───────── Kingdom explorer ───────── */
const tabs = $('#kgTabs'), panel = $('#kgPanel');
tabs.innerHTML = KINGDOMS.map((k, i) => {
  const n = PRODUCTS.filter(p => k.divs.includes(p.div)).length;
  return `<button class="kg-tab" role="tab" id="tab-${k.id}" aria-controls="kgPanel" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}" data-k="${k.id}">${k.name}<sup>${n}</sup></button>`;
}).join('');
let kingdom = null, field = null;
function renderKingdom(k, animate) {
  panel.setAttribute('aria-labelledby', `tab-${k.id}`);
  let n = 0;
  panel.innerHTML = `<p class="kg-line">${esc(k.line)}</p>` + k.divs.map(id => {
    const d = div[id], items = PRODUCTS.filter(p => p.div === id);
    return `<div class="kg-group" id="g-${id}" style="--p1:${d.powder[0]};--p2:${d.powder[1]}">
      <h3><i aria-hidden="true"></i>${esc(d.name)}<small>${items.length} ingredient${items.length > 1 ? 's' : ''}</small></h3>
      <ul class="kg-list">${items.map(p => `<li class="kg-item${animate ? ' is-in' : ''}" style="--i:${n++}"><button data-id="${p.id}">${dish(p)}<span><b>${esc(p.name)}</b><em>${esc(p.specs[0][0])}: ${esc(p.specs[0][1])}</em></span><span class="go" aria-hidden="true"></span></button></li>`).join('')}</ul>
    </div>`;
  }).join('');
}
function setKingdom(id, { focus = false, animate = true } = {}) {
  const k = KINGDOMS.find(x => x.id === id);
  if (kingdom === k) return;
  kingdom = k;
  $$('.kg-tab', tabs).forEach(b => { const on = b.dataset.k === id; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; if (on && focus) b.focus(); });
  renderKingdom(k, animate && !reduced);
  $('#fieldCap').textContent = k.cap;
  $('#fieldPoster').src = `img/field-${k.id}.jpg`;
  if (field) field.setMode(k.field);
}
tabs.addEventListener('click', (e) => { const b = e.target.closest('.kg-tab'); if (b) setKingdom(b.dataset.k); });
tabs.addEventListener('keydown', (e) => {
  const all = $$('.kg-tab', tabs), i = all.indexOf(document.activeElement);
  let j = null;
  if (e.key === 'ArrowRight') j = (i + 1) % all.length; if (e.key === 'ArrowLeft') j = (i - 1 + all.length) % all.length;
  if (e.key === 'Home') j = 0; if (e.key === 'End') j = all.length - 1;
  if (j !== null) { e.preventDefault(); setKingdom(all[j].dataset.k, { focus: true }); }
});
panel.addEventListener('click', (e) => {
  const b = e.target.closest('button[data-id]'); if (!b) return;
  openSheet(b.dataset.id, b, PRODUCTS.filter(p => kingdom.divs.includes(p.div)));
});
setKingdom('people', { animate: false });
function showDivision(id) {
  setKingdom(kingdomOf(id).id);
  const g = $(`#g-${id}`);
  const y = g.getBoundingClientRect().top + scrollY - bar.offsetHeight - (innerWidth <= 900 ? 20 : 60);
  const target = innerWidth <= 900 ? y : $('#kingdoms').getBoundingClientRect().top + scrollY + 2;
  scrollTo({ top: Math.max(target, 0), behavior: reduced ? 'auto' : 'smooth' });
  setTimeout(() => g.querySelector('button').focus({ preventScroll: true }), reduced ? 0 : 900);
}

/* ───────── How it's made: diagrams that do what the text says, as you scroll ───────── */
const mk = Object.fromEntries($$('.mk').map(el => [el.dataset.mk, el]));
const drops = $('.drops', mk.drying);
const DROPS = Array.from({ length: 16 }, (_, i) => ({ x: 92 + ((i * 37) % 56), ph: (i * 0.618) % 1 }));
drops.innerHTML = DROPS.map(() => '<circle r="3"/>').join('');
const arms = $$('.arm', mk.chelation);
arms.forEach(a => { const L = a.getTotalLength(); a.style.strokeDasharray = L; a.dataset.len = L; });
function progressOf(el) { const r = el.getBoundingClientRect(); return range(innerHeight * .9 - r.top, 0, innerHeight * .55); }
function updateMaking(t) {
  const qh = reduced ? 1 : progressOf(mk.hydrolysis);
  const cut = range(qh, .15, .45), apart = smooth(range(qh, .4, 1));
  mk.hydrolysis.style.setProperty('--cut', (cut * (1 - apart * .7)).toFixed(3));
  [[-16, -7, -8], [-6, 9, 6], [6, -9, -6], [16, 7, 8]].forEach(([x, y, r], i) => {
    $(`.c${i + 1}`, mk.hydrolysis).setAttribute('transform', `translate(${(x * apart).toFixed(2)} ${(y * apart).toFixed(2)}) rotate(${(r * apart).toFixed(2)} ${39 + i * 54} 78)`);
  });
  const qc = reduced ? 1 : progressOf(mk.chelation);
  arms.forEach(a => { a.style.strokeDashoffset = (a.dataset.len * (1 - smooth(range(qc, .05, .85)))).toFixed(1); });
  mk.chelation.style.setProperty('--ringo', range(qc, .8, 1).toFixed(3));
  const qd = reduced ? 1 : progressOf(mk.drying);
  mk.drying.style.setProperty('--heap', (.05 + .95 * smooth(qd)).toFixed(3));
  const live = !reduced && qd > 0 && qd < 1.01;
  [...drops.children].forEach((c, i) => {
    const d = DROPS[i];
    const f = ((live ? t * .22 : 0) + d.ph) % 1;            // 0 at the nozzle, 1 at the outlet
    const y = 18 + f * 100, spread = (d.x - 120) * Math.min(1, f * 1.8);
    c.setAttribute('cx', (120 + spread * (y < 84 ? 1 : (128 - y) / 44)).toFixed(1));
    c.setAttribute('cy', y.toFixed(1));
    c.setAttribute('r', (3.2 - f * 2.2).toFixed(2));         // water leaves the droplet as it falls
    c.style.fill = f < .55 ? '' : '#C9B98F';
    c.style.opacity = (f > .92 ? (1 - f) / .08 : 1) * (qd > 0 ? 1 : 0);
  });
}

/* ───────── THE LIVING WORLD ───────── */
const journey = $('#journey'), stage = $('.stage', journey);
const panels = $('.panels', journey);
stage.append(panels);   // the text panels ride on the sticky stage
const panelEls = $$('.panel', panels).map(el => ({ el, a: +el.dataset.in, b: +el.dataset.out, side: el.dataset.side || 'hero' }));
const worldLinks = $$('.worlds a'), rail = $('.worlds');
const caption = $('#caption'), cue = $('#cue'), shade = $('.shade');
const posters = $$('.posters img');
const vialBox = $('#vialLabels');
vialBox.innerHTML = DIVISIONS.map(d => `<button class="vial" data-div="${d.id}" tabindex="-1"><b>${esc(d.short)}</b><small>${PRODUCTS.filter(p => p.div === d.id).length} ingredients</small></button>`).join('');
const vialEls = $$('.vial', vialBox);
vialBox.addEventListener('click', (e) => { const b = e.target.closest('.vial'); if (b) showDivision(b.dataset.div); });

const CAPTIONS = [
  [1.2, 'Rendered illustration of leaf venation, backlit — not a photograph.'],
  [1.76, 'Rendered illustration of plant cells with chloroplasts — not microscopy.'],
  [2.25, 'Rendered illustration of yeast cells and rod-shaped bacteria — not microscopy.'],
  [3.22, 'Rendered 3D scene: a culture in an Erlenmeyer flask. Illustrative.'],
  [9, 'Rendered 3D scene. Powder colours are sampled from Chaitanya’s product photographs.'],
];
const worldIndex = (p) => CAPTIONS.findIndex(([x]) => p < x);
const CHAPTERS = [0, 1.25, 2.25, 3.35, 4.001];
const P_MAX = 4;

let pTarget = 0, pNow = 0;
function journeyP() {
  const r = journey.getBoundingClientRect(), span = journey.offsetHeight - stage.offsetHeight;
  return clamp(-r.top / span) * P_MAX;
}
function scrollToP(p) {
  const top = journey.getBoundingClientRect().top + scrollY, span = journey.offsetHeight - stage.offsetHeight;
  scrollTo({ top: top + (p / P_MAX) * span + 2, behavior: reduced ? 'auto' : 'smooth' });
}
worldLinks.forEach(a => a.addEventListener('click', (e) => { e.preventDefault(); scrollToP(+a.dataset.p); }));
$$('a[href="#journey"]').forEach(a => a.addEventListener('click', (e) => { e.preventDefault(); scrollToP(0); }));
// links to a chapter's panel (e.g. from search engines) land on that moment of the shot
if (/^#w-/.test(location.hash)) { const el = $(location.hash); if (el) requestAnimationFrame(() => scrollToP(+el.dataset.in + .05)); }

let lastCap = -1, lastWorld = -1;
const t0 = performance.now();
function updateJourneyDOM(p, now) {
  const intro = reduced ? 1 : smooth(range(now - t0, 250, 2100));
  const narrow = innerWidth <= 860;
  let shadeB = .35, shadeL = 0, shadeR = 0;
  panelEls.forEach(({ el, a, b, side }) => {
    const f = .07;
    let v = (a === 0 ? 1 : range(p, a, a + f)) * (1 - range(p, b - f, b));
    if (a === 0) v *= intro;
    el.style.opacity = v.toFixed(3);
    el.style.setProperty('--a', v.toFixed(3));
    el.classList.toggle('is-on', v > .02);
    if (narrow || side === 'hero') shadeB = Math.max(shadeB, .35 + .45 * v);
    else if (side === 'left') shadeL = Math.max(shadeL, .6 * v);
    else if (side === 'right') shadeR = Math.max(shadeR, .6 * v);
    else if (side === 'top') shadeB = Math.max(shadeB, .35);
  });
  shade.style.setProperty('--shade-b', shadeB.toFixed(3));
  shade.style.background = `linear-gradient(to top, rgba(4,18,14,${shadeB.toFixed(3)}) 0, rgba(4,18,14,0) ${narrow ? 62 : 46}%),
    linear-gradient(to bottom, rgba(4,18,14,.45) 0, rgba(4,18,14,0) 22%),
    linear-gradient(to right, rgba(4,18,14,${shadeL.toFixed(3)}) 0, rgba(4,18,14,0) 52%),
    linear-gradient(to left, rgba(4,18,14,${shadeR.toFixed(3)}) 0, rgba(4,18,14,0) 52%)`;
  worldLinks.forEach((a, i) => {
    const f = range(p, CHAPTERS[i], CHAPTERS[i + 1]);
    a.querySelector('i').style.setProperty('--f', f.toFixed(3));
    a.toggleAttribute('aria-current', p >= CHAPTERS[i] && p < CHAPTERS[i + 1]);
  });
  const w = worldIndex(p);
  if (w !== lastCap) { caption.textContent = CAPTIONS[w][1]; lastCap = w; }
  if (!hasWorld && w !== lastWorld) { posters.forEach((img, i) => { img.style.opacity = i === w ? 1 : 0; }); lastWorld = w; }
  cue.style.opacity = (1 - range(p, .03, .15)) * intro;
  // at the bench the vial labels take over from the chapter rail on wide screens
  const railA = narrow ? 1 : 1 - range(p, 3.45, 3.62);
  rail.style.opacity = railA.toFixed(3); rail.style.visibility = railA < .02 ? 'hidden' : '';
}

// ── WebGL
let hasWorld = false, renderer, micro, lab, pr = 1;
const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
let stageOn = true;
async function startWorld() {
  if (reduced) return;   // reduced motion: the same story told with still frames, no zooming
  try {
    const THREE = await import('three');
    const { createMicroWorld } = await import('./microworld.js');
    const { createLab } = await import('./lab.js');
    const canvas = $('#world');
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    renderer.setClearColor(0x07201A, 1);
    const small = innerWidth < 700;
    pr = Math.min(devicePixelRatio || 1, small ? 1.25 : 1.15);
    micro = createMicroWorld(renderer, { scale: 1 });
    lab = createLab(renderer, micro, { divisions: DIVISIONS });
    const size = () => {
      const w = stage.clientWidth, h = stage.clientHeight;
      renderer.setPixelRatio(pr); renderer.setSize(w, h, false);
      const b = renderer.getDrawingBufferSize(new THREE.Vector2());
      micro.setSize(b.x, b.y); lab.setSize(w, h);
    };
    size(); new ResizeObserver(size).observe(stage);
    window.__resizeWorld = size;
    // first frame before revealing, so there is never an empty canvas
    micro.uniforms.uDefocus.value = 1; micro.render(true);
    hasWorld = true; root.classList.add('has-world');
    stage.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; mouse.tx = e.clientX / innerWidth * 2 - 1; mouse.ty = e.clientY / innerHeight * 2 - 1; });
    new IntersectionObserver(([en]) => { stageOn = en.isIntersecting; }).observe(stage);
  } catch (e) { console.warn('Living world unavailable, showing still frames:', e); hasWorld = false; root.classList.remove('has-world'); }
}

// frame-time watchdog: if the device can't keep up, render the world at a lower resolution
let ftSum = 0, ftN = 0, lastNow = 0;
function watchdog(now) {
  if (lastNow) { ftSum += Math.min(100, now - lastNow); ftN++; }
  lastNow = now;
  if (ftN >= 90) {
    const avg = ftSum / ftN; ftSum = 0; ftN = 0;
    if (avg > 24 && pr > .55) { pr = Math.max(.55, pr - .15); window.__resizeWorld && window.__resizeWorld(); }
  }
}

function renderWorld(p, now) {
  const t = now / 1000;
  const intro = smooth(range(now - t0, 150, 2400));
  mouse.x += (mouse.tx - mouse.x) * .05; mouse.y += (mouse.ty - mouse.y) * .05;
  const u = micro.uniforms;
  u.uTime.value = t;
  u.uStage.value = keys([[0, 0], [.95, .62], [1.45, 1.52], [1.62, 1.75], [1.9, 2.6], [2.1, 2.75], [4, 2.8]], p);
  u.uFocus.value = keys([[0, .3], [.75, -.25], [1.1, 0]], p);
  u.uDefocus.value = 1 - intro;
  u.uPan.value.set(.15 + Math.min(p, 1.3) * .06, .05 - Math.min(p, 1.3) * .03);
  u.uMouse.value.set(mouse.x * .3, -mouse.y * .3);
  if (p < 2.1) {
    u.uOut.value = 1;
    micro.render(true);
  } else {
    const sp = range(p, 2.08, 2.95), ip = range(p, 3.1, 3.95);
    const needsMicro = lab.update(sp, ip, t, mouse, reduced);
    if (needsMicro) micro.render(false);
    lab.render();
  }
  // vial labels follow the vials
  const L = lab.state.labels;
  const on = p > 3.3;
  vialEls.forEach((el, i) => {
    const a = on ? L[i].a : 0;
    el.style.visibility = a > .02 ? 'visible' : 'hidden';
    el.tabIndex = a > .5 ? 0 : -1;
    el.style.opacity = a.toFixed(3);
    el.style.left = `${L[i].x.toFixed(1)}px`; el.style.top = `${L[i].y.toFixed(1)}px`;
  });
}

function frame(now) {
  requestAnimationFrame(frame);
  pTarget = journeyP();
  const d = pTarget - pNow;
  pNow = Math.abs(d) < .0005 || reduced || window.__snap ? pTarget : pNow + d * .12;
  const r = journey.getBoundingClientRect();
  if (r.bottom > 0 && r.top < innerHeight) {
    updateJourneyDOM(pNow, now);
    if (hasWorld && stageOn) { renderWorld(pNow, now); watchdog(now); } else lastNow = 0;
  } else lastNow = 0;
  if (field) field.frame(now);
  updateMaking(now / 1000);
}

/* ───────── The explorer's microscope field ───────── */
async function startField() {
  if (reduced) return;
  try {
    const THREE = await import('three');
    const { createMicroWorld } = await import('./microworld.js');
    const fig = $('#field'), canvas = $('#fieldCanvas');
    const r = new THREE.WebGLRenderer({ canvas, antialias: false });
    const fpr = Math.min(devicePixelRatio || 1, 1.25);
    const M = createMicroWorld(r, { scale: 1 });
    M.uniforms.uVignette.value = .4;
    const size = () => { const s = fig.clientWidth; r.setPixelRatio(fpr); r.setSize(s, s, false); M.setSize(s * fpr, s * fpr); };
    size(); new ResizeObserver(size).observe(fig);
    let visible = false, blur = 1, phase = 'in', pending = null, mode = null, last = 0;
    const pan = new THREE.Vector2(), panT = new THREE.Vector2();
    const light = { x: 0, y: 0, tx: 0, ty: 0 };
    const apply = (m) => { mode = m; M.uniforms.uStage.value = m.s; M.uniforms.uMix.value.fromArray(m.mix); pan.fromArray(m.pan); panT.copy(pan); };
    // drag to move the slide, point to move the light
    let drag = null;
    fig.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY }; fig.setPointerCapture(e.pointerId); fig.classList.add('is-dragging'); });
    fig.addEventListener('pointermove', (e) => {
      const b = fig.getBoundingClientRect();
      light.tx = ((e.clientX - b.left) / b.width - .5); light.ty = -((e.clientY - b.top) / b.height - .5);
      if (!drag) return;
      const k = (mode && mode.s < 1 ? .45 : .2) / b.width;
      panT.x -= (e.clientX - drag.x) * k; panT.y += (e.clientY - drag.y) * k;
      drag = { x: e.clientX, y: e.clientY };
    });
    const end = () => { drag = null; fig.classList.remove('is-dragging'); };
    fig.addEventListener('pointerup', end); fig.addEventListener('pointercancel', end);
    new IntersectionObserver(([en]) => { visible = en.isIntersecting; }).observe(fig);
    field = {
      setMode(m) { if (!mode) { apply(m); return; } pending = m; phase = 'out'; },
      frame(now) {
        const dt = Math.min(.05, (now - (last || now)) / 1000); last = now;
        if (!visible) return;
        if (phase === 'out') { blur = Math.min(1, blur + dt / .22); if (blur >= 1) { apply(pending); pending = null; phase = 'in'; } }
        else blur = Math.max(0, blur - dt / .7);
        pan.lerp(panT, .12);
        light.x += (light.tx - light.x) * .06; light.y += (light.ty - light.y) * .06;
        const u = M.uniforms;
        u.uTime.value = now / 1000; u.uDefocus.value = smooth(blur); u.uPan.value.copy(pan);
        u.uMouse.value.set(light.x * .5, light.y * .5);
        M.render(true);
      },
    };
    field.setMode(kingdom.field);
    M.render(true);
    fig.classList.add('has-field');
  } catch (e) { console.warn('Explorer field unavailable:', e); field = null; }
}

updateBar();
requestAnimationFrame(frame);
startWorld().then(startField);
