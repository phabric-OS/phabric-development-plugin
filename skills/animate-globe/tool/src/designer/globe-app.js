/* The designer: a panel beside the globe. Every control reads and writes one config object,
   which is also what "Copy config JSON", "Import JSON" and the exports use. */
(function () {
'use strict';

const G = window.AnimatedGlobe;
const DEF = G.DEFAULT_CONFIG, RANGES = G.RANGES;
const clone = G.util.clone, merge = G.util.merge, normHex = G.util.normHex;
const DEG = Math.PI / 180;
const $ = id => document.getElementById(id);

// h('div', { class: 'row', text: 'Hello' }, [children])
function h(tag, attrs, kids) {
  const n = document.createElement(tag);
  for (const k in attrs || {}) {
    const v = attrs[k];
    if (v === false || v === null || v === undefined) continue;
    if (k === 'class') n.className = v;
    else if (k === 'text') n.textContent = v;
    else if (k === 'html') n.innerHTML = v;                       // only ever given markup written in this file
    else n.setAttribute(k, v === true ? '' : v);
  }
  for (const c of [].concat(kids === undefined || kids === null ? [] : kids)) if (c !== null && c !== undefined && c !== false) n.append(c);
  return n;
}
const on = (node, type, fn) => { node.addEventListener(type, fn); return node; };

const ICON = {
  chev: '<svg class="chev" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 2.5 8 6l-3.5 3.5"/></svg>',
  reset: '<svg viewBox="0 0 10 10" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1.7 4.3A3.5 3.5 0 1 1 2.5 7.6M1.4 1.7v2.7h2.7"/></svg>',
  play: '<svg viewBox="0 0 12 12" fill="currentColor" aria-hidden="true"><path d="M3 1.8v8.4L10 6z"/></svg>',
  pause: '<svg viewBox="0 0 12 12" fill="currentColor" aria-hidden="true"><path d="M2.5 2H5v8H2.5zM7 2h2.5v8H7z"/></svg>',
  loop: '<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 5.2V4.5A1.5 1.5 0 0 1 3.5 3H10M8.4 1.4 10 3 8.4 4.6M10 6.8v.7A1.5 1.5 0 0 1 8.5 9H2M3.6 10.6 2 9l1.6-1.6"/></svg>',
  eye: '<svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 7s2.2-4 6-4 6 4 6 4-2.2 4-6 4-6-4-6-4z"/><circle cx="7" cy="7" r="1.8"/></svg>',
  eyeOff: '<svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 4.6C1.6 5.7 1 7 1 7s2.2 4 6 4c1 0 1.9-.3 2.7-.7M5 3.3c.6-.2 1.3-.3 2-.3 3.8 0 6 4 6 4s-.6 1.1-1.6 2.2M2 2l10 10"/></svg>'
};

/* ---------- themes: each one sets every color ---------- */
const COLOR_KEYS = Object.keys(DEF.colors);
// background, ocean, dots, fill, outline, grid, markers, arcStart, arcEnd, glow, glowInner, light, cityLights, flare, flareInner
const theme = (id, name, list) => { const colors = {}; COLOR_KEYS.forEach((k, i) => { colors[k] = list[i]; }); return { id: id, name: name, colors: colors }; };
const THEMES = [
  theme('mono', 'Mono', ['#0A0A0A', '#000000', '#FFFFFF', '#333333', '#FFFFFF', '#616161', '#00E5FF', '#FFFFFF', '#00E5FF', '#8FB8FF', '#FFFFFF', '#FFF1DC', '#FFD9A0', '#FFB45C', '#FFF1D6']),
  theme('cyber', 'Cyber Cyan', ['#03090C', '#020608', '#5CF2FF', '#0C3A44', '#00E5FF', '#134A55', '#FF3D9A', '#00E5FF', '#FF3D9A', '#00D8FF', '#B8F8FF', '#D6FBFF', '#FFE08A', '#00E5FF', '#D6FBFF']),
  theme('sunset', 'Sunset', ['#140A12', '#1B0E1C', '#FFB38A', '#5A2440', '#FF8A5C', '#4A2A44', '#FFD166', '#FF5E7E', '#FFD166', '#FF7A59', '#FFD9A8', '#FFD2A6', '#FFE3A3', '#FF8A5C', '#FFE3A3']),
  theme('aurora', 'Aurora', ['#050B10', '#04090D', '#7CFFCB', '#123B3A', '#5EEAD4', '#1D3B46', '#C084FC', '#5EEAD4', '#C084FC', '#34F5C5', '#A78BFA', '#E3FFF4', '#FFE29A', '#34F5C5', '#C084FC']),
  theme('blueprint', 'Blueprint', ['#0B2545', '#0D2B52', '#DCEBFF', '#1B4A86', '#FFFFFF', '#3E6CA8', '#FFD23F', '#FFFFFF', '#FFD23F', '#7FB2FF', '#FFFFFF', '#FFFFFF', '#FFE7A0', '#7FB2FF', '#FFFFFF']),
  theme('ember', 'Ember', ['#0C0605', '#080403', '#FF9A5C', '#4A1A0E', '#FF6B35', '#3A1D14', '#FFE08A', '#FF4D2E', '#FFC857', '#FF5A1F', '#FFC98A', '#FFC08A', '#FFD27A', '#FF5A1F', '#FFD27A']),
  theme('ice', 'Ice', ['#E9F1F7', '#F6FAFD', '#4F7FA3', '#C6DAE9', '#2B5878', '#B1C9DC', '#0A84FF', '#2B5878', '#0A84FF', '#8CCBFF', '#FFFFFF', '#FFFFFF', '#FFB454', '#8CCBFF', '#0A84FF']),
  theme('paper', 'Paper', ['#F1EEE6', '#F8F6F0', '#15151A', '#DCD7CA', '#15151A', '#C2BCAD', '#1F4FD8', '#15151A', '#1F4FD8', '#B9B2A0', '#7C745F', '#FFFFFF', '#FFB347', '#FFB347', '#D9601A']),
  theme('orbit', 'Orbit', ['#07060F', '#0A0918', '#C9C2FF', '#2A2560', '#8E7CFF', '#2B2850', '#FFC65C', '#8E7CFF', '#FFC65C', '#7A6BFF', '#D6CFFF', '#F1EEFF', '#FFD58A', '#8E7CFF', '#FFD58A']),
  theme('noir', 'Noir Gold', ['#0B0A08', '#070605', '#E8D5A8', '#3A2F1A', '#D4AF6A', '#3B3427', '#FFFFFF', '#D4AF6A', '#FFFFFF', '#D4AF6A', '#FFF0CC', '#FFE9C2', '#FFD890', '#D4AF6A', '#FFF0CC'])
];
const userThemes = [];                                             // "Save theme" keeps them here until the page closes
const allThemes = () => THEMES.concat(userThemes);
const findTheme = id => allThemes().find(t => t.id === id) || null;
// a name already on the list, in any letter case, is taken, so no two themes read the same
const themeTaken = id => { const low = String(id).toLowerCase(); return low === 'custom' || allThemes().some(t => t.id.toLowerCase() === low || t.name.toLowerCase() === low); };
// The flare's two colors are theme colors, but a theme saved before them has neither: it matches on the colors it has.
const sameColors = (a, b) => GlobeLib.sameColors(a, b, COLOR_KEYS);
// The id of the theme these colors belong to, or 'custom' once any color has been edited.
function themeFor(colors, preferred) {
  const p = preferred ? findTheme(preferred) : null;
  if (p && sameColors(p.colors, colors)) return p.id;
  const t = allThemes().find(x => sameColors(x.colors, colors));
  return t ? t.id : 'custom';
}
const themeName = id => { const t = findTheme(id); return t ? t.name : 'Custom'; };
// A design as it was given (a link, an import, a template), made whole. sanitize fills each gap with its default; a
// flare color the design left out comes from its theme instead, so a design saved before the flare keeps its theme.
function designOf(raw, notes) {
  const c = G.sanitize(raw, notes);
  c.colors = GlobeLib.fillFlareColors(raw, c.colors, allThemes());
  return c;
}

const STYLES = [
  ['dots', 'Dots'], ['outline', 'Outline'], ['solid', 'Solid'],
  ['dotsOutline', 'Dots + outline'], ['halftone', 'Halftone'], ['hex', 'Hex grid'],
  ['hatch', 'Hatched'], ['contour', 'Contour'], ['mesh', 'Wireframe']
];
const styleName = id => (STYLES.find(s => s[0] === id) || ['', id])[1];

// Little pictures for the land style tiles, drawn inside one shared "continent" shape.
const BLOB = 'M4.6 12.2c.2-4.5 4-7.8 8.6-7.8 3 0 4.5 1.2 6.7 3.1s4 4.3 3.4 7.7-3.2 4.5-5.4 6.3-4.7 2.8-7.7 1.6-5.8-6.4-5.6-10.9z';
function styleIcon(id) {
  const clip = ' clip-path="url(#tile-clip)"', line = ' fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round"';
  const outline = '<path d="' + BLOB + '"' + line + ' stroke-width="1.3"/>';
  const dots = size => {
    let s = '';
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
      const x = 2 + i * 3.6 + (j % 2) * 1.8, y = 2 + j * 3.4;
      s += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + size(x, y).toFixed(2) + '"/>';
    }
    return '<g fill="currentColor"' + clip + '>' + s + '</g>';
  };
  let g = '';
  if (id === 'dots') g = dots(() => 0.95);
  else if (id === 'outline') g = outline;
  else if (id === 'solid') g = '<path d="' + BLOB + '" fill="currentColor"/>';
  else if (id === 'dotsOutline') g = dots(() => 0.8) + outline;
  else if (id === 'halftone') g = dots((x, y) => 0.3 + 1.45 * Math.max(0, 1 - Math.hypot(x - 9, y - 9) / 19));
  else if (id === 'hex') {
    const a = 2.5, dx = a * Math.sqrt(3) + 0.9, dy = a * 1.5 + 0.8;
    let s = '';
    for (let j = 0; j < 8; j++) for (let i = 0; i < 7; i++) {
      const cx = 1 + i * dx + (j % 2) * dx / 2, cy = 1 + j * dy;
      let d = '';
      for (let k = 0; k < 6; k++) { const t = (30 + 60 * k) * DEG; d += (k ? 'L' : 'M') + (cx + a * Math.cos(t)).toFixed(1) + ' ' + (cy + a * Math.sin(t)).toFixed(1); }
      s += '<path d="' + d + 'z"/>';
    }
    g = '<g fill="currentColor"' + clip + '>' + s + '</g>';
  } else if (id === 'hatch') {
    let d = '';
    for (let x = 3; x < 56; x += 3.4) d += 'M' + x.toFixed(1) + ' 0L' + (x - 28).toFixed(1) + ' 28';
    g = '<path d="' + d + '"' + line + ' stroke-width="1.1"' + clip + '/>';
  } else if (id === 'contour') {
    g = [1, 0.66, 0.34].map(s => '<path d="' + BLOB + '" transform="translate(13.6 13.4) scale(' + s + ') translate(-13.6 -13.4)" vector-effect="non-scaling-stroke"' + line + ' stroke-width="1.2"/>').join('');
  } else if (id === 'mesh') {
    const step = 5.2, rise = step * Math.sqrt(3) / 2, lean = 28 / Math.sqrt(3);
    let d = '';
    for (let y = 0; y < 28; y += rise) d += 'M0 ' + y.toFixed(1) + 'H28';
    for (let x = -28; x < 56; x += step) d += 'M' + x.toFixed(1) + ' 0L' + (x + lean).toFixed(1) + ' 28M' + x.toFixed(1) + ' 0L' + (x - lean).toFixed(1) + ' 28';
    g = '<path d="' + d + '"' + line + ' stroke-width="0.9"' + clip + '/>';
  }
  return '<svg viewBox="0 0 28 28" aria-hidden="true">' + g + '</svg>';
}

/* ---------- state ---------- */
const stage = $('stage'), panel = $('panel'), panelBody = $('panel-body'), toasts = $('toasts');
const mqSmall = matchMedia('(max-width: 760px)'), mqStill = matchMedia('(prefers-reduced-motion: reduce)');
let cfg = designOf(readLink() || {});
cfg.theme = themeFor(cfg.colors, cfg.theme);
let globe = null, forceMotion = false, saveTimer = 0, statsTimer = 0;
const binds = [];                                                  // every row: { el, when(cfg), sync() }
const hinted = {};
let serial = 0, renderThemes = null, moment = null, sunOut = null;

// The value at a dotted path ('glow.color'), and the patch that sets one: { glow: { color: v } }.
const valueAt = (o, path) => path.split('.').reduce((v, k) => (v === undefined || v === null ? v : v[k]), o);
const patchAt = (path, v) => path.split('.').reduceRight((p, k) => ({ [k]: p }), v);
const read = k => valueAt(cfg, k);
const readDef = k => valueAt(DEF, k);
function setValue(k, v, o) { if (read(k) !== v) apply(patchAt(k, v), o); }
// Every change goes through here, so the config, the globe, the controls and the link stay in step.
function apply(patch, o) {
  o = o || {};
  if (patch.colors && patch.theme === undefined) patch.theme = themeFor(Object.assign({}, cfg.colors, patch.colors), cfg.theme);
  if (patch.land && patch.land.style === 'dots') patch.land.outline = false;
  if (patch.land && patch.land.style === 'dotsOutline') patch.land.outline = true;
  if (patch.overlays) patch.overlays = G.sanitize({ overlays: patch.overlays }).overlays;   // ids, limits and the logo cleaner, before the cards see them
  if (patch.overlays || (patch.timeline && patch.timeline.keyframes)) {                     // keyframe ids and limits; a keyframe goes when its overlay does
    const t = patch.timeline || (patch.timeline = {});
    t.keyframes = G.sanitize({ overlays: patch.overlays || cfg.overlays, timeline: { keyframes: t.keyframes || cfg.timeline.keyframes } }).timeline.keyframes;
    if (!t.keyframes.length) t.enabled = false;
  }
  merge(cfg, patch);
  globe.update(patch, o);
  refresh();
  saveSoon();
  if (cfg.globe.preview) for (const t of toasts.querySelectorAll('[data-hint]')) t.remove();   // the hint has been answered
  if (!o.silent && !cfg.globe.preview) {
    if (patch.arcs && patch.arcs.enabled === true) hintPreview('arcs', 'Arcs travel');
    else if (patch.markers && patch.markers.pulse === true) hintPreview('pulse', 'Markers pulse');
  }
}
// Swaps in a whole config (reset, import, undo).
function replaceConfig(next, o) {
  tlSel = null;                                                    // a keyframe of the design that is leaving
  cfg = designOf(next);
  cfg.theme = themeFor(cfg.colors, cfg.theme);
  globe.update(cfg, Object.assign({ replace: true }, o));
  refresh();
  saveSoon();
}
function refresh() {
  if (renderOverlayCards) renderOverlayCards();
  renderTimeline();
  for (const b of binds) {
    const show = !b.when || b.when(cfg);
    if (b.el.hidden === show) b.el.hidden = !show;
    if (show && b.sync) b.sync();
  }
  const fr = $('stage-frame'), clear = cfg.globe.backgroundTransparent;
  fr.classList.toggle('is-clear', clear && previewBehind === 'checker');
  fr.classList.toggle('is-sample', clear && previewBehind === 'sample');
  $('stage-tools').hidden = framed(cfg);
  placeFrame(false);
  document.documentElement.style.setProperty('--page', cfg.colors.background);
  if (globe) { const s = globe.getSun(); if (s) paintSun(s.ms, s.latitude, s.longitude); }
}
function hintPreview(key, what) {
  if (hinted[key] || mqStill.matches) return;
  hinted[key] = true;
  toast(what + ' only while Preview is on, or while the pointer is over the globe.', { action: ['Turn on Preview', () => setValue('globe.preview', true)] }).dataset.hint = '1';
}

/* ---------- rows ---------- */
function mount(parent, def, control, io) {
  const label = h('div', { class: 'row-label' }, h('span', { class: 'lbl', text: def.label, title: def.tip }));
  const el = h('div', { class: 'row' + (def.sub ? ' is-sub' : '') }, [label, control]);
  const d0 = 'def' in def ? def.def : def.k ? readDef(def.k) : undefined;
  if (d0 !== undefined && io.reset) {
    label.append(on(h('button', { class: 'reset', type: 'button', title: 'Reset to default', 'aria-label': 'Reset ' + (def.aria || def.label) + ' to default', html: ICON.reset }), 'click', () => {
      io.reset(d0);
      const f = control.querySelector('input:checked, select, input, button') || control;
      if (f.focus) f.focus();
    }));
  }
  parent.append(el);
  binds.push({ el: el, key: def.k, when: def.when, sync() {
    const v = io.value();
    if (d0 !== undefined) el.classList.toggle('is-changed', io.changed ? io.changed(v, d0) : v !== d0);
    io.sync(v);
  } });
  return el;
}
function block(parent, node, when, sync) {
  const el = h('div', { class: 'row is-block' }, node);
  parent.append(el);
  binds.push({ el: el, when: when, sync: sync });
  return el;
}
function rangeRow(parent, def) {
  const r = def.range || RANGES[def.k], sl = def.slider || r, dec = r[2] >= 1 ? 0 : r[2] >= 0.1 ? 1 : 2;
  const name = def.aria || def.label, get = def.get || (() => read(def.k)), put = def.put || (v => setValue(def.k, v));
  const fix = v => +Math.min(r[1], Math.max(r[0], v)).toFixed(dec);
  const num = h('input', { class: 'field', type: 'number', min: r[0], max: r[1], step: r[2], inputmode: 'decimal', 'aria-label': name });
  const slider = h('input', { type: 'range', min: sl[0], max: sl[1], step: sl[2], 'aria-label': name + ' slider' });
  let held = false;
  const paint = v => slider.style.setProperty('--p', (Math.min(1, Math.max(0, (v - sl[0]) / (sl[1] - sl[0]))) * 100).toFixed(2) + '%');
  on(num, 'input', () => { const v = parseFloat(num.value); if (isFinite(v)) put(fix(v)); });
  on(num, 'change', () => { num.value = String(fix(get())); });
  on(num, 'blur', () => { num.value = String(fix(get())); });       // and whatever changed the value while the field had focus shows once it lets go
  on(slider, 'input', () => { const v = fix(parseFloat(slider.value)); paint(v); put(v); });
  on(slider, 'pointerdown', () => { held = true; });
  ['pointerup', 'pointercancel', 'blur'].forEach(t => on(slider, t, () => { held = false; }));
  return mount(parent, def, h('div', { class: 'range' }, [num, slider]), {
    value: get, reset: put, changed: (v, d0) => fix(v) !== fix(d0),
    sync(v) {
      const s = String(fix(v));
      if (document.activeElement !== num && num.value !== s) num.value = s;   // never rewrite a field someone is typing in
      if (!held) { slider.value = s; paint(fix(v)); }                          // or a slider someone is dragging
    }
  });
}
function segRow(parent, def) {
  const name = def.aria || def.label, get = def.get || (() => read(def.k)), put = def.put || (v => setValue(def.k, v));
  const group = 'seg' + (++serial);
  const box = h('div', { class: 'seg', role: 'radiogroup', 'aria-label': name });
  const items = def.seg.map(o => {
    const inp = h('input', { type: 'radio', name: group, 'aria-label': o[2] });
    on(inp, 'change', () => { if (inp.checked) put(o[0]); });
    box.append(h('label', { title: o[2] }, [inp, o[1]]));
    return [o[0], inp];
  });
  return mount(parent, def, box, { value: get, reset: put, sync(v) { for (const it of items) it[1].checked = it[0] === v; } });
}
function colorRow(parent, def) {
  const name = def.aria || def.label, get = def.get || (() => read(def.k)), put = def.put || (v => setValue(def.k, v));
  const pick = h('input', { type: 'color', 'aria-label': name + ' color picker' });
  const hex = h('input', { class: 'hex', type: 'text', maxlength: 7, spellcheck: 'false', autocomplete: 'off', 'aria-label': name + ' hex value', title: 'Three or six hex digits, like #0AF or #00AAFF' });
  const sw = h('span', { class: 'swatch' }, pick), box = h('div', { class: 'color' }, [sw, hex]);
  const bad = flag => { box.classList.toggle('is-bad', flag); if (flag) hex.setAttribute('aria-invalid', 'true'); else hex.removeAttribute('aria-invalid'); };
  on(pick, 'input', () => put(normHex(pick.value)));
  on(hex, 'input', () => { const v = normHex(hex.value); bad(!v); if (v) put(v); });
  on(hex, 'blur', () => { bad(false); hex.value = get(); });        // anything unfinished or invalid goes back to the last good color
  on(hex, 'keydown', e => { if (e.key === 'Enter') hex.blur(); });
  return mount(parent, def, box, {
    value: get, reset: put,
    sync(v) {
      sw.style.setProperty('--c', v);
      if (pick.value.toUpperCase() !== v) pick.value = v.toLowerCase();
      if (document.activeElement !== hex && hex.value !== v) hex.value = v;
    }
  });
}
// A choice with more names than fit across the control column: a menu. def.menu: [[value, text], ...].
function menuRow(parent, def) {
  const get = def.get || (() => read(def.k)), put = def.put || (v => setValue(def.k, v));
  const sel = h('select', { class: 'field', 'aria-label': def.aria || def.label }, def.menu.map(o => h('option', { value: o[0], text: o[1] })));
  on(sel, 'change', () => put(sel.value));
  return mount(parent, def, sel, { value: get, reset: put, sync(v) { if (sel.value !== v) sel.value = v; } });
}
function buttonRow(parent, def) {
  const btn = on(h('button', { class: 'btn', type: 'button', text: def.text, title: def.tip }), 'click', def.run);
  return mount(parent, def, btn, { value: () => 0, sync() {} });
}
function rows(parent, defs) {
  for (const d of defs) {
    if (d.more) rows(more(parent, d.more, d.open), d.rows);
    else if (d.custom) d.custom(parent, d);
    else if (d.note) block(parent, h('p', { class: 'note', text: d.note }), d.when);
    else if (d.run) buttonRow(parent, d);
    else if (d.seg) segRow(parent, d);
    else if (d.menu) menuRow(parent, d);
    else if (d.k.slice(0, 7) === 'colors.') colorRow(parent, d);
    else rangeRow(parent, d);
  }
}
function section(title, state, defs) {
  const chip = h('span', { class: 'sec-state' });
  const sum = h('summary', { html: ICON.chev });
  sum.append(h('span', { text: title }), chip);
  const inner = h('div', { class: 'sec-body' });
  panelBody.append(h('details', { class: 'sec' }, [sum, inner]));   // every section starts collapsed; the chips still show each one's state
  if (state) binds.push({ el: chip, sync() { const s = state(cfg); chip.textContent = s[0]; chip.classList.toggle('is-on', !!s[1]); } });
  rows(inner, defs);
}
function more(parent, title, open) {
  const sum = h('summary', { html: ICON.chev });
  sum.append(title);
  const inner = h('div', { class: 'more-body' });
  parent.append(h('details', { class: 'more', open: !!open }, [sum, inner]));
  return inner;
}

/* ---------- rows that are more than one control ---------- */
function tilesRow(parent) {
  const box = h('div', { class: 'tiles', role: 'radiogroup', 'aria-label': 'Land style' });
  const items = STYLES.map(s => {
    const inp = h('input', { type: 'radio', name: 'land-style' });
    on(inp, 'change', () => { if (inp.checked) setValue('land.style', s[0]); });
    const tile = h('label', { class: 'tile', html: styleIcon(s[0]) });
    tile.prepend(inp);
    tile.append(h('span', { text: s[1] }));
    box.append(tile);
    return [s[0], inp];
  });
  block(parent, box, null, () => { for (const it of items) it[1].checked = it[0] === cfg.land.style; });
}
function themesRow(parent) {
  const box = h('div', { class: 'themes', role: 'radiogroup', 'aria-label': 'Theme' });
  let items = [];
  renderThemes = () => {
    box.replaceChildren();
    items = allThemes().map(t => {
      const c = t.colors, inp = h('input', { type: 'radio', name: 'theme' });
      on(inp, 'change', () => { if (inp.checked) apply({ theme: t.id, colors: clone(t.colors) }, { transition: 400 }); });
      const chip = h('i', { class: 'chip', style: '--b:' + c.background + ';--o:' + c.ocean + ';--l:' + c.outline + ';--g:' + c.glow + ';--m:' + c.markers });
      box.append(h('label', { class: 'theme', title: t.name }, [inp, chip, h('span', { text: t.name })]));
      return [t.id, inp];
    });
  };
  renderThemes();
  block(parent, box, null, () => { for (const it of items) it[1].checked = it[0] === cfg.theme; });
}
// The gradient presets as swatches, Theme first. Theme is drawn from the current colors, so it repaints with them.
// io: { get, put } in place of the config key, for a setting that isn't a plain key (an overlay's fill).
function gradientRow(key, aria, role, io) {
  const get = io ? io.get : () => read(key), put = io ? io.put : v => setValue(key, v);
  return (parent, def) => {
    const box = h('div', { class: 'grads', role: 'radiogroup', 'aria-label': aria }), group = 'grad' + (++serial);
    const paint = (chip, id) => { chip.style.background = 'linear-gradient(90deg, ' + G.util.gradientStops(id, cfg.colors, role).join(', ') + ')'; };
    const items = [{ id: 'theme', name: 'Theme' }].concat(G.GRADIENTS).map(o => {
      const inp = h('input', { type: 'radio', name: group }), chip = h('i', { class: 'chip is-grad' });
      on(inp, 'change', () => { if (inp.checked) put(o.id); });
      box.append(h('label', { class: 'grad', title: o.name }, [inp, chip, h('span', { text: o.name })]));
      if (o.id !== 'theme') paint(chip, o.id);
      return [o.id, inp, chip];
    });
    block(parent, box, def.when, () => {
      for (const it of items) it[1].checked = it[0] === get();
      paint(items[0][2], 'theme');
    });
  };
}
function saveThemeRow(parent) {
  const name = h('input', { class: 'field', type: 'text', maxlength: 24, placeholder: 'Name these colors', 'aria-label': 'Name for the new theme' });
  const save = () => {
    let id = name.value.trim() || 'My theme ' + (userThemes.length + 1);
    for (let n = 2; themeTaken(id); n++) id = id.replace(/ \d+$/, '') + ' ' + n;   // a taken name gets a number
    const t = { id: id, name: id, colors: clone(cfg.colors) };
    userThemes.push(t);
    name.value = '';
    renderThemes();
    apply({ theme: id });
    if (tpl.status === 'ready') persistTheme(t);                     // with a templates folder it is kept in templates\_themes.json
    else toast('Saved "' + id + '". It stays until this page is closed.');
  };
  on(name, 'keydown', e => { if (e.key === 'Enter') save(); });
  block(parent, h('div', { class: 'pair' }, [name, on(h('button', { class: 'btn', type: 'button', text: 'Save theme' }), 'click', save)]));
}
// A round pad for the manual light: the middle is light from the front, the dashed ring from the side, the rim from behind.
function sunPadRow(parent, def) {
  const pad = h('div', { class: 'sunpad', tabindex: 0, role: 'group', 'aria-label': 'Sun direction. Arrow keys move the light.', title: 'Middle: lit from the front. Dashed ring: from the side. Rim: from behind.' }, h('i'));
  const move = e => {
    const r = pad.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1, d = Math.min(1, Math.hypot(x, y));
    let az = Math.round(Math.atan2(x, -y) / DEG);
    if (az < 0) az += 360;
    apply({ light: { azimuth: az, elevation: Math.round(90 - d * 180) } });
  };
  let held = false;
  on(pad, 'pointerdown', e => {
    held = true;
    try { pad.setPointerCapture(e.pointerId); } catch (err) { /* a scripted pointer cannot be captured: the drag still works inside the pad */ }
    move(e);
  });
  on(pad, 'pointermove', e => { if (held && e.buttons) move(e); else held = false; });
  ['pointerup', 'pointercancel'].forEach(t => on(pad, t, () => { held = false; }));
  on(pad, 'keydown', e => {
    const l = cfg.light, s = e.shiftKey ? 15 : 5;
    let az = l.azimuth, el = l.elevation;
    if (e.key === 'ArrowLeft') az = (az - s + 360) % 360; else if (e.key === 'ArrowRight') az = (az + s) % 360;
    else if (e.key === 'ArrowUp') el = Math.min(90, el + s); else if (e.key === 'ArrowDown') el = Math.max(-90, el - s);
    else return;
    e.preventDefault();
    apply({ light: { azimuth: az, elevation: el } });
  });
  block(parent, h('div', { class: 'sunpad-wrap' }, pad), def.when, () => {
    const d = (90 - cfg.light.elevation) / 180, a = cfg.light.azimuth * DEG;
    pad.style.setProperty('--sx', (50 + 50 * d * Math.sin(a)).toFixed(2) + '%');
    pad.style.setProperty('--sy', (50 - 50 * d * Math.cos(a)).toFixed(2) + '%');
  });
}
function momentRows(parent, def) {
  const dateIn = h('input', { class: 'field', type: 'date', 'aria-label': 'Date' });
  const clockIn = h('input', { class: 'field', type: 'time', 'aria-label': 'Time' });
  const nowBtn = h('button', { class: 'btn', type: 'button', text: 'Now', title: 'Follow the real date and time' });
  const push = () => { if (dateIn.value && clockIn.value) apply({ light: { date: dateIn.value, clock: clockIn.value, now: false } }); };
  on(dateIn, 'input', push);
  on(clockIn, 'input', push);
  on(nowBtn, 'click', () => {
    if (cfg.light.animate) apply({ light: { animate: false } });
    apply({ light: { now: true } });
  });
  mount(parent, { label: 'Date', when: def.when }, dateIn, { value: () => 0, sync() {} });
  mount(parent, { label: 'Time', when: def.when }, h('div', { class: 'pair' }, [clockIn, nowBtn]), {
    value: () => cfg.light.now,
    sync(v) { nowBtn.classList.toggle('is-on', v); nowBtn.setAttribute('aria-pressed', String(v)); }
  });
  const zone = h('select', { class: 'field', 'aria-label': 'Time zone' });
  let names = [];
  try { names = Intl.supportedValuesOf('timeZone'); } catch (e) { names = ['Africa/Cairo', 'Africa/Johannesburg', 'Africa/Lagos', 'America/Anchorage', 'America/Chicago', 'America/Denver', 'America/Los_Angeles', 'America/Mexico_City', 'America/New_York', 'America/Sao_Paulo', 'Asia/Dubai', 'Asia/Hong_Kong', 'Asia/Kolkata', 'Asia/Shanghai', 'Asia/Singapore', 'Asia/Tokyo', 'Australia/Sydney', 'Europe/Berlin', 'Europe/London', 'Europe/Moscow', 'Europe/Paris', 'Pacific/Auckland', 'Pacific/Honolulu']; }
  let here = '';
  try { here = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { /* keep the plain label */ }
  zone.append(h('option', { value: 'local', text: here ? 'Local (' + here.replace(/_/g, ' ') + ')' : 'Local' }), h('option', { value: 'UTC', text: 'UTC' }));
  names.forEach(z => { if (z !== 'UTC') zone.append(h('option', { value: z, text: z.replace(/_/g, ' ') })); });
  on(zone, 'change', () => setValue('light.zone', zone.value));
  mount(parent, { label: 'Time zone', k: 'light.zone', when: def.when }, zone, {
    value: () => cfg.light.zone, reset: v => setValue('light.zone', v),
    sync(v) {
      if (![].some.call(zone.options, o => o.value === v)) zone.append(h('option', { value: v, text: v }));
      zone.value = v;
    }
  });
  moment = { date: dateIn, clock: clockIn };
}
function transportRow(parent, def) {
  const play = on(h('button', { class: 'btn', type: 'button' }), 'click', () => setValue('light.animate', !cfg.light.animate));
  const loop = on(h('button', { class: 'btn', type: 'button', html: ICON.loop, title: 'Repeat the day forever. Off: run one day, then stop.' }), 'click', () => setValue('light.loop', !cfg.light.loop));
  loop.append('Loop');
  mount(parent, { label: 'Animate', tip: 'Sweeps the sun through a full day so the day and night line crosses the globe.', when: def.when }, h('div', { class: 'btn-row' }, [play, loop]), {
    value: () => cfg.light.animate,
    sync(v) {
      if (play.dataset.on !== String(v)) {
        play.dataset.on = String(v);
        play.innerHTML = v ? ICON.pause : ICON.play;
        play.append(v ? 'Pause' : 'Play');
      }
      play.classList.toggle('is-on', v);
      loop.classList.toggle('is-on', cfg.light.loop);
      loop.setAttribute('aria-pressed', String(cfg.light.loop));
    }
  });
}
// Speed and Duration are the same setting seen two ways: 86,400 seconds in a day divided by the duration.
function speedRow(parent, def) {
  const MULT = [1, 60, 600, 1440, 3600, 17280], label = m => m.toLocaleString('en-US') + '×';
  const sel = h('select', { class: 'field', 'aria-label': 'Day speed' }), other = h('option', { value: 'other' });
  MULT.forEach(m => sel.append(h('option', { value: m, text: label(m) + (m === 1 ? ' (real time)' : '') })));
  on(sel, 'change', () => { const m = +sel.value; if (m) setValue('light.duration', Math.round(86400 / m)); });
  mount(parent, { label: 'Speed', aria: 'Day speed', def: DEF.light.duration, tip: 'How many times faster than real time the day runs.', when: def.when }, sel, {
    value: () => cfg.light.duration, reset: v => setValue('light.duration', v),
    sync(d) {
      const hit = MULT.find(m => Math.round(86400 / m) === d), m = 86400 / d;
      if (hit) { other.remove(); sel.value = String(hit); return; }
      other.textContent = label(m >= 10 ? Math.round(m) : +m.toFixed(1));
      if (!other.parentNode) sel.append(other);
      sel.value = 'other';
    }
  });
}
function readoutRow(parent, def) {
  const time = h('span'), over = h('span');
  block(parent, h('p', { class: 'readout' }, [h('b', { text: 'Simulated time ' }), time, h('br'), h('b', { text: 'Sun overhead ' }), over]), def.when);
  sunOut = { time: time, over: over, last: '' };
}
function paintSun(ms, lat, lon) {
  if (!sunOut || !cfg.light.enabled || cfg.light.mode !== 'time') return;
  const w = G.time.utcToWall(ms, cfg.light.zone), key = w.date + w.clock + lat.toFixed(1) + lon.toFixed(1);
  if (key === sunOut.last) return;
  sunOut.last = key;
  sunOut.time.textContent = w.weekday + ' ' + w.date + ', ' + w.clock + ' (' + w.offset + ')';
  sunOut.over.textContent = Math.abs(lat).toFixed(1) + '° ' + (lat >= 0 ? 'N' : 'S') + ', ' + Math.abs(lon).toFixed(1) + '° ' + (lon >= 0 ? 'E' : 'W');
  if (document.activeElement !== moment.date && moment.date.value !== w.date) moment.date.value = w.date;
  if (document.activeElement !== moment.clock && moment.clock.value !== w.clock) moment.clock.value = w.clock;
}
function motionRow(parent) {
  const box = h('div', { class: 'seg', role: 'radiogroup', 'aria-label': 'Reduced motion' });
  const items = [[false, 'Hold still'], [true, 'Animate anyway']].map(o => {
    const inp = h('input', { type: 'radio', name: 'force-motion' });
    on(inp, 'change', () => { if (inp.checked) { forceMotion = o[0]; globe.setOptions({ forceMotion: forceMotion }); refresh(); } });
    box.append(h('label', null, [inp, o[1]]));
    return [o[0], inp];
  });
  block(parent, [h('p', { class: 'note', text: 'Your system asks for less motion, so the globe holds still. Sites that embed it will do the same for visitors who ask.' }), box], () => mqStill.matches, () => {
    for (const it of items) it[1].checked = it[0] === forceMotion;
  });
}

/* ---------- the Overlays section: one card per overlay ---------- */
const OVS = G.overlays;                                            // the designer always carries the overlays module
const WEIGHT_NAMES = { 100: 'Thin', 200: 'Extra light', 300: 'Light', 400: 'Regular', 500: 'Medium', 600: 'Semibold', 700: 'Bold', 800: 'Extra bold', 900: 'Black' };
const MODE_DIST = { screen: 1.25, ring: 1.25, surface: 0.02 };    // what distance becomes when a switch of mode puts it out of range
const MODE_RANGE = {};                                             // each mode's Distance slider: the module's own limits, in steps of 0.01
for (const m in OVS.util.DIST) MODE_RANGE[m] = OVS.util.DIST[m].concat(0.01);
const ovOf = id => cfg.overlays.find(o => o.id === id);
const ovReports = {};      // overlay id -> what the cleaner said about the logo chosen for it in this session
const ovClosed = {};       // overlay id -> card body collapsed
let renderOverlayCards = null, hintR = 0;                          // hintR: the globe's radius in CSS px, as it last drew
// A card's size in pixels, beside its Size slider.
function paintHint(el) { const o = ovOf(el.dataset.ov); if (o) el.textContent = '≈ ' + Math.round(o.size * hintR) + ' px'; }
// The hints follow the globe's radius whatever changes it (Scale, the box, the panel sliding), so the globe says when
// it draws at a new one. This module is the designer's own: it is never part of an export.
G.use({ name: 'designer', init: ctx => (ctx.canvas === $('globe') ? { draw() {
  const s = ctx.state(), r = s.R / s.dpr;
  if (r !== hintR) { hintR = r; document.querySelectorAll('.hint[data-ov]').forEach(paintHint); }
} } : null) });

// Every overlay change goes through here; apply sanitizes the list.
function setOverlays(list) { apply({ overlays: list }); }
function patchOverlay(id, patch) { setOverlays(cfg.overlays.map(ov => (ov.id === id ? merge(clone(ov), patch) : ov))); }
// Adds an overlay under the first free name of its kind ('Text 2'), and returns it as it now is in the design.
function addOverlay(kind, more) {
  let n = 1;
  while (cfg.overlays.some(o => o.name === kind + ' ' + n)) n++;
  setOverlays(cfg.overlays.concat(Object.assign(clone(G.OVERLAY), { name: kind + ' ' + n }, more)));
  return cfg.overlays[cfg.overlays.length - 1];
}
// A "more" menu on a card: items are [text, run, class]. An item closes the menu before it runs, Escape closes it and
// hands focus back, and a click anywhere else closes every open one.
function moreMenu(label, title, items) {
  const box = h('details', { class: 'tpl-more' });
  box.append(h('summary', { 'aria-label': label, title: title, text: '⋯' }),
    h('div', { class: 'tpl-menu', role: 'menu' }, items.map(it => on(h('button', { type: 'button', role: 'menuitem', class: it[2], text: it[0] }), 'click', () => { box.open = false; it[1](); }))));
  on(box, 'keydown', e => { if (e.key === 'Escape' && box.open) { e.preventDefault(); box.open = false; box.querySelector('summary').focus(); } });
  return box;
}
on(document, 'click', e => { for (const m of document.querySelectorAll('.tpl-more[open]')) if (!m.contains(e.target)) m.open = false; });
const kb = n => Math.round(n / 1024);
// A logo from a file or pasted code: to the card it was chosen for, or as a new logo. False when it was refused.
function useLogo(text, fileName, target) {
  const r = OVS.cleanReport(text);
  if (r.error === 'too large') { toast((fileName ? fileName + ' is ' : 'The code is ') + kb(text.length) + ' KB. A logo can be at most 200 KB.'); return false; }
  if (r.error) { toast(fileName ? 'Couldn\'t read ' + fileName + ': it isn\'t a valid SVG.' : 'That code isn\'t a valid SVG.'); return false; }
  if (target) { ovReports[target] = r; patchOverlay(target, { svg: r.svg }); return true; }
  ovReports[addOverlay('Logo', { type: 'logo', svg: r.svg, size: 0.4 }).id] = r;
  refresh();
  return true;
}

function overlaysRows(parent) {
  const addText = h('button', { class: 'btn', type: 'button', text: '+ Add text' }), addLogo = h('button', { class: 'btn', type: 'button', text: '+ Add logo' });
  const file = h('input', { type: 'file', accept: '.svg,image/svg+xml', hidden: true, 'aria-label': 'Choose an SVG logo' });
  let logoFor = null;                                              // the card a chosen file goes to; null adds a new logo
  const chooseLogo = id => { logoFor = id; file.click(); };
  on(addText, 'click', () => addOverlay('Text'));
  on(addLogo, 'click', () => chooseLogo(null));
  on(file, 'change', async () => {
    const f = file.files && file.files[0], target = logoFor;
    file.value = ''; logoFor = null;
    if (!f) return;
    if (f.size > 204800) { toast(f.name + ' is ' + kb(f.size) + ' KB. A logo can be at most 200 KB.'); return; }
    let text;
    try { text = await f.text(); } catch (e) { toast('Couldn\'t read ' + f.name + ': it isn\'t a valid SVG.'); return; }
    useLogo(text, f.name, target);
  });
  block(parent, h('div', { class: 'btn-row' }, [addText, addLogo, file]), null, () => {
    const full = cfg.overlays.length >= 12;
    for (const b of [addText, addLogo]) { b.disabled = full; b.title = full ? 'At most 12 overlays.' : ''; }
  });
  block(parent, h('p', { class: 'note', text: 'Text and logos you add sit on, around or in front of the globe.' }), c => !c.overlays.length);
  const list = h('div', { class: 'ov-list' });
  block(parent, list, c => c.overlays.length > 0);
  let shape = null;
  // Cards are rebuilt only when overlays are added, removed, reordered or change type; their old rows leave `binds`.
  renderOverlayCards = () => {
    const key = cfg.overlays.map(o => o.id + ':' + o.type).join();
    if (key === shape) return;
    shape = key;
    for (let i = binds.length - 1; i >= 0; i--) if (binds[i].el.closest('.ov-card')) binds.splice(i, 1);
    list.replaceChildren(...cfg.overlays.map(o => overlayCard(o.id, o.type, chooseLogo)));
  };
}

function overlayCard(id, type, chooseLogo) {
  const logo = type === 'logo', card = h('div', { class: 'ov-card', 'data-id': id }), body = h('div', { class: 'ov-body', id: 'ov-body-' + id });
  const when = fn => c => { const o = c.overlays.find(x => x.id === id); return !!o && fn(o); };
  const io = path => ({ get: () => valueAt(ovOf(id) || G.OVERLAY, path), put: v => patchOverlay(id, patchAt(path, v)), def: valueAt(G.OVERLAY, path) });
  const num = (path, label, fn, more) => rangeRow(body, Object.assign({ label: label, aria: label, range: RANGES['overlays.' + path], when: when(fn) }, io(path), more));
  const seg = (path, label, list, fn, more) => segRow(body, Object.assign({ label: label, seg: list, when: when(fn) }, io(path), more));
  // A choice whose words don't fit four or three across the control column.
  const choose = (path, label, list, fn, more) => {
    const d = Object.assign({ label: label, when: when(fn) }, io(path), more), sel = h('select', { class: 'field', 'aria-label': d.aria || label });
    sel.append(...list.map(o => h('option', { value: o[0], text: o[1] })));
    on(sel, 'change', () => d.put(sel.value));
    return mount(body, d, sel, { value: d.get, reset: d.put, sync(v) { sel.value = v; } });
  };
  const color = (path, label, aria, fn) => colorRow(body, Object.assign({ label: label, aria: aria, sub: true, when: when(fn) }, io(path)));
  const onOff = [[false, 'Off', 'Off'], [true, 'On', 'On']];

  /* header: disclosure, name, eye, menu */
  const disc = h('button', { class: 'ov-disc', type: 'button', 'aria-controls': body.id, html: ICON.chev });
  const name = h('input', { class: 'field ov-name', type: 'text', maxlength: 64, spellcheck: 'false', 'aria-label': 'Overlay name' });
  const eye = h('button', { class: 'ov-eye', type: 'button' });
  on(disc, 'click', () => { ovClosed[id] = !ovClosed[id]; refresh(); });
  on(name, 'input', () => patchOverlay(id, { name: name.value }));
  on(name, 'blur', () => { const o = ovOf(id); if (o) name.value = o.name; });
  on(eye, 'click', () => { const o = ovOf(id); if (o) patchOverlay(id, { visible: !o.visible }); });
  const move = d => {
    const l = cfg.overlays.slice(), i = l.findIndex(o => o.id === id), j = i + d;
    if (i < 0 || j < 0 || j >= l.length) return;
    l.splice(j, 0, l.splice(i, 1)[0]);
    setOverlays(l);
  };
  const menuBox = moreMenu('More for this overlay', 'Duplicate, move or delete', [
    ['Duplicate', () => {
      const o = ovOf(id), l = cfg.overlays.slice(), copy = Object.assign(clone(o), { id: '', name: (o.name + ' copy').slice(0, 64) });
      l.splice(l.indexOf(o) + 1, 0, copy);
      setOverlays(l);
    }],
    ['Move up', () => move(-1)], ['Move down', () => move(1)],
    ['Delete', () => {
      const o = ovOf(id), before = clone(cfg.overlays), tl = clone(cfg.timeline), n = tl.keyframes.filter(k => k.target === id).length;
      setOverlays(cfg.overlays.filter(x => x.id !== id));
      toast(o.name + ' deleted' + (n ? ', with its ' + n + (n === 1 ? ' keyframe' : ' keyframes') : '') + '.', { action: ['Undo', () => apply({ overlays: before, timeline: tl })] });
    }, 'is-danger']
  ]);
  const [, up, down] = menuBox.querySelectorAll('[role=menuitem]');
  card.append(h('div', { class: 'ov-head' }, [disc, name, eye, menuBox]), body);
  binds.push({ el: card, sync() {
    const o = ovOf(id);
    if (!o) return;
    const open = !ovClosed[id], i = cfg.overlays.indexOf(o);
    body.hidden = !open;
    disc.setAttribute('aria-expanded', String(open));
    disc.setAttribute('aria-label', (open ? 'Collapse ' : 'Expand ') + o.name);
    if (document.activeElement !== name && name.value !== o.name) name.value = o.name;
    eye.setAttribute('aria-label', (o.visible ? 'Hide ' : 'Show ') + o.name);
    eye.setAttribute('aria-pressed', String(!o.visible));
    if (eye.dataset.on !== String(o.visible)) { eye.dataset.on = String(o.visible); eye.innerHTML = o.visible ? ICON.eye : ICON.eyeOff; }
    card.classList.toggle('is-hidden', !o.visible);
    up.disabled = i === 0; down.disabled = i === cfg.overlays.length - 1;
  } });

  /* placement */
  segRow(body, Object.assign({ label: 'Attach', seg: [['screen', 'Screen', 'Screen'], ['ring', 'Ring', 'Ring'], ['surface', 'Surface', 'Surface']] }, io('attach'), {
    put: v => {
      const o = ovOf(id), r = MODE_RANGE[v];
      patchOverlay(id, { attach: v, distance: o.distance < r[0] || o.distance > r[1] ? MODE_DIST[v] : o.distance });
    },
    tip: 'Screen: in front of the globe, never turning. Ring: around it. Surface: on the globe, turning with it.' }));
  const at = m => o => o.attach === m, notAt = m => o => o.attach !== m;
  num('distance', 'Distance', at('screen'), { range: MODE_RANGE.screen, tip: 'From the globe\'s center, in globe radii. 0 is centered.' });
  num('distance', 'Radius', at('ring'), { range: MODE_RANGE.ring, aria: 'Ring radius', tip: 'In globe radii. 1 is on the rim.' });
  num('lat', 'Latitude', at('surface'));
  num('lon', 'Longitude', at('surface'));
  num('distance', 'Altitude', at('surface'), { range: MODE_RANGE.surface, tip: 'Height above the surface, in globe radii.' });
  num('angle', 'Angle', notAt('surface'), { tip: 'Degrees counterclockwise from the right. 90 is above.' });
  num('tilt', 'Tilt', at('ring'), { tip: '0 faces you. Higher tilts the ring into an ellipse that passes behind the globe.' });
  seg('follow', 'Follow', [['globe', 'Globe', 'Globe'], ['custom', 'Custom', 'Custom'], ['none', 'None', 'None']], at('ring'), { tip: 'Globe: the ring turns with the globe. Custom: at its own speed. None: it stays put.' });
  num('spinSpeed', 'Spin', o => o.attach === 'ring' && o.follow === 'custom', { sub: true, tip: 'Turns per minute. Negative turns the other way.' });
  if (!logo) seg('repeat', 'Repeat', onOff, at('ring'), { tip: 'Repeats the text around the whole ring.' });
  num('rotation', 'Rotation', notAt('ring'));

  /* size and opacity */
  const sizeRow = num('size', 'Size', () => true, { tip: logo ? 'Width, in globe radii.' : 'Height of the capital letters, in globe radii.' });
  const hint = h('span', { class: 'hint', 'data-ov': id });
  sizeRow.querySelector('.lbl').append(' ', hint);
  binds.push({ el: hint, sync: () => paintHint(hint) });
  num('opacity', 'Opacity', () => true);

  if (!logo) {
    /* text */
    const ta = h('textarea', { class: 'field ov-text', maxlength: 500, rows: 2, spellcheck: 'false', 'aria-label': 'Text' });
    on(ta, 'input', () => patchOverlay(id, { text: ta.value }));
    mount(body, { label: 'Text' }, ta, { value: () => (ovOf(id) || G.OVERLAY).text, sync(v) { if (document.activeElement !== ta && ta.value !== v) ta.value = v; } });
    const fsel = h('select', { class: 'field ov-font', 'aria-label': 'Font' });
    [['System', OVS.FONTS.filter(f => !f.pkg)], ['Web fonts', OVS.FONTS.filter(f => f.pkg)]].forEach(g => {
      fsel.append(h('optgroup', { label: g[0] }, g[1].map(f => h('option', { value: f.id, text: f.name }))));
    });
    on(fsel, 'change', () => {
      const f = OVS.FONTS.find(x => x.id === fsel.value), o = ovOf(id);
      if (f && o) patchOverlay(id, { font: f.id, weight: OVS.util.pickWeight(f, o.weight) });
    });
    const faceOf = o => OVS.util.fontFace(o.font, o.weight, o.italic, {});
    mount(body, { label: 'Font', def: G.OVERLAY.font }, fsel, {
      value: () => (ovOf(id) || G.OVERLAY).font, reset: v => io('font').put(v),
      sync(v) {
        fsel.value = v;
        const o = ovOf(id), f = o && faceOf(o);
        if (f && OVS.fontState(f.key) === 'loading') OVS.loadFont(f).then(() => refresh());   // settles once, so this never repeats
      }
    });
    const wsel = h('select', { class: 'field', 'aria-label': 'Weight' });
    on(wsel, 'change', () => patchOverlay(id, { weight: +wsel.value }));
    mount(body, { label: 'Weight', def: G.OVERLAY.weight }, wsel, {
      value: () => (ovOf(id) || G.OVERLAY).weight, reset: v => io('weight').put(v),
      sync(v) {
        const o = ovOf(id), f = OVS.FONTS.find(x => x.id === (o || G.OVERLAY).font);
        if (wsel.dataset.font !== f.id) {
          wsel.dataset.font = f.id;
          wsel.replaceChildren(...f.weights.map(w => h('option', { value: w, text: w + ' ' + WEIGHT_NAMES[w] })));
        }
        wsel.value = String(v);
      }
    });
    block(body, h('p', { class: 'note ov-font-note', text: 'Font didn\'t load, so a system font stands in.' }), when(o => OVS.fontState(faceOf(o).key) === 'failed'));
    seg('italic', 'Italic', onOff, () => true);
    num('letterSpacing', 'Spacing', () => true, { aria: 'Letter spacing', tip: 'Space between letters, in em.' });
    num('lineHeight', 'Line height', notAt('ring'));
    seg('align', 'Align', [['left', 'Left', 'Left'], ['center', 'Center', 'Center'], ['right', 'Right', 'Right']], notAt('ring'));
    seg('case', 'Case', [['none', 'None', 'None'], ['upper', 'ABC', 'Upper'], ['lower', 'abc', 'Lower'], ['title', 'Abc', 'Title']], () => true);
  } else {
    /* logo */
    buttonRow(body, { label: 'Logo', text: 'Choose SVG', run: () => chooseLogo(id) });
    const paste = more(body, 'Paste SVG code');
    const code = h('textarea', { class: 'field ov-text ov-code', spellcheck: 'false', 'aria-label': 'SVG code', placeholder: '<svg viewBox="0 0 24 24">…</svg>' });
    paste.append(code, on(h('button', { class: 'btn', type: 'button', text: 'Use this code' }), 'click', () => { if (useLogo(code.value, '', id)) code.value = ''; }));
    const report = h('p', { class: 'note ov-report' }), warns = h('div', { class: 'ov-warns' });
    const reportOf = o => {                                        // the report for the logo it was made for; a cleaned logo's own report is empty
      const r = ovReports[id];
      return r && r.svg === o.svg ? r : o.svg ? OVS.cleanReport(o.svg) : null;
    };
    block(body, [report, warns], when(o => { const r = reportOf(o); return !!r && (!!OVS.summary(r.removed) || r.warnings.length > 0); }), () => {
      const r = reportOf(ovOf(id));
      report.textContent = OVS.summary(r.removed);
      report.hidden = !report.textContent;
      const list = r.warnings;
      if (warns.dataset.k !== list.join('|')) { warns.dataset.k = list.join('|'); warns.replaceChildren(...list.map(w => h('p', { class: 'note', text: w }))); }
    });
    block(body, h('p', { class: 'note', text: 'Logo missing. Choose the SVG again.' }), when(o => !o.svg));
    choose('color', 'Color', [['original', 'Original'], ['mono', 'Mono'], ['fill', 'Fill']], () => true, { aria: 'Logo color', tip: "Original keeps the logo's own colors. Mono paints it in one color. Fill uses the fill below." });
  }

  /* effects */
  const filled = o => o.type === 'text' || o.color === 'fill';
  choose('fill.kind', 'Fill', [['solid', 'Solid'], ['theme', 'Theme'], ['gradient', 'Gradient']], filled, { tip: 'Theme uses the land dots color, so it follows theme changes.' });
  color('fill.color', 'Color', 'Fill color', o => filled(o) && o.fill.kind === 'solid');
  if (logo) color('fill.color', 'Tint', 'Logo tint', o => o.color === 'mono');
  gradientRow('', 'Fill gradient', 'light', io('fill.gradient'))(body, { when: when(o => filled(o) && o.fill.kind === 'gradient') });
  choose('outline.preset', 'Outline', [['none', 'None'], ['thin', 'Thin'], ['bold', 'Bold']].concat(logo ? [] : [['double', 'Double']]), () => true);
  color('outline.color', 'Color', 'Outline color', o => o.outline.preset !== 'none');
  choose('glow.preset', 'Glow', [['none', 'None'], ['soft', 'Soft'], ['neon', 'Neon'], ['under', 'Under']], () => true);
  color('glow.color', 'Color', 'Glow color', o => o.glow.preset !== 'none');
  return card;
}

/* ---------- the panel, section by section ---------- */
function buildPanel() {
  const onOff = [[true, 'On'], [false, 'Off']], showHide = [[true, 'Show'], [false, 'Hide']], solidClear = [[false, 'Solid'], [true, 'Clear']];
  const style = (...names) => c => names.indexOf(c.land.style) >= 0;
  const outlineOn = c => c.land.style !== 'dots' && (c.land.style === 'outline' || c.land.style === 'dotsOutline' || c.land.outline);
  const outlineRows = c => c.land.style !== 'outline' && outlineOn(c);
  const arcs = c => c.arcs.enabled, sun = c => c.light.enabled, air = c => c.atmosphere.enabled;
  const glassy = c => c.ocean.mode === 'glass', glassLand = c => c.land.style === 'solid' && c.land.fillMode === 'glass';
  const manual = c => c.light.enabled && c.light.mode === 'manual', timed = c => c.light.enabled && c.light.mode === 'time';
  // hidden markers can still be the places arcs run between, so their count and placement stay in reach then
  const dotsShown = c => c.markers.show, anchors = c => c.arcs.enabled && c.arcs.source === 'markers', placed = c => c.markers.show || anchors(c);

  kfCard = h('section', { class: 'kf-card', id: 'kf-card', 'aria-labelledby': 'kf-title', hidden: true });
  placeKfCard();

  section('Templates', () => (tpl.status === 'ready' ? [tpl.items.length + ' saved', true] : tpl.status === 'zip' ? ['Zip', false] : ['', false]), [
    { custom: templatesRows }
  ]);

  section('Globe', null, [
    { custom: motionRow },
    { k: 'globe.preview', label: 'Preview', seg: onOff, tip: 'On: the globe turns and animates by itself. Off: it holds still until someone hovers or drags it.' },
    { k: 'globe.scale', label: 'Scale' },
    { k: 'globe.latitude', label: 'Latitude' },
    { k: 'globe.longitude', label: 'Longitude' },
    { custom: parent => mount(parent, { label: 'View', when: c => c.timeline.enabled, tip: 'With a timeline, turning the globe no longer changes the designed view.' },
      on(h('button', { class: 'btn', id: 'view-use', type: 'button', text: 'Use current view', title: 'Make the way the globe faces now the designed view.' }), 'click', () => {
        const v = globe.getView(), lon = ((v.longitude + 180) % 360 + 360) % 360 - 180;
        apply({ globe: { latitude: +v.latitude.toFixed(1), longitude: +lon.toFixed(1) } });
      }), { value: () => 0, sync() {} }) },
    { k: 'globe.grid', label: 'Grid', seg: showHide },
    { k: 'colors.grid', label: 'Color', aria: 'Grid color', sub: true, when: c => c.globe.grid },
    { k: 'globe.gridWidth', label: 'Width', aria: 'Grid width', sub: true, when: c => c.globe.grid },
    { k: 'globe.gridBack', label: 'Far side', aria: 'Grid on the far side', sub: true, when: c => c.globe.grid, tip: 'How strongly grid lines on the far side show through the globe.' },
    { k: 'ocean.mode', label: 'Ocean', seg: [['solid', 'Solid'], ['glass', 'Glass'], ['clear', 'Clear']], tip: 'Glass shows the far side of the globe through a tinted, blurred ocean. With a clear background it blurs the page behind it too.' },
    { k: 'colors.ocean', label: 'Color', aria: 'Ocean color', sub: true, when: c => c.ocean.mode === 'solid' },
    { k: 'colors.ocean', label: 'Tint', aria: 'Glass tint', sub: true, when: glassy },
    { k: 'ocean.opacity', label: 'Opacity', aria: 'Glass opacity', sub: true, when: glassy, tip: 'How strongly the tint covers what is behind the glass.' },
    { k: 'ocean.blur', label: 'Blur', aria: 'Glass blur', sub: true, when: glassy, tip: 'How much the far side, and the page behind a clear background, is blurred.' },
    { k: 'ocean.edge', label: 'Edge', aria: 'Glass edge', sub: true, when: glassy, tip: 'A thin bright rim around the glass.' }
  ]);

  const solid = c => !c.globe.backgroundTransparent, K = c => c.container;
  section('Container and background', c => [containerName(c), framed(c)], [
    { k: 'globe.backgroundTransparent', label: 'Background', seg: solidClear, tip: 'Solid: the component paints its own box. Clear: the page behind it shows through.' },
    { k: 'colors.background', label: 'Color', aria: 'Background color', sub: true, when: solid },
    { k: 'container.radius', label: 'Corners', aria: 'Corner radius', sub: true, when: solid, tip: 'Rounds the corners of the box.' },
    { label: 'Behind', aria: 'Preview behind', sub: true, seg: [['checker', 'Checker', 'Checkerboard'], ['sample', 'Sample', 'Sample page']], when: c => !solid(c),
      get: () => previewBehind, put: v => { previewBehind = v; refresh(); }, tip: 'Only for judging the design here: what shows through a clear background.' },
    { k: 'container.width', label: 'Width', seg: [['responsive', 'Fill', 'Responsive: fills the space the page gives it'], ['fixed', 'Fixed']], tip: 'Fill is responsive: the box takes whatever space the page gives it. Fixed is a set number of pixels.' },
    { k: 'container.widthPx', label: 'Pixels', aria: 'Width in pixels', sub: true, slider: [240, 1920, 1], when: c => K(c).width === 'fixed' },
    { k: 'container.height', label: 'Height', seg: [['responsive', 'Fill', 'Responsive: fills the space the page gives it'], ['aspect', 'Aspect'], ['fixed', 'Fixed']], tip: 'Fill is responsive. Aspect keeps a ratio of width to height, such as 16:9. Fixed is a set number of pixels.' },
    { custom: aspectRows, when: c => K(c).height === 'aspect' },
    { k: 'container.heightPx', label: 'Pixels', aria: 'Height in pixels', sub: true, slider: [240, 1200, 1], when: c => K(c).height === 'fixed' },
    { k: 'container.position', label: 'Position', seg: [['relative', 'Relative'], ['fixed', 'Fixed']], tip: 'Relative: the globe is placed against the middle of the box, so it follows a responsive box. Fixed: its center sits at set pixels from the top-left corner.' },
    { k: 'globe.offsetX', label: 'X', aria: 'Position X', sub: true, when: c => K(c).position === 'relative' },
    { k: 'globe.offsetY', label: 'Y', aria: 'Position Y', sub: true, when: c => K(c).position === 'relative' },
    { k: 'container.x', label: 'X', aria: 'X in pixels', sub: true, slider: [0, 1600, 1], when: c => K(c).position === 'fixed', tip: 'Pixels from the left edge of the box to the globe\'s center.' },
    { k: 'container.y', label: 'Y', aria: 'Y in pixels', sub: true, slider: [0, 1000, 1], when: c => K(c).position === 'fixed', tip: 'Pixels from the top edge of the box to the globe\'s center.' },
    { k: 'globe.fit', label: 'Fit', seg: [['cover', 'Cover'], ['contain', 'Contain']], tip: 'Cover sizes the globe from the longer side of its box, so it is cropped. Contain keeps all of it in view.' }
  ]);

  section('Interaction', null, [
    { k: 'interaction.direction', label: 'Rotation', seg: [[-1, '‹', 'Rotate left'], [1, '›', 'Rotate right']] },
    { k: 'interaction.speed', label: 'Speed', aria: 'Rotation speed' },
    { k: 'interaction.smoothing', label: 'Smoothing' },
    { k: 'interaction.drag', label: 'Drag', seg: onOff, tip: 'Whether visitors can drag the globe, or turn it with the arrow keys.' },
    { k: 'interaction.dragSpeed', label: 'Drag speed', sub: true, when: c => c.interaction.drag },
    { k: 'interaction.onHover', label: 'On hover', seg: [['stop', 'Stop'], ['rotate', 'Rotate']] }
  ]);

  section('Land', c => [styleName(c.land.style), true], [
    { custom: tilesRow },
    { k: 'land.density', label: 'Density', when: c => c.land.style !== 'outline' && c.land.style !== 'solid' },
    { k: 'land.detail', label: 'Detail', tip: 'How finely the coastline is traced.' },
    { k: 'land.dotSize', label: 'Dot size', when: style('dots', 'dotsOutline') },
    { k: 'land.halftoneScale', label: 'Dot size', when: style('halftone') },
    { k: 'land.halftoneSource', label: 'Shade by', seg: [['view', 'View'], ['light', 'Sun']], when: style('halftone'), tip: 'View: dots shrink towards the edge of the globe. Sun: they shrink towards the night side.' },
    { k: 'land.hexGap', label: 'Gap', when: style('hex') },
    { k: 'land.hatchAngle', label: 'Angle', when: style('hatch') },
    { k: 'land.contourRelief', label: 'Relief', when: style('contour'), tip: 'How far the contour lines wander from the shape of the coast.' },
    { k: 'land.lineWidth', label: 'Line width', when: style('hatch', 'contour', 'mesh') },
    { k: 'colors.dots', label: 'Dots', aria: 'Dots color', when: style('dots', 'dotsOutline', 'halftone') },
    { k: 'colors.dots', label: 'Lines', aria: 'Line color', when: style('hatch', 'contour', 'mesh') },
    { k: 'colors.fill', label: 'Land fill', aria: 'Land fill color', when: style('solid', 'hex') },
    { k: 'land.fillMode', label: 'Fill', seg: [['solid', 'Solid'], ['glass', 'Glass']], when: style('solid'), tip: 'Glass lets the far side show through the land, blurred, with the fill color laid over it.' },
    { k: 'land.glassOpacity', label: 'Opacity', aria: 'Land glass opacity', sub: true, when: glassLand, tip: 'How strongly the fill color covers what is under the glass.' },
    { k: 'land.glassBlur', label: 'Blur', aria: 'Land glass blur', sub: true, when: glassLand, tip: 'How much what lies under the land is blurred.' },
    { label: 'Outline', seg: showHide, def: true, when: c => c.land.style !== 'outline',
      get: () => (cfg.land.style === 'dots' ? false : cfg.land.style === 'dotsOutline' ? true : cfg.land.outline),
      put: v => {                                                  // on the two dot styles, the outline is what tells them apart
        if (cfg.land.style === 'dots' && v) apply({ land: { style: 'dotsOutline' } });
        else if (cfg.land.style === 'dotsOutline' && !v) apply({ land: { style: 'dots' } });
        else setValue('land.outline', v);
      } },
    { k: 'colors.outline', label: 'Color', aria: 'Outline color', sub: true, when: outlineRows },
    { k: 'land.outlineWidth', label: 'Width', aria: 'Outline width', sub: true, when: outlineRows },
    { k: 'colors.outline', label: 'Outline', aria: 'Outline color', when: style('outline') },
    { k: 'land.outlineWidth', label: 'Width', aria: 'Outline width', when: style('outline') },
    { k: 'globe.backside', label: 'Far side', aria: 'Land on the far side', tip: 'How much land on the far side shows through the globe.' }
  ]);

  section('Overlays', c => [c.overlays.length ? String(c.overlays.length) : 'None', c.overlays.length > 0], [
    { custom: overlaysRows }
  ]);

  section('Markers', c => (c.markers.show ? [String(c.markers.count), true] : ['Hidden', false]), [
    { k: 'markers.show', label: 'Markers', seg: showHide },
    { note: 'The arcs still run between these hidden markers.', when: c => !c.markers.show && anchors(c) },
    { k: 'colors.markers', label: 'Color', aria: 'Marker color', when: dotsShown },
    { k: 'markers.count', label: 'Count', aria: 'Marker count', when: placed },
    { k: 'markers.source', label: 'Place at', seg: [['cities', 'Cities'], ['random', 'Random']], when: placed },
    { label: 'Positions', text: 'Shuffle', when: c => placed(c) && c.markers.source === 'random', run: () => setValue('markers.seed', 1 + Math.floor(Math.random() * 9998)) },
    { k: 'markers.size', label: 'Size', aria: 'Marker size', when: dotsShown },
    { k: 'markers.pulse', label: 'Pulse', aria: 'Marker pulse', seg: onOff, when: dotsShown },
    { note: 'Markers pulse while Preview is on, or while the pointer is over the globe.', when: c => c.markers.show && c.markers.pulse && !c.globe.preview }
  ]);

  section('Arcs', c => [c.arcs.enabled ? 'On' : 'Off', c.arcs.enabled], [
    { k: 'arcs.enabled', label: 'Arcs', seg: onOff },
    { note: 'Arcs travel while Preview is on, or while the pointer is over the globe. Until then they rest as still lines.', when: c => c.arcs.enabled && !c.globe.preview },
    { k: 'arcs.count', label: 'Count', aria: 'Arc count', when: arcs },
    { k: 'arcs.speed', label: 'Speed', aria: 'Arc speed', when: arcs },
    { k: 'arcs.height', label: 'Height', aria: 'Arc height', when: arcs },
    { k: 'arcs.width', label: 'Width', aria: 'Arc width', when: arcs },
    { k: 'arcs.trail', label: 'Trail', aria: 'Arc trail', when: arcs, tip: 'Length of the fading tail behind each moving head.' },
    { k: 'arcs.path', label: 'Path', aria: 'Arc path', when: arcs, tip: 'How much of the whole route stays visible under the tail.' },
    { k: 'colors.arcStart', label: 'Start color', when: arcs },
    { k: 'colors.arcEnd', label: 'End color', when: arcs },
    { k: 'arcs.endpoint', label: 'Ends', aria: 'Arc ends', seg: [['pulse', 'Pulse'], ['dot', 'Dot'], ['none', 'None']], when: arcs },
    { k: 'arcs.source', label: 'Connect', aria: 'Arcs connect', seg: [['markers', 'Markers'], ['cities', 'Cities']], when: arcs, tip: 'Markers: arcs run between the markers on the globe. Cities: between cities picked at random.' },
    { k: 'arcs.loop', label: 'Loop', aria: 'Arc loop', seg: onOff, when: arcs, tip: 'On: arcs keep launching. Off: each arc is drawn once and stays.' }
  ]);

  section('Light', c => [c.light.enabled ? (c.light.mode === 'time' ? 'Time of day' : 'Manual') : 'Off', c.light.enabled], [
    { k: 'light.enabled', label: 'Sun', seg: onOff },
    { k: 'light.mode', label: 'Mode', seg: [['manual', 'Manual'], ['time', 'Time of day']], when: sun, tip: 'Manual: the light is fixed to your view. Time of day: the sun sits where it really is for a date and time, and turns with the globe.' },
    { custom: sunPadRow, when: manual },
    { k: 'light.azimuth', label: 'Azimuth', when: manual },
    { k: 'light.elevation', label: 'Elevation', when: manual },
    { custom: momentRows, when: timed },
    { custom: transportRow, when: timed },
    { k: 'light.duration', label: 'Duration', aria: 'Day duration', slider: [5, 300, 1], when: timed, tip: 'Seconds for one full day and night.' },
    { custom: speedRow, when: timed },
    { k: 'light.direction', label: 'Direction', aria: 'Day direction', seg: [[1, 'Forward'], [-1, 'Reverse']], when: timed },
    { k: 'light.lock', label: 'Camera', seg: [[false, 'Free'], [true, 'Lock to sun']], when: timed, tip: 'Lock to sun keeps the day side facing you while the Earth turns beneath it.' },
    { custom: readoutRow, when: timed },
    { k: 'light.intensity', label: 'Intensity', aria: 'Light intensity', when: sun },
    { k: 'light.ambient', label: 'Ambient', when: sun, tip: 'How bright the night side stays.' },
    { k: 'light.softness', label: 'Softness', aria: 'Light softness', when: sun, tip: 'Width of the band between day and night.' },
    { k: 'light.colorMode', label: 'Light color', seg: [['solid', 'Solid'], ['gradient', 'Gradient']], when: sun, tip: 'Gradient: the light changes color from where the sun is overhead out to the edge of night.' },
    { k: 'colors.light', label: 'Color', aria: 'Light color', sub: true, when: c => c.light.enabled && c.light.colorMode === 'solid' },
    { custom: gradientRow('light.gradient', 'Light gradient', 'light'), when: c => c.light.enabled && c.light.colorMode === 'gradient' },
    { k: 'light.shadowMode', label: 'Shadow', seg: [['flat', 'Flat'], ['gradient', 'Gradient']], when: sun, tip: 'Flat: the night side is a plain grey set by Ambient. Gradient: it shades through a color ramp, as bright as Ambient allows.' },
    { custom: gradientRow('light.shadowGradient', 'Shadow gradient', 'shadow'), when: c => c.light.enabled && c.light.shadowMode === 'gradient' },
    { k: 'light.sheen', label: 'Sheen', seg: onOff, when: sun, tip: 'A soft glint on the water and along the lit edge.' },
    { k: 'light.cityLights', label: 'City lights', seg: onOff, when: sun, tip: 'Warm points of light on the night side.' },
    { k: 'colors.cityLights', label: 'Color', aria: 'City lights color', sub: true, when: c => c.light.enabled && c.light.cityLights }
  ]);

  section('Atmosphere', c => [c.atmosphere.enabled ? 'On' : 'Off', c.atmosphere.enabled], [
    { k: 'atmosphere.enabled', label: 'Atmosphere', seg: onOff },
    { k: 'colors.glow', label: 'Glow color', when: air },
    { k: 'atmosphere.gradient', label: 'Gradient', seg: onOff, when: air, tip: 'Fades from an inner color at the rim to the glow color further out.' },
    { k: 'colors.glowInner', label: 'Inner color', sub: true, when: c => c.atmosphere.enabled && c.atmosphere.gradient },
    { k: 'atmosphere.intensity', label: 'Intensity', aria: 'Atmosphere intensity', when: air },
    { k: 'atmosphere.thickness', label: 'Thickness', aria: 'Atmosphere thickness', when: air },
    { k: 'atmosphere.softness', label: 'Softness', aria: 'Atmosphere softness', when: air, tip: 'How gently the glow fades into the background.' },
    { k: 'atmosphere.underGlow', label: 'Under glow', seg: onOff, when: air, tip: 'A pool of light behind and beneath the globe.' },
    { k: 'atmosphere.respectSun', label: 'Respect sun', seg: onOff, when: air, tip: 'Brightens the glow on the day side and dims it on the night side.' },
    { note: 'Respect sun shows once the sun is on, under Light.', when: c => c.atmosphere.enabled && c.atmosphere.respectSun && !c.light.enabled }
  ]);

  // The flare: a glow outside the globe's edge with a motion of its own. Rows show only for the motion they belong to;
  // the one slider that every motion reads differently (flare.detail) is five rows, each under its motion's name for it.
  const flare = c => c.flare.enabled, moves = c => c.flare.enabled && c.flare.motion !== 'none';
  const motion = (...names) => c => c.flare.enabled && names.indexOf(c.flare.motion) >= 0;
  const sunWind = c => c.flare.respectSun && c.light.enabled;       // the sun sets the wind's direction
  const MOTIONS = [['none', 'Still'], ['flicker', 'Flicker'], ['breathe', 'Breathe'], ['solar', 'Solar flare'], ['aurora', 'Aurora'], ['wind', 'Solar wind'], ['pulse', 'Pulse rings']];
  const detail = (name, label, tip) => ({ k: 'flare.detail', label: label, aria: 'Flare ' + label.toLowerCase(), when: motion(name), tip: tip });
  section('Atmospheric Flare', c => [c.flare.enabled ? MOTIONS.find(m => m[0] === c.flare.motion)[1] : 'Off', c.flare.enabled], [
    { k: 'flare.enabled', label: 'Flare', seg: onOff, tip: 'A glow that stops at the globe\'s edge and never shades inside it.' },
    { note: 'Atmosphere also shades inside the globe\'s edge. For a clean center with this ocean, switch Atmosphere off.', when: c => c.flare.enabled && c.atmosphere.enabled && c.ocean.mode !== 'solid' },
    { k: 'colors.flare', label: 'Flare color', when: flare },
    { k: 'flare.gradient', label: 'Gradient', aria: 'Flare gradient', seg: onOff, when: flare, tip: 'Fades from an inner color at the rim to the flare color further out.' },
    { k: 'colors.flareInner', label: 'Inner color', aria: 'Flare inner color', sub: true, when: c => c.flare.enabled && (c.flare.gradient || c.flare.motion === 'aurora') },
    { k: 'flare.intensity', label: 'Intensity', aria: 'Flare intensity', when: flare },
    { k: 'flare.thickness', label: 'Thickness', aria: 'Flare thickness', when: flare },
    { k: 'flare.softness', label: 'Softness', aria: 'Flare softness', when: flare, tip: 'How gently the glow fades into the background.' },
    { k: 'flare.underGlow', label: 'Under glow', aria: 'Flare under glow', seg: onOff, when: flare, tip: 'A pool of light beneath the globe, cut off at its edge.' },
    { k: 'flare.respectSun', label: 'Respect sun', aria: 'Flare respect sun', seg: onOff, when: flare, tip: 'Brightens the glow on the day side and dims it on the night side.' },
    { note: 'Respect sun shows once the sun is on, under Light.', when: c => c.flare.enabled && c.flare.respectSun && !c.light.enabled },
    { k: 'flare.motion', label: 'Motion', aria: 'Flare motion', menu: MOTIONS, when: flare, tip: 'How the flare moves.' },
    { k: 'flare.strength', label: 'Strength', aria: 'Flare strength', when: moves, tip: 'How much happens. At 0 the flare holds still.' },
    { k: 'flare.speed', label: 'Speed', aria: 'Flare speed', when: moves },
    detail('flicker', 'Unevenness', 'At 0 the whole ring flickers as one flame. At 1 each stretch of the ring flickers by itself.'),
    detail('solar', 'Rays', 'How far the long streamers stand out from the corona.'),
    detail('aurora', 'Curtains', 'How many curtains, and how fine.'),
    detail('wind', 'Streaks', 'How strongly the tail is streaked.'),
    detail('pulse', 'Rings', 'How many rings are in flight at once: 1 to 4.'),
    { k: 'flare.eruptions', label: 'Eruptions', when: motion('solar'), tip: 'How often one starts: never at 0, about one a second at 1.' },
    { k: 'flare.eruptionSize', label: 'Eruption size', when: motion('solar'), tip: 'How far the largest reach beyond the edge.' },
    { k: 'flare.angle', label: 'Direction', aria: 'Wind direction', when: c => motion('wind')(c) && !sunWind(c), tip: 'Where the wind blows to, in degrees: 0 is up, 90 to the right.' },
    { note: 'The wind blows away from the sun.', when: c => motion('wind')(c) && sunWind(c) },
    { label: 'Pattern', text: 'Shuffle', when: motion('solar', 'aurora', 'wind'), run: () => setValue('flare.seed', 1 + Math.floor(Math.random() * 9998)) },
    { note: 'The flare moves while Preview is on, or while the pointer is over the globe.', when: c => moves(c) && !c.globe.preview }
  ]);

  section('Colors', c => [themeName(c.theme), true], [
    { custom: themesRow },
    { custom: saveThemeRow },
    { more: 'All colors', open: true, rows: [
      { k: 'colors.background', label: 'Background' },
      { k: 'colors.ocean', label: 'Ocean' },
      { k: 'colors.dots', label: 'Land dots', tip: 'Also colors hatched, contour and wireframe lines.' },
      { k: 'colors.fill', label: 'Land fill' },
      { k: 'colors.outline', label: 'Outline' },
      { k: 'colors.grid', label: 'Grid' },
      { k: 'colors.markers', label: 'Markers' },
      { k: 'colors.arcStart', label: 'Arc start' },
      { k: 'colors.arcEnd', label: 'Arc end' },
      { k: 'colors.glow', label: 'Glow' },
      { k: 'colors.glowInner', label: 'Glow inner' },
      { k: 'colors.flare', label: 'Flare' },
      { k: 'colors.flareInner', label: 'Flare inner' },
      { k: 'colors.light', label: 'Sun light' },
      { k: 'colors.cityLights', label: 'City lights' }
    ] }
  ]);
}

/* ---------- messages ---------- */
function toast(text, o) {
  const act = o && o.action, t = h('div', { class: 'toast' + (act ? '' : ' is-plain') }, h('span', { text: text }));
  if (act) {
    if (act[0] === 'Undo') {                                         // only the latest step can be undone
      for (const old of toasts.querySelectorAll('[data-undo]')) old.remove();
      t.dataset.undo = '1';
    }
    t.append(on(h('button', { class: 'btn', type: 'button', text: act[0] }), 'click', () => { t.remove(); act[1](); }));
  }
  toasts.append(t);
  while (toasts.children.length > 3) toasts.firstChild.remove();
  setTimeout(() => t.remove(), act ? 8000 : 3200);
  return t;
}
function onStatus(s) {
  $('stage-note').classList.toggle('is-gone', s.state !== 'loading');
  const box = $('problem');
  if (s.state !== 'error') {
    box.hidden = true;
    if (s.state === 'ready' && s.message) toast(s.message);
    return;
  }
  const noRetry = s.detail === 'webgl2' || s.detail === 'context';
  box.replaceChildren(
    h('h2', { text: s.detail === 'webgl2' ? 'This browser cannot draw the globe' : s.detail === 'context' ? 'The graphics were interrupted' : 'The globe has no land to draw' }),
    h('p', { text: s.message })
  );
  if (!noRetry) {
    if (s.detail) box.append(h('p', null, h('code', { text: s.detail })));
    box.append(on(h('button', { class: 'btn is-primary', type: 'button', text: 'Try again' }), 'click', () => globe.retry()));
  }
  box.hidden = false;
}
let viewBinds = [], viewTimer = 0;
function onView(lat, lon) {
  if (cfg.timeline.enabled) return;                                // with a timeline the designed view is set in the panel, not by turning the globe
  cfg.globe.latitude = lat; cfg.globe.longitude = lon;
  if (!panel.classList.contains('is-hidden')) for (const b of viewBinds) b.sync();
  clearTimeout(viewTimer);
  viewTimer = setTimeout(() => { if (globe) writeLink(); }, 700);   // once the globe comes to rest, the link remembers where
}
function onEngineChange(patch) {
  const finished = !!(patch.light && patch.light.animate === false && cfg.light.animate);
  merge(cfg, patch);
  refresh();
  saveSoon();
  if (finished) toast('The day is over. Loop is off, so the sun stopped there.');
}

/* ---------- the stage frame: the component's box, sized as the design says ---------- */
// Designer-only state, never part of the config.
let previewBehind = 'checker', deviceView = 'fill', aspectCustom = false, panelInset = { right: 0, bottom: 0 }, frameCss = null;
const DEVICES = { desktop: [1440, 900, 'Desktop'], tablet: [834, 1112, 'Tablet'], mobile: [390, 844, 'Mobile'] };
const framed = c => c.container.width !== 'responsive' || c.container.height !== 'responsive';
function containerName(c) {
  const k = c.container;
  if (!framed(c)) return 'Responsive';
  if (k.width === 'fixed' && k.height === 'fixed') return k.widthPx + ' × ' + k.heightPx;
  return (k.width === 'fixed' ? k.widthPx + ' px' : 'Full') + ' × ' + (k.height === 'fixed' ? k.heightPx + ' px' : k.height === 'aspect' ? ratioName(k.aspect) : 'Full');
}
// The box to show, in CSS pixels before scaling, or null when the globe simply fills the stage.
function frameSize(c, freeW, freeH) {
  const k = c.container, m = 48;
  if (!framed(c)) {
    const d = DEVICES[deviceView];
    return d ? { w: d[0], h: d[1], label: d[2] + ' · ' + d[0] + ' × ' + d[1] + ' px' } : null;
  }
  const w = k.width === 'fixed' ? k.widthPx : Math.max(120, freeW - 2 * m);
  const h = k.height === 'fixed' ? k.heightPx : k.height === 'aspect' ? w / k.aspect : Math.max(120, freeH - 2 * m - 24);
  const label = k.width === 'fixed' && k.height === 'fixed' ? k.widthPx + ' × ' + k.heightPx + ' px'
    : k.height === 'aspect' ? ratioName(k.aspect) + (k.width === 'fixed' ? ' · ' + k.widthPx + ' px wide' : '')
    : containerName(c);
  return { w: w, h: Math.round(h), label: label };
}
function placeFrame(animate) {
  const fr = $('stage-frame'), lab = $('frame-label');
  const freeW = stage.clientWidth - panelInset.right, freeH = stage.clientHeight - panelInset.bottom;
  const size = frameSize(cfg, freeW, freeH);
  const round = !cfg.globe.backgroundTransparent && cfg.container.radius > 0 ? 'border-radius:' + cfg.container.radius + 'px;overflow:hidden;' : '';
  stage.classList.toggle('is-framed', !!size);
  let css = round;
  if (size) {
    const k = Math.max(0.05, Math.min(1, (freeW - 96) / size.w, (freeH - 120) / size.h));
    const left = Math.round((freeW - size.w * k) / 2), top = Math.round((freeH - 24 - size.h * k) / 2);
    css += 'left:' + left + 'px;top:' + top + 'px;width:' + size.w + 'px;height:' + size.h + 'px;transform:scale(' + k.toFixed(4) + ')';
    lab.textContent = size.label + (k < 0.995 ? ' · shown at ' + Math.round(k * 100) + '%' : '');
    lab.style.left = Math.round(left + size.w * k / 2) + 'px';
    lab.style.top = Math.round(top + size.h * k + 8) + 'px';
  }
  lab.hidden = !size;
  if (globe) globe.setInset(size ? {} : panelInset, animate);
  if (css === frameCss) return;
  frameCss = css;
  fr.style.cssText = css;                                          // the engine draws the laid-out box, so a scale alone needs no resize
}
function stageTools() {
  const box = h('div', { class: 'seg', role: 'radiogroup', 'aria-label': 'Preview size' });
  [['fill', 'Fill'], ['desktop', 'Desktop'], ['tablet', 'Tablet'], ['mobile', 'Mobile']].forEach(o => {
    const inp = h('input', { type: 'radio', name: 'device-view', 'aria-label': o[1] + ' preview' });
    inp.checked = o[0] === deviceView;
    on(inp, 'change', () => { if (inp.checked) { deviceView = o[0]; refresh(); } });
    box.append(h('label', { title: o[0] === 'fill' ? 'The globe fills the stage' : 'Preview a responsive box at ' + DEVICES[o[0]][0] + ' × ' + DEVICES[o[0]][1] + ' px' }, [inp, o[1]]));
  });
  $('stage-tools').append(box);
}
function aspectRows(parent, def) {
  const preset = v => RATIOS.find(r => Math.abs(r[0] - v) < 0.001);
  const sel = h('select', { class: 'field', 'aria-label': 'Aspect ratio' });
  RATIOS.forEach(r => sel.append(h('option', { value: String(r[0]), text: r[1] })));
  sel.append(h('option', { value: 'custom', text: 'Custom' }));
  on(sel, 'change', () => {
    if (sel.value === 'custom') { aspectCustom = true; refresh(); return; }
    aspectCustom = false;
    setValue('container.aspect', +sel.value);
  });
  mount(parent, { label: 'Ratio', aria: 'Aspect ratio', sub: true, k: 'container.aspect', when: def.when }, sel, {
    value: () => cfg.container.aspect,
    reset: v => { aspectCustom = false; setValue('container.aspect', v); },
    sync(v) { const p = preset(v); sel.value = aspectCustom || !p ? 'custom' : String(p[0]); }
  });
  rangeRow(parent, { k: 'container.aspect', label: 'Width ÷ height', aria: 'Custom aspect ratio', sub: true, slider: [0.5, 3, 0.01],
    when: c => def.when(c) && (aspectCustom || !preset(c.container.aspect)) });
}

/* ---------- templates: saved designs in animated.globe\templates\, or a zip when the browser cannot write there ---------- */
// Built-in starting points: a theme plus the settings that make the look. Everything else stays at its default.
// A neutral mark drawn for this tool, for Logo Orbit: a planet and its moon. It is already as the cleaner leaves it.
const SAMPLE_LOGO = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><circle cx="24" cy="24" r="10" fill="#FFFFFF"/><ellipse cx="24" cy="24" rx="21" ry="8" fill="none" stroke="#FFFFFF" stroke-width="2.5" transform="rotate(-24 24 24)"/><circle cx="43.2" cy="15.5" r="3.5" fill="#FFFFFF"/></svg>';
function builtIn(id, name, themeId, patch) {
  const c = clone(DEF);
  merge(c, { theme: themeId, colors: clone(THEMES.find(t => t.id === themeId).colors) });
  merge(c, patch);
  return { id: id, name: name, config: G.sanitize(c) };
}
const BUILT_IN_TEMPLATES = [
  builtIn('minimal-mono', 'Minimal Mono', 'mono', {
    land: { style: 'dotsOutline', outline: true, density: 0.9, dotSize: 0.35 }, globe: { gridWidth: 0.75, preview: true }, interaction: { speed: 0.2 } }),
  builtIn('night-lights', 'Night Lights', 'noir', {
    land: { style: 'dots', outline: false },
    light: { enabled: true, mode: 'time', now: true, cityLights: true, ambient: 0.08, softness: 0.18, shadowMode: 'gradient', shadowGradient: 'dusk' },
    atmosphere: { enabled: true, intensity: 0.8 } }),
  builtIn('glass-orb', 'Glass Orb', 'orbit', {
    ocean: { mode: 'glass', opacity: 0.3, blur: 0.7, edge: 0.45 },
    land: { style: 'solid', fillMode: 'glass', glassOpacity: 0.55, glassBlur: 0.3, outline: true },
    globe: { grid: true, gridBack: 0.5, backside: 0.35, preview: true },
    light: { enabled: true, mode: 'manual', azimuth: 305, elevation: 25, ambient: 0.25, colorMode: 'gradient', gradient: 'twilight' },
    atmosphere: { enabled: true, intensity: 0.7 } }),
  builtIn('network', 'Network', 'cyber', {
    land: { style: 'dots', outline: false }, markers: { show: true, count: 60, pulse: true },
    arcs: { enabled: true, count: 14, loop: true }, globe: { preview: true } }),
  builtIn('blueprint', 'Blueprint', 'blueprint', {
    land: { style: 'hatch', hatchAngle: 45 }, globe: { grid: true, gridWidth: 1 }, markers: { show: false } }),
  builtIn('brand-reveal', 'Brand Reveal', 'noir', {
    land: { style: 'dots', outline: false }, globe: { fit: 'contain', scale: 0.6, preview: true }, interaction: { speed: 0.15 }, atmosphere: { enabled: true, intensity: 0.6 },
    overlays: [{ id: 'brand', name: 'Brand line', attach: 'ring', text: 'Your brand, everywhere', case: 'upper', letterSpacing: 0.2, weight: 500, size: 0.1, distance: 1.3, tilt: 12,
      follow: 'custom', spinSpeed: 0.15, repeat: true, fill: { kind: 'theme' } }],
    timeline: { enabled: true, play: 'once', intro: 'zoomIn',
      keyframes: GlobeLib.introKeyframes('zoomIn', DEF).concat([{ type: 'overlayFadeIn', target: 'brand', at: 1.2, dur: 1.2, ease: 'easeOut' }]) } }),
  builtIn('logo-orbit', 'Logo Orbit', 'orbit', {
    land: { style: 'dots', outline: false }, globe: { fit: 'contain', scale: 0.6, preview: true }, interaction: { speed: 0.2 }, markers: { show: false },
    overlays: [{ id: 'mark', type: 'logo', name: 'Mark', attach: 'ring', svg: SAMPLE_LOGO, color: 'mono', fill: { color: '#FFFFFF' }, size: 0.22, distance: 1.35, tilt: 24,
      follow: 'custom', spinSpeed: 0.6, glow: { preset: 'soft', color: '#8E7CFF' } }],
    timeline: { enabled: true, play: 'loop', delayPause: 2, keyframes: [
      { type: 'overlayFadeIn', target: 'mark', at: 0.2, dur: 1.2, ease: 'easeOut' },
      { type: 'zoom', at: 0, dur: 4, ease: 'easeInOut', from: { scale: 'design' }, to: { scale: { rel: 1.08 } } },
      { type: 'zoom', at: 4, dur: 4, ease: 'easeInOut', to: { scale: 'design' } },
      { type: 'overlayFadeOut', target: 'mark', at: 7, dur: 1, ease: 'easeIn' }] } })
];
const PICKER_NOTE = 'Saving straight into the folder needs Chrome or Edge, opened from http://localhost. Templates download as a zip instead.';
// status: none (no folder chosen yet), prompt (a folder is remembered but needs permission again), ready, zip (the fallback)
const tpl = { handle: null, status: 'none', items: [], urls: [], reported: '', from: null, dlg: null, render: null, wrong: '' };
const hasPicker = () => typeof window.showDirectoryPicker === 'function';
const store = () => GlobeLib.templateStore(tpl.handle);
const reasonOf = e => String((e && e.message) || e || 'unknown error').replace(/[.\s]+$/, '');
const unreachableErr = e => !!e && /^(NotFoundError|NotAllowedError|SecurityError|InvalidStateError)$/.test(e.name);

// The chosen folder is remembered in IndexedDB, so it is still connected after a reload.
function idb(mode, run) {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('animated-globe', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('handles');
    req.onerror = () => reject(req.error);
    req.onsuccess = () => {
      const db = req.result;
      try {
        const tx = db.transaction('handles', mode), q = run(tx.objectStore('handles'));
        tx.oncomplete = () => { db.close(); resolve(q.result); };
        tx.onerror = tx.onabort = () => { db.close(); reject(tx.error); };
      } catch (e) { db.close(); reject(e); }                         // a value that cannot be stored fails here, not in an event
    };
  });
}
// Templates always go beside this page: <the folder holding index.html>\templates\<template name>\.
// A page cannot write next to itself until it is given that folder once, so the first save asks for it.
const PAGE_FOLDER = (() => {
  const p = decodeURIComponent(location.pathname).split('/').filter(Boolean);
  if (p.length && /\.html?$/i.test(p[p.length - 1])) p.pop();
  return p.length ? p[p.length - 1] : '';
})();
// 'the animated.globe folder' when the address names it, otherwise a description that is still true.
const folderPhrase = () => (PAGE_FOLDER ? 'the ' + PAGE_FOLDER + ' folder' : 'the folder that holds index.html');
const wrongFolder = d => (d.name === 'templates'
  ? 'That is a templates folder. Choose the folder above it' + (PAGE_FOLDER ? ', ' + PAGE_FOLDER : '') + ', the one with index.html. Its templates folder is used automatically.'
  : '"' + d.name + '" doesn\'t hold this designer\'s index.html. Choose the folder this page was opened from' + (PAGE_FOLDER ? ', ' + PAGE_FOLDER : '') + '.');
const firstSave = () => 'The first save asks you to choose ' + folderPhrase() + (PAGE_FOLDER ? ', the one with index.html' : '') + '.';
const folder = {
  async get() {
    if (tpl.handle) return tpl.handle;
    try { return (await idb('readonly', s => s.get('root'))) || null; } catch (e) { return null; }
  },
  async forget() {
    tpl.handle = null;
    try { await idb('readwrite', s => s.delete('root')); } catch (e) { /* nothing was remembered */ }
  },
  // The chosen folder, once it is known to be this designer's folder; throws a WrongFolder error for any other.
  async connect() {
    if (!hasPicker()) return null;
    let d;
    try { d = await window.showDirectoryPicker({ id: 'animated-globe', mode: 'readwrite' }); }
    catch (e) { if (e && e.name === 'AbortError') return null; throw e; }
    if (!await GlobeLib.isDesignerFolder(d)) throw Object.assign(new Error(wrongFolder(d)), { name: 'WrongFolder' });
    try { await idb('readwrite', s => s.put(d, 'root')); } catch (e) { /* not remembered after a reload, but it works for now */ }
    return d;
  },
  async ensure() {
    const d = await folder.get();
    if (!d) return null;
    try {
      if (await d.queryPermission({ mode: 'readwrite' }) === 'granted') return d;
      return (await d.requestPermission({ mode: 'readwrite' })) === 'granted' ? d : null;
    } catch (e) { return null; }
  }
};
function unreachable() {
  tpl.status = tpl.handle ? 'prompt' : (hasPicker() ? 'none' : 'zip');
  renderTemplates();
  toast('The templates folder isn\'t reachable any more.', { action: ['Choose folder', chooseFolder] });
}
// quiet: the Save dialog shows the outcome itself, so no toast.
async function chooseFolder(quiet) {
  let d = null;
  tpl.wrong = '';
  try { d = await folder.connect(); }
  catch (e) {
    if (e && e.name === 'WrongFolder') {
      tpl.wrong = e.message;
      renderTemplates();
      if (quiet !== true) toast(e.message, { action: ['Choose folder', chooseFolder] });
    } else toast('Couldn\'t open that folder: ' + reasonOf(e) + '.');
    return null;
  }
  if (!d) {
    if (tpl.status === 'none') { tpl.status = 'zip'; renderTemplates(); }   // cancelling the first choice means: use zips
    return null;
  }
  return (await useFolder(d)) ? d : null;
}
// Connects a folder, after checking it really is this designer's folder: a remembered folder may be from an earlier mistake.
async function useFolder(d) {
  if (!d.serverBacked && !await GlobeLib.isDesignerFolder(d)) {
    await folder.forget();
    tpl.status = 'none';
    tpl.wrong = 'Templates were going to "' + d.name + '", which isn\'t this designer\'s folder. The next save asks for ' + folderPhrase() + '.';
    renderTemplates();
    return false;
  }
  tpl.handle = d;
  tpl.status = 'ready';
  tpl.reported = '';
  tpl.wrong = '';
  await listTemplates();
  await loadThemes();
  return true;
}
async function allowFolder() {
  const d = await folder.ensure();
  if (d) await useFolder(d); else unreachable();
}
// The designer's own server (tools/serve.mjs) keeps templates in its store, outside the tool folder: { project, data,
// handoff }, or null when the page is opened another way (a file, a plain static server).
const serverInfo = fetch('/api/info').then(r => (r.ok ? r.json() : null)).then(i => (i && typeof i.data === 'string' ? i : null)).catch(() => null);
async function initTemplates() {
  const info = await serverInfo;
  if (info) { await useFolder(GlobeLib.serverDir(info.data.split(/[\\/]/).filter(Boolean).pop() || 'templates store', '', (u, o) => fetch(u, o))); return; }
  if (!hasPicker()) { tpl.status = 'zip'; renderTemplates(); return; }
  const d = await folder.get();
  let p = 'none';
  if (d) { try { p = await d.queryPermission({ mode: 'readwrite' }); } catch (e) { p = 'none'; } }
  if (p === 'granted') { await useFolder(d); return; }
  if (p !== 'none') { tpl.handle = d; tpl.status = 'prompt'; }
  renderTemplates();
}
const savedTo = slug => { const base = tpl.handle ? tpl.handle.name : PAGE_FOLDER; return (base ? base + '\\' : '') + 'templates\\' + (slug ? slug + '\\' : ''); };
async function listTemplates() {
  if (tpl.status !== 'ready') { renderTemplates(); return; }
  let res;
  try { res = await store().list(); } catch (e) { tpl.items = []; unreachable(); return; }
  tpl.items = res.items;
  renderTemplates();
  const bad = res.errors.map(x => x.slug).join(', ');
  if (bad && bad !== tpl.reported) toast(res.errors.length + (res.errors.length === 1 ? ' template couldn\'t' : ' templates couldn\'t') + ' be read: ' + bad + '.');
  tpl.reported = bad;
}
// Themes saved into the folder come back on the next visit. Colors that are missing or not hex fall back to the defaults,
// except the flare's two: a theme saved before them stays without, and applying it leaves the flare's colors alone.
async function loadThemes() {
  let list = [];
  try { list = await store().readThemes(); } catch (e) { return; }
  let added = 0;
  for (const t of list) {
    const id = t.id.trim().slice(0, 24), name = t.name.trim().slice(0, 24) || id;
    if (!id || themeTaken(id) || themeTaken(name)) continue;
    const colors = {};
    COLOR_KEYS.forEach(k => { const v = normHex(t.colors[k]); if (v) colors[k] = v; else if (GlobeLib.FLARE_COLORS.indexOf(k) < 0) colors[k] = DEF.colors[k]; });
    userThemes.push({ id: id, name: name, colors: colors });
    added++;
  }
  if (!added) return;
  renderThemes();
  cfg.theme = themeFor(cfg.colors, cfg.theme);
  refresh();
}
async function persistTheme(t) {
  const name = '"' + t.id + '"';
  try {
    const s = store(), list = (await s.readThemes()).filter(x => x.id !== t.id);
    list.push(t);
    await s.writeThemes(list);
    toast('Saved ' + name + ' to templates\\_themes.json.');
  } catch (e) {
    if (unreachableErr(e)) unreachable(); else toast('Couldn\'t save ' + name + ': ' + reasonOf(e) + '.');
  }
}
// A small PNG of the current frame, or null if the globe cannot draw one right now.
function previewBlob() {
  return new Promise(resolve => {
    const late = setTimeout(() => resolve(null), 6000);             // a lost graphics context never answers
    const done = v => resolve(v);
    try {
      globe.snapshot(async b => {
        clearTimeout(late);
        if (!b) { done(null); return; }
        try {
          const bmp = await createImageBitmap(b), w = Math.min(480, bmp.width), ht = Math.max(1, Math.round(bmp.height * w / bmp.width));
          const cv = h('canvas', { width: w, height: ht });
          cv.getContext('2d').drawImage(bmp, 0, 0, w, ht);
          cv.toBlob(x => done(x || b), 'image/png');
        } catch (e) { done(b); }
      });
    } catch (e) { clearTimeout(late); done(null); }
  });
}
async function downloadTemplate(config, name, png) {
  const slug = GlobeLib.slugify(name), dir = 'templates/' + slug + '/', enc = new TextEncoder();
  const files = GlobeLib.templateFiles(config, slug, { name: name, savedAt: new Date().toISOString() }).map(f => ({ name: dir + f.name, data: enc.encode(f.text) }));
  if (png) files.push({ name: dir + slug + '.preview.png', data: new Uint8Array(await png.arrayBuffer()) });
  download(slug + '.zip', zip(files));
  return slug;
}
// The design apart from its name and where the globe has turned to.
const designKey = c => { const x = JSON.parse(JSON.stringify(c)); delete x.meta; x.globe.latitude = x.globe.longitude = 0; return JSON.stringify(x); };
function applyTemplate(name, config, builtIn) {
  // While the globe still shows an untouched template, Undo goes back to the design from before the first one,
  // so a double-click or a browse through several templates never loses it.
  const now = globe.getConfig(), last = tpl.undo;
  const before = last && designKey(now) === designKey(last.applied) ? last.before : now;
  replaceConfig(clone(config), { transition: 400 });
  tpl.undo = { before: before, applied: globe.getConfig() };
  tpl.from = { name: name, builtIn: !!builtIn };
  toast(name + ' applied.', { action: ['Undo', () => replaceConfig(before, { transition: 400 })] });
  if (cfg.timeline.keyframes.length) { if (tlBox.hidden) setDrawer(true); globe.timeline.restart(); }   // a template with a timeline shows what it does
}
async function openTemplateFiles(files) {
  const f = files.find(x => /\.config\.json$/i.test(x.name)) || files.find(x => /\.json$/i.test(x.name));
  if (!f) { toast('Choose the template\'s .config.json file.'); return; }
  let data = null;
  try { data = JSON.parse(await f.text()); } catch (e) { data = null; }
  if (data === null || typeof data !== 'object' || Array.isArray(data)) { toast('Couldn\'t open ' + f.name + ': it isn\'t valid JSON.'); return; }
  const name = data.meta && typeof data.meta.name === 'string' && data.meta.name ? data.meta.name : f.name.replace(/(\.config)?\.json$/i, '');
  const joined = await GlobeLib.joinLogos(data, async n => { const lf = files.find(x => x.name === n); return lf ? lf.text() : null; });
  applyTemplate(name, designOf(joined.data), false);
  const miss = joined.missing;
  if (miss.length === 1) toast(miss[0] + ' wasn\'t among the files, so that logo is missing.');
  else if (miss.length) toast(miss.slice(0, -1).join(', ') + ' and ' + miss[miss.length - 1] + ' weren\'t among the files, so those logos are missing.');
}
async function deleteTemplate(t) {
  if (!confirm('Delete ' + t.name + '? This removes its folder.')) return;
  if (!await folder.ensure()) { unreachable(); return; }
  try { await store().remove(t.slug); toast('Deleted ' + t.name + '.'); }
  catch (e) {
    if (!(e && e.name === 'NotFoundError')) {                      // already gone: the list below catches up
      if (unreachableErr(e)) { unreachable(); return; }
      toast('Couldn\'t delete ' + t.name + ': ' + reasonOf(e) + '.');
    }
  }
  await listTemplates();
}

/* the Save, Rename and Duplicate dialog */
function templateHint() {
  const slug = GlobeLib.slugify($('tpl-name').value), s = tpl.status;
  $('tpl-hint').textContent = s === 'zip' && tpl.dlg.mode === 'save'
    ? 'Downloads ' + slug + '.zip, which holds templates\\' + slug + '\\. Unzip it into ' + folderPhrase() + '.'
    : 'Saves to ' + savedTo(slug) + '.' + (s === 'none' ? ' ' + firstSave() : '');
}
function templateSay(cls, text, replace) {
  $('tpl-msg').className = 'msg' + (cls ? ' ' + cls : '');
  $('tpl-msg').textContent = text;
  $('tpl-replace').hidden = !replace;
}
function openTemplateDialog(mode, t) {
  tpl.dlg = { mode: mode, t: t || null };
  const verb = mode === 'rename' ? 'Rename' : mode === 'duplicate' ? 'Duplicate' : 'Save';
  $('dlg-template-title').textContent = verb + ' template';
  $('tpl-save').textContent = verb;
  $('tpl-name').value = mode === 'rename' ? t.name : mode === 'duplicate' ? t.name + ' copy'
    : tpl.from && tpl.from.builtIn ? tpl.from.name + ' copy' : cfg.meta.name || '';
  templateSay('', '', false);
  templateHint();
  $('dlg-template').showModal();
  $('tpl-name').select();
}
async function submitTemplate(overwrite) {
  const d = tpl.dlg, name = $('tpl-name').value.trim(), btn = $('tpl-save');
  if (!name) { templateSay('is-error', 'Give the template a name.', false); $('tpl-name').focus(); return; }
  if (btn.disabled) return;
  btn.disabled = true;
  templateSay('', 'Saving…', false);
  try {
    if (d.mode === 'save') {
      let where = null;
      if (tpl.status === 'none') {
        where = await chooseFolder(true);
        if (!where) {                                              // nothing is saved, and the dialog says what Save does now
          if (tpl.wrong) { templateHint(); templateSay('is-error', tpl.wrong + ' Then save again.', false); }
          else if (tpl.status === 'zip') { templateHint(); templateSay('', 'No folder chosen. Save again to download a zip instead.', false); }
          else $('dlg-template').close();
          return;
        }
      } else if (tpl.status === 'zip') where = 'zip';
      else where = await folder.ensure();
      if (!where) { $('dlg-template').close(); unreachable(); return; }
      if (where !== 'zip' && tpl.status !== 'ready' && !await useFolder(where)) { templateHint(); templateSay('is-error', tpl.wrong, false); return; }
      const png = await previewBlob(), config = globe.getConfig();
      if (where === 'zip') {
        const slug = await downloadTemplate(config, name, png);
        $('dlg-template').close();
        toast('Downloaded ' + slug + '.zip. Unzip it into ' + folderPhrase() + '.');
      } else {
        const r = await store().save(config, name, png, { overwrite: !!overwrite });
        if (r.status === 'exists') { templateSay('is-error', '"' + r.slug + '" already exists.', true); return; }
        $('dlg-template').close();
        toast('Saved "' + name + '" to ' + savedTo(r.slug) + '.');
        await listTemplates();
      }
      apply({ meta: { name: name } }, { silent: true });
      tpl.from = null;
      return;
    }
    if (!await folder.ensure()) { $('dlg-template').close(); unreachable(); return; }
    const r = d.mode === 'rename' ? await store().rename(d.t.slug, name) : await store().duplicate(d.t.slug, name);
    if (r.status === 'exists') { templateSay('is-error', '"' + r.slug + '" already exists. Choose another name.', false); return; }
    $('dlg-template').close();
    toast(d.mode === 'rename' ? 'Renamed to ' + name + '.' : 'Duplicated as ' + name + '.');
    await listTemplates();
  } catch (e) {
    $('dlg-template').close();
    if (unreachableErr(e)) unreachable(); else toast('Couldn\'t save ' + name + ': ' + reasonOf(e) + '.');
  } finally { btn.disabled = false; }
}

/* the Templates section */
function drawnThumb(c) {
  return h('span', { class: 'tpl-thumb is-drawn', style: '--b:' + c.colors.background + ';--o:' + c.colors.ocean + ';--d:' + c.colors.dots, html: styleIcon(c.land.style) });
}
function templateCard(t, own) {
  let thumb = null;
  if (t.preview) {
    try {
      const url = URL.createObjectURL(t.preview);
      tpl.urls.push(url);
      const img = h('img', { src: url, alt: '' });
      on(img, 'error', () => img.parentNode && img.parentNode.replaceWith(drawnThumb(t.config)));   // an unreadable PNG gets the drawn picture
      thumb = h('span', { class: 'tpl-thumb' }, img);
    } catch (e) { /* the drawn picture, below */ }
  }
  if (!thumb) thumb = drawnThumb(t.config);
  const open = on(h('button', { class: 'tpl-open', type: 'button', title: 'Apply ' + t.name }, [thumb, h('span', { class: 'tpl-name', text: t.name })]),
    'click', () => applyTemplate(t.name, t.config, !own));
  if (!own) return h('div', { class: 'tpl-card' }, open);
  return h('div', { class: 'tpl-card' }, [open, moreMenu('More for ' + t.name, 'Rename, duplicate or delete', [
    ['Rename', () => openTemplateDialog('rename', t)],
    ['Duplicate', () => openTemplateDialog('duplicate', t)],
    ['Delete', () => deleteTemplate(t), 'is-danger']
  ])]);
}
function templatesRows(parent) {
  const builtHead = h('p', { class: 'grp', text: 'Built-in' }), built = h('div', { class: 'tpl-grid', role: 'group', 'aria-label': 'Built-in templates' });
  const yoursHead = h('p', { class: 'grp', text: 'Yours' }), yours = h('div', { class: 'tpl-grid', role: 'group', 'aria-label': 'Your templates' });
  const note = h('p', { class: 'note' }), noteBtn = h('button', { class: 'btn', type: 'button' });
  const openIn = h('input', { type: 'file', multiple: true, accept: '.json,.png,.svg,application/json,image/png,image/svg+xml', hidden: true });
  const openBtn = on(h('button', { class: 'btn', type: 'button', text: 'Open template', title: 'Apply a template from its .config.json file, with its logo files if it has any' }), 'click', () => openIn.click());
  const saveBtn = on(h('button', { class: 'btn', type: 'button', text: 'Save template', title: 'Save this design as a template' }), 'click', () => openTemplateDialog('save'));
  on(openIn, 'change', () => { const files = [].slice.call(openIn.files); openIn.value = ''; if (files.length) openTemplateFiles(files); });
  on(noteBtn, 'click', () => (tpl.status === 'prompt' ? allowFolder() : chooseFolder()));
  const buttons = h('div', { class: 'btn-row' }, [saveBtn, openBtn]);
  tpl.render = () => {
    for (const u of tpl.urls) URL.revokeObjectURL(u);
    tpl.urls = [];
    built.replaceChildren(...BUILT_IN_TEMPLATES.map(b => templateCard(b, false)));
    builtHead.hidden = built.hidden = !BUILT_IN_TEMPLATES.length;
    const s = tpl.status;
    yours.replaceChildren(...(s === 'ready' ? tpl.items.map(t => templateCard(t, true)) : []));
    yours.hidden = !yours.children.length;
    note.textContent = tpl.wrong ? tpl.wrong
      : s === 'zip' ? (hasPicker() ? 'No folder chosen, so templates download as a zip instead.' : PICKER_NOTE)
      : s === 'prompt' ? 'Allow access to ' + savedTo() + ' to see your templates.'
      : s === 'none' ? 'Templates are saved in ' + savedTo() + (PAGE_FOLDER ? '' : ' beside index.html') + ', one folder per template. ' + firstSave()
      : (tpl.items.length ? 'Saved in ' : 'Nothing saved yet. Templates go in ') + savedTo() + '.';
    note.hidden = !note.textContent;
    noteBtn.textContent = s === 'prompt' ? 'Allow access' : s === 'ready' ? 'Change folder' : 'Choose folder';
    noteBtn.title = s === 'ready' ? 'Save templates beside a different copy of this designer' : '';
    noteBtn.hidden = (tpl.handle && tpl.handle.serverBacked) || !(s === 'prompt' || s === 'ready' || ((s === 'none' || s === 'zip') && hasPicker()));
    openBtn.hidden = s !== 'zip';
  };
  const sec = parent.closest('details');
  if (sec) on(sec, 'toggle', () => { if (sec.open && tpl.status === 'ready') listTemplates(); });
  block(parent, h('div', { class: 'tpl' }, [builtHead, built, yoursHead, yours, note, noteBtn, buttons, openIn]));
  tpl.render();
}
function renderTemplates() { if (tpl.render) tpl.render(); refresh(); }

/* ---------- the timeline drawer: transport, lanes and the keyframe card (spec 10.5) ---------- */
const TL = G.timeline, TLU = TL.util;
const tlBox = $('tl'), tlToggle = $('tl-toggle');
const KF_NAMES = GlobeLib.KEYFRAME_NAMES;
const kfName = k => GlobeLib.keyframeName(k, cfg);               // a zoom is named by its direction: Zoom in or Zoom out
let tlSel = null;                                                  // the selected keyframe's id, 'end' for the End state, or null
let tlHead = 0, tlDur = 0;                                         // the playhead, and the length it was last measured against
let tlDrag = null, tlKey = '', tlCardKey = '', tlTall = -1, tlRaf = 0, tlMenus = '';
const tlUi = {};                                                   // the drawer's parts, once built
const kfOf = id => cfg.timeline.keyframes.find(k => k.id === id);
const tlLen = () => TLU.duration(cfg.timeline);
const tlBusy = () => { const s = globe.timeline.state().state; return s === 'playing' || s === 'returning'; };
const secs = v => v.toFixed(1);

// Every keyframe change goes through here. A timeline with keyframes is on; one without is off.
const tlFull = n => { if (n <= 64) return false; toast('A timeline can hold at most 64 keyframes. Remove some to make room.'); return true; };
function setKeyframes(list) {
  if (tlFull(list.length)) return;
  apply({ timeline: { enabled: list.length > 0, intro: list.some(k => k.group === 'intro') ? cfg.timeline.intro : 'none', keyframes: list } });
}
function patchKf(id, patch) { setKeyframes(cfg.timeline.keyframes.map(k => (k.id === id ? Object.assign(clone(k), patch) : k))); }
// A Draw intro's draw keyframe takes its whole intro with it (GlobeLib.keyframesToDelete); any other keyframe goes alone.
function removeKf(id) {
  const before = clone(cfg.timeline), k = kfOf(id);
  if (!k) return;
  const gone = GlobeLib.keyframesToDelete(cfg.timeline, id).map(x => x.id), named = GlobeLib.INTROS.find(i => i.id === before.intro);
  setKeyframes(cfg.timeline.keyframes.filter(x => gone.indexOf(x.id) < 0));
  toast(gone.length > 1 ? (named ? named.name + ' intro' : 'Intro') + ' deleted, with its ' + gone.length + ' keyframes.' : kfName(k) + ' keyframe deleted.',
    { action: ['Undo', () => apply({ timeline: before })] });
}
function selectKf(id) {
  if (tlSel === id) return;
  tlSel = id;
  if (id && kfCard) kfCard.scrollTop = 0;
  if (id && mqSmall.matches) {                                     // on a small screen its card heads the sheet, so the sheet comes into view
    if (panel.classList.contains('is-hidden')) setPanel(true);
    if (!panel.classList.contains('is-open')) $('sheet-toggle').click();
    panelBody.scrollTop = 0;
  }
  refresh();
}

// What each type's numbers are: [key, label, the designed value's path, how a relative value applies, range, slider].
function kfNumbers(type) {
  const fixed = cfg.container.position === 'fixed';
  switch (type) {
    case 'zoom': return [['scale', 'Scale', 'globe.scale', 'mul', [0.05, 3, 0.01], [0.05, 2, 0.01]]];
    case 'position': return fixed ? [['x', 'X', 'container.x', 'add', [-8000, 8000, 1], [-2000, 2000, 1]], ['y', 'Y', 'container.y', 'add', [-8000, 8000, 1], [-2000, 2000, 1]]]
      : [['x', 'X', 'globe.offsetX', 'add', [-4, 4, 0.01], [-2, 2, 0.01]], ['y', 'Y', 'globe.offsetY', 'add', [-4, 4, 0.01], [-2, 2, 0.01]]];
    case 'rotation': return [['lat', 'Latitude', 'globe.latitude', 'add', [-90, 90, 0.1]], ['lon', 'Longitude', 'globe.longitude', 'add', [-540, 540, 0.1], [-180, 180, 0.1]]];
    case 'rotationSpeed': return [['speed', 'Speed', 'interaction.speed', 'mul', [0, 20, 0.01], [0, 4, 0.01]]];
    case 'opacity': return [['opacity', 'Opacity', '', 'mul', [0, 1, 0.01]]];
    case 'light': return cfg.light.mode === 'time' ? [['timeOfDay', 'Time of day', 'light.clock', 'add', [-24, 48, 0.25], [0, 24, 0.25]]]
      : [['azimuth', 'Azimuth', 'light.azimuth', 'add', [-360, 720, 1], [0, 360, 1]], ['elevation', 'Elevation', 'light.elevation', 'add', [-90, 90, 1]]];
    case 'atmosphere': return [['intensity', 'Intensity', 'atmosphere.intensity', 'mul', [0, 4, 0.01], [0, 2, 0.01]]];
    case 'flare': return [['intensity', 'Intensity', 'flare.intensity', 'mul', [0, 4, 0.01], [0, 2, 0.01]]];
    case 'landReveal': case 'draw': return [['amount', 'Amount', '', 'mul', [0, 1, 0.01]]];
    default: return [];
  }
}
// The designed value a keyframe value is measured against.
function kfDesign(path) {
  if (!path) return 1;
  if (path === 'light.clock') return TLU.designValue(cfg, path);
  return read(path);
}
const isRelValue = v => v === 'design' || (v !== null && typeof v === 'object');
const kfRelative = k => kfNumbers(k.type).some(n => ['from', 'to'].some(end => k[end] && isRelValue(k[end][n[0]])));
// A number as a keyframe stores it: as it is, or measured against the design.
function kfStore(v, n, relative) {
  const d = kfDesign(n[2]);
  if (!relative) return v;
  if (v === d) return 'design';
  return n[3] === 'mul' ? (d ? { rel: v / d } : v) : { rel: v - d };
}
function kfShown(k, end, n) {
  const d = kfDesign(n[2]), v = TLU.resolve(k && k[end] ? k[end][n[0]] : undefined, d, n[3]);
  return typeof v === 'number' && isFinite(v) ? v : d;
}
// A new keyframe of a type at the playhead, ending on the design as it is now, in absolute values. A zoom (factor
// given, from the menu's Zoom in or Zoom out) ends instead at factor times the scale in effect at the playhead.
function addKf(type, factor) {
  if (tlFull(cfg.timeline.keyframes.length + 1)) return;
  const k = { type: type, at: GlobeLib.snapTime(tlHead), dur: TLU.isInstant(type) ? 0 : 1, ease: 'easeOut' };
  const to = {};
  for (const n of kfNumbers(type)) to[n[0]] = kfDesign(n[2]);
  if (type === 'zoom' && factor) {
    const now = TLU.stateAt(cfg.timeline, cfg, k.at).values['globe.scale'], base = typeof now === 'number' ? now : cfg.globe.scale;
    to.scale = Math.round(Math.min(3, Math.max(0.05, base * factor)) * 100) / 100;
    if (to.scale === Math.round(base * 100) / 100) toast(factor > 1 ? 'The globe is already at the largest scale (3) here.' : 'The globe is already at the smallest scale (0.05) here.');
  }
  if (type === 'flyTo') to.city = 'London';
  else if (type === 'rotationSpeed') to.direction = cfg.interaction.direction;
  else if (type === 'landStyle') to.style = cfg.land.style;
  else if (type === 'theme') to.colors = clone(cfg.colors);
  else if (type === 'arcs') to.enabled = cfg.arcs.enabled;
  else if (type === 'markers') to.show = cfg.markers.show;
  else if (type === 'draw') { to.style = 'line'; k.dur = 2; k.from = { amount: 0, style: 'line' }; }   // from nothing, so it shows at once
  if (type.indexOf('overlay') === 0) k.target = cfg.overlays[0].id; else k.to = to;
  const had = cfg.timeline.keyframes.map(x => x.id);
  setKeyframes(cfg.timeline.keyframes.concat(k));
  const made = cfg.timeline.keyframes.find(x => had.indexOf(x.id) < 0);
  if (made) selectKf(made.id);
}

/* ---- the drawer ---- */
function dropMenu(id, title) {
  const box = h('details', { class: 'tpl-more', id: id }), sum = h('summary', { title: title }), menu = h('div', { class: 'tpl-menu', role: 'menu' });
  box.append(sum, menu);
  on(box, 'keydown', e => { if (e.key === 'Escape' && box.open) { e.preventDefault(); box.open = false; sum.focus(); } });
  // items: [text, run, attribute name, attribute value]
  const set = items => menu.replaceChildren(...items.map(it => on(h('button', { type: 'button', role: 'menuitem', text: it[0], [it[2]]: it[3] }), 'click', () => { box.open = false; it[1](); })));
  return { box: box, sum: sum, set: set };
}
function buildTimeline() {
  const play = h('button', { class: 'icon-btn', id: 'tl-play', type: 'button' });
  const mode = h('div', { class: 'seg', id: 'tl-mode', role: 'radiogroup', 'aria-label': 'Playback' });
  const modes = [['once', 'Once', 'Play once, then rest on the design'], ['loop', 'Loop', 'Play again and again']].map(o => {
    const inp = h('input', { type: 'radio', name: 'tl-mode', value: o[0], 'aria-label': o[1] });
    on(inp, 'change', () => { if (inp.checked) setValue('timeline.play', o[0]); });
    mode.append(h('label', { title: o[2] }, [inp, o[1]]));
    return inp;
  });
  const r = RANGES['timeline.delayPause'];
  const delay = h('input', { class: 'field', id: 'tl-delay', type: 'number', min: r[0], max: r[1], step: r[2], inputmode: 'decimal', 'aria-label': 'Delay pause, in seconds' });
  const delayBox = h('label', { class: 'tl-delay', title: 'After a visitor hovers or drags, the loop waits this long before it plays on.' }, ['Delay pause', delay, 's']);
  on(delay, 'input', () => { const v = parseFloat(delay.value); if (isFinite(v)) setValue('timeline.delayPause', +Math.min(r[1], Math.max(r[0], v)).toFixed(1)); });
  on(delay, 'blur', () => { delay.value = String(cfg.timeline.delayPause); });
  const time = h('span', { class: 'tl-time', id: 'tl-time', role: 'group', 'aria-label': 'Playhead time, of the length of the timeline' });
  const add = dropMenu('tl-add', 'Add a keyframe at the playhead'), intro = dropMenu('tl-intro', 'Choose an intro');
  add.sum.textContent = '+ Keyframe';
  const useIntro = id => {
    const patch = GlobeLib.applyIntro(cfg, id), over = patch.timeline.keyframes.length - 64;
    if (over > 0) toast('A timeline can hold at most 64 keyframes, and this intro needs room for ' + over + ' more. Remove some first.');
    else apply(patch);
  };
  intro.set([['None', () => useIntro('none'), 'data-intro', 'none']].concat(GlobeLib.INTROS.map(i => [i.name, () => useIntro(i.id), 'data-intro', i.id])));
  const fold = h('button', { class: 'icon-btn', id: 'tl-collapse', type: 'button', 'aria-controls': 'tl-body', html: ICON.chev });
  const head = h('button', { id: 'tl-playhead', type: 'button', role: 'slider', 'aria-label': 'Playhead', 'aria-valuemin': 0 }, h('span', { class: 'tl-line' }));
  const rowsBox = h('div', { class: 'tl-rows' }), list = h('div', { class: 'tl-list' }), body = h('div', { class: 'tl-body', id: 'tl-body' }, [rowsBox, list]);
  tlBox.append(h('div', { class: 'tl-bar-row' }, [play, mode, delayBox, time, h('span', { class: 'tl-grow' }), add.box, intro.box, fold]), body);
  Object.assign(tlUi, { play: play, modes: modes, delay: delay, delayBox: delayBox, time: time, add: add, intro: intro, fold: fold, head: head, rows: rowsBox, list: list, body: body });

  on(play, 'click', togglePlay);
  on(fold, 'click', () => { tlBox.classList.toggle('is-collapsed'); refresh(); layout(true); });
  on(tlToggle, 'click', () => setDrawer(tlBox.hidden));
  on(head, 'pointerdown', scrubDown);
  on(head, 'keydown', e => {
    const d = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0, edge = e.key === 'Home' ? 0 : e.key === 'End' ? TLU.duration(cfg.timeline) : null;
    if (!d && edge === null) return;
    e.preventDefault(); e.stopPropagation();
    setHead(edge === null ? tlHead + d * (e.shiftKey ? 1 : 0.1) : edge);
  });
  // one listener for everything in the lanes: bars, their grips, the End state marker and the ruler
  on(rowsBox, 'pointerdown', e => {
    const grip = e.target.closest('.tl-grip'), bar = e.target.closest('.tl-bar');
    if (bar) barDown(e, bar.dataset.id, grip ? (grip.classList.contains('is-l') ? 'l' : 'r') : 'move');
    else if (e.target.closest('.tl-ruler .tl-track') && !e.target.closest('#tl-playhead')) scrubDown(e);
  });
  on(body, 'click', e => {
    const hit = e.target.closest('.tl-bar, .tl-item, .tl-end');
    if (hit) { selectKf(hit.dataset.id || 'end'); focusSel(); }
  });
}
function setDrawer(open) {
  if (!open && tlBusy()) globe.timeline.pause();
  if (!open) tlSel = null;
  tlBox.hidden = !open;
  tlToggle.setAttribute('aria-expanded', String(open));
  refresh();
  layout(true);
}
function togglePlay() {
  const tl = globe.timeline;
  if (tlBusy()) { tl.pause(); return; }
  if (!cfg.timeline.keyframes.length) { toast('Nothing to play yet. Add a keyframe, or choose an intro.'); return; }
  if (mqStill.matches && !forceMotion) { toast('Your system asks for less motion, so the timeline does not play. Choose "Animate anyway" in the Globe section to preview it.'); return; }
  tl.play();
}
// Moves the playhead and shows the stage at that time.
function setHead(t) {
  if (tlBusy()) globe.timeline.pause();
  tlHead = Math.min(tlLen(), Math.max(0, t));
  if (cfg.timeline.keyframes.length) globe.timeline.seek(tlHead);
  paintTransport();
}
function onTimeline(e) {
  if (!tlUi.play) return;
  if (e.state === 'playing' || e.state === 'returning') { if (!tlRaf) tlRaf = requestAnimationFrame(followPlay); }
  else if (e.state === 'paused' || e.state === 'ended') tlHead = Math.min(e.t, tlLen());
  paintTransport();
}
// While it plays, the playhead follows every frame; the engine itself only reports a few times a second.
function followPlay() {
  tlRaf = 0;
  if (!globe || !tlBusy()) { paintTransport(); return; }
  tlHead = globe.timeline.state().t;
  paintTransport();
  tlRaf = requestAnimationFrame(followPlay);
}
function paintTransport() {
  const d = tlLen(), busy = !!globe && tlBusy(), span = +tlUi.body.dataset.span || 1;
  tlUi.time.textContent = secs(Math.min(tlHead, d)) + ' / ' + secs(d) + ' s';
  if (tlUi.play.dataset.on !== String(busy)) {
    tlUi.play.dataset.on = String(busy);
    tlUi.play.setAttribute('aria-label', busy ? 'Pause' : 'Play');
    tlUi.play.title = busy ? 'Pause (Space)' : 'Play (Space)';
    tlUi.play.innerHTML = busy ? '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M4 3h3v10H4zM9 3h3v10H9z"/></svg>' : '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M5 3l8 5-8 5z"/></svg>';
  }
  tlUi.head.style.left = (Math.min(tlHead, span) / span * 100).toFixed(3) + '%';
  tlUi.head.setAttribute('aria-valuenow', secs(tlHead)); tlUi.head.setAttribute('aria-valuemax', secs(d)); tlUi.head.setAttribute('aria-valuetext', secs(tlHead) + ' seconds');
}

/* ---- dragging: a bar, one of its ends, or the playhead ---- */
function trackScale() { const tr = tlUi.rows.querySelector('.tl-track'), span = +tlUi.body.dataset.span; return { left: tr.getBoundingClientRect().left, pps: tr.clientWidth / span, span: span }; }
function dragWith(move, done) {
  const up = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); done(); };
  window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
}
function barDown(e, id, part) {
  const k = kfOf(id);
  if (e.button || !k) return;
  e.preventDefault();
  const s = trackScale();
  tlDrag = { span: s.span };                                       // the scale holds still while a bar is dragged along it
  selectKf(id);
  const x0 = e.clientX, end = k.at + k.dur;
  dragWith(ev => {
    const dt = (ev.clientX - x0) / s.pps, snap = v => GlobeLib.snapTime(v, ev.shiftKey);
    if (part === 'move') patchKf(id, { at: snap(k.at + dt) });
    else if (part === 'r') patchKf(id, { dur: Math.max(0, +(snap(end + dt) - k.at).toFixed(2)) });
    else { const at = Math.min(snap(k.at + dt), end); patchKf(id, { at: at, dur: +(end - at).toFixed(2) }); }
  }, () => { tlDrag = null; refresh(); });
  focusSel();
}
function scrubDown(e) {
  if (e.button) return;
  e.preventDefault();
  const s = trackScale(), to = ev => setHead(GlobeLib.snapTime((ev.clientX - s.left) / s.pps, ev.shiftKey));
  to(e);
  dragWith(to, () => {});
  tlUi.head.focus();
}
function focusSel() {
  if (!tlSel) return;
  const lane = tlSel === 'end' ? tlUi.rows.querySelector('.tl-end') : tlUi.rows.querySelector('.tl-bar[data-id="' + tlSel + '"]');
  const el = lane && lane.getClientRects().length ? lane : tlUi.list.querySelector('.tl-item.is-sel');   // small screens show the list
  if (el && el.getClientRects().length) el.focus();
}

/* ---- drawing the lanes ---- */
function tickStep(span) { for (const s of [1, 2, 5, 10, 30, 60, 120]) if (span / s <= 16) return s; return 300; }
function drawLanes(span) {
  const t = cfg.timeline, d = tlLen(), pct = v => (v / span * 100).toFixed(3) + '%';
  const track = kids => h('div', { class: 'tl-track' }, kids);
  const ticks = [];
  for (let s = 0, step = tickStep(span); s <= span; s += step) ticks.push(h('span', { class: 'tl-tick', style: 'left:' + pct(s), text: s + 's' }));
  const out = [h('div', { class: 'tl-row tl-ruler' }, [h('span'), track(ticks.concat(tlUi.head))])];
  const group = t.keyframes.filter(k => k.group === 'intro');
  if (group.length) {
    const a = Math.min(...group.map(k => k.at)), b = Math.max(...group.map(k => k.at + (TLU.isInstant(k.type) ? 0 : k.dur)));
    const named = GlobeLib.INTROS.find(i => i.id === t.intro);
    out.push(h('div', { class: 'tl-row' }, [h('span'), track(h('span', { class: 'tl-bracket', style: 'left:' + pct(a) + ';width:' + pct(Math.max(b - a, 0.2)) }, h('span', { text: named ? named.name : 'Intro' })))]));
  }
  const bar = k => {
    const instant = TLU.isInstant(k.type), sel = k.id === tlSel;
    return h('button', { class: 'tl-bar' + (instant ? ' is-instant' : '') + (k.group === 'intro' ? ' is-intro' : '') + (sel ? ' is-sel' : ''), type: 'button', 'data-id': k.id, 'aria-pressed': String(sel),
      'aria-label': kfName(k) + ' at ' + secs(k.at) + ' seconds', title: kfName(k), style: 'left:' + pct(k.at) + (instant ? '' : ';width:' + pct(k.dur)) },
    instant ? null : [h('span', { class: 'tl-grip is-l' }), h('span', { class: 'tl-grip is-r' })]);
  };
  for (const lane of GlobeLib.lanes(t, cfg.overlays)) {
    out.push(h('div', { class: 'tl-row tl-lane', 'data-key': lane.key }, [h('span', { class: 'tl-lane-name', text: lane.label, title: lane.label }), track(lane.items.map(bar))]));
  }
  out.push(h('div', { class: 'tl-row tl-lane', 'data-key': 'end' }, [h('span', { class: 'tl-lane-name', text: 'End state' }),
    track(h('button', { class: 'tl-end' + (tlSel === 'end' ? ' is-sel' : ''), type: 'button', 'aria-pressed': String(tlSel === 'end'), 'aria-label': 'End state', title: 'End state: the design at rest', style: 'left:' + pct(d) }))]));
  if (!t.keyframes.length) out.push(h('p', { class: 'note tl-empty', text: 'No keyframes yet. Add one, or choose an intro.' }));
  tlUi.rows.replaceChildren(...out);
  // small screens: a list in place of the lanes
  const name = id => { const o = cfg.overlays.find(x => x.id === id); return o ? o.name + ' · ' : ''; };
  const item = (id, text, sel) => h('button', { class: 'tl-item' + (sel ? ' is-sel' : ''), type: 'button', 'data-id': id, 'aria-pressed': String(sel), text: text });
  tlUi.list.replaceChildren(...t.keyframes.slice().sort((a, b) => a.at - b.at).map(k => item(k.id, secs(k.at) + ' s · ' + name(k.target) + kfName(k) + (TLU.isInstant(k.type) ? '' : ' · ' + secs(k.dur) + ' s'), k.id === tlSel))
    .concat(h('button', { class: 'tl-item tl-end-item' + (tlSel === 'end' ? ' is-sel' : ''), type: 'button', 'aria-pressed': String(tlSel === 'end'), text: secs(d) + ' s · End state' })));
}
// Called on every refresh, before the rows sync: the drawer and the card follow the config.
function renderTimeline() {
  if (!tlUi.play) return;
  const t = cfg.timeline, d = tlLen();
  if (tlSel && tlSel !== 'end' && !kfOf(tlSel)) tlSel = null;
  if (tlHead >= tlDur || tlHead > d) tlHead = d;                    // a playhead resting at the end stays at the end
  tlDur = d;
  const menus = String(cfg.overlays.length > 0);
  if (menus !== tlMenus) {
    tlMenus = menus;
    const types = GlobeLib.KEYFRAME_CHOICES.filter(c => c.type.indexOf('overlay') !== 0).map(c => [c.name, () => addKf(c.type, c.factor), 'data-type', c.id]);
    tlUi.add.set(types.concat(cfg.overlays.length ? Object.keys(KF_NAMES).filter(k => k.indexOf('overlay') === 0).map(k => ['Overlay: ' + KF_NAMES[k].toLowerCase(), () => addKf(k), 'data-type', k]) : []));
  }
  const named = GlobeLib.INTROS.find(i => i.id === t.intro);
  tlUi.intro.sum.textContent = named ? named.name : 'Intro';
  for (const m of tlUi.modes) m.checked = m.value === t.play;
  tlUi.delayBox.hidden = t.play !== 'loop';
  if (document.activeElement !== tlUi.delay) tlUi.delay.value = String(t.delayPause);
  const shut = tlBox.classList.contains('is-collapsed');
  tlUi.fold.setAttribute('aria-expanded', String(!shut));
  tlUi.fold.setAttribute('aria-label', shut ? 'Show the lanes' : 'Hide the lanes');
  const span = tlDrag ? tlDrag.span : Math.max(4, Math.ceil(d + 1));
  const key = JSON.stringify([t.keyframes, cfg.overlays.map(o => [o.id, o.name]), tlSel, span, t.intro]);
  if (key !== tlKey) {
    const at = document.activeElement, held = (tlUi.rows.contains(at) || tlUi.list.contains(at)) && at !== tlUi.head;
    tlKey = key;
    tlUi.body.dataset.span = span;
    drawLanes(span);
    if (held) focusSel();
  }
  tlUi.head.firstChild.style.height = tlUi.rows.offsetHeight + 'px';
  renderKfCard();
  paintTransport();
  if (tlBox.offsetHeight !== tlTall) { tlTall = tlBox.offsetHeight; if (tlTall >= 0 && globe) layout(true); }
  // the stage shows the playhead's moment while the drawer is open, and the design at rest otherwise
  if (globe && t.keyframes.length && !tlBusy()) globe.timeline.seek(tlBox.hidden ? d : tlHead);
}

/* ---- the card of the selected keyframe, or of the End state ---- */
// It floats over the stage's lower left, just above the drawer (styles.css), and is an overlay: showing it never changes
// where the globe sits, and never brings a hidden panel back. It follows the drawer in the page, so Tab leaves the lanes
// for it. A small screen has no room over the stage, so there it heads the sheet.
let kfCard = null;
function placeKfCard() {
  if (!kfCard) return;
  if (mqSmall.matches) { if (panelBody.firstElementChild !== kfCard) panelBody.prepend(kfCard); }
  else if (tlBox.nextElementSibling !== kfCard) tlBox.after(kfCard);
}
function renderKfCard() {
  if (!kfCard) return;
  const k = tlSel && tlSel !== 'end' ? kfOf(tlSel) : null;
  const key = !tlSel ? '' : tlSel === 'end' ? 'end' : [k.id, k.type, cfg.light.mode, cfg.container.position, cfg.overlays.map(o => o.id + o.name).join(), allThemes().map(x => x.id).join()].join('|');
  kfCard.hidden = !tlSel;
  if (key === tlCardKey) return;
  tlCardKey = key;
  for (let i = binds.length - 1; i >= 0; i--) if (binds[i].el.closest('#kf-card')) binds.splice(i, 1);
  const body = h('div', { class: 'ov-body' });
  const close = on(h('button', { class: 'icon-btn', type: 'button', 'data-act': 'close', 'aria-label': 'Close', html: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg>' }), 'click', () => selectKf(null));
  kfCard.replaceChildren(h('div', { class: 'kf-head' }, [h('h2', { class: 'kf-title', id: 'kf-title', text: !tlSel ? '' : tlSel === 'end' ? 'End state' : 'Keyframe · ' + kfName(k) }), close]), body);
  if (!tlSel) return;
  const onOff = [[true, 'On', 'On'], [false, 'Off', 'Off']];
  if (tlSel === 'end') {
    body.append(h('p', { class: 'note', text: 'How the globe rests once the timeline is over. These are the same settings as in the side panel.' }));
    rows(body, [
      { k: 'globe.preview', label: 'Preview', seg: onOff, tip: 'On: the globe turns and animates by itself.' },
      { k: 'interaction.speed', label: 'Speed', aria: 'Rotation speed at rest' },
      { k: 'interaction.direction', label: 'Direction', seg: [[-1, '‹', 'Rotate left'], [1, '›', 'Rotate right']] },
      { k: 'interaction.onHover', label: 'On hover', seg: [['stop', 'Stop', 'Stop'], ['rotate', 'Rotate', 'Rotate']] },
      { k: 'interaction.drag', label: 'Drag', seg: onOff, tip: 'Whether visitors can drag the globe, or turn it with the arrow keys.' }
    ]);
    return;
  }
  const id = k.id, type = k.type, instant = TLU.isInstant(type), K = () => kfOf(id) || k, nums = kfNumbers(type);
  const choose = (label, list, get, put, more) => {
    const sel = h('select', { class: 'field', 'aria-label': label });
    sel.append(...list.map(o => h('option', { value: o[0], text: o[1] })));
    on(sel, 'change', () => put(sel.value));
    return mount(body, Object.assign({ label: label }, more), sel, { value: get, sync(v) { sel.value = v; } });
  };
  const setEnd = (end, key, v) => patchKf(id, { [end]: Object.assign({}, K()[end], { [key]: v }) });
  if (type.indexOf('overlay') === 0) choose('Overlay', cfg.overlays.map(o => [o.id, o.name]), () => K().target, v => patchKf(id, { target: v }));
  rangeRow(body, { label: 'Start', aria: 'Start, in seconds', range: RANGES['timeline.keyframes.at'], slider: [0, 30, 0.1], get: () => K().at, put: v => patchKf(id, { at: v }) });
  if (!instant) {
    rangeRow(body, { label: 'Length', aria: 'Length, in seconds', range: RANGES['timeline.keyframes.dur'], slider: [0, 10, 0.1], get: () => K().dur, put: v => patchKf(id, { dur: v }) });
    choose('Easing', [['linear', 'Linear'], ['easeIn', 'Ease in'], ['easeOut', 'Ease out'], ['easeInOut', 'Ease in and out'], ['spring', 'Spring']], () => K().ease, v => patchKf(id, { ease: v }));
  }
  if (type.indexOf('overlay') !== 0) {
    // the values a keyframe ends on, and (when it sets them) the ones it starts from
    const values = end => {
      const sub = end === 'from', when = sub ? () => !!K().from : null, said = l => (sub ? 'From: ' + l.toLowerCase() : l);
      const raw = key => { const e = K()[end]; return e && key in e ? e[key] : 'design'; };
      // Fly to goes to a city, or to a place set as a latitude and longitude
      const placed = () => { const e = K()[end]; return (!sub || !!e) && !(e && typeof e.city === 'string'); };
      for (const n of type === 'flyTo' ? kfNumbers('rotation') : nums) rangeRow(body, { label: n[1], aria: said(n[1]), sub: sub, when: type === 'flyTo' ? placed : when, range: n[4], slider: n[5],
        get: () => kfShown(K(), end, n), put: v => setEnd(end, n[0], kfStore(v, n, kfRelative(K()))) });
      const pick = (key, label, list) => segRow(body, { label: label, aria: said(label), sub: sub, when: when, seg: list.concat([['design', 'Design', 'As designed']]), get: () => raw(key), put: v => setEnd(end, key, v) });
      if (type === 'rotationSpeed') pick('direction', 'Direction', [[-1, '‹', 'Rotate left'], [1, '›', 'Rotate right']]);
      else if (type === 'arcs') pick('enabled', 'Arcs', [[true, 'On', 'On'], [false, 'Off', 'Off']]);
      else if (type === 'markers') pick('show', 'Markers', [[true, 'Show', 'Show'], [false, 'Hide', 'Hide']]);
      else if (type === 'flyTo') choose('City', [['', 'A set place']].concat(TL.CITIES.map(c => [c.name, c.name])), () => { const c = raw('city'); return typeof c === 'string' && c !== 'design' ? c : ''; },
        v => patchKf(id, { [end]: v ? { city: v } : { lat: cfg.globe.latitude, lon: cfg.globe.longitude } }), { aria: said('City'), sub: sub, when: when });
      else if (type === 'landStyle') choose('Style', [['design', 'As designed']].concat(STYLES), () => raw('style'), v => setEnd(end, 'style', v), { aria: said('Style'), sub: sub, when: when });
      else if (type === 'theme') {
        const all = () => { const out = {}; for (const c of COLOR_KEYS) out[c] = 'design'; return out; };
        // The theme this keyframe turns the design into. A keyframe made before the flare carries neither flare color, and
        // is matched without them, so its card still names its theme.
        const now = () => {
          const c = raw('colors');
          if (c === 'design' || COLOR_KEYS.every(x => !(x in c) || c[x] === 'design')) return 'design';
          const to = Object.assign({}, cfg.colors, c);
          for (const k of GlobeLib.FLARE_COLORS) if (!(k in c) || c[k] === 'design') delete to[k];
          return themeFor(to);
        };
        choose('Theme', [['design', 'As designed']].concat(allThemes().map(x => [x.id, x.name]), [['custom', 'Custom colors']]), now,
          v => { const th = findTheme(v); if (v === 'design') setEnd(end, 'colors', all()); else if (th) setEnd(end, 'colors', clone(th.colors)); }, { aria: said('Theme'), sub: sub, when: when });
      }
    };
    // a draw has one style, kept on both of its ends
    if (type === 'draw') choose('Style', GlobeLib.DRAW_STYLES, () => { const c = K(); return (c.to && c.to.style) || (c.from && c.from.style) || 'line'; },
      v => { const c = K(); patchKf(id, Object.assign({ to: Object.assign({}, c.to, { style: v }) }, c.from ? { from: Object.assign({}, c.from, { style: v }) } : {})); });
    values('to');
    if (nums.length) segRow(body, { label: 'Relative to design', seg: onOff, tip: 'On: the values follow the design, so a later change in the panel carries through.', get: () => kfRelative(K()), put: rel => {
      const cur = K(), patch = {};
      for (const end of ['from', 'to']) {
        if (!cur[end]) continue;
        patch[end] = Object.assign({}, cur[end]);
        for (const n of nums) if (n[0] in cur[end]) patch[end][n[0]] = kfStore(kfShown(cur, end, n), n, rel);
      }
      patchKf(id, patch);
    } });
    segRow(body, { label: 'Starts from', seg: [[false, 'Where it is', 'The value in effect when the keyframe starts'], [true, 'Set values', 'Values set here']], get: () => !!K().from, put: v => patchKf(id, { from: v ? clone(K().to || {}) : null }) });
    values('from');
  }
  body.append(h('div', { class: 'btn-row' }, [
    on(h('button', { class: 'btn', type: 'button', 'data-act': 'duplicate', text: 'Duplicate' }), 'click', () => {
      const cur = K(), had = cfg.timeline.keyframes.map(x => x.id);
      setKeyframes(cfg.timeline.keyframes.concat(Object.assign(clone(cur), { id: '', group: '', at: GlobeLib.snapTime(cur.at + (instant ? 0.5 : cur.dur)) })));
      const made = cfg.timeline.keyframes.find(x => had.indexOf(x.id) < 0);
      if (made) selectKf(made.id);
    }),
    on(h('button', { class: 'btn', type: 'button', 'data-act': 'delete', text: 'Delete' }), 'click', () => removeKf(id))
  ]));
}
// Keys for the timeline. True when the key was used.
function timelineKey(e) {
  if (tlBox.hidden) return false;
  const t = e.target, ctl = t.closest ? t.closest('button, summary, a, input, select, textarea') : null, mine = !!ctl && ctl.matches('.tl-bar, .tl-end, .tl-item, #tl-playhead');
  if (e.key === ' ') {
    if (ctl && !mine) return false;                                // Space on a button, a choice or a field is that control's own
    e.preventDefault(); togglePlay();
    return true;
  }
  if (!tlSel || tlSel === 'end' || !(mine || t === document.body) || t === tlUi.head) return false;
  const k = kfOf(tlSel), d = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
  if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); removeKf(k.id); return true; }
  if (!d) return false;
  e.preventDefault();
  patchKf(k.id, { at: GlobeLib.snapTime(k.at + d * (e.shiftKey ? 1 : 0.1)) });
  return true;
}

/* ---------- panel visibility, layout, shortcuts ---------- */
function layout(animate) {
  const hidden = panel.classList.contains('is-hidden'), open = panel.classList.contains('is-open');
  let right = 0, bottom = 0;
  if (!hidden) { if (mqSmall.matches) bottom = open ? panel.offsetHeight : 56; else right = panel.offsetWidth + 32; }
  const st = document.documentElement.style;
  st.setProperty('--inset-r', right + 'px');                       // first: the drawer's width follows it, and its height can follow its width
  const drawer = tlBox.hidden ? 0 : tlBox.offsetHeight + (mqSmall.matches ? 0 : 16);
  st.setProperty('--panel-b', bottom + 'px');
  bottom += drawer;
  st.setProperty('--inset-b', bottom + 'px');
  const shut = mqSmall.matches && !open;                           // a collapsed sheet keeps its controls out of the tab order
  panelBody.inert = shut;
  panel.querySelector('.panel-foot').inert = shut;
  panelInset = { right: right, bottom: bottom };
  placeFrame(animate);
}
function setPanel(show, byKey) {
  const showBtn = $('panel-show'), fromBtn = document.activeElement === showBtn, inside = panel.contains(document.activeElement);
  panel.classList.toggle('is-hidden', !show);
  showBtn.hidden = show;
  layout(true);
  if (!show && inside) (byKey ? $('globe') : showBtn).focus();
  if (show && fromBtn) $('panel-hide').focus();
}
function toggleStats() {
  const el = $('stats');
  el.hidden = !el.hidden;
  clearInterval(statsTimer);
  if (el.hidden) return;
  const n = v => Math.round(v).toLocaleString('en-US');
  const paint = () => {
    const s = globe.getStats();
    el.textContent = n(s.fps || 0) + ' fps\n' + (s.drawMs || 0).toFixed(2) + ' ms to draw a frame\n' + n(s.dots || 0) + ' dots, ' + n(s.segments || 0) + ' coast segments\n' +
      (s.width || 0) + ' x ' + (s.height || 0) + ' px at ' + (+(s.dpr || 1).toFixed(2)) + 'x';
  };
  paint();
  statsTimer = setInterval(paint, 500);
}
function onKey(e) {
  if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return;
  const t = e.target, tag = t && t.tagName;
  if (tag === 'TEXTAREA' || tag === 'SELECT' || (tag === 'INPUT' && !/^(radio|range|checkbox|color)$/.test(t.type))) return;
  if (timelineKey(e)) return;
  const key = e.key.toLowerCase();
  if (key === 'h') { e.preventDefault(); setPanel(panel.classList.contains('is-hidden'), true); }
  else if (key === 'f') toggleStats();
}

/* ---------- the link: the design rides along in the address, so a bookmark reopens it ---------- */
function readLink() { return GlobeLib.decodeLink(location.hash); }
let logoLinkTold = false;
function writeLink() {
  const lean = GlobeLib.stripLogos(GlobeLib.diffConfig(globe.getConfig(), DEF)), hash = GlobeLib.encodeLink(lean.obj);
  if (lean.dropped && !logoLinkTold) { logoLinkTold = true; toast('Logos aren\'t kept in the link. Save a template to keep them.'); }
  try { history.replaceState(null, '', hash || location.pathname + location.search); } catch (e) { /* a sandboxed page cannot change its address: skip */ }
}
function saveSoon() { clearTimeout(saveTimer); saveTimer = setTimeout(writeLink, 500); }

/* ---------- footer actions ---------- */
function resetAll() {
  const before = globe.getConfig();
  replaceConfig(clone(DEF), { transition: 400 });
  toast('Everything is back to its default.', { action: ['Undo', () => replaceConfig(before, { transition: 400 })] });
}
function randomize() {
  const before = globe.getConfig();
  const pick = a => a[Math.floor(Math.random() * a.length)], chance = p => Math.random() < p;
  const between = (a, b, step) => +(Math.round((a + Math.random() * (b - a)) / step) * step).toFixed(2);
  const themes = allThemes();
  let t = pick(themes), style = pick(STYLES)[0];
  while (themes.length > 1 && t.id === cfg.theme) t = pick(themes);
  while (style === cfg.land.style) style = pick(STYLES)[0];
  const sun = chance(0.45), air = chance(0.6);
  apply({
    theme: t.id, colors: clone(t.colors),
    globe: { grid: chance(0.75) },
    land: { style: style, density: between(0.55, 1.05, 0.05), dotSize: between(0.3, 0.6, 0.05), outline: chance(0.6), halftoneScale: between(0.7, 1, 0.05),
      hexGap: between(0.08, 0.3, 0.02), hatchAngle: between(15, 75, 5), contourRelief: between(0.2, 0.6, 0.05) },
    markers: { show: chance(0.75), pulse: chance(0.3) },
    arcs: { enabled: chance(0.4), count: between(5, 14, 1), height: between(0.2, 0.45, 0.05) },
    light: { enabled: sun, mode: 'manual', azimuth: between(250, 340, 5), elevation: between(10, 35, 5), sheen: chance(0.4), cityLights: sun && chance(0.5) },
    atmosphere: { enabled: air, intensity: between(0.7, 1.3, 0.05), thickness: between(0.15, 0.4, 0.01), gradient: chance(0.4), underGlow: chance(0.25) }
  }, { transition: 400, silent: true });
  toast(t.name + ' with ' + styleName(cfg.land.style).toLowerCase() + ' land.', { action: ['Undo', () => replaceConfig(before, { transition: 400 })] });
}
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch (e) { /* not allowed here: try the older way */ }
  try {
    const ta = h('textarea', { readonly: true, style: 'position:fixed;left:-9999px;top:0' });
    ta.value = text;
    (document.querySelector('dialog[open]') || document.body).append(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch (e) { return false; }
}
function download(name, data, mime) {
  const url = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type: mime || 'text/plain' }));
  const a = h('a', { href: url, download: name });
  (document.querySelector('dialog[open]') || document.body).append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
async function copyConfig() {
  if (await copyText(JSON.stringify(globe.getConfig(), null, 2))) toast('Config JSON copied.');
  else { openExport('config'); toast('This page is not allowed to use the clipboard, so here is the JSON to copy by hand.'); }
}

/* ---------- import ---------- */
function openImport() {
  $('import-msg').textContent = '';
  $('import-msg').className = 'msg';
  $('dlg-import').showModal();
  $('import-code').focus();
}
function importNow() {
  const msg = $('import-msg'), text = $('import-code').value.trim();
  const say = (cls, t) => { msg.className = 'msg ' + cls; msg.textContent = t; };
  if (!text) { say('is-error', 'Paste a config first.'); return; }
  let data;
  try { data = JSON.parse(text); } catch (e) { say('is-error', 'That is not valid JSON: ' + e.message); return; }
  if (data === null || typeof data !== 'object' || Array.isArray(data)) { say('is-error', 'A config is an object in curly braces, like the one "Copy config JSON" gives you.'); return; }
  const notes = [], before = globe.getConfig();
  replaceConfig(designOf(data, notes), { transition: 400 });
  if (notes.length) { say('is-ok', 'Imported, with ' + notes.length + (notes.length === 1 ? ' change: ' : ' changes: ') + notes.slice(0, 6).join(' ') + (notes.length > 6 ? ' And ' + (notes.length - 6) + ' more.' : '')); return; }
  $('dlg-import').close();
  toast('Config imported.', { action: ['Undo', () => replaceConfig(before, { transition: 400 })] });
}

/* ---------- export ---------- */
const exporter = { tab: 'prompt', offline: false, config: null, text: '', run: 0 };
// Optional engine modules and which designs use them: defined in the kit, so Node builds the same engine file.
const hasTimeline = GlobeKit.hasTimeline, MODULE_BLOCKS = GlobeKit.MODULE_BLOCKS;
// What an offline export builds in is downloaded once per file, however many exports ask while it is on its way. A
// failure is not kept, so a later export tries again. read: the response -> a promise of what to keep.
const fetched = {};
function fetchOnce(url, read) {
  if (!fetched[url]) {
    fetched[url] = fetch(url).then(res => { if (!res.ok) throw new Error('HTTP ' + res.status); return read(res); });
    fetched[url].catch(() => { delete fetched[url]; });
  }
  return fetched[url];
}
const fontFile = url => fetchOnce(url, res => res.arrayBuffer().then(buf => new Promise((resolve, reject) => {
  const r = new FileReader();
  r.onload = () => resolve(r.result);
  r.onerror = () => reject(r.error);
  r.readAsDataURL(new Blob([buf], { type: 'font/woff2' }));
})));
// The web fonts a design's text overlays use, as data URLs for the offline page: { key: dataUrl }, or null when there
// are none. They download together. Throws if any font fails.
async function fontData(c) {
  const list = G.overlays.util.fontsInUse(c, {});
  if (!list.length) return null;
  const urls = await Promise.all(list.map(f => fontFile(f.url))), out = {};
  list.forEach((f, i) => { out[f.key] = urls[i]; });
  return out;
}
// The text of each exported block. dist/animated-globe.html carries it inline. The split source page (index.html) names
// a file in its src instead, fetched once here, which needs the page to be served: a file:// page may not fetch.
const SOURCES = {};
const SOURCES_ERROR = 'The export needs the engine files, and this page could not read them. Open the designer with "npm run serve", or open dist/animated-globe.html.';
const sourcesReady = Promise.all(['globe-engine'].concat(MODULE_BLOCKS.map(m => m.id)).map(id => {
  const el = $(id), src = el.getAttribute('src');
  if (!src) { SOURCES[id] = el.textContent; return null; }
  return fetch(src).then(res => { if (!res.ok) throw new Error('HTTP ' + res.status + ' for ' + src); return res.text(); }).then(t => { SOURCES[id] = t; });
}));
sourcesReady.catch(() => {});                                     // reported when someone opens the export
const blockText = id => {
  if (typeof SOURCES[id] !== 'string') throw new Error(SOURCES_ERROR);
  return SOURCES[id].replace(/^\s+|\s+$/g, '') + '\n';
};
// The export carries each block without its code comments, to keep a simple globe small (spec 8.6).
const exportText = id => GlobeLib.stripComments(blockText(id));
const engineSource = c => GlobeKit.engineSource(c, exportText);
const kit = GlobeKit.make({ G: G, lib: GlobeLib, engineSource: c => engineSource(c) });
const { forHtml, pageText, fillsWindow, sizeWords, RATIOS, ratioName, snippetText, promptText, zip } = kit;
const landTier = () => globe.getStats().land || (exporter.config.land.detail < 0.3 ? '110m' : '50m');
const landFile = tier => fetchOnce(G.LAND_URLS[tier], res => res.text().then(text => { JSON.parse(text); return text; }));   // throws unless it is JSON
const EXPORTS = [
  { id: 'prompt', tab: 'Integration prompt', file: 'INTEGRATION_PROMPT.md', mime: 'text/markdown',
    about: 'Hand this to a coding assistant in the other project, together with the files from "Download all". It says what each file is, how to wire the globe in, and how to check the result.',
    make: c => promptText(c, landTier()) },
  { id: 'snippet', tab: 'Embed snippet', file: 'embed-snippet.html', mime: 'text/html',
    about: 'The smallest embed: a box with a size, the engine file and this design. It expects animated-globe.js next to the page.',
    make: c => snippetText(c) },
  { id: 'engine', tab: 'Engine', file: 'animated-globe.js', mime: 'text/javascript',
    about: 'The globe itself: one script with no dependencies. It carries the overlays and timeline code only when this design uses them.',
    make: c => engineSource(c) },
  { id: 'config', tab: 'Config JSON', file: 'globe.config.json', mime: 'application/json',
    about: 'This design as data: every setting in the panel. Without a timeline it also holds where the globe is turned right now. "Import JSON" reads it back.',
    make: c => JSON.stringify(c, null, 2) + '\n' },
  { id: 'page', tab: 'Standalone page', file: 'globe.html', mime: 'text/html',
    about: 'A complete page with the engine and this design built in. Open it in a browser to see exactly what you are shipping.',
    make: async c => {
      if (!exporter.offline) return pageText(c, null);
      const tier = landTier(), loading = fontData(c);                 // started now, so the fonts download beside the coastline
      loading.catch(() => {});                                        // a font failure is dealt with below, after the coastline's
      const land = await landFile(tier);                              // a coastline failure throws: showExport falls back to the network page
      let fonts = null, note = '';
      try { fonts = await loading; } catch (e) { note = 'A font did not download, so the page will load fonts from the network instead.'; }
      const text = pageText(c, land, tier, fonts);
      return note ? { text: text, note: note } : text;
    } }
];
async function openExport(id) {
  try { await sourcesReady; } catch (e) { toast(SOURCES_ERROR); return; }
  exporter.config = globe.getConfig();
  $('dlg-export').showModal();
  showExport(id || exporter.tab);
}
async function showExport(id) {
  exporter.tab = id;
  const def = EXPORTS.find(e => e.id === id), run = ++exporter.run, code = $('export-code');
  for (const b of $('export-tabs').children) b.setAttribute('aria-selected', String(b.dataset.id === id));
  $('export-about').textContent = def.about;
  $('export-options').hidden = id !== 'page';
  $('export-download').textContent = 'Download ' + def.file;
  let text, note = '';
  try {
    text = await def.make(exporter.config);
    if (typeof text !== 'string') { note = text.note; text = text.text; }   // made, with something to say about it
  }
  catch (e) {
    if (run !== exporter.run) return;
    exporter.offline = false;
    $('export-offline').checked = false;
    toast('The coastline data did not download, so the page will load it from the network instead.');
    text = pageText(exporter.config, null);
  }
  if (run !== exporter.run) return;
  if (note) toast(note);
  exporter.text = text;
  code.value = text;
  code.scrollTop = 0;
  $('export-size').textContent = (new Blob([text]).size / 1024).toFixed(1) + ' KB';
}
async function downloadKit() {
  const c = exporter.config, tier = landTier(), enc = new TextEncoder();
  let land = null;
  try { land = await landFile(tier); } catch (e) { land = null; }
  const files = kit.kitFiles(c, { tier: tier, land: land });
  download('animated-globe-kit.zip', zip(files.map(f => ({ name: 'animated-globe-kit/' + f.name, data: enc.encode(f.text) }))));
  toast(land ? 'Downloaded the kit: ' + files.length + ' files in one zip.' : 'Downloaded the kit without the coastline file, which did not download.');
}

/* ---------- Add to Current Project: the handoff to /pdp:animate-globe ---------- */
// Shown only when tools/serve.mjs was started with --project. The skill writes <project>/.animated-globe/context.json
// (what it found in the project); the answers here, the kit and a preview go back to the server, which writes them
// beside it and exits. The Claude session waiting on that exit then builds the globe into the project.
const handoff = { ctx: null, a: null, sent: false };
const HO = {
  where: [['new', 'A new intro / hero landing page'], ['existing', 'An existing page']],
  position: [['replace-hero', 'Replace its current hero'], ['top', 'At the top, as a new hero'], ['background', 'Full-bleed background behind the content'], ['after', 'As its own section after…']],
  layout: [['centered', 'Centered hero'], ['split-right', 'Split: text left, globe right'], ['split-left', 'Split: globe left, text right'], ['card', 'Contained card']],
  copy: [['write', 'Use this copy'], ['overlays', 'Only the design\'s overlays'], ['placeholder', 'Placeholders I fill in later']],
  small: [['same', 'Same globe'], ['smaller', 'A smaller globe'], ['poster', 'A still image of it'], ['hide', 'Hide it']],
  loading: [['lazy', 'When scrolled into view'], ['eager', 'Right away']],
  touch: [['pan-y', 'Page scrolls past it'], ['none', 'Globe takes every drag']],
  hosting: [['self', 'Host in this project'], ['cdn', 'Load from the CDN']],
  wiring: [['static', 'Fixed design'], ['theme', 'Colors as props (light and dark)']]
};
const pascal = s => (String(s || '').replace(/[^A-Za-z0-9]+(.)?/g, (m, c) => (c ? c.toUpperCase() : '')).replace(/^./, c => c.toUpperCase()) || 'Page');
function handoffDefaults(ctx) {
  const prev = ctx.previous && typeof ctx.previous === 'object' ? ctx.previous : {};
  const pages = Array.isArray(ctx.pages) ? ctx.pages : [];
  const forced = !!(ctx.constraints && ctx.constraints.selfHostRequired);
  return Object.assign({
    where: 'new', pageName: 'Welcome', route: '/welcome', page: pages.length ? pages[0].file : '',
    position: 'replace-hero', after: '', layout: 'centered',
    copy: 'write', headline: '', subcopy: '', ctaLabel: '', ctaHref: '',
    small: 'same', loading: 'lazy', touch: 'pan-y', hosting: 'self', wiring: 'static',
    componentName: 'AnimatedGlobe', folder: (ctx.componentsDir || 'src/components') + '/animated-globe', notes: ''
  }, prev, forced ? { hosting: 'self' } : {});
}
function renderHandoff() {
  const ctx = handoff.ctx, a = handoff.a, body = $('handoff-body');
  const pages = Array.isArray(ctx.pages) ? ctx.pages : [];
  const page = pages.find(p => p.file === a.page) || null;
  const set = (k, v, redraw) => { a[k] = v; if (redraw) renderHandoff(); };
  const select = (k, opts, redraw) => {
    const s = h('select', { class: 'field', 'aria-label': k }, opts.map(o => h('option', { value: o[0], text: o[1], selected: o[0] === a[k] })));
    return on(s, 'change', () => set(k, s.value, redraw));
  };
  const text = (k, attrs) => { const i = h('input', Object.assign({ class: 'field', type: 'text', value: a[k], spellcheck: 'false', autocomplete: 'off' }, attrs || {})); return on(i, 'input', () => set(k, i.value)); };
  const row = (label, control, help) => h('div', { class: 'row' + (help ? ' is-block' : '') }, [h('span', { class: 'row-label' }, [h('span', { class: 'lbl', text: label })]), control].concat(help ? [h('p', { class: 'ho-help', text: help })] : []));
  const title = t => h('h3', { class: 'ho-title', text: t });
  const heroCopy = a.where === 'new' || (a.position === 'replace-hero' || a.position === 'top');
  const forced = ctx.constraints && ctx.constraints.selfHostRequired;
  const kids = [
    h('p', { text: 'Claude Code builds this design into ' + (ctx.projectName || 'your project') + ' when you press Add. These answers tell it where and how. Nothing in the project changes until then.' }),
    title('Where'),
    row('Put it on', select('where', pages.length ? HO.where : HO.where.slice(0, 1), true))
  ];
  if (a.where === 'new') {
    kids.push(row('Page name', text('pageName', { maxlength: 60 })));
    if (ctx.router && ctx.router !== 'none') kids.push(row('Route', text('route', { maxlength: 80, placeholder: '/welcome' })));
  } else {
    kids.push(row('Page', select('page', pages.map(p => [p.file, (p.route ? p.route + '  ·  ' : '') + (p.name || p.file)]), true)));
    kids.push(row('Position', select('position', HO.position, true)));
    if (a.position === 'after') {
      const sections = page && Array.isArray(page.sections) ? page.sections : [];
      kids.push(row('After', sections.length ? select('after', [['', 'Choose a section']].concat(sections.map(s => [s, s]))) : text('after', { placeholder: 'The section it follows' })));
    }
  }
  if (!(a.where === 'existing' && a.position === 'background')) kids.push(row('Layout', select('layout', HO.layout)));
  if (heroCopy) {
    kids.push(title('Hero copy'), row('Copy', select('copy', HO.copy, true)));
    if (a.copy === 'write') {
      kids.push(row('Headline', text('headline', { maxlength: 120, placeholder: 'Built for every corner of the world' })));
      kids.push(row('Subcopy', text('subcopy', { maxlength: 240 })));
      kids.push(row('Button', text('ctaLabel', { maxlength: 40, placeholder: 'Get started' })));
      kids.push(row('Button link', text('ctaHref', { maxlength: 200, placeholder: '/signup' })));
    }
  }
  kids.push(
    title('Behavior'),
    row('Small screens', select('small', HO.small)),
    row('Start', select('loading', HO.loading)),
    row('Touch', select('touch', HO.touch)),
    row('Coastline & fonts', forced
      ? h('span', { class: 'ho-fixed', text: 'Hosted in this project (' + (ctx.constraints.reason || 'required here') + ')' })
      : select('hosting', HO.hosting)),
    row('Design', select('wiring', HO.wiring)),
    title('Component'),
    row('Name', text('componentName', { maxlength: 60 })),
    row('Folder', text('folder', { maxlength: 160 })),
    row('Notes', text('notes', { maxlength: 1000, placeholder: 'Anything else Claude should know' }))
  );
  body.replaceChildren(...kids);
}
async function openHandoff() {
  if (handoff.sent) { toast('This design was already sent. Return to Claude Code.'); return; }
  try { await sourcesReady; } catch (e) { toast(SOURCES_ERROR); return; }
  if (!handoff.a) handoff.a = handoffDefaults(handoff.ctx);
  $('handoff-msg').textContent = ''; $('handoff-msg').className = 'msg grow';
  renderHandoff();
  $('dlg-handoff').showModal();
}
const snapshotUrl = () => new Promise(resolve => {
  const t = setTimeout(() => resolve(null), 4000);
  globe.snapshot(b => {
    clearTimeout(t);
    if (!b) { resolve(null); return; }
    const r = new FileReader();
    r.onload = () => resolve(r.result); r.onerror = () => resolve(null);
    r.readAsDataURL(b);
  });
});
// What the answers leave unclear, as messages; empty when they can be sent.
function handoffProblems(a, ctx) {
  const out = [];
  if (a.where === 'new' && !a.pageName.trim()) out.push('Give the new page a name.');
  if (a.where === 'new' && ctx.router && ctx.router !== 'none' && !/^\/[\w\-/]*$/.test(a.route.trim())) out.push('The route starts with / and uses letters, numbers, - and /.');
  if (a.where === 'existing' && !a.page) out.push('Choose the page.');
  if (!/^[A-Z][A-Za-z0-9]*$/.test(a.componentName.trim())) out.push('The component name is one word starting with a capital letter, like AnimatedGlobe.');
  if (!a.folder.trim() || /(^|[\\/])\.\.([\\/]|$)/.test(a.folder) || /^([a-z]:|[\\/])/i.test(a.folder.trim())) out.push('The folder is a path inside the project, like src/components/animated-globe.');
  return out;
}
async function sendHandoff() {
  const a = handoff.a, ctx = handoff.ctx, msg = $('handoff-msg'), btn = $('handoff-send');
  const problems = handoffProblems(a, ctx);
  if (problems.length) { msg.className = 'msg grow is-error'; msg.textContent = problems[0]; return; }
  btn.disabled = true; msg.className = 'msg grow'; msg.textContent = 'Sending…';
  try {
    const c = globe.getConfig(), tier = globe.getStats().land || (c.land.detail < 0.3 ? '110m' : '50m'), self = a.hosting === 'self' || !!(ctx.constraints && ctx.constraints.selfHostRequired);
    let land = null, landNote = '';
    if (self) { try { land = await landFile(tier); } catch (e) { landNote = 'The coastline file did not download in the browser; fetch ' + G.LAND_URLS[tier] + ' into the project.'; } }
    const fonts = G.overlays.util.fontsInUse(c, {}).map(f => ({ key: f.key, url: f.url }));
    const answers = Object.assign({}, a, { pageName: a.pageName.trim(), route: a.route.trim(), componentName: a.componentName.trim(), folder: a.folder.trim().replace(/\\/g, '/'), hosting: self ? 'self' : 'cdn' });
    if (answers.where === 'new') { answers.page = ''; answers.position = ''; answers.after = ''; answers.newComponent = pascal(answers.pageName) + 'Page'; }
    const body = {
      answers: answers,
      design: { name: c.meta.name || 'Globe', tier: tier, landUrl: G.LAND_URLS[tier], fonts: fonts, landNote: landNote,
        modules: MODULE_BLOCKS.filter(m => m.uses(c)).map(m => m.id), container: c.container, background: c.globe.backgroundTransparent ? 'transparent' : c.colors.background },
      files: kit.kitFiles(c, { tier: tier, land: land }),
      preview: await snapshotUrl()
    };
    const res = await fetch('/api/handoff', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    const out = await res.json().catch(() => ({}));
    if (!res.ok || !out.ok) throw new Error(out.message || 'HTTP ' + res.status);
    handoff.sent = true;
    $('handoff-body').replaceChildren(
      h('p', { class: 'msg is-ok', text: 'Sent to ' + (ctx.projectName || 'the project') + '.' }),
      h('p', { text: 'Return to Claude Code: it is building the globe into the project now. This page has done its part and can be closed.' }));
    msg.textContent = ''; btn.hidden = true;
    $('btn-handoff').disabled = true; $('btn-handoff').textContent = 'Sent to project';
  } catch (e) {
    btn.disabled = false;
    msg.className = 'msg grow is-error';
    msg.textContent = 'Could not send: ' + reasonOf(e) + '. Is the Claude Code session that opened this page still running?';
  }
}
// The server knows a project: show the button, and open the design that project already has (unless a link names one).
async function initHandoff() {
  const info = await serverInfo;
  if (!info || !info.handoff) return;
  let ctx = null;
  try { const r = await fetch('/api/project'); ctx = r.status === 200 ? await r.json() : null; } catch (e) { ctx = null; }
  handoff.ctx = ctx && typeof ctx === 'object' ? ctx : {};
  const btn = $('btn-handoff');
  btn.hidden = false;
  $('btn-export').classList.remove('is-primary');
  $('handoff-project').textContent = handoff.ctx.projectName ? 'Project: ' + handoff.ctx.projectName : '';
  if (!readLink()) {
    try {
      const r = await fetch('/api/previous');
      if (r.status === 200) { replaceConfig(await r.json()); toast('Opened the design already in ' + (handoff.ctx.projectName || 'this project') + '.'); }
    } catch (e) { /* no earlier design */ }
  }
}

/* ---------- start ---------- */
document.body.append(h('div', { html: '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><clipPath id="tile-clip"><path d="' + BLOB + '"/></clipPath></defs></svg>' }).firstChild);
globe = G.create($('globe'), cfg, { ui: false, sizing: 'none', pageBlur: true, onStatus: onStatus, onViewChange: onView, onSun: s => paintSun(s.ms, s.latitude, s.longitude), onChange: onEngineChange,
  timeline: 'manual', onTimeline: onTimeline });
buildPanel();
buildTimeline();
if (cfg.timeline.keyframes.length) { tlBox.hidden = false; tlToggle.setAttribute('aria-expanded', 'true'); }
stageTools();
viewBinds = binds.filter(b => b.key === 'globe.latitude' || b.key === 'globe.longitude');
// For checks from the browser console and automated tests: the designer's globe and a few entry points. Not part of any export.
window.GlobeDesigner = Object.freeze({ get globe() { return globe; }, get config() { return clone(cfg); }, apply: (p, o) => apply(p, o), engineSource: c => engineSource(c),
  ready: sourcesReady,
  get timeline() { return globe.timeline; } });
refresh();
layout(false);

on($('panel-hide'), 'click', () => setPanel(false));
on($('panel-show'), 'click', () => setPanel(true));
on($('sheet-toggle'), 'click', () => {
  const open = panel.classList.toggle('is-open'), btn = $('sheet-toggle');
  btn.setAttribute('aria-expanded', String(open));
  btn.setAttribute('aria-label', open ? 'Collapse settings' : 'Expand settings');
  layout(true);
});
on($('btn-reset'), 'click', resetAll);
on($('btn-random'), 'click', randomize);
on($('btn-copy'), 'click', copyConfig);
on($('btn-import'), 'click', openImport);
on($('btn-export'), 'click', () => openExport());
on(document, 'keydown', onKey);
on(window, 'resize', () => layout(false));
mqSmall.addEventListener('change', () => { placeKfCard(); layout(false); });
mqStill.addEventListener('change', refresh);
on(globe.canvas, 'pointerup', saveSoon);
on(globe.canvas, 'keyup', saveSoon);

for (const d of document.querySelectorAll('dialog')) {
  on(d, 'click', e => { if (e.target === d) d.close(); });         // a click on the backdrop closes it
  for (const b of d.querySelectorAll('[data-close]')) on(b, 'click', () => d.close());
}
for (const e of EXPORTS) {
  const tab = on(h('button', { class: 'tab', type: 'button', role: 'tab', text: e.tab, 'aria-selected': 'false' }), 'click', () => showExport(e.id));
  tab.dataset.id = e.id;
  $('export-tabs').append(tab);
}
const offline = h('input', { type: 'checkbox', id: 'export-offline' });
on(offline, 'change', () => { exporter.offline = offline.checked; showExport('page'); });
$('export-options').append(h('label', { class: 'check' }, [offline, 'Build the coastline data and fonts into the page, so it also works with no network. This makes the file much larger.']));
on($('export-copy'), 'click', async () => { toast((await copyText(exporter.text)) ? 'Copied.' : 'This page is not allowed to use the clipboard. Select the text and copy it by hand.'); });
on($('export-download'), 'click', () => { const def = EXPORTS.find(e => e.id === exporter.tab); download(def.file, exporter.text, def.mime); });
on($('export-zip'), 'click', downloadKit);
on($('import-apply'), 'click', importNow);
on($('tpl-name'), 'input', () => { templateHint(); templateSay('', '', false); });
on($('tpl-name'), 'keydown', e => { if (e.key === 'Enter') { e.preventDefault(); submitTemplate(false); } });
on($('tpl-save'), 'click', () => submitTemplate(false));
on($('tpl-replace'), 'click', () => submitTemplate(true));
initTemplates();
on($('btn-handoff'), 'click', openHandoff);
on($('handoff-send'), 'click', sendHandoff);
initHandoff();
on($('import-paste'), 'click', async () => {
  try { $('import-code').value = await navigator.clipboard.readText(); }
  catch (e) { $('import-msg').className = 'msg is-error'; $('import-msg').textContent = 'The browser did not allow reading the clipboard. Paste into the box instead.'; }
});
on($('import-file'), 'click', () => $('import-input').click());
on($('import-input'), 'change', async () => {
  const f = $('import-input').files[0];
  if (f) $('import-code').value = await f.text();
  $('import-input').value = '';
});
})();
