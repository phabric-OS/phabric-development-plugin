/*! Animated Globe 1.0.0. Dependency-free WebGL2 globe. Land data: world-atlas@2.0.2 (Natural Earth, public domain). */
(function (root) {
'use strict';

const VERSION = '1.0.0';
const LAND_URLS = {
  '110m': 'https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/land-110m.json',
  '50m': 'https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/land-50m.json'
};
const PI = Math.PI, TAU = PI * 2, DEG = PI / 180;

/* ------------------------------------------------------------------ *
 * Config. Every setting lives in this one object: the designer panel,
 * JSON export and JSON import all read and write it.
 * ------------------------------------------------------------------ */
const DEFAULT_CONFIG = {
  version: 2,
  theme: 'mono',
  meta: { name: '', savedAt: '' },   // a saved template's display name and save time; the engine ignores both
  globe: {
    preview: false,            // on: auto-rotate and animate. off: still until someone hovers or drags
    scale: 0.9,
    fit: 'cover',              // cover: sized from the longer side (large, cropped). contain: from the shorter side
    offsetX: 0,
    offsetY: 0.18,
    latitude: 42,
    longitude: -15,
    grid: true,
    gridWidth: 1,
    backgroundTransparent: false,
    gridBack: 0.4,             // how strongly grid lines on the far side show through
    backside: 0.06             // how much land on the far side shows through
  },
  // The box the globe lives in. Responsive leaves its size to the page; fixed and aspect are applied to the element by create().
  container: {
    width: 'responsive', widthPx: 960,
    height: 'responsive', aspect: 1.7778, heightPx: 600,
    position: 'relative',      // relative: globe.offsetX/Y as fractions of the box. fixed: the globe's center at x, y px from the top-left
    x: 480, y: 300,
    radius: 0                  // corner radius of the frame, with a solid background
  },
  ocean: { mode: 'solid', opacity: 0.35, blur: 0.5, edge: 0.3 },   // solid | glass | clear (v1: globe.oceanTransparent); the rest apply to glass
  interaction: { direction: 1, speed: 0.3, smoothing: 1, dragSpeed: 0.5, onHover: 'rotate', drag: true },   // drag: whether visitors can turn the globe
  land: {
    style: 'dotsOutline', density: 0.8, detail: 0.5, dotSize: 0.4,
    outline: true, outlineWidth: 1,
    halftoneSource: 'view', halftoneScale: 0.85,
    hexGap: 0.14,
    hatchAngle: 35,
    lineWidth: 1,
    contourRelief: 0.35,
    fillMode: 'solid', glassOpacity: 0.5, glassBlur: 0.4   // glass fill, Solid style only
  },
  markers: { show: true, count: 40, source: 'cities', size: 1, pulse: false, seed: 1 },
  arcs: {
    enabled: false, count: 8, speed: 1, height: 0.3, width: 1.5, trail: 0.45, path: 0.12,
    endpoint: 'pulse', source: 'markers', loop: true
  },
  light: {
    enabled: false, mode: 'manual', azimuth: 305, elevation: 20,
    intensity: 1, ambient: 0.15, softness: 0.25, sheen: false, cityLights: false,
    now: true, date: '', clock: '', zone: 'local',
    animate: false, duration: 60, direction: 1, loop: true, lock: false,
    colorMode: 'solid', gradient: 'golden', shadowMode: 'flat', shadowGradient: 'dusk'
  },
  atmosphere: { enabled: false, intensity: 1, thickness: 0.25, softness: 0.5, gradient: false, underGlow: false, respectSun: true },
  // A glow that stays outside the globe's edge and has a motion of its own; drawn by the flare module. motion: none | flicker |
  // breathe | solar | aurora | wind | pulse. strength: how much the motion does. detail: its fine structure (rays, curtains,
  // streaks, rings). eruptions and eruptionSize: solar. angle: where the wind blows to (0 up, 90 right). seed: the pattern.
  flare: { enabled: false, intensity: 1, thickness: 0.3, softness: 0.5, gradient: false, underGlow: false, respectSun: true,
    motion: 'flicker', speed: 1, strength: 0.5, detail: 0.5, eruptions: 0.4, eruptionSize: 0.5, angle: 90, seed: 1 },
  colors: {
    background: '#0A0A0A', ocean: '#000000', dots: '#FFFFFF', fill: '#333333', outline: '#FFFFFF', grid: '#616161',
    markers: '#00E5FF', arcStart: '#FFFFFF', arcEnd: '#00E5FF',
    glow: '#8FB8FF', glowInner: '#FFFFFF', light: '#FFF1DC', cityLights: '#FFD9A0',
    flare: '#FFB45C', flareInner: '#FFF1D6'   // new colors go last: the designer's theme lists are in this order
  },
  overlays: [],                // text and logos (at most 12), each filled out from OVERLAY; drawn by the overlays module
  // The journey into this design (spec 10): keyframes (at most 64), each filled out from KEYFRAME; played by the timeline
  // module. delayPause: seconds a loop waits after a visitor lets go.
  timeline: { enabled: false, play: 'once', delayPause: 3, intro: 'none', keyframes: [] }
};
// One keyframe's settings (spec 10.1). target names an overlay, for the overlay types; group is 'intro' for a preset's
// keyframes. sanitize adds from and to: null, or the values the type takes.
const KEYFRAME = { type: 'zoom', at: 0, dur: 1, ease: 'easeOut', target: '', group: '', from: null, to: null };
// The values each type takes in from and to: a number, 'design', { rel: n }, a switch, or a name.
const KEYFRAME_KEYS = {};
('zoom:scale|position:x,y|rotation:lat,lon|flyTo:city,lat,lon|rotationSpeed:speed,direction|opacity:opacity|light:azimuth,elevation,timeOfDay|atmosphere:intensity|flare:intensity|' +
  'landReveal:amount|draw:amount,style|landStyle:style|theme:colors|arcs:enabled|markers:show|overlayBegin:|overlayPause:|overlayStop:|overlayFadeIn:|overlayFadeOut:')
  .split('|').forEach(t => { const a = t.split(':'); KEYFRAME_KEYS[a[0]] = a[1] ? a[1].split(',') : []; });
// One overlay's settings (spec 9.2). Placement fields that the attach mode doesn't use are kept but ignored.
const OVERLAY = {
  type: 'text', name: 'Text', visible: true, attach: 'screen',
  distance: 1.25, angle: 90, tilt: 0, follow: 'globe', spinSpeed: 0.2, repeat: false,
  lat: 0, lon: 0, rotation: 0, size: 0.12, opacity: 1,
  text: 'Connected worldwide', font: 'inter', weight: 600, italic: false, letterSpacing: 0, lineHeight: 1.2, align: 'center', case: 'none',
  svg: '', color: 'original',
  fill: { kind: 'solid', color: '#FFFFFF', gradient: 'golden' }, outline: { preset: 'none', color: '#000000' }, glow: { preset: 'none', color: '#8FB8FF' }
};

// [min, max, step] for every numeric setting. The panel builds its sliders from this table.
const RANGES = {
  'globe.scale': [0.3, 1.5, 0.01], 'globe.offsetX': [-1, 1, 0.01], 'globe.offsetY': [-1, 1, 0.01],
  'globe.latitude': [-90, 90, 0.1], 'globe.longitude': [-180, 180, 0.1],
  'globe.gridWidth': [0.25, 4, 0.05], 'globe.gridBack': [0, 1, 0.01], 'globe.backside': [0, 0.5, 0.01],
  'interaction.speed': [0, 2, 0.01], 'interaction.smoothing': [0, 1, 0.01], 'interaction.dragSpeed': [0, 2, 0.01],
  'land.density': [0.1, 1.5, 0.01], 'land.detail': [0, 1, 0.01], 'land.dotSize': [0.05, 2, 0.01],
  'land.outlineWidth': [0.25, 4, 0.05], 'land.halftoneScale': [0.2, 1.2, 0.01], 'land.hexGap': [0, 0.6, 0.01],
  'land.hatchAngle': [0, 90, 1], 'land.lineWidth': [0.25, 4, 0.05], 'land.contourRelief': [0, 1, 0.01],
  'markers.count': [0, 200, 1], 'markers.size': [0.2, 3, 0.05], 'markers.seed': [1, 9999, 1],
  'arcs.count': [0, 50, 1], 'arcs.speed': [0.1, 3, 0.05], 'arcs.height': [0, 1, 0.01], 'arcs.width': [0.5, 6, 0.1],
  'arcs.trail': [0.05, 1, 0.01], 'arcs.path': [0, 0.6, 0.01],
  'light.azimuth': [0, 360, 1], 'light.elevation': [-90, 90, 1], 'light.intensity': [0, 2, 0.01],
  'light.ambient': [0, 1, 0.01], 'light.softness': [0.01, 1, 0.01], 'light.duration': [5, 86400, 1],
  'atmosphere.intensity': [0, 2, 0.01], 'atmosphere.thickness': [0.02, 1, 0.01], 'atmosphere.softness': [0, 1, 0.01],
  'flare.intensity': [0, 2, 0.01], 'flare.thickness': [0.02, 1, 0.01], 'flare.softness': [0, 1, 0.01], 'flare.speed': [0.1, 3, 0.01],
  'flare.strength': [0, 1, 0.01], 'flare.detail': [0, 1, 0.01], 'flare.eruptions': [0, 1, 0.01], 'flare.eruptionSize': [0, 1, 0.01],
  'flare.angle': [0, 360, 1], 'flare.seed': [1, 9999, 1],
  'container.widthPx': [120, 4096, 1], 'container.heightPx': [120, 4096, 1], 'container.aspect': [0.25, 4, 0.0001],
  'container.x': [-2048, 4096, 1], 'container.y': [-2048, 4096, 1], 'container.radius': [0, 64, 1],
  'ocean.opacity': [0, 1, 0.01], 'ocean.blur': [0, 1, 0.01], 'ocean.edge': [0, 1, 0.01],
  'land.glassOpacity': [0, 1, 0.01], 'land.glassBlur': [0, 1, 0.01]
};
// The shared gradient presets (light, shadow, and later overlays). 'theme' is a further choice built from the colors.
const GRADIENTS = Object.freeze([
  ['golden', 'Golden hour', ['#FFF4D6', '#FFC36B', '#FF7A3D']],
  ['dusk', 'Dusk', ['#6A5A9E', '#2E2A63', '#0B1026']],
  ['twilight', 'Twilight', ['#F49AC1', '#7A5CC4', '#1C2A5E']],
  ['aurora', 'Aurora', ['#7CFFCB', '#34C6F5', '#7A4BFF']],
  ['ember', 'Ember', ['#FFD27A', '#FF6B35', '#7A1E0E']],
  ['ice', 'Ice', ['#FFFFFF', '#BFE6FF', '#5A9BD5']],
  ['neon', 'Neon', ['#00E5FF', '#FF3DF2']],
  ['mono', 'Mono', ['#FFFFFF', '#6B6B6B']]
].map(g => Object.freeze({ id: g[0], name: g[1], stops: Object.freeze(g[2]) })));
const GRADIENT_IDS = ['theme'].concat(GRADIENTS.map(g => g.id));
const INTEGERS = { 'markers.count': 1, 'markers.seed': 1, 'arcs.count': 1, 'flare.seed': 1,
  'container.widthPx': 1, 'container.heightPx': 1, 'container.x': 1, 'container.y': 1, 'container.radius': 1 };
const ENUMS = {
  'container.width': ['responsive', 'fixed'],
  'container.height': ['responsive', 'aspect', 'fixed'],
  'container.position': ['relative', 'fixed'],
  'ocean.mode': ['solid', 'glass', 'clear'],
  'land.fillMode': ['solid', 'glass'],
  'light.colorMode': ['solid', 'gradient'],
  'light.shadowMode': ['flat', 'gradient'],
  'light.gradient': GRADIENT_IDS,
  'light.shadowGradient': GRADIENT_IDS,
  'globe.fit': ['cover', 'contain'],
  'interaction.direction': [1, -1],
  'interaction.onHover': ['rotate', 'stop'],
  'land.style': ['dots', 'outline', 'solid', 'dotsOutline', 'halftone', 'hex', 'hatch', 'contour', 'mesh'],
  'land.halftoneSource': ['view', 'light'],
  'markers.source': ['cities', 'random'],
  'arcs.endpoint': ['pulse', 'dot', 'none'],
  'arcs.source': ['markers', 'cities'],
  'light.mode': ['manual', 'time'],
  'light.direction': [1, -1],
  'flare.motion': ['none', 'flicker', 'breathe', 'solar', 'aurora', 'wind', 'pulse']
};
const FONT_IDS = ['system-sans', 'system-serif', 'system-mono', 'inter', 'dm-sans', 'manrope', 'space-grotesk', 'sora', 'archivo', 'bebas-neue', 'playfair-display', 'fraunces', 'jetbrains-mono'];
// Overlay fields go in the same tables, as "overlays.<field>".
[[RANGES, { distance: [0, 3, 0.01], angle: [0, 360, 1], tilt: [0, 80, 1], spinSpeed: [-10, 10, 0.1], lat: [-90, 90, 0.1], lon: [-180, 180, 0.1],
  rotation: [-180, 180, 1], size: [0.02, 2, 0.01], opacity: [0, 1, 0.01], weight: [100, 900, 100], letterSpacing: [-0.2, 1, 0.01], lineHeight: [0.8, 3, 0.05] }],
[ENUMS, { type: ['text', 'logo'], attach: ['screen', 'ring', 'surface'], follow: ['globe', 'custom', 'none'], align: ['left', 'center', 'right'],
  case: ['none', 'upper', 'lower', 'title'], color: ['original', 'mono', 'fill'], font: FONT_IDS, 'fill.kind': ['solid', 'theme', 'gradient'],
  'fill.gradient': GRADIENT_IDS, 'outline.preset': ['none', 'thin', 'bold', 'double'], 'glow.preset': ['none', 'soft', 'neon', 'under'] }]
].forEach(t => { for (const k in t[1]) t[0]['overlays.' + k] = t[1][k]; });
INTEGERS['overlays.weight'] = 1;
RANGES['timeline.delayPause'] = [0, 30, 0.1]; RANGES['timeline.keyframes.at'] = [0, 600, 0.01]; RANGES['timeline.keyframes.dur'] = [0, 60, 0.01];
ENUMS['timeline.play'] = ['once', 'loop']; ENUMS['timeline.keyframes.type'] = Object.keys(KEYFRAME_KEYS);
ENUMS['timeline.keyframes.ease'] = ['linear', 'easeIn', 'easeOut', 'easeInOut', 'spring']; ENUMS['timeline.keyframes.group'] = ['', 'intro'];

/* ------------------------------------------------------------------ *
 * Small helpers
 * ------------------------------------------------------------------ */
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const wrap180 = d => ((d + 180) % 360 + 360) % 360 - 180;
const isObj = o => o !== null && typeof o === 'object' && !Array.isArray(o);
const clone = o => JSON.parse(JSON.stringify(o));
const smooth = u => u * u * (3 - 2 * u);
const tick = () => new Promise(r => setTimeout(r, 0));

function merge(dst, src) {
  for (const k in src) {
    if (isObj(src[k]) && isObj(dst[k])) merge(dst[k], src[k]);
    else if (src[k] !== undefined) dst[k] = isObj(src[k]) ? clone(src[k]) : src[k];
  }
  return dst;
}
function normHex(s) {
  if (typeof s !== 'string') return null;
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(s.trim());
  if (!m) return null;
  let h = m[1];
  if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  return '#' + h.toUpperCase();
}
function hexToRgb(s) {
  const h = normHex(s) || '#000000';
  return [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
}
// The stops of a gradient preset. 'theme' follows the colors: light runs light -> glowInner, shadow glow -> background.
function gradientStops(id, colors, role) {
  if (id === 'theme') return role === 'shadow' ? [colors.glow, colors.background] : [colors.light, colors.glowInner];
  const g = GRADIENTS.find(x => x.id === id) || GRADIENTS[role === 'shadow' ? 1 : 0];
  return g.stops.slice();
}
// n RGBA texels, the stops evenly spaced and blended in sRGB.
function rampRow(stops, n) {
  const out = new Uint8Array(n * 4), rgb = stops.map(hexToRgb);
  while (rgb.length < 2) rgb.push(rgb[0] || [0, 0, 0]);
  const last = rgb.length - 1;
  for (let i = 0; i < n; i++) {
    const t = n > 1 ? i / (n - 1) * last : 0, k = Math.min(Math.floor(t), last - 1), u = t - k;
    for (let ch = 0; ch < 3; ch++) out[i * 4 + ch] = Math.round(255 * (rgb[k][ch] + (rgb[k + 1][ch] - rgb[k][ch]) * u));
    out[i * 4 + 3] = 255;
  }
  return out;
}
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// Globe space: +y is north, longitude 0 faces +z, east is +x.
function ll2v(lat, lon) {
  const p = lat * DEG, l = lon * DEG, c = Math.cos(p);
  return [c * Math.sin(l), Math.sin(p), c * Math.cos(l)];
}

// v1 keys under "globe" that moved to another section; sanitize() migrates them without a note.
const MOVED_GLOBE_KEYS = { oceanTransparent: 'ocean.mode' };
// v1: the ocean was a switch on the globe. It now lives in its own section; an explicit ocean.mode wins.
// A patch for update() is translated before it is merged, since the config it merges into already has an ocean.mode.
function migrate(p) {
  if (!isObj(p) || !isObj(p.globe) || !('oceanTransparent' in p.globe)) return p;
  const out = Object.assign({}, p), g = Object.assign({}, p.globe), v = g.oceanTransparent;
  delete g.oceanTransparent;
  out.globe = g;
  if (typeof v === 'boolean' && !(isObj(p.ocean) && 'mode' in p.ocean)) out.ocean = Object.assign({}, p.ocean, { mode: v ? 'clear' : 'solid' });
  return out;
}

// One value against one field spec: { type: number|enum|bool|string|color|object, def, range, int, values, max, fields }.
// Returns the value to keep; anything unusable goes back to the default and is noted.
function checkField(spec, v, path, notes) {
  if (spec.type === 'object') return checkFields(spec.fields, isObj(v) ? v : {}, path, notes, v !== undefined && !isObj(v));
  if (v === undefined) return spec.def;
  if (spec.type === 'raw') return v;                                // checked by its owner
  const keep = msg => { notes.push('"' + path + '" ' + msg + ' and kept ' + JSON.stringify(spec.def) + '.'); return spec.def; };
  if (spec.type === 'number') {
    if (typeof v === 'string' && v.trim() !== '') v = Number(v);
    if (typeof v !== 'number' || !isFinite(v)) return keep('must be a number');
    if (spec.int) v = Math.round(v);
    if (spec.range) { const c = clamp(v, spec.range[0], spec.range[1]); if (c !== v) notes.push('"' + path + '" was clamped to ' + c + '.'); v = c; }
    return v;
  }
  if (spec.type === 'enum') return spec.values.indexOf(v) >= 0 ? v : keep('must be one of ' + spec.values.join(', '));
  if (spec.type === 'bool') return typeof v === 'boolean' ? v : keep('must be true or false');
  if (spec.type === 'color') { const h = normHex(v); return h || keep('is not a hex color'); }
  if (spec.type === 'string') return typeof v === 'string' && v.length <= (spec.max || 64) ? v : keep('must be text of at most ' + (spec.max || 64) + ' characters');
  return spec.def;
}
function checkFields(fields, val, path, notes, wrongType) {
  if (wrongType) notes.push('"' + path + '" should be an object and its defaults were used.');
  const out = {};
  for (const k in val) if (!(k in fields) && k !== 'id') notes.push('"' + path + '.' + k + '" is not a setting and was skipped.');
  for (const k in fields) out[k] = checkField(fields[k], val[k], path + '.' + k, notes);
  return out;
}
// A list of objects (overlays, keyframes): each item complete and valid, at most schema.cap of them, every id unique.
// schema: { cap, idPrefix, fields }.
function sanitizeList(items, schema, notes, path) {
  notes = notes || [];
  if (!Array.isArray(items)) { if (items !== undefined) notes.push('"' + path + '" should be a list and was emptied.'); return []; }
  const out = [];
  let over = 0;
  items.forEach((item, i) => {
    if (!isObj(item)) { notes.push('"' + path + '[' + i + ']" is not an object and was skipped.'); return; }
    if (out.length >= schema.cap) { over++; return; }
    const o = checkFields(schema.fields, item, path + '[' + i + ']', notes);
    out.push(Object.assign({ id: typeof item.id === 'string' && /^[\w-]{1,64}$/.test(item.id) ? item.id : '' }, o));   // ids end up in url(#…)
  });
  if (over) notes.push('"' + path + '" holds at most ' + schema.cap + ' items, so ' + over + ' more were skipped.');
  // ids: keep the first of each, then give missing and repeated ones the lowest free number
  const seen = Object.create(null);                                // no inherited names: an id may be "constructor"
  for (const o of out) { if (o.id && !seen[o.id]) seen[o.id] = true; else o.id = ''; }
  let n = 1;
  for (const o of out) if (!o.id) { while (seen[schema.idPrefix + '-' + n]) n++; o.id = schema.idPrefix + '-' + n; seen[o.id] = true; }
  return out;
}
// The field specs for a section or a list item, from its defaults and the tables. Strings hold at most 64 characters, except these.
const MAXLEN = { text: 500, svg: 204800 };
function fieldsOf(def, path) {
  const f = {};
  for (const k in def) {
    const p = path + '.' + k, d = def[k];
    f[k] = ENUMS[p] ? { type: 'enum', def: d, values: ENUMS[p] } : typeof d === 'number' ? { type: 'number', def: d, range: RANGES[p], int: INTEGERS[p] }
      : typeof d === 'boolean' ? { type: 'bool', def: d } : d === null || Array.isArray(d) ? { type: 'raw', def: d } : isObj(d) ? { type: 'object', fields: fieldsOf(d, p) }
      : /^#[0-9A-F]{6}$/.test(d) ? { type: 'color', def: d } : { type: 'string', def: d, max: MAXLEN[k] };
  }
  return f;
}
const SECTION_FIELDS = {}, OVERLAY_FIELDS = fieldsOf(OVERLAY, 'overlays'), KEYFRAME_FIELDS = fieldsOf(KEYFRAME, 'timeline.keyframes');
// A keyframe's from or to: only the values its type takes, each in a form the timeline can read.
function keyframeValues(v, type, path, notes) {
  const out = {}, bad = k => notes.push('"' + path + k + '" can\'t be used and was skipped.'), num = x => typeof x === 'number' && isFinite(x);
  if (!isObj(v)) { if (v !== null) bad(''); return null; }
  for (const k in v) {
    const x = v[k];
    if (KEYFRAME_KEYS[type].indexOf(k) < 0) bad('.' + k);
    else if (k === 'colors' && isObj(x)) {
      out[k] = {};
      for (const c in x) { const h = c in DEFAULT_CONFIG.colors && (x[c] === 'design' ? x[c] : normHex(x[c])); if (h) out[k][c] = h; else bad('.colors.' + c); }
    } else if (isObj(x) && num(x.rel)) out[k] = { rel: x.rel };
    else if (x === 'design' || typeof x === 'boolean' || num(x) || (typeof x === 'string' && x.length <= 64 && (k === 'city' || k === 'style'))) out[k] = x;
    else bad('.' + k);
  }
  return out;
}

// Returns a complete, valid config. Anything unusable falls back to the default and is listed in `notes`.
function sanitize(input, notes) {
  const out = clone(DEFAULT_CONFIG);
  notes = notes || [];
  if (!isObj(input)) { notes.push('The config is not an object, so the defaults were used.'); return out; }
  if (typeof input.theme === 'string' && input.theme.length <= 64) out.theme = input.theme;
  for (const sec in DEFAULT_CONFIG) {
    const def = DEFAULT_CONFIG[sec];
    let val = input[sec];
    if (!isObj(def) || val === undefined) continue;
    if (!isObj(val)) { notes.push('"' + sec + '" should be an object and was skipped.'); continue; }
    if (sec === 'globe') { val = Object.assign({}, val); for (const k in MOVED_GLOBE_KEYS) delete val[k]; }   // migrated below
    out[sec] = checkFields(SECTION_FIELDS[sec] || (SECTION_FIELDS[sec] = fieldsOf(def, sec)), val, sec, notes);
  }
  for (const key in input) if (!(key in DEFAULT_CONFIG)) notes.push('"' + key + '" is not a setting and was skipped.');
  const g1 = input.globe;
  if (isObj(g1) && typeof g1.oceanTransparent === 'boolean' && !(isObj(input.ocean) && 'mode' in input.ocean)) out.ocean.mode = g1.oceanTransparent ? 'clear' : 'solid';
  out.version = DEFAULT_CONFIG.version;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(out.light.date)) out.light.date = '';
  if (!/^\d{2}:\d{2}$/.test(out.light.clock)) out.light.clock = '';
  if (!out.light.date || !out.light.clock) out.light.now = true;
  // A logo's SVG reaches a page only through the overlays module's cleaner; without it the SVG is left out.
  const cleaner = MODULES.find(m => m.cleanSvg);
  out.overlays = sanitizeList(input.overlays, { cap: 12, idPrefix: 'ov', fields: OVERLAY_FIELDS }, notes, 'overlays');
  out.overlays.forEach((o, i) => {
    const svg = o.svg, p = '"overlays[' + i + '].svg" ';
    o.svg = '';
    if (o.type !== 'logo' || !svg) return;
    if (!cleaner) notes.push(p + 'needs the overlays module to be cleaned, so the logo was left out.');
    else {
      try { o.svg = String(cleaner.cleanSvg(svg)); } catch (e) { /* noted below */ }
      if (!o.svg) notes.push(p + 'isn\'t a usable SVG and was left out.');
    }
  });
  // Keyframes: one of an unknown type, or for an overlay that isn't there, is left out. Only an overlay type keeps a
  // target, and an unset group may be null.
  let ks = isObj(input.timeline) ? input.timeline.keyframes : 0;
  const forOv = k => /^overlay/.test(k.type);
  if (Array.isArray(ks)) ks = ks.filter((k, i) => {
    if (!isObj(k)) return true;
    const why = 'type' in k && !KEYFRAME_KEYS.hasOwnProperty(k.type) ? 'has the unknown type "' + String(k.type).slice(0, 32)
      : forOv(k) && !out.overlays.some(o => o.id === k.target) ? 'is for the missing overlay "' + String(k.target).slice(0, 64) : '';
    if (why) notes.push('"timeline.keyframes[' + i + ']" ' + why + '" and was left out.');
    return !why;
  }).map(k => (isObj(k) ? Object.assign({}, k, { group: k.group || '', target: forOv(k) ? k.target : '' }) : k));
  ks = out.timeline.keyframes = sanitizeList(ks || undefined, { cap: 64, idPrefix: 'kf', fields: KEYFRAME_FIELDS }, notes, 'timeline.keyframes');
  ks.forEach((k, i) => { for (const e of ['from', 'to']) k[e] = keyframeValues(k[e], k.type, 'timeline.keyframes[' + i + '].' + e, notes); });
  return out;
}

/* ------------------------------------------------------------------ *
 * Time and the sun
 * ------------------------------------------------------------------ */
// Subsolar point (where the sun is overhead) for a UTC instant. Low-precision almanac formulas, good to ~0.01 degrees.
function subsolar(ms) {
  const n = ms / 864e5 + 2440587.5 - 2451545.0;                   // days since J2000.0
  const L = (280.460 + 0.9856474 * n) % 360;                      // mean longitude
  const g = ((357.528 + 0.9856003 * n) % 360) * DEG;              // mean anomaly
  const lam = (L + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) * DEG;
  const eps = (23.439 - 0.0000004 * n) * DEG;
  const ra = Math.atan2(Math.cos(eps) * Math.sin(lam), Math.cos(lam));
  const decl = Math.asin(Math.sin(eps) * Math.sin(lam));
  const gmst = (18.697374558 + 24.06570982441908 * n) % 24;       // hours
  return { lat: decl / DEG, lon: wrap180(ra / DEG - gmst * 15) };
}
// Minutes east of UTC for a zone ('local', 'UTC' or an IANA name) at a UTC instant.
function zoneOffset(ms, zone) {
  if (zone === 'UTC') return 0;
  if (!zone || zone === 'local') return -new Date(ms).getTimezoneOffset();
  try {
    const f = new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const p = {};
    f.formatToParts(new Date(ms)).forEach(x => { p[x.type] = x.value; });
    const asUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second);
    return Math.round((asUtc - Math.floor(ms / 1000) * 1000) / 60000);
  } catch (e) { return 0; }
}
function wallToUtc(date, clock, zone) {
  const d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date || ''), c = /^(\d{2}):(\d{2})$/.exec(clock || '');
  if (!d || !c) return Date.now();
  const guess = Date.UTC(+d[1], +d[2] - 1, +d[3], +c[1], +c[2]);
  const off = zoneOffset(guess, zone);
  let utc = guess - off * 60000;
  const off2 = zoneOffset(utc, zone);
  if (off2 !== off) utc = guess - off2 * 60000;
  return utc;
}
function utcToWall(ms, zone) {
  const off = zoneOffset(ms, zone), d = new Date(ms + off * 60000), p = n => String(n).padStart(2, '0');
  const sign = off < 0 ? '-' : '+', a = Math.abs(off);
  return {
    date: d.getUTCFullYear() + '-' + p(d.getUTCMonth() + 1) + '-' + p(d.getUTCDate()),
    clock: p(d.getUTCHours()) + ':' + p(d.getUTCMinutes()),
    seconds: d.getUTCSeconds(),
    weekday: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getUTCDay()],
    offset: 'UTC' + (off === 0 ? '' : sign + Math.floor(a / 60) + (a % 60 ? ':' + p(a % 60) : ''))
  };
}

/* ------------------------------------------------------------------ *
 * Cities: latitude, longitude, size class (3 = megacity). The first
 * entries are spread around the world so a small marker count still
 * covers every continent. Also drives arcs and night-side city lights.
 * ------------------------------------------------------------------ */
const CITIES = [
  40.71,-74.01,3, 51.51,-0.13,3, 35.68,139.69,3, -23.55,-46.63,3, -33.87,151.21,2, 25.2,55.27,2, 1.35,103.82,2, 34.05,-118.24,3,
  48.86,2.35,3, 19.08,72.88,3, -26.2,28.05,2, 31.23,121.47,3, 19.43,-99.13,3, 30.04,31.24,3, 55.76,37.62,3, 22.32,114.17,2,
  43.65,-79.38,2, 6.52,3.38,3, -34.6,-58.38,3, 37.57,126.98,3, 41.01,28.98,3, 37.77,-122.42,2, 28.61,77.21,3, 52.52,13.4,2,
  -1.29,36.82,2, 13.76,100.5,3, 41.88,-87.63,2, -6.21,106.85,3, 40.42,-3.7,2, 4.71,-74.07,2, 39.9,116.41,3, -36.85,174.76,1,
  49.28,-123.12,1, -12.05,-77.04,2, 59.33,18.07,1, 24.71,46.68,2, 25.76,-80.19,2, -33.92,18.42,1, 21.31,-157.86,1, 64.15,-21.94,1,
  41.9,12.5,2, 24.86,67.01,3, 14.6,120.98,3, -33.45,-70.67,2, -4.44,15.27,3, 35.69,51.39,3, -37.81,144.96,2, 47.61,-122.33,1,
  52.37,4.9,1, 23.81,90.41,3, 9.03,38.74,2, 29.76,-95.37,2, 34.69,135.5,3, -22.91,-43.17,3, 12.97,77.59,3, 33.57,-7.59,2,
  25.03,121.57,2, 39.74,-104.99,1, 48.21,16.37,1, 10.82,106.63,3, 5.6,-0.19,2, -31.95,115.86,1, 45.5,-73.57,1, 3.14,101.69,2,
  52.23,21.01,1, 10.48,-66.9,1, -6.79,39.21,2, 33.75,-84.39,2, 38.72,-9.14,1, 13.08,80.27,3, 43.24,76.89,1, 32.78,-96.8,2,
  23.13,113.26,3, 61.22,-149.9,1, 60.17,24.94,1, 33.31,44.37,2, 23.11,-82.37,1, 22.57,88.36,3, -8.84,13.23,2, -27.47,153.03,1,
  59.91,10.75,1, 32.09,34.78,1, -0.18,-78.47,1, 55.03,82.92,1, 42.36,-71.06,2, 37.98,23.73,1, 21.03,105.85,2, 14.72,-17.47,1,
  33.45,-112.07,1, 50.45,30.52,2, 30.57,104.07,3, -34.9,-56.16,1, 53.35,-6.26,1, 6.93,79.86,1, 43.12,131.89,1, 36.75,3.06,1,
  51.05,-114.07,1, 41.3,69.24,1, -15.79,-47.88,1, 47.37,8.54,1,
  38.91,-77.04,2, 39.95,-75.17,2, 42.33,-83.05,1, 44.98,-93.27,1, 38.63,-90.2,1, 29.95,-90.07,1, 36.17,-115.14,1, 32.72,-117.16,1,
  45.52,-122.68,1, 40.76,-111.89,1, 39.1,-94.58,1, 36.16,-86.78,1, 35.23,-80.84,1, 27.95,-82.46,1, 28.54,-81.38,1, 40.44,-80,1,
  41.5,-81.69,1, 39.1,-84.51,1, 39.77,-86.16,1, 39.96,-83,1, 29.42,-98.49,1, 30.27,-97.74,1, 45.42,-75.7,1, 53.55,-113.49,1,
  49.9,-97.14,1, 46.81,-71.21,1, 44.65,-63.58,1, 20.66,-103.35,2, 25.69,-100.32,2, 14.63,-90.51,1, 9.93,-84.08,1, 8.98,-79.52,1,
  6.24,-75.58,1, 3.45,-76.53,1, -2.19,-79.89,1, -16.49,-68.12,1, -25.26,-57.58,1, -31.42,-64.18,1, -30.03,-51.22,1, -25.43,-49.27,1,
  -19.92,-43.94,2, -12.97,-38.5,1, -8.05,-34.88,1, -3.73,-38.52,1, -3.12,-60.02,1, -1.46,-48.5,1, 18.49,-69.93,1, 18.47,-66.11,1, 18.02,-76.8,1,
  53.48,-2.24,2, 52.49,-1.89,1, 55.86,-4.25,1, 55.95,-3.19,1, 50.85,4.35,1, 50.11,8.68,1, 48.14,11.58,1, 53.55,9.99,1,
  50.94,6.96,2, 45.46,9.19,2, 40.85,14.27,1, 45.07,7.69,1, 41.39,2.17,2, 39.47,-0.38,1, 37.39,-5.98,1, 41.15,-8.61,1,
  45.76,4.84,1, 43.3,5.37,1, 46.2,6.14,1, 50.08,14.44,1, 47.5,19.04,1, 44.43,26.1,1, 42.7,23.32,1, 44.79,20.45,1,
  45.81,15.98,1, 55.68,12.57,1, 57.71,11.97,1, 56.95,24.11,1, 54.69,25.28,1, 53.9,27.57,1, 59.93,30.34,2, 55.8,49.11,1,
  56.84,60.61,1, 53.2,50.15,1, 47.24,39.71,1, 49.99,36.23,1, 46.48,30.72,1, 39.93,32.86,2, 38.42,27.14,1,
  33.89,35.5,1, 33.51,36.28,1, 31.95,35.93,1, 21.49,39.19,1, 29.38,47.98,1, 25.29,51.53,1, 24.45,54.38,1, 23.59,58.41,1,
  40.41,49.87,1, 41.72,44.83,1, 40.18,44.51,1, 36.3,59.61,1, 32.65,51.67,1, 34.53,69.17,1, 31.2,29.92,2, 32.89,13.19,1,
  36.81,10.18,1, 15.5,32.56,2, 12,8.52,1, 9.06,7.49,1, 5.36,-4.01,2, 12.64,-8,1, 12.37,-1.52,1, 4.05,9.77,1,
  0.35,32.58,1, -1.94,30.06,1, -15.39,28.32,1, -17.83,31.05,1, -25.97,32.57,1, -29.86,31.02,1, -18.88,47.51,1, 2.05,45.32,1, -22.56,17.08,1,
  31.55,74.34,3, 33.68,73.05,1, 23.02,72.57,2, 17.39,78.49,2, 18.52,73.86,2, 26.91,75.79,1, 26.85,80.95,1, 27.72,85.32,1,
  16.87,96.2,2, 22.36,91.78,1, 25.04,102.71,1, 29.56,106.55,3, 34.34,108.94,2, 30.59,114.31,2, 32.06,118.8,2, 30.27,120.16,2,
  22.54,114.06,3, 39.34,117.36,2, 41.81,123.43,2, 45.8,126.53,1, 36.07,120.38,1, 34.75,113.63,1, 28.23,112.94,1, 43.83,87.62,1,
  47.89,106.91,1, 35.18,129.08,1, 35.18,136.91,2, 33.59,130.4,1, 43.06,141.35,1, 38.27,140.87,1, 34.39,132.46,1, -7.26,112.75,2,
  -6.92,107.61,1, 3.59,98.67,1, -5.15,119.43,1, 10.32,123.89,1, 7.19,125.46,1, 11.56,104.92,1, 17.97,102.63,1, 56.01,92.87,1,
  52.29,104.3,1, 54.99,73.37,1, 51.17,71.45,1, 62.03,129.73,1, 48.48,135.08,1,
  -34.93,138.6,1, -35.28,149.13,1, -12.46,130.84,1, -41.29,174.78,1, -43.53,172.64,1, -9.44,147.18,1, -18.14,178.44,1, -22.27,166.44,1,
  64.18,-51.72,1, 69.65,18.96,1, 68.97,33.07,1, 64.84,-147.72,1, -54.8,-68.3,1, -53.16,-70.92,1
];
const CITY_COUNT = CITIES.length / 3;

/* ------------------------------------------------------------------ *
 * Land data: TopoJSON decoding, simplification, rasterising
 * ------------------------------------------------------------------ */
// Turns a world-atlas TopoJSON topology into polygons of rings with unwrapped longitudes.
function decodeTopology(t) {
  if (!t || t.type !== 'Topology' || !Array.isArray(t.arcs) || !isObj(t.objects)) throw new Error('The land file is not a TopoJSON topology.');
  const tr = t.transform, sx = tr ? tr.scale[0] : 1, sy = tr ? tr.scale[1] : 1, tx = tr ? tr.translate[0] : 0, ty = tr ? tr.translate[1] : 0;
  const arcs = t.arcs.map(a => {
    const out = new Float64Array(a.length * 2);
    let x = 0, y = 0;
    for (let i = 0; i < a.length; i++) {
      if (tr) { x += a[i][0]; y += a[i][1]; out[2 * i] = x * sx + tx; out[2 * i + 1] = y * sy + ty; }
      else { out[2 * i] = a[i][0]; out[2 * i + 1] = a[i][1]; }
    }
    return out;
  });
  const ringOf = idxs => {
    const xs = [], ys = [];
    for (const raw of idxs) {
      const rev = raw < 0, a = arcs[rev ? ~raw : raw], n = a.length / 2;
      for (let k = 0; k < n; k++) {
        if (k === 0 && xs.length) continue;                      // joint shared with the previous arc
        const j = rev ? n - 1 - k : k;
        xs.push(a[2 * j]); ys.push(a[2 * j + 1]);
      }
    }
    let acc = xs[0], prev = xs[0];
    for (let i = 1; i < xs.length; i++) { const cur = xs[i]; acc += wrap180(cur - prev); prev = cur; xs[i] = acc; }
    return { lon: Float64Array.from(xs), lat: Float64Array.from(ys) };
  };
  const polys = [];
  const add = g => {
    if (!g) return;
    if (g.type === 'Polygon') polys.push(g.arcs.map(ringOf));
    else if (g.type === 'MultiPolygon') g.arcs.forEach(p => polys.push(p.map(ringOf)));
    else if (g.type === 'GeometryCollection') g.geometries.forEach(add);
  };
  add(t.objects.land || t.objects[Object.keys(t.objects)[0]]);
  if (!polys.length) throw new Error('The land file has no polygons.');
  return { polys };
}

const landCache = {};
function loadLand(tier, opts) {
  if (opts.landData && opts.landData[tier]) {
    try { return Promise.resolve(decodeTopology(opts.landData[tier])); } catch (e) { return Promise.reject(e); }
  }
  const url = (opts.landUrls && opts.landUrls[tier]) || LAND_URLS[tier];
  if (!landCache[url]) {
    landCache[url] = (async () => {
      const ctl = typeof AbortController === 'function' ? new AbortController() : null;
      const timer = ctl ? setTimeout(() => ctl.abort(), 20000) : 0;
      try {
        const res = await fetch(url, ctl ? { signal: ctl.signal } : undefined);
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return decodeTopology(await res.json());
      } catch (e) {
        throw new Error((e && e.name === 'AbortError' ? 'Timed out' : (e && e.message) || 'Request failed') + ' loading ' + url);
      } finally { clearTimeout(timer); }
    })();
    landCache[url].catch(() => { delete landCache[url]; });       // a failed load can be retried
  }
  return landCache[url];
}

// Visvalingam-Whyatt: repeatedly drops the vertex that changes the outline least. Returns keep flags.
function visvalingam(xs, ys, n, minArea, minKeep) {
  const keep = new Uint8Array(n).fill(1);
  if (n <= minKeep || !(minArea > 0)) return keep;
  const prev = new Int32Array(n), next = new Int32Array(n), area = new Float64Array(n);
  const heap = new Int32Array(n), pos = new Int32Array(n).fill(-1);
  let hn = 0;
  const tri = i => {
    const a = prev[i], c = next[i], k = Math.cos(ys[i] * DEG);
    return Math.abs((xs[i] - xs[a]) * (ys[c] - ys[a]) - (xs[c] - xs[a]) * (ys[i] - ys[a])) * k * 0.5;
  };
  const up = k => {
    const v = heap[k];
    while (k > 0) { const p = (k - 1) >> 1; if (area[heap[p]] <= area[v]) break; heap[k] = heap[p]; pos[heap[k]] = k; k = p; }
    heap[k] = v; pos[v] = k;
  };
  const down = k => {
    const v = heap[k];
    for (;;) {
      let c = 2 * k + 1;
      if (c >= hn) break;
      if (c + 1 < hn && area[heap[c + 1]] < area[heap[c]]) c++;
      if (area[heap[c]] >= area[v]) break;
      heap[k] = heap[c]; pos[heap[k]] = k; k = c;
    }
    heap[k] = v; pos[v] = k;
  };
  for (let i = 0; i < n; i++) { prev[i] = i - 1; next[i] = i + 1; }
  for (let i = 1; i < n - 1; i++) { area[i] = tri(i); heap[hn] = i; pos[i] = hn; up(hn++); }
  let left = n, floor = 0;
  while (hn > 0 && left > minKeep) {
    const i = heap[0];
    hn--;
    if (hn > 0) { heap[0] = heap[hn]; pos[heap[0]] = 0; down(0); }
    pos[i] = -1;
    let a = area[i];
    if (a < floor) a = floor; else floor = a;
    if (a > minArea) break;
    keep[i] = 0; left--;
    const p = prev[i], q = next[i];
    next[p] = q; prev[q] = p;
    if (p > 0) { area[p] = Math.max(tri(p), a); up(pos[p]); down(pos[p]); }
    if (q < n - 1) { area[q] = Math.max(tri(q), a); up(pos[q]); down(pos[q]); }
  }
  return keep;
}
function ringArea(xs, ys) {
  let s = 0, m = 0;
  for (let i = 0; i < ys.length; i++) m += ys[i];
  const k = Math.cos(m / ys.length * DEG);
  for (let i = 0, n = xs.length; i < n - 1; i++) s += xs[i] * ys[i + 1] - xs[i + 1] * ys[i];
  return Math.abs(s) * k * 0.5;
}
// Splits long edges along the great circle so the filled mask and the outline follow the same path.
function densify(xs, ys) {
  const lon = [xs[0]], lat = [ys[0]];
  let a = ll2v(ys[0], xs[0]);
  for (let i = 1; i < xs.length; i++) {
    const b = ll2v(ys[i], xs[i]);
    const ang = Math.acos(clamp(a[0] * b[0] + a[1] * b[1] + a[2] * b[2], -1, 1));
    if (ang > 1.5 * DEG && ang < 3) {
      const n = Math.ceil(ang / DEG), s = Math.sin(ang);
      for (let j = 1; j < n; j++) {
        const u = j / n, wa = Math.sin((1 - u) * ang) / s, wb = Math.sin(u * ang) / s;
        const x = a[0] * wa + b[0] * wb, y = a[1] * wa + b[1] * wb, z = a[2] * wa + b[2] * wb;
        const last = lon[lon.length - 1];
        lon.push(last + wrap180(Math.atan2(x, z) / DEG - last));
        lat.push(Math.asin(clamp(y, -1, 1)) / DEG);
      }
    }
    lon.push(xs[i]); lat.push(ys[i]); a = b;
  }
  return { lon: lon, lat: lat, polar: 0 };
}
// Simplifies the decoded land to a tolerance (degrees) and returns rings for the mask plus outline segments.
function buildGeometry(data, tol) {
  const minArea = tol * tol, polys = [];
  let nSeg = 0, nPts = 0;
  for (const poly of data.polys) {
    const out = { rings: [], min: Infinity, max: -Infinity };
    for (let ri = 0; ri < poly.length; ri++) {
      const src = poly[ri], n = src.lon.length;
      let mean = 0, reach = 0;
      for (let i = 0; i < n; i++) { mean += src.lat[i]; reach = Math.max(reach, 90 - Math.abs(src.lat[i])); }
      mean /= Math.max(1, n);
      if (n < 4 || reach < 0.5) { if (ri === 0) break; continue; }      // too small, or a sliver hugging a pole
      const polar = Math.abs(src.lon[n - 1] - src.lon[0]) > 180 ? (mean < 0 ? -1 : 1) : 0;
      const keep = visvalingam(src.lon, src.lat, n, minArea, 4);
      const xs = [], ys = [];
      for (let i = 0; i < n; i++) if (keep[i]) { xs.push(src.lon[i]); ys.push(src.lat[i]); }
      if (!polar && (xs.length < 4 || ringArea(xs, ys) < minArea * 4)) { if (ri === 0) break; continue; }
      const ring = densify(xs, ys);
      ring.polar = polar;
      for (let i = 0; i < ring.lon.length; i++) { if (ring.lon[i] < out.min) out.min = ring.lon[i]; if (ring.lon[i] > out.max) out.max = ring.lon[i]; }
      out.rings.push(ring);
      nSeg += ring.lon.length - 1; nPts += xs.length;
    }
    if (out.rings.length) polys.push(out);
  }
  const seg = new Float32Array(nSeg * 6);
  let k = 0;
  for (const p of polys) for (const r of p.rings) {
    let a = ll2v(r.lat[0], r.lon[0]);
    for (let i = 1; i < r.lon.length; i++) {
      const b = ll2v(r.lat[i], r.lon[i]);
      seg[k++] = a[0]; seg[k++] = a[1]; seg[k++] = a[2]; seg[k++] = b[0]; seg[k++] = b[1]; seg[k++] = b[2];
      a = b;
    }
  }
  return { polys: polys, segments: seg, segmentCount: nSeg, pointCount: nPts };
}
// Fills the land into an equirectangular canvas: x = longitude, y = latitude, white on black.
function rasterMask(polys, W, H) {
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const x = c.getContext('2d', { alpha: false });
  if (!x) return null;
  x.fillStyle = '#000'; x.fillRect(0, 0, W, H); x.fillStyle = '#fff';
  const sx = W / 360, sy = H / 180;
  for (const p of polys) {
    x.beginPath();
    for (let shift = -360; shift <= 360; shift += 360) {
      if (shift < 0 && !(p.max > 180)) continue;                // copies cover rings that cross the antimeridian
      if (shift > 0 && !(p.min < -180)) continue;
      for (const r of p.rings) {
        const n = r.lon.length;
        x.moveTo((r.lon[0] + shift + 180) * sx, (90 - r.lat[0]) * sy);
        for (let i = 1; i < n; i++) x.lineTo((r.lon[i] + shift + 180) * sx, (90 - r.lat[i]) * sy);
        if (r.polar) {                                           // Antarctica wraps the pole: close along the map edge
          const py = r.polar < 0 ? H : 0;
          x.lineTo((r.lon[n - 1] + shift + 180) * sx, py);
          x.lineTo((r.lon[0] + shift + 180) * sx, py);
        }
        x.closePath();
      }
    }
    x.fill('evenodd');
  }
  return c;
}
// Distance from each land pixel to the nearest sea, in degrees (approximately spherical). Feeds the contour style.
function buildSdf(mask, w, h) {
  const INF = 1e12, g = new Float64Array(w * h), out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    const kx = Math.cos((0.5 - (y + 0.5) / h) * PI) * 2 * h / w, row = y * w;
    let d = INF;
    for (let i = 0; i < 2 * w; i++) { const x = i % w; if (mask[row + x] < 128) d = 0; else if (d < INF) d += 1; if (i >= w) g[row + x] = d; }
    d = INF;
    for (let i = 2 * w - 1; i >= 0; i--) { const x = i % w; if (mask[row + x] < 128) d = 0; else if (d < INF) d += 1; if (i < w && d < g[row + x]) g[row + x] = d; }
    for (let x = 0; x < w; x++) { const v = g[row + x]; g[row + x] = v >= INF ? INF : v * kx * v * kx; }
  }
  const f = new Float64Array(h), v = new Int32Array(h), z = new Float64Array(h + 1), deg = 180 / h;
  for (let x = 0; x < w; x++) {
    for (let y = 0; y < h; y++) f[y] = g[y * w + x];
    let k = 0;
    v[0] = 0; z[0] = -Infinity; z[1] = Infinity;
    for (let q = 1; q < h; q++) {
      let s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
      while (s <= z[k]) { k--; s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); }
      k++; v[k] = q; z[k] = s; z[k + 1] = Infinity;
    }
    k = 0;
    for (let q = 0; q < h; q++) {
      while (z[k + 1] < q) k++;
      const p = v[k];
      out[q * w + x] = Math.min(90, Math.sqrt((q - p) * (q - p) + f[p]) * deg);
    }
  }
  return out;
}

// Icosahedron tables for the geodesic hex and mesh styles.
function icosahedron() {
  const la = Math.atan(0.5) / DEG, V = [[0, 1, 0]];
  for (let i = 0; i < 5; i++) V.push(ll2v(la, -50 + 72 * i));
  for (let i = 0; i < 5; i++) V.push(ll2v(-la, -14 + 72 * i));
  V.push([0, -1, 0]);
  const F = [];
  for (let i = 0; i < 5; i++) {
    const a = 1 + i, b = 1 + (i + 1) % 5, c = 6 + i, d = 6 + (i + 1) % 5;
    F.push([0, a, b], [a, c, b], [b, c, d], [11, d, c]);
  }
  const fv = new Float32Array(180), fn = new Float32Array(180), fc = new Float32Array(60);
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const unit = a => { const l = Math.hypot(a[0], a[1], a[2]); return [a[0] / l, a[1] / l, a[2] / l]; };
  let sinA = 0;
  F.forEach((f, fi) => {
    const v = [V[f[0]], V[f[1]], V[f[2]]];
    for (let i = 0; i < 3; i++) {
      let n = unit(cross(v[(i + 1) % 3], v[(i + 2) % 3]));
      if (dot(n, v[i]) < 0) n = [-n[0], -n[1], -n[2]];
      sinA = dot(n, v[i]);
      fv.set(v[i], fi * 9 + i * 3); fn.set(n, fi * 9 + i * 3);
    }
    fc.set(unit([v[0][0] + v[1][0] + v[2][0], v[0][1] + v[1][1] + v[2][1], v[0][2] + v[1][2] + v[2][2]]), fi * 3);
  });
  return { fv: fv, fn: fn, fc: fc, A: Math.asin(sinA), sinA: sinA, K: 2 * dot(V[0], V[1]) };
}

/* ------------------------------------------------------------------ *
 * Shaders (GLSL ES 3.00). Everything is drawn in device pixels with an
 * orthographic view: x right, y up, z towards the viewer.
 * ------------------------------------------------------------------ */
const GLSL = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
`;
const GLSL_LIGHT = `
uniform vec3 uSun;
uniform float uSunOn, uAmbient, uIntensity, uSoft;
uniform vec3 uLightCol;
uniform sampler2D uRamp;
uniform float uLightGrad, uShadowGrad;
vec3 ramp(float t, float row) { return texture(uRamp, vec2((0.5 + clamp(t, 0.0, 1.0) * 63.0) / 64.0, row)).rgb; }
float dayAt(vec3 n) { return smoothstep(-uSoft, uSoft, dot(n, uSun)); }
vec3 lightAt(vec3 n) {
  float d = dot(n, uSun);
  vec3 day = mix(uLightCol, ramp(1.0 - d, 0.25), uLightGrad) * uIntensity;
  vec3 night = mix(vec3(uAmbient), ramp(-d, 0.75) * min(uAmbient * 2.5, 1.0), uShadowGrad);
  return mix(vec3(1.0), mix(night, day, dayAt(n)), uSunOn);
}
`;
const GLSL_DITHER = `
float dither() { return fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5; }
`;

// A rectangle in clip space (the whole canvas, or the globe's bounding box).
const VS_RECT = GLSL + `
layout(location = 0) in vec2 aCorner;
uniform vec4 uRect;
void main() { gl_Position = vec4(uRect.xy + aCorner * uRect.zw, 0.0, 1.0); }
`;

// Coastline and graticule segments, written as coverage into one channel of the layer buffer.
const VS_LINE = GLSL + `
layout(location = 0) in vec2 aCorner;
layout(location = 1) in vec3 aA;
layout(location = 2) in vec3 aB;
uniform mat3 uRot;
uniform vec2 uCenter, uViewport;
uniform float uRadius, uHalf, uSide;
out vec2 vLocal;
out float vLen, vZ;
void main() {
  vec3 a = uRot * aA, b = uRot * aB;
  vLocal = vec2(0.0); vLen = 0.0; vZ = -1.0;
  if (a.z * uSide < 0.0 && b.z * uSide < 0.0) { gl_Position = vec4(2.0, 2.0, 0.0, 1.0); return; }
  vec2 pa = a.xy * uRadius, d = b.xy * uRadius - pa;
  float len = length(d);
  vec2 dir = len > 1e-5 ? d / len : vec2(1.0, 0.0);
  float ext = uHalf + 1.0, along = mix(-ext, len + ext, aCorner.x);
  vec2 pos = uCenter + pa + dir * along + vec2(-dir.y, dir.x) * (aCorner.y * ext);
  vLocal = vec2(along, aCorner.y * ext);
  vLen = len;
  vZ = mix(a.z, b.z, aCorner.x) * uSide;
  gl_Position = vec4(pos / uViewport * 2.0 - 1.0, 0.0, 1.0);
}
`;
const FS_LINE = GLSL + `
in vec2 vLocal;
in float vLen, vZ;
uniform float uHalf, uAlpha;
out vec4 o;
void main() {
  float dx = vLocal.x - clamp(vLocal.x, 0.0, vLen);
  float c = clamp(uHalf - length(vec2(dx, vLocal.y)) + 0.5, 0.0, 1.0) * uAlpha * step(0.0, vZ);
  o = vec4(c);
}
`;

// Land dots (and night-side city lights), also written as coverage. uHalftone morphs between even and shaded sizes.
const VS_DOT = GLSL + `
layout(location = 0) in vec2 aCorner;
layout(location = 1) in vec3 aPos;
layout(location = 2) in float aAmp;
uniform mat3 uRot;
uniform vec2 uCenter, uViewport;
uniform float uRadius, uSide, uSize, uHalfMax, uHalftone, uHalfSrc;
uniform vec3 uSunH;
out vec2 vUV, vAxis;
out float vR, vA, vSq;
void main() {
  vec3 p = uRot * aPos;
  float zs = p.z * uSide;
  vUV = vec2(0.0); vAxis = vec2(1.0, 0.0); vR = 0.0; vA = 0.0; vSq = 1.0;
  if (zs <= 0.0) { gl_Position = vec4(2.0, 2.0, 0.0, 1.0); return; }
  float f = pow(clamp(mix(zs, smoothstep(-0.2, 1.0, dot(p, uSunH)), uHalfSrc), 0.0, 1.0), 0.85);
  float r = mix(uSize, uHalfMax * f, uHalftone);
  float rr = max(r, 0.5);
  float sq = max(zs, min(1.0, 0.5 / rr));          // a dot lies flat on the sphere, so towards the edge it is seen as an ellipse
  float pl = length(p.xy);
  vAxis = pl > 1e-5 ? p.xy / pl : vec2(1.0, 0.0);
  vUV = aCorner * (rr + 1.0);
  vR = rr; vSq = sq;
  vA = aAmp * (r * r) / (rr * rr) * min(1.0, zs / sq);
  gl_Position = vec4((uCenter + p.xy * uRadius + vUV) / uViewport * 2.0 - 1.0, 0.0, 1.0);
}
`;
const FS_DOT = GLSL + `
in vec2 vUV, vAxis;
in float vR, vA, vSq;
out vec4 o;
void main() {
  float a = dot(vUV, vAxis) / vSq, b = dot(vUV, vec2(-vAxis.y, vAxis.x));
  float d = length(vec2(a, b));
  float k = mix(vSq, 1.0, b * b / max(d * d, 1e-6));   // pixels per unit of d in this direction, for the antialiased edge
  o = vec4(clamp((vR - d) * k + 0.5, 0.0, 1.0) * vA);
}
`;

// The sphere itself: ocean, fill patterns, then the coverage layers, all lit per pixel.
const FS_SURFACE = GLSL + `
uniform vec2 uCenter;
uniform float uRadius;
uniform mat3 uRot;
uniform sampler2D uL1, uL2, uMask, uSdf;
uniform vec4 uOcean;
uniform vec3 uDotCol, uLineCol, uGridCol, uCityCol, uPatColA, uPatColB;
uniform float uWGrid, uWLine, uWDots, uWCity, uReveal, uBack, uBackGrid, uGridPx;
uniform int uPatA, uPatB;
uniform float uPatMix;
uniform float uHexN, uHexGap, uHexLod, uMeshN, uMeshLod, uHatchStep, uContourStep, uRelief, uLinePx;
uniform vec3 uHatchAxis;
uniform vec3 uFV[60];
uniform vec3 uFN[60];
uniform vec3 uFC[20];
uniform vec3 uIco;
uniform float uSheen;
uniform vec4 uRim;
uniform float uRimPow, uRimSun;
uniform sampler2D uL2b;
uniform float uGlass, uFarBlur, uGlassEdge, uLandGlass, uLandGlassA, uLandBlur;
out vec4 outColor;
` + GLSL_LIGHT + GLSL_DITHER + `
const float PI = 3.141592653589793;
const float TAU = 6.283185307179586;
vec3 gX, gY;   // how the globe-space direction changes per pixel in x and y

vec2 llUV(vec3 g) { return vec2(atan(g.x, g.z) / TAU + 0.5, 0.5 - asin(clamp(g.y, -1.0, 1.0)) / PI); }
float gLen(vec3 grad) { return length(vec2(dot(grad, gX), dot(grad, gY))); }
void over(inout vec3 col, inout float a, vec3 c, float al) {
  al = clamp(al, 0.0, 1.0);
  col = col * (1.0 - al) + c * al;
  a = a * (1.0 - al) + al;
}
// Antialiased line of a given pixel width at f = 0, where grad is the gradient of f (per unit direction).
float lineCov(float f, vec3 grad, float widthPx) {
  float len = max(gLen(grad), 1e-7);
  float c = clamp(max(widthPx, 1.0) * 0.5 - f / len + 0.5, 0.0, 1.0) * min(widthPx, 1.0);
  float sp = 1.0 / len;
  return mix(clamp(widthPx / sp, 0.0, 1.0), c, smoothstep(2.0, 5.0, sp));
}
float hash3(vec3 p) {
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float vnoise(vec3 x) {
  vec3 i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash3(i), hash3(i + vec3(1, 0, 0)), f.x), mix(hash3(i + vec3(0, 1, 0)), hash3(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(hash3(i + vec3(0, 0, 1)), hash3(i + vec3(1, 0, 1)), f.x), mix(hash3(i + vec3(0, 1, 1)), hash3(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
float fbm(vec3 p) { return 0.5 * vnoise(p) + 0.3 * vnoise(p * 2.03) + 0.2 * vnoise(p * 4.01); }

// Geodesic lattice: maps a direction onto its icosahedron face as barycentric lattice coordinates c
// (summing to N), with an equal-angle mapping that keeps cells close to the same size everywhere.
void lattice(vec3 g, float N, out vec3 c, out vec3 d0, out vec3 d1, out vec3 d2, out int face) {
  float best = -2.0;
  face = 0;
  for (int i = 0; i < 20; i++) { float d = dot(g, uFC[i]); if (d > best) { best = d; face = i; } }
  vec3 n0 = uFN[face * 3], n1 = uFN[face * 3 + 1], n2 = uFN[face * 3 + 2];
  vec3 s = clamp(vec3(dot(g, n0), dot(g, n1), dot(g, n2)), 0.0, uIco.y);
  vec3 al = asin(s) / uIco.x;
  float S = al.x + al.y + al.z;
  vec3 b = al / S;
  c = b * N;
  vec3 k = 1.0 / (uIco.x * sqrt(1.0 - s * s));
  vec3 a0 = n0 * k.x, a1 = n1 * k.y, a2 = n2 * k.z, aS = a0 + a1 + a2;
  float m = N / S;
  d0 = m * (a0 - b.x * aS);
  d1 = m * (a1 - b.y * aS);
  d2 = m * (a2 - b.z * aS);
}
// Inverse of the mapping above: barycentric coordinates (summing to 1) back to a direction.
vec3 latticeDir(vec3 b, int face) {
  float S = 1.04;
  for (int i = 0; i < 2; i++) {
    vec3 ang = uIco.x * S * b;
    vec3 w = sin(ang), dw = uIco.x * b * cos(ang);
    float h = dot(w, w) + uIco.z * (w.x * w.y + w.y * w.z + w.z * w.x) - uIco.y * uIco.y;
    float dh = 2.0 * dot(w, dw) + uIco.z * (dw.x * w.y + w.x * dw.y + dw.y * w.z + w.y * dw.z + dw.z * w.x + w.z * dw.x);
    S -= h / dh;
  }
  vec3 w = sin(uIco.x * S * b);
  return normalize(w.x * uFV[face * 3] + w.y * uFV[face * 3 + 1] + w.z * uFV[face * 3 + 2]);
}
float landAt(vec3 dir, float lod) { return step(0.5, textureLod(uMask, llUV(dir), lod).r); }

float hexCov(vec3 g, out vec3 cdir) {
  vec3 c, d0, d1, d2;
  int f;
  lattice(g, uHexN, c, d0, d1, d2, f);
  vec3 rc = floor(c + 0.5), dc = abs(rc - c);
  float sum = rc.x + rc.y + rc.z - uHexN;
  if (abs(sum) > 0.5) {
    if (dc.x >= dc.y && dc.x >= dc.z) rc.x -= sum; else if (dc.y >= dc.z) rc.y -= sum; else rc.z -= sum;
  }
  vec3 d = c - rc;
  float lim = 1.0 - uHexGap;
  float l0 = max(gLen(d0 - d1), 1e-7), l1 = max(gLen(d1 - d2), 1e-7), l2 = max(gLen(d2 - d0), 1e-7);
  float p = min((lim - abs(d.x - d.y)) / l0, min((lim - abs(d.y - d.z)) / l1, (lim - abs(d.z - d.x)) / l2));
  float cov = mix(lim * lim, clamp(p + 0.5, 0.0, 1.0), smoothstep(2.0, 5.0, 1.0 / max(l0, max(l1, l2))));
  cdir = latticeDir(rc / uHexN, f);
  return cov * landAt(cdir, uHexLod);
}
float meshCov(vec3 g) {
  vec3 c, d0, d1, d2;
  int f;
  lattice(g, uMeshN, c, d0, d1, d2, f);
  vec3 fl = floor(c), fr = c - fl;
  bool up = fr.x + fr.y + fr.z < 1.5;
  vec3 cen = fl + (up ? vec3(1.0 / 3.0) : vec3(2.0 / 3.0));
  vec3 dist = up ? fr : 1.0 - fr;
  float sg = up ? 1.0 : -1.0;
  float self = landAt(latticeDir(cen / uMeshN, f), uMeshLod);
  float cov = 0.0;
  float c0 = lineCov(dist.x, d0, uLinePx);
  if (c0 > 0.0) cov = max(cov, c0 * max(self, landAt(latticeDir((cen + sg * vec3(-2.0, 1.0, 1.0) / 3.0) / uMeshN, f), uMeshLod)));
  float c1 = lineCov(dist.y, d1, uLinePx);
  if (c1 > 0.0) cov = max(cov, c1 * max(self, landAt(latticeDir((cen + sg * vec3(1.0, -2.0, 1.0) / 3.0) / uMeshN, f), uMeshLod)));
  float c2 = lineCov(dist.z, d2, uLinePx);
  if (c2 > 0.0) cov = max(cov, c2 * max(self, landAt(latticeDir((cen + sg * vec3(1.0, 1.0, -2.0) / 3.0) / uMeshN, f), uMeshLod)));
  return cov;
}
float contourCov(vec3 g, vec2 uv) {
  float d = texture(uSdf, uv).r;
  float e = d * (1.0 + uRelief * (fbm(g * 7.0) - 0.5) * 1.5) / uContourStep;
  float w = max(length(vec2(dFdx(e), dFdy(e))), 1e-6);
  float idx = floor(e + 0.5);
  float major = 1.0 - step(0.5, mod(idx, 5.0));
  float wpx = uLinePx * mix(1.0, 1.8, major);
  float c = clamp(max(wpx, 1.0) * 0.5 - abs(e - idx) / w + 0.5, 0.0, 1.0) * min(wpx, 1.0) * mix(0.62, 1.0, major) * step(0.5, idx);
  float sp = 1.0 / w;
  return mix(clamp(wpx / sp, 0.0, 1.0) * 0.7, c, smoothstep(2.0, 5.0, sp));
}
// 1 solid, 2 hex, 3 hatch, 4 contour, 5 mesh. ln is the normal to light the result with.
float pattern(int id, vec3 g, vec2 uv, float land, vec3 n, out vec3 ln) {
  ln = n;
  if (id == 1) return land;
  if (id == 2) { vec3 cd; float c = hexCov(g, cd); ln = uRot * cd; return c; }
  if (id == 3) {
    float s = clamp(dot(g, uHatchAxis), -0.9999, 0.9999);
    float u = asin(s) / uHatchStep;
    return lineCov(abs(fract(u) - 0.5), uHatchAxis / (uHatchStep * sqrt(1.0 - s * s)), uLinePx) * land;
  }
  if (id == 4) return contourCov(g, uv) * land;
  if (id == 5) return meshCov(g);
  return 0.0;
}

void main() {
  vec2 q = (gl_FragCoord.xy - uCenter) / uRadius;
  float r = length(q);
  float edge = clamp((1.0 - r) * uRadius + 0.5, 0.0, 1.0);
  if (edge <= 0.0) { outColor = vec4(0.0); return; }
  float z = sqrt(max(1.0 - r * r, 0.0));
  float zs = max(z, 0.03);
  vec3 n = normalize(vec3(q, z));
  vec3 g = n * uRot;
  gX = (vec3(1.0, 0.0, -q.x / zs) / uRadius) * uRot;
  gY = (vec3(0.0, 1.0, -q.y / zs) / uRadius) * uRot;

  vec2 uv = llUV(g);
  vec3 dLon = vec3(g.z, 0.0, -g.x) / max(g.x * g.x + g.z * g.z, 1e-6);
  float dLat = 1.0 / sqrt(max(1.0 - g.y * g.y, 1e-6));
  vec2 duvdx = vec2(dot(dLon, gX) / TAU, -dLat * gX.y / PI);
  vec2 duvdy = vec2(dot(dLon, gY) / TAU, -dLat * gY.y / PI);
  float m = textureGrad(uMask, uv, duvdx, duvdy).r;
  float land = clamp((m - 0.5) / max(fwidth(m), 0.02) + 0.5, 0.0, 1.0);

  ivec2 px = ivec2(gl_FragCoord.xy);
  vec4 L1 = texelFetch(uL1, px, 0);
  vec3 lit = lightAt(n);
  float day = dayAt(n);

  // a solid ocean lies under the far side; a glass one is a tint laid over it (uGlass blends between the two)
  vec3 col = uOcean.rgb * lit * uOcean.a * (1.0 - uGlass);
  float a = uOcean.a * (1.0 - uGlass);

  if (uBack > 0.0 || uBackGrid > 0.0) {            // the far hemisphere, faintly, as if the globe were glass
    vec3 litB = lightAt(vec3(q, -z));
    float blurMix = mix(uFarBlur, uLandBlur, land * uLandGlass);   // glass land blurs what lies under it by its own amount
    vec4 L2 = mix(texelFetch(uL2, px, 0), texture(uL2b, gl_FragCoord.xy / vec2(textureSize(uL1, 0))), blurMix);
    over(col, a, uGridCol * litB, L2.r * uWGrid * uBackGrid);
    over(col, a, uDotCol * litB, L2.b * uWDots * uBack * uReveal);
    over(col, a, uLineCol * litB, L2.g * uWLine * uBack * uReveal);
  }
  over(col, a, uOcean.rgb * lit, uOcean.a * uGlass);

  if (uPatA != 0 || uPatB != 0) {
    vec3 lnA, lnB;
    float cA = pattern(uPatA, g, uv, land, n, lnA), cB = cA;
    lnB = lnA;
    if (uPatB != uPatA) cB = pattern(uPatB, g, uv, land, n, lnB);
    float wA = cA * (1.0 - uPatMix) * uReveal, wB = cB * uPatMix * uReveal;
    float glassFill = mix(1.0, uLandGlassA, uLandGlass);           // pattern 1, the solid fill, can be glass
    if (uPatA == 1) wA *= glassFill;
    if (uPatB == 1) wB *= glassFill;
    col = col * (1.0 - wA - wB) + uPatColA * lightAt(lnA) * wA + uPatColB * lightAt(lnB) * wB;
    a = a * (1.0 - wA - wB) + wA + wB;
  }

  float ring = clamp(uGridPx * 0.5 + 0.5 - abs((1.0 - r) * uRadius - uGridPx * 0.5), 0.0, 1.0) * min(uGridPx, 1.0);
  over(col, a, uGridCol * lit, max(L1.r, ring) * uWGrid);
  over(col, a, uCityCol, L1.a * uWCity * (1.0 - day) * (1.0 - day) * uReveal);
  over(col, a, uDotCol * lit, L1.b * uWDots * uReveal);
  over(col, a, uLineCol * lit, L1.g * uWLine * uReveal);
  if (uGlassEdge > 0.0) over(col, a, mix(uLightCol, ramp(0.0, 0.25), uLightGrad), pow(1.0 - z, 3.0) * uGlassEdge);   // the glass rim

  if (uSheen > 0.0) {                              // soft glint on the water plus a lit limb
    float spec = pow(max(dot(n, normalize(uSun + vec3(0.0, 0.0, 1.0))), 0.0), 40.0) * 0.3 * (1.0 - 0.7 * land);
    float limb = pow(1.0 - z, 4.0) * 0.4 * day;
    over(col, a, uLightCol, (spec + limb) * uSheen);
  }
  if (uRim.a > 0.0) {                              // atmosphere seen edge-on, just inside the limb
    float sunF = mix(1.0, mix(0.12, 1.3, smoothstep(-0.5, 0.6, dot(n, uSun))), uRimSun);
    over(col, a, uRim.rgb, pow(1.0 - z, uRimPow) * uRim.a * sunF);
  }
  col += dither() / 255.0 * a;
  outColor = vec4(col, a) * edge;
}
`;

// Glass: one direction of a 9-tap gaussian, at half resolution. Run twice (across, then down) over the far side.
const FS_BLUR = GLSL + `
uniform sampler2D uSrc;
uniform vec2 uDir, uOut;
out vec4 outColor;
void main() {
  vec2 uv = gl_FragCoord.xy / uOut;
  float w[5] = float[](0.227027, 0.1945946, 0.1216216, 0.054054, 0.016216);
  vec4 s = texture(uSrc, uv) * w[0];
  for (int i = 1; i < 5; i++) s += (texture(uSrc, uv + uDir * float(i)) + texture(uSrc, uv - uDir * float(i))) * w[i];
  outColor = s;
}
`;

// Atmosphere outside the limb: a tight rim, a wide halo, and the optional under glow.
const FS_ATMO = GLSL + `
uniform vec2 uCenter;
uniform float uRadius;
uniform vec3 uGlowCol, uGlowInCol;
uniform float uStrength, uThick, uFall, uGradient, uUnder, uRespect;
uniform vec2 uUnderDir;
uniform vec3 uSun;
out vec4 outColor;
` + GLSL_DITHER + `
void main() {
  vec2 q = (gl_FragCoord.xy - uCenter) / uRadius;
  float d = length(q);
  vec2 dir = q / max(d, 1e-5);
  float h = max(d - 1.0, 0.0), x = h / uThick;
  float fade = max(1.0 - x, 0.0);
  float halo = fade * fade * exp(-uFall * x);
  float tight = exp(-h / 0.014);
  float inside = smoothstep(0.86, 1.0, d);
  float sunF = mix(1.0, mix(0.1, 1.3, smoothstep(-0.35, 0.65, dot(dir, uSun.xy))) + 0.35 * max(-uSun.z, 0.0), uRespect);
  float aHalo = (0.78 * halo + 0.4 * tight) * inside * sunF;

  vec2 qu = q - uUnderDir * (0.1 + 0.3 * uThick);
  float xu = max(length(qu) - 0.92, 0.0) / (uThick * 1.8 + 0.06);
  float under = pow(max(1.0 - xu, 0.0), 2.5) * uUnder * mix(1.0, 0.25 + 0.75 * smoothstep(-0.6, 0.4, dot(dir, uUnderDir)), uRespect);

  float al = clamp(uStrength * (aHalo + under), 0.0, 1.0);
  vec3 c = mix(uGlowCol, uGlowInCol, uGradient * (1.0 - smoothstep(0.0, 0.35, x)));
  // Half a step of noise, added after the alpha: the faint tail of the glow then fades without bands.
  outColor = vec4(c * al + dither() / 255.0 * smoothstep(0.0, 0.004, al), al);
}
`;

// Markers and arc end points: a dot, a soft halo and an optional expanding ring.
const VS_SPRITE = GLSL + `
layout(location = 0) in vec2 aCorner;
layout(location = 1) in vec3 aPos;
layout(location = 2) in vec4 aData;   // alpha, ring phase (negative: none), color mix, size scale
uniform mat3 uRot;
uniform vec2 uCenter, uViewport;
uniform float uRadius, uSize, uRingMax;
out vec2 vUV;
out vec4 vData;
out float vR;
out vec3 vN;
void main() {
  vec3 p = uRot * aPos;
  float vis = smoothstep(0.0, 0.08, p.z);
  vUV = vec2(0.0); vData = vec4(0.0); vR = 0.0; vN = vec3(0.0, 0.0, 1.0);
  if (vis <= 0.0 || aData.x <= 0.0) { gl_Position = vec4(2.0, 2.0, 0.0, 1.0); return; }
  float r = max(uSize * aData.w, 0.5);
  vUV = aCorner * (r * max(3.2, uRingMax) + 2.0);
  vR = r;
  vData = vec4(aData.x * vis, aData.y, aData.z, 0.0);
  vN = normalize(p);
  gl_Position = vec4((uCenter + p.xy * uRadius + vUV) / uViewport * 2.0 - 1.0, 0.0, 1.0);
}
`;
const FS_SPRITE = GLSL + `
in vec2 vUV;
in vec4 vData;
in float vR;
in vec3 vN;
uniform vec3 uColA, uColB;
uniform float uHalo, uRingMax, uLightMix;
out vec4 outColor;
` + GLSL_LIGHT + `
void main() {
  float d = length(vUV);
  float core = clamp(vR - d + 0.5, 0.0, 1.0);
  float halo = uHalo * pow(clamp(1.0 - d / (vR * 3.2), 0.0, 1.0), 2.0);
  float ring = 0.0;
  if (vData.y >= 0.0) {
    float rr = vR * mix(1.0, uRingMax, vData.y);
    ring = clamp(max(1.0, vR * 0.3) * 0.5 - abs(d - rr) + 0.5, 0.0, 1.0) * pow(1.0 - vData.y, 1.5);
  }
  float al = max(core, max(halo, ring)) * vData.x;
  vec3 l = lightAt(vN);
  vec3 c = mix(uColA, uColB, vData.z) * mix(1.0, clamp(max(l.r, max(l.g, l.b)), 0.0, 1.0), uLightMix);
  outColor = vec4(c * al, al);
}
`;

// Arcs: each instance is one great-circle path lifted off the surface, drawn as a screen-space ribbon.
const VS_ARC = GLSL + `
layout(location = 0) in vec2 aST;     // position along the arc (0..1), side (-1 or 1)
layout(location = 1) in vec3 aA;
layout(location = 2) in vec3 aB;
layout(location = 3) in vec4 aP;      // head position, path alpha, trail alpha, lift height
uniform mat3 uRot;
uniform vec2 uCenter, uViewport;
uniform float uRadius, uHalf;
out float vS, vAcross;
out vec3 vView;
out vec4 vP;
const float PI = 3.141592653589793;
vec3 arcPos(float s, float om, float so) {
  vec3 p = (sin((1.0 - s) * om) * aA + sin(s * om) * aB) / so;
  return p * (1.0 + aP.w * sin(PI * clamp(s, 0.0, 1.0)));
}
void main() {
  float om = acos(clamp(dot(aA, aB), -1.0, 1.0)), so = max(sin(om), 1e-4);
  vec3 p = uRot * arcPos(aST.x, om, so);
  vec2 t = (uRot * arcPos(aST.x + 0.012, om, so)).xy - (uRot * arcPos(aST.x - 0.012, om, so)).xy;
  float tl = length(t);
  vec2 dir = tl > 1e-6 ? t / tl : vec2(1.0, 0.0);
  float ext = uHalf * 2.0 + 1.5;
  vS = aST.x; vAcross = aST.y * ext; vView = p; vP = aP;
  gl_Position = vec4((uCenter + p.xy * uRadius + vec2(-dir.y, dir.x) * vAcross) / uViewport * 2.0 - 1.0, 0.0, 1.0);
}
`;
const FS_ARC = GLSL + `
in float vS, vAcross;
in vec3 vView;
in vec4 vP;
uniform float uRadius, uHalf, uTrail, uBehind, uLightMix;
uniform vec3 uColA, uColB;
out vec4 outColor;
` + GLSL_LIGHT + `
void main() {
  float back = vP.x - vS;                                          // > 0 behind the travelling head
  float sPx = max(length(vec2(dFdx(vS), dFdy(vS))), 1e-5);
  float lead = clamp(back / (sPx * 1.5) + 0.5, 0.0, 1.0);
  float trail = pow(clamp(1.0 - back / uTrail, 0.0, 1.0), 1.7) * lead * vP.z;
  float head = exp(-pow(back / (sPx * (uHalf * 2.0 + 2.0)), 2.0)) * lead * vP.z;
  float hw = uHalf * (1.0 + 0.8 * head);
  float line = clamp(max(hw, 0.5) - abs(vAcross) + 0.5, 0.0, 1.0) * min(hw * 2.0, 1.0);
  float rr = length(vView.xy);
  float hidden = step(vView.z, 0.0) * (1.0 - smoothstep(1.0 - 1.5 / uRadius, 1.0 + 1.5 / uRadius, rr));
  float dim = mix(uBehind, 1.0, smoothstep(-0.3, 0.08, vView.z));
  vec3 l = lightAt(normalize(vView));
  vec3 c = mix(uColA, uColB, clamp(vS, 0.0, 1.0)) * mix(1.0, clamp(max(l.r, max(l.g, l.b)), 0.0, 1.0), uLightMix);
  float al = line * max(vP.y, trail) * (1.0 - hidden) * dim;
  outColor = vec4(c * al, al);
}
`;

/* ------------------------------------------------------------------ *
 * create(target, config, options) -> globe
 *   target   a container element (a canvas is added) or a <canvas>
 *   options  landUrls, landData, onStatus, onViewChange, onSun, ui, touchAction, maxDpr, reducedMotion, maskSize, pageBlur
 * ------------------------------------------------------------------ */
const STYLE = {            // [dots, halftone, fill pattern]
  dots: [1, 0, 0], outline: [0, 0, 0], solid: [0, 0, 1], dotsOutline: [1, 0, 0], halftone: [1, 1, 0],
  hex: [0, 0, 2], hatch: [0, 0, 3], contour: [0, 0, 4], mesh: [0, 0, 5]
};
const MASK_W = 2048, MASK_H = 1024;      // CPU copy of the land mask, used to place dots
const ARC_SEGMENTS = 72, MAX_ARCS = 96, MAX_SPRITES = 512;

/* ------------------------------------------------------------------ *
 * Modules: optional parts (overlays, timeline) that attach to every
 * globe created after they are registered.
 * ------------------------------------------------------------------ */
const MODULES = [];
// mod: { name, init(ctx) -> { frame(dt) -> moving?, under(gl), draw(gl), reconcile(prev, cfg), resize(), restore(), destroy() }, cleanSvg? },
// every hook optional. restore() follows a lost graphics context coming back.
function use(mod) {
  if (!mod || typeof mod.name !== 'string' || typeof mod.init !== 'function') throw new Error('AnimatedGlobe.use needs { name, init(ctx) }.');
  const i = MODULES.findIndex(m => m.name === mod.name);
  if (i >= 0) MODULES[i] = mod; else MODULES.push(mod);
  return API;
}
// Overlays, a timeline and a flare need their modules; without one, say so once per page.
const saidMissing = {};
function noteMissing(c) {
  for (const n of ['overlays', 'timeline', 'flare']) {
    if (saidMissing[n] || !(n === 'overlays' ? c.overlays.length : n === 'flare' ? c.flare.enabled : c.timeline.enabled && c.timeline.keyframes.length) || MODULES.some(m => m.name === n)) continue;
    saidMissing[n] = true;
    console.info('The ' + n + " module isn't loaded, so this globe goes without its " + n + '.');
  }
}

function create(target, userConfig, options) {
  const opts = options || {};
  // design: the config as it was given. cfg: the config in effect, which is the design with whatever a module overrides
  // just now (a timeline easing the scale, say). Everything below draws cfg; getConfig() returns the design.
  let design = sanitize(userConfig || {}), cfg = design;
  const over = {};                                                 // what modules override, by path
  noteMissing(cfg);
  let destroyed = false;

  /* ---- canvas ---- */
  let canvas, host;
  if (typeof HTMLCanvasElement !== 'undefined' && target instanceof HTMLCanvasElement) {
    canvas = target; host = canvas.parentElement;
  } else {
    host = target;
    if (!host || !host.appendChild) throw new Error('AnimatedGlobe.create needs a container element or a canvas.');
    if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
    canvas = document.createElement('canvas');
    canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', opts.label || 'Interactive globe');
    canvas.tabIndex = 0;
    host.appendChild(canvas);
  }
  canvas.style.touchAction = opts.touchAction || 'none';

  /* ---- container sizing: a fixed or aspect box is applied to the element the globe was given ---- */
  // (a lent canvas is sized itself; options.sizing 'none' leaves every size to the page)
  /* ---- glass over a clear background: an element under the canvas blurs the page behind the disc ---- */
  // Only under a canvas the engine made, unless options.pageBlur says a lent canvas wants it too: a page's own elements
  // are otherwise left alone. Without backdrop-filter, the tint is all.
  const canBlurPage = (opts.pageBlur !== undefined ? !!opts.pageBlur : canvas !== target) && !!host && typeof CSS !== 'undefined' && !!CSS.supports &&
    (CSS.supports('backdrop-filter', 'blur(1px)') || CSS.supports('-webkit-backdrop-filter', 'blur(1px)'));
  let glassEl = null, glassCss = '';
  function placeGlass() {
    const c = cfg;
    if (!(canBlurPage && !destroyed && c.ocean.mode === 'glass' && c.globe.backgroundTransparent)) {
      if (glassEl) { glassEl.remove(); glassEl = null; glassCss = ''; }
      return;
    }
    if (!glassEl) {
      glassEl = document.createElement('div');
      glassEl.setAttribute('data-globe-glass', ''); glassEl.setAttribute('aria-hidden', 'true');
      host.insertBefore(glassEl, canvas);
    }
    const f = 'blur(' + Math.round(Math.min(24, c.ocean.blur * (R / dpr) * 0.08) * 10) / 10 + 'px)', px = v => Math.round(v * 100) / 100 + 'px';
    const css = 'position:absolute;pointer-events:none;border-radius:50%;left:' + px(canvas.offsetLeft + (cx - R) / dpr) + ';top:' + px(canvas.offsetTop + (H - cy - R) / dpr) +
      ';width:' + px(2 * R / dpr) + ';height:' + px(2 * R / dpr) + ';opacity:' + Math.round(T('glass') * (over.opacity === undefined ? 1 : over.opacity) * 100) / 100 + ';backdrop-filter:' + f + ';-webkit-backdrop-filter:' + f;
    if (css !== glassCss) { glassCss = css; glassEl.style.cssText = css; }
  }

  const sizeEl = canvas === target ? canvas : host;
  const SIZE_PROPS = ['width', 'height', 'aspectRatio', 'borderRadius', 'overflow'], ownSize = {};
  SIZE_PROPS.forEach(p => { ownSize[p] = sizeEl.style[p]; });
  function applySize() {
    if (opts.sizing === 'none') return;
    const k = cfg.container, s = sizeEl.style;
    SIZE_PROPS.forEach(p => { s[p] = ownSize[p]; });
    if (k.width === 'fixed') s.width = k.widthPx + 'px';
    if (k.height === 'fixed') s.height = k.heightPx + 'px';
    else if (k.height === 'aspect') { s.aspectRatio = String(k.aspect); s.height = 'auto'; }
    if (!cfg.globe.backgroundTransparent && k.radius > 0) { s.borderRadius = k.radius + 'px'; s.overflow = 'hidden'; }
  }
  const restoreSize = () => { if (opts.sizing !== 'none') SIZE_PROPS.forEach(p => { sizeEl.style[p] = ownSize[p]; }); };
  applySize();

  /* ---- status ---- */
  let status = { state: 'loading', message: '', detail: '' };
  let noteEl = null;
  function setStatus(state, message, detail) {
    status = { state: state, message: message || '', detail: detail || '' };
    if (opts.onStatus) { try { opts.onStatus(status); } catch (e) { console.error(e); } return; }
    if (opts.ui === false || !host) return;
    if (state !== 'error') { if (noteEl) { noteEl.remove(); noteEl = null; } return; }
    if (!noteEl) {
      noteEl = document.createElement('div');
      noteEl.setAttribute('role', 'alert');
      noteEl.style.cssText = 'position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);max-width:320px;padding:16px 20px;border-radius:12px;background:rgba(17,17,17,.94);color:#fff;font:13px/1.5 system-ui,sans-serif;text-align:center';
      host.appendChild(noteEl);
    }
    noteEl.textContent = status.message + ' ';
    if (detail !== 'webgl2' && detail !== 'context') {              // those two are not the page's to retry
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = 'Try again';
      b.style.cssText = 'margin-top:8px;padding:6px 12px;border:0;border-radius:8px;background:#fff;color:#111;font:inherit;cursor:pointer';
      b.onclick = () => api.retry();
      noteEl.appendChild(document.createElement('br'));
      noteEl.appendChild(b);
    }
  }

  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  if (!gl) {
    const noop = () => api;
    const api = { canvas: canvas, update: noop, setInset: noop, setOptions: noop, pause: noop, resume: noop, retry: noop, destroy: () => { restoreSize(); return api; },
      getConfig: () => clone(cfg), getView: () => ({ latitude: cfg.globe.latitude, longitude: cfg.globe.longitude }), getSun: () => null, getStats: () => ({}), snapshot: () => {}, benchmark: () => 0 };
    setStatus('error', 'This browser cannot run WebGL2, which the globe needs.', 'webgl2');
    return api;
  }

  /* ---- state ---- */
  let dpr = 1, seenDpr = 0, boxW = 0, boxH = 0, W = 0, H = 0, R = 1, cx = 0, cy = 0;   // boxW, boxH: the canvas box in whole device pixels, where the browser reports it
  let lat = cfg.globe.latitude, lon = cfg.globe.longitude, latT = lat, lonT = lon;
  const reported = { lat: lat, lon: lon };
  let velLat = 0, velLon = 0, autoVel = 0;
  let hovering = false, dragging = false, pointerId = null, lastPt = null, samples = [], inputs = 0;   // inputs: drags and arrow keys so far
  let motionClock = 0, arcClock = 0;
  let anchorMs = Date.now(), simOffset = 0, lockOffset = null, locked = false;
  let sun = { ms: anchorMs, lat: 0, lon: 0 }, sunView = [0, 0, 1], sunFrom = null, lastSunEmit = 0, liveT = 0;
  let nowS = performance.now() / 1000, lastT = 0, rafId = 0, dirty = true;
  let pageVisible = !document.hidden, onScreen = true, paused = false, lost = false;
  let ticks = 0, fpsT = 0, fps = 0, drawMs = 0;
  const mq = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  let reduced = !!(mq && mq.matches) && opts.reducedMotion !== 'ignore';
  let forceMotion = !!opts.forceMotion;
  const isStill = () => reduced && !forceMotion;

  /* ---- tweens ---- */
  const tw = {}, colTw = {};
  function tween(name, to, dur) {
    const o = tw[name];
    if (!o) { tw[name] = { v: to, from: to, to: to, t0: 0, dur: 0 }; return; }
    if (o.to === to) return;
    o.from = o.v; o.to = to; o.t0 = nowS; o.dur = isStill() ? 0 : dur;
    if (!(o.dur > 0)) o.v = to;
    dirty = true;
  }
  const T = name => tw[name].v;
  function setColor(name, hex, dur) {
    const to = hexToRgb(hex), o = colTw[name];
    if (!o) { colTw[name] = { v: to.slice(), from: to.slice(), to: to, hex: hex, t0: 0, dur: 0 }; return; }
    if (o.hex === hex) return;
    o.from = o.v.slice(); o.to = to; o.hex = hex; o.t0 = nowS; o.dur = isStill() ? 0 : dur;
    if (!(o.dur > 0)) o.v = to.slice();
    dirty = true;
  }
  const C = name => colTw[name].v;
  function tickTweens() {
    let active = false;
    for (const k in tw) {
      const o = tw[k];
      if (o.v === o.to) continue;
      const u = o.dur > 0 ? clamp((nowS - o.t0) / o.dur, 0, 1) : 1;
      o.v = u >= 1 ? o.to : o.from + (o.to - o.from) * smooth(u);
      active = true;
    }
    for (const k in colTw) {
      const o = colTw[k];
      if (o.v[0] === o.to[0] && o.v[1] === o.to[1] && o.v[2] === o.to[2]) continue;
      const u = o.dur > 0 ? clamp((nowS - o.t0) / o.dur, 0, 1) : 1, e = smooth(u);
      for (let i = 0; i < 3; i++) o.v[i] = u >= 1 ? o.to[i] : o.from[i] + (o.to[i] - o.from[i]) * e;
      active = true;
    }
    return active;
  }

  let patA = 0, patB = 0;
  function setPattern(id, first) {
    if (first) { patA = patB = id; tw.pat = { v: 1, from: 1, to: 1, t0: 0, dur: 0 }; return; }
    if (id === patB) return;
    if (tw.pat.v < 0.5) { /* an earlier change is still fading in: keep what is mostly on screen */ } else patA = patB;
    patB = id;
    tw.pat = { v: 0, from: 0, to: 1, t0: nowS, dur: isStill() ? 0 : 0.28 };
    if (!(tw.pat.dur > 0)) tw.pat.v = 1;
    dirty = true;
  }
  function applyTweens(first, o) {
    const c = cfg, st = STYLE[c.land.style], d = o && o.transition ? o.transition / 1000 : 0;
    for (const k in c.colors) setColor(k, c.colors[k], d);
    const showLine = c.land.style !== 'dots' && (c.land.style === 'outline' || c.land.style === 'dotsOutline' || c.land.outline);
    tween('grid', c.globe.grid ? 1 : 0, 0.25);
    tween('line', showLine ? 1 : 0, 0.25);
    if (first) tween('half', st[1], 0);
    else if (st[0]) {                                              // dots that are hidden change shape unseen; visible ones morph
      if (tw.dots.v === 0) tw.half.v = tw.half.from = tw.half.to = st[1]; else tween('half', st[1], 0.4);
    }
    tween('dots', st[0], 0.25);
    tween('halfSrc', c.land.halftoneSource === 'light' ? 1 : 0, 0.3);
    setPattern(st[2], first);
    tween('ocean', c.ocean.mode === 'clear' ? 0 : c.ocean.mode === 'glass' ? c.ocean.opacity : 1, 0.3);
    tween('glass', c.ocean.mode === 'glass' ? 1 : 0, 0.3);
    tween('landGlass', c.land.style === 'solid' && c.land.fillMode === 'glass' ? 1 : 0, 0.3);
    tween('bg', c.globe.backgroundTransparent ? 0 : 1, 0.3);
    tween('back', c.globe.backside, 0.15);
    tween('backGrid', c.globe.gridBack, 0.15);
    tween('sun', c.light.enabled ? 1 : 0, 0.45);
    tween('lightGrad', c.light.colorMode === 'gradient' ? 1 : 0, 0.3);
    tween('shadowGrad', c.light.shadowMode === 'gradient' ? 1 : 0, 0.3);
    tween('sheen', c.light.enabled && c.light.sheen ? 1 : 0, 0.3);
    tween('city', c.light.enabled && c.light.cityLights ? 1 : 0, 0.4);
    tween('atmo', c.atmosphere.enabled ? 1 : 0, 0.45);
    tween('under', c.atmosphere.underGlow ? 1 : 0, 0.4);
    tween('grad', c.atmosphere.gradient ? 1 : 0, 0.3);
    tween('respect', c.atmosphere.respectSun && c.light.enabled ? 1 : 0, 0.4);
    tween('arcs', c.arcs.enabled ? 1 : 0, 0.4);
    tween('markers', c.markers.show ? 1 : 0, 0.3);
  }
  tween('reveal', 0, 0); tween('sunBlend', 1, 0); tween('idle', cfg.globe.preview && !isStill() ? 0 : 1, 0);
  tween('insL', 0, 0); tween('insT', 0, 0); tween('insR', 0, 0); tween('insB', 0, 0);
  applyTweens(true);

  /* ---- GL resources ---- */
  const P = {}, G = {};
  let L1, L2, B1, B2, blurRan = false, maskTex, sdfTex, blankTex, rampTex, rampKey = '', quadVao, maskTexW = 4096, aniso = null;
  const ICO = icosahedron();
  // Every GL object made here is noted, so that a canvas the page lent can be handed back with nothing left on its context.
  const owned = [];
  const own = (kind, o) => { owned.push([kind, o]); return o; };

  // A module's glsl(src) may change a shader's source. If what it returns does not build, the engine's own source is used.
  function program(vs, fs) {
    const g = s => MODULES.reduce((x, m) => (m.glsl ? m.glsl(x) : x), s);
    try { return link(g(vs), g(fs)); } catch (e) { console.error(e); return link(vs, fs); }
  }
  function link(vs, fs) {
    const mk = (type, src) => {
      const s = own('Shader', gl.createShader(type));
      gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error('Shader compile failed: ' + gl.getShaderInfoLog(s));
      return s;
    };
    const p = own('Program', gl.createProgram());
    gl.attachShader(p, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error('Shader link failed: ' + gl.getProgramInfoLog(p));
    const loc = {}, L = n => (n in loc ? loc[n] : (loc[n] = gl.getUniformLocation(p, n)));
    return {
      use() { gl.useProgram(p); return this; },
      f(n, x) { gl.uniform1f(L(n), x); },
      i(n, x) { gl.uniform1i(L(n), x); },
      v2(n, x, y) { gl.uniform2f(L(n), x, y); },
      v3(n, v) { gl.uniform3f(L(n), v[0], v[1], v[2]); },
      v4(n, x, y, z, w) { gl.uniform4f(L(n), x, y, z, w); },
      m3(n, m) { gl.uniformMatrix3fv(L(n), false, m); },
      a3(n, arr) { gl.uniform3fv(L(n), arr); }
    };
  }
  function buffer(data, usage) {
    const b = own('Buffer', gl.createBuffer());
    gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, usage || gl.STATIC_DRAW);
    return b;
  }
  // An instanced set: per-vertex corners at location 0, per-instance attributes after it.
  function instanced(corner, inst, attrs, stride) {
    const v = own('VertexArray', gl.createVertexArray());
    gl.bindVertexArray(v);
    gl.bindBuffer(gl.ARRAY_BUFFER, corner);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, inst);
    attrs.forEach(a => {
      gl.enableVertexAttribArray(a[0]);
      gl.vertexAttribPointer(a[0], a[1], gl.FLOAT, false, stride * 4, a[2] * 4);
      gl.vertexAttribDivisor(a[0], 1);
    });
    gl.bindVertexArray(null);
    return { vao: v, buf: inst, count: 0 };
  }
  function texParams(min, mag, wrapS) {
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, mag);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrapS);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }
  function layerTarget() { return { tex: own('Texture', gl.createTexture()), fbo: own('Framebuffer', gl.createFramebuffer()), w: 0, h: 0 }; }
  function sizeTarget(t, w, h, filter) {
    w = w || W; h = h || H;
    if (t.w === w && t.h === h) return;
    t.w = w; t.h = h;
    gl.activeTexture(gl.TEXTURE0 + 7); gl.bindTexture(gl.TEXTURE_2D, t.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    texParams(filter || gl.NEAREST, filter || gl.NEAREST, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.tex, 0);
  }

  function initGL() {
    owned.length = 0;                                                // a restored context starts empty: what the old one held went with it
    aniso = gl.getExtension('EXT_texture_filter_anisotropic');
    const maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE);
    const small = (navigator.deviceMemory && navigator.deviceMemory < 4) || /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent || '');
    maskTexW = Math.min(maxTex, opts.maskSize || (small ? 4096 : 8192));
    P.line = program(VS_LINE, FS_LINE);
    P.dot = program(VS_DOT, FS_DOT);
    P.surface = program(VS_RECT, FS_SURFACE);
    P.atmo = program(VS_RECT, FS_ATMO);
    P.blur = program(VS_RECT, FS_BLUR);
    P.sprite = program(VS_SPRITE, FS_SPRITE);
    P.arc = program(VS_ARC, FS_ARC);

    const quad = buffer(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]));
    const lineQuad = buffer(new Float32Array([0, -1, 1, -1, 0, 1, 1, 1]));
    const strip = new Float32Array((ARC_SEGMENTS + 1) * 4);
    for (let i = 0; i <= ARC_SEGMENTS; i++) { strip[i * 4] = i / ARC_SEGMENTS; strip[i * 4 + 1] = -1; strip[i * 4 + 2] = i / ARC_SEGMENTS; strip[i * 4 + 3] = 1; }
    const arcStrip = buffer(strip);

    quadVao = own('VertexArray', gl.createVertexArray());
    gl.bindVertexArray(quadVao); gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);

    // graticule: meridians and parallels every 10 degrees, in 2 degree steps
    const grid = [];
    const seg = (a, b) => { grid.push(a[0], a[1], a[2], b[0], b[1], b[2]); };
    for (let lo = -180; lo < 180; lo += 10) for (let la = -90; la < 90; la += 2) seg(ll2v(la, lo), ll2v(la + 2, lo));
    for (let la = -80; la <= 80; la += 10) for (let lo = -180; lo < 180; lo += 2) seg(ll2v(la, lo), ll2v(la, lo + 2));
    G.grid = instanced(lineQuad, buffer(new Float32Array(grid)), [[1, 3, 0], [2, 3, 3]], 6);
    G.grid.count = grid.length / 6;
    G.line = instanced(lineQuad, buffer(new Float32Array(6)), [[1, 3, 0], [2, 3, 3]], 6);
    G.dots = instanced(quad, buffer(new Float32Array(3)), [[1, 3, 0]], 3);
    G.city = instanced(quad, buffer(new Float32Array(4)), [[1, 3, 0], [2, 1, 3]], 4);
    G.markers = instanced(quad, buffer(new Float32Array(MAX_SPRITES * 7), gl.DYNAMIC_DRAW), [[1, 3, 0], [2, 4, 3]], 7);
    G.ends = instanced(quad, buffer(new Float32Array(MAX_ARCS * 2 * 7), gl.DYNAMIC_DRAW), [[1, 3, 0], [2, 4, 3]], 7);
    G.arcs = instanced(arcStrip, buffer(new Float32Array(MAX_ARCS * 10), gl.DYNAMIC_DRAW), [[1, 3, 0], [2, 3, 3], [3, 4, 6]], 10);

    L1 = layerTarget(); L2 = layerTarget(); B1 = layerTarget(); B2 = layerTarget();
    gl.activeTexture(gl.TEXTURE0 + 7);
    blankTex = own('Texture', gl.createTexture());
    gl.bindTexture(gl.TEXTURE_2D, blankTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    texParams(gl.NEAREST, gl.NEAREST, gl.CLAMP_TO_EDGE);
    maskTex = own('Texture', gl.createTexture());
    gl.bindTexture(gl.TEXTURE_2D, maskTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 1, 1, 0, gl.RED, gl.UNSIGNED_BYTE, new Uint8Array(1));
    texParams(gl.NEAREST, gl.NEAREST, gl.REPEAT);
    sdfTex = own('Texture', gl.createTexture());
    gl.bindTexture(gl.TEXTURE_2D, sdfTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, 1, 1, 0, gl.RED, gl.FLOAT, new Float32Array(1));
    texParams(gl.NEAREST, gl.NEAREST, gl.REPEAT);
    // gradient light and shadow: row 0 the light ramp, row 1 the shadow ramp
    rampTex = own('Texture', gl.createTexture()); rampKey = '';
    gl.bindTexture(gl.TEXTURE_2D, rampTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 64, 2, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    texParams(gl.LINEAR, gl.LINEAR, gl.CLAMP_TO_EDGE);

    const s = P.surface.use();
    s.i('uL1', 0); s.i('uL2', 1); s.i('uMask', 2); s.i('uSdf', 3); s.i('uL2b', 4);
    s.a3('uFV', ICO.fv); s.a3('uFN', ICO.fn); s.a3('uFC', ICO.fc);
    s.v3('uIco', [ICO.A, ICO.sinA, ICO.K]);
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  }

  /* ---- land ---- */
  let landJob = 0, landTimer = 0, landReady = false, landTier = '', geo = null, cpuMask = null, sdfValid = false;
  let dotCount = 0, dotTotal = 1, cityCount = 0;
  const tolFor = d => 2.5 * Math.exp(-6.07 * d);
  const tierFor = d => (d < 0.3 ? '110m' : '50m');

  function isLand(x, y, z) {
    let u = Math.floor((Math.atan2(x, z) / TAU + 0.5) * MASK_W) % MASK_W;
    if (u < 0) u += MASK_W;
    const v = Math.min(MASK_H - 1, Math.max(0, Math.floor((0.5 - Math.asin(clamp(y, -1, 1)) / PI) * MASK_H)));
    return cpuMask[v * MASK_W + u] >= 128;
  }
  function uploadMask(c) {
    gl.activeTexture(gl.TEXTURE0 + 7); gl.bindTexture(gl.TEXTURE_2D, maskTex);
    while (gl.getError() !== gl.NO_ERROR) { /* clear */ }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, c);
    if (gl.getError() !== gl.NO_ERROR) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.generateMipmap(gl.TEXTURE_2D);
    texParams(gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR, gl.REPEAT);
    if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
  }
  function readMask(c) {
    const s = document.createElement('canvas');
    s.width = MASK_W; s.height = MASK_H;
    const x = s.getContext('2d', { willReadFrequently: true });
    x.imageSmoothingQuality = 'high';
    x.drawImage(c, 0, 0, MASK_W, MASK_H);
    const d = x.getImageData(0, 0, MASK_W, MASK_H).data, m = new Uint8Array(MASK_W * MASK_H);
    let sum = 0;
    for (let i = 0; i < m.length; i++) { m[i] = d[i * 4]; sum += m[i]; }
    return sum > 0 ? m : null;
  }
  function rebuildDots() {
    if (!cpuMask) return;
    const N = Math.max(50, Math.round(70000 * cfg.land.density * cfg.land.density));
    const out = new Float32Array(N * 3), ga = PI * (3 - Math.sqrt(5));
    let k = 0;
    for (let i = 0; i < N; i++) {                                 // Fibonacci lattice: even spacing over the sphere
      const y = 1 - (2 * i + 1) / N, r = Math.sqrt(1 - y * y), th = i * ga, x = Math.cos(th) * r, z = Math.sin(th) * r;
      if (isLand(x, y, z)) { out[k++] = x; out[k++] = y; out[k++] = z; }
    }
    dotTotal = N; dotCount = G.dots.count = k / 3;
    gl.bindBuffer(gl.ARRAY_BUFFER, G.dots.buf);
    gl.bufferData(gl.ARRAY_BUFFER, out.subarray(0, Math.max(3, k)), gl.STATIC_DRAW);
    dirty = true;
  }
  function rebuildCity() {
    if (!cpuMask) return;
    const rnd = mulberry32(7), out = [];
    const gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(TAU * rnd());
    for (let i = 0; i < CITY_COUNT; i++) {
      const la = CITIES[i * 3], lo = CITIES[i * 3 + 1], w = CITIES[i * 3 + 2], spread = 0.3 + 0.28 * w;
      for (let j = 0; j < 3 + w * 6; j++) {
        const v = j ? ll2v(la + gauss() * spread, lo + gauss() * spread / Math.max(0.3, Math.cos(la * DEG))) : ll2v(la, lo);
        if (j && !isLand(v[0], v[1], v[2])) continue;
        out.push(v[0], v[1], v[2], j ? 0.25 + 0.6 * rnd() : 1);
      }
    }
    cityCount = G.city.count = out.length / 4;
    gl.bindBuffer(gl.ARRAY_BUFFER, G.city.buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(out), gl.STATIC_DRAW);
  }
  function ensureSdf() {
    if (sdfValid || !cpuMask) return;
    const d = buildSdf(cpuMask, MASK_W, MASK_H);
    gl.activeTexture(gl.TEXTURE0 + 7); gl.bindTexture(gl.TEXTURE_2D, sdfTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, MASK_W, MASK_H, 0, gl.RED, gl.FLOAT, d);
    texParams(gl.LINEAR, gl.LINEAR, gl.REPEAT);
    sdfValid = true; dirty = true;
  }
  async function buildLand() {
    const job = ++landJob, detail = cfg.land.detail, want = tierFor(detail);
    let data = null, used = want, firstError = null;
    try { data = await loadLand(want, opts); }
    catch (e) {
      firstError = e; used = want === '50m' ? '110m' : '50m';
      try { data = await loadLand(used, opts); } catch (e2) { data = null; }
    }
    if (destroyed || job !== landJob || lost) return;
    if (!data) {
      if (!landReady) setStatus('error', 'The coastline data did not load, so there is no land to draw. Check the connection, then try again.', (firstError && firstError.message) || 'land');
      else setStatus('ready', 'That detail level did not load, so the previous coastline is still showing.', 'stale');
      return;
    }
    await tick();
    if (destroyed || job !== landJob || lost) return;
    let next, c, mask = null;
    try {
      next = buildGeometry(data, tolFor(detail));
      c = rasterMask(next.polys, maskTexW, maskTexW / 2);
      if (c) mask = readMask(c);
      if (!mask && maskTexW > 4096) {                             // the big canvas was refused: use the smaller one
        maskTexW = 4096;
        c = rasterMask(next.polys, maskTexW, maskTexW / 2);
        if (c) mask = readMask(c);
      }
      if (!mask) throw new Error('The land mask could not be drawn.');
    } catch (e) {
      setStatus('error', 'The coastline data loaded but could not be drawn.', (e && e.message) || 'land');
      return;
    }
    uploadMask(c);
    c.width = c.height = 0;
    cpuMask = mask; geo = next; landTier = used; sdfValid = false;
    gl.bindBuffer(gl.ARRAY_BUFFER, G.line.buf);
    gl.bufferData(gl.ARRAY_BUFFER, geo.segments.length ? geo.segments : new Float32Array(6), gl.STATIC_DRAW);
    G.line.count = geo.segmentCount;
    rebuildDots(); rebuildCity(); syncMarkers();
    if (cfg.land.style === 'contour') ensureSdf();
    landReady = true;
    tween('reveal', 1, 0.8);
    setStatus('ready', used !== want ? 'The detailed coastline did not load, so the simpler one is showing.' : '', used !== want ? 'fallback' : '');
    dirty = true;
  }

  /* ---- markers and arcs ---- */
  let markers = [], arcs = [];
  function syncMarkers() {
    const n = cfg.markers.count, want = [];
    if (cfg.markers.source === 'cities') {
      for (let i = 0; i < Math.min(n, CITY_COUNT); i++) want.push(['c' + i, ll2v(CITIES[i * 3], CITIES[i * 3 + 1])]);
    } else if (cpuMask) {
      const rnd = mulberry32(cfg.markers.seed * 7919 + 13);
      for (let guard = 0; want.length < n && guard < n * 80 + 200; guard++) {
        const y = rnd() * 2 - 1, th = rnd() * TAU, r = Math.sqrt(1 - y * y), x = Math.cos(th) * r, z = Math.sin(th) * r;
        if (y > -0.86 && isLand(x, y, z)) want.push(['r' + cfg.markers.seed + '.' + want.length, [x, y, z]]);
      }
    }
    const keys = {};
    want.forEach(w => { keys[w[0]] = w; });
    for (const m of markers) {
      if (m.died !== null) continue;
      if (keys[m.key]) delete keys[m.key]; else m.died = nowS;
    }
    let i = 0;
    for (const w of want) if (keys[w[0]]) markers.push({ key: w[0], v: w[1], born: nowS + (i++) * 0.006, died: null, seed: (w[1][0] * 12.9898 + w[1][1] * 78.233 + 4) % 1 });
    dirty = true;
  }
  function pickPair() {
    const pool = cfg.arcs.source === 'markers' ? markers.filter(m => m.died === null) : null;
    const pick = () => {
      if (pool && pool.length >= 2) return pool[(Math.random() * pool.length) | 0].v;
      const i = (Math.random() * CITY_COUNT) | 0;
      return ll2v(CITIES[i * 3], CITIES[i * 3 + 1]);
    };
    let a = pick(), b = pick(), d = 0;
    for (let k = 0; k < 30; k++) {
      d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
      if (d < 0.975 && d > -0.82) return [a, b, Math.acos(d)];     // between about 13 and 145 degrees apart
      a = pick(); b = pick();
    }
    a = ll2v(40.71, -74.01); b = ll2v(51.51, -0.13);
    return [a, b, Math.acos(a[0] * b[0] + a[1] * b[1] + a[2] * b[2])];
  }
  function launch(arc, delay) {
    const p = pickPair();
    arc.a = p[0]; arc.b = p[1]; arc.om = p[2]; arc.held = false;
    arc.t0 = arcClock + delay;
    arc.dur = 1.3 + 2.4 * p[2] / PI;
    arc.gap = 0.2 + Math.random() * 1.4;
  }
  function stepArcs(dt, motion) {
    const want = cfg.arcs.count, instant = !cfg.arcs.enabled && T('arcs') === 0;
    let live = 0, busy = false;
    for (const a of arcs) if (!a.retire) live++;
    while (live < want && arcs.length < MAX_ARCS) {               // new arcs start at staggered moments and fade in
      const a = { fade: 0, retire: false, held: false };
      launch(a, Math.random() * Math.min(5, 0.5 + want * 0.3));
      arcs.push(a); live++;
    }
    for (let i = arcs.length - 1; i >= 0 && live > want; i--) if (!arcs[i].retire) { arcs[i].retire = true; live--; }
    for (let i = arcs.length - 1; i >= 0; i--) {
      const a = arcs[i], target = a.retire ? 0 : 1;
      if (a.fade !== target) { a.fade = instant ? target : clamp(a.fade + (a.retire ? -dt : dt) / 0.4, 0, 1); busy = true; }
      if (a.retire && a.fade <= 0) { arcs.splice(i, 1); continue; }
      if (cfg.arcs.loop && !a.retire && arcClock - a.t0 > a.dur * (1 + cfg.arcs.trail) + 0.6 + a.gap) launch(a, 0);
    }
    return busy || (motion && cfg.arcs.enabled && arcs.length > 0);
  }
  // Fades out arcs whose ends no longer exist (or all of them) so replacements can fade in.
  function retireArcs(keepIfLive) {
    let ok = null;
    if (keepIfLive) { ok = new Set(); for (const m of markers) if (m.died === null) ok.add(m.v); }
    for (const a of arcs) if (!ok || !ok.has(a.a) || !ok.has(a.b)) a.retire = true;
  }

  /* ---- the sun ---- */
  function resetAnchor() {
    anchorMs = cfg.light.now ? Date.now() : wallToUtc(cfg.light.date, cfg.light.clock, cfg.light.zone);
    simOffset = 0;
  }
  function sunState() {
    const l = cfg.light;
    if (l.now && !l.animate && simOffset === 0) { const ms = Date.now(), s = subsolar(ms); return { ms: ms, lat: s.lat, lon: s.lon }; }
    const ms = anchorMs + simOffset;
    if (l.loop) {                                                  // one day that repeats exactly: the season is held still
      const s0 = subsolar(anchorMs);
      return { ms: ms, lat: s0.lat, lon: wrap180(s0.lon - 360 * (simOffset / 864e5)) };
    }
    const s = subsolar(ms);
    return { ms: ms, lat: s.lat, lon: s.lon };
  }
  // Ends the day animation where it stands and writes that moment into the config, so the light never jumps.
  function commitSun() {
    const w = utcToWall(sun.ms, cfg.light.zone);
    anchorMs = sun.ms; simOffset = 0;
    for (const l of [design.light, cfg.light]) { l.animate = false; l.now = false; l.date = w.date; l.clock = w.clock; }
    if (opts.onChange) { try { opts.onChange({ light: { animate: false, now: false, date: w.date, clock: w.clock } }); } catch (e) { console.error(e); } }
  }
  resetAnchor();
  sun = sunState();

  /* ---- simulation step: returns true while something is moving ---- */
  function step(dt) {
    let active = tickTweens(), sunDone = false;
    const c = cfg, l = c.light, still = isStill();
    const timeMode = l.enabled && l.mode === 'time';
    const motion = !still && (c.globe.preview || hovering || dragging);
    tween('idle', motion ? 0 : 1, 0.5);
    if (motion) {
      motionClock += dt;
      if (c.arcs.enabled) arcClock += dt * c.arcs.speed;
      if (c.markers.show && c.markers.pulse) active = true;
    }
    if (timeMode && l.animate && !still) {                         // the day has its own Play button, so it runs with Preview on or off
      simOffset += dt * 1000 * (86400 / l.duration) * l.direction; active = true;
      if (!l.loop && Math.abs(simOffset) >= 864e5) { simOffset = 864e5 * Math.sign(simOffset); sunDone = true; }   // one day, then rest
    }
    if (l.loop && (simOffset < 0 || simOffset >= 864e5)) simOffset = ((simOffset % 864e5) + 864e5) % 864e5;
    sun = sunState();
    if (sunDone) commitSun();
    if (timeMode && l.now && !l.animate && nowS - liveT > 20) { liveT = nowS; dirty = true; }
    if (opts.onSun && timeMode && nowS - lastSunEmit > 0.1) { lastSunEmit = nowS; opts.onSun({ ms: sun.ms, latitude: sun.lat, longitude: sun.lon }); }

    locked = timeMode && l.lock;
    if (locked) {
      if (lockOffset === null) {                                   // just locked: if the day side is turned away, bring it round
        lockOffset = wrap180(lonT - sun.lon);
        if (Math.abs(lockOffset) > 70) lockOffset = lockOffset < 0 ? -25 : 25;
      }
      if (dragging || velLon !== 0) lockOffset = wrap180(lonT - sun.lon);
      else { const want = sun.lon + lockOffset; lonT = want + 360 * Math.round((lonT - want) / 360); }
    } else lockOffset = null;

    const rotating = !dragging && !locked && !still && (hovering ? c.interaction.onHover === 'rotate' : c.globe.preview);
    const tv = rotating ? c.interaction.direction * c.interaction.speed * 12 : 0;
    autoVel += (tv - autoVel) * (1 - Math.exp(-dt / 0.35));
    if (Math.abs(tv - autoVel) < 0.003) autoVel = tv;
    if (autoVel !== 0) { lonT -= autoVel * dt; active = true; }

    const sm = c.interaction.smoothing;
    if (!dragging && (velLon !== 0 || velLat !== 0)) {
      lonT += velLon * dt;
      latT = clamp(latT + velLat * dt, -90, 90);
      const k = Math.exp(-dt / (0.25 + 0.75 * sm));
      velLon *= k; velLat *= k;
      if (Math.abs(latT) === 90) velLat = 0;
      if (Math.abs(velLon) < 0.05 && Math.abs(velLat) < 0.05) velLon = velLat = 0;
      active = true;
    }
    const tau = still ? 0 : 0.02 + 0.1 * sm, k = tau > 0 ? 1 - Math.exp(-dt / tau) : 1;
    lon += (lonT - lon) * k; lat += (latT - lat) * k;
    if (Math.abs(lonT - lon) < 0.003) lon = lonT;
    if (Math.abs(latT - lat) < 0.003) lat = latT;
    if (lon !== lonT || lat !== latT) active = true;
    if (Math.abs(lonT) > 3600) { const turn = 360 * Math.round(lonT / 360); lonT -= turn; lon -= turn; }

    const rl = Math.round(lat * 100) / 100 + 0, ro = Math.round(wrap180(lon) * 100) / 100 + 0;
    if (rl !== reported.lat || ro !== reported.lon) {
      reported.lat = rl; reported.lon = ro;
      if (opts.onViewChange) opts.onViewChange(rl, ro);
    }

    if (c.arcs.enabled || arcs.length) active = stepArcs(dt, motion) || active;
    for (let i = markers.length - 1; i >= 0; i--) {
      const m = markers[i];
      if (m.died !== null && nowS - m.died > 0.35) markers.splice(i, 1);
      else if (m.died !== null || nowS - m.born < 0.35) active = true;
    }
    return active;
  }

  /* ---- modules and effective values ---- */
  // Overrides by path. 'section.key' changes the config in effect; 'reveal' scales the land's draw-on, 'opacity' fades
  // the glass disc (the module that sets it fades the canvas), and any other name is one module's word to another.
  // The design itself never changes.
  let overDirty = false;
  function live() {
    let c = design;
    for (const p in over) {
      const i = p.indexOf('.'), sec = p.slice(0, i);
      if (i < 0) continue;
      if (c === design) c = Object.assign({}, design);
      if (c[sec] === design[sec]) c[sec] = Object.assign({}, design[sec]);
      c[sec][p.slice(i + 1)] = over[p];
    }
    return c;
  }
  function applyOver() {
    overDirty = false;
    const prev = cfg;
    cfg = live();
    reconcile(prev, { live: true }, {});
  }
  const mods = [], hookFailed = {};
  function hook(name, ...args) {
    let any = false;
    for (const m of mods) {
      const fn = m.inst && m.inst[name];
      if (typeof fn !== 'function') continue;
      try { if (fn.apply(m.inst, args)) any = true; }
      catch (err) { const key = m.name + '.' + name; if (!hookFailed[key]) { hookFailed[key] = true; console.error('Globe module "' + m.name + '" failed in ' + name + '():', err); } }
    }
    return any;
  }
  function initModules() {
    const ctx = {
      host: host, canvas: canvas, gl: gl, P: P, options: opts,
      config: () => cfg, design: () => design,
      state: () => ({ cx: cx, cy: cy, R: R, dpr: dpr, W: W, H: H, rot: Array.from(rot), sunView: sunView.slice(), lat: lat, lon: lon, nowS: nowS, still: isStill(),
        hovering: hovering, dragging: dragging, inputs: inputs }),
      override(path, value) { if (value === undefined) delete over[path]; else over[path] = value; overDirty = dirty = true; },
      value: path => over[path],
      color: C,                                                    // name -> [r, g, b], each 0..1, as eased just now
      // Turns the globe to face a place by the shortest way; now: without easing there.
      view(la, lo, now) {
        latT = clamp(la, -90, 90); lonT += wrap180(lo - wrap180(lonT)); velLat = velLon = 0;
        if (lockOffset !== null) lockOffset = wrap180(lonT - sun.lon);
        if (now) { lat = latT; lon = lonT; }
        dirty = true;
      },
      wake: () => wake()
    };
    for (const mod of MODULES) {
      try { const inst = mod.init(ctx) || {}; mods.push({ name: mod.name, inst: inst }); Object.assign(api, inst.api); }   // a module may add to the instance
      catch (err) { console.error('Globe module "' + mod.name + '" could not start:', err); }
    }
  }

  /* ---- drawing ---- */
  const rot = new Float32Array(9);
  const spriteData = new Float32Array(MAX_SPRITES * 7), arcData = new Float32Array(MAX_ARCS * 10), endData = new Float32Array(MAX_ARCS * 2 * 7);
  const base = p => { p.m3('uRot', rot); p.v2('uCenter', cx, cy); p.v2('uViewport', W, H); p.f('uRadius', R); };
  const light = p => {
    p.v3('uSun', sunView); p.f('uSunOn', T('sun')); p.f('uAmbient', cfg.light.ambient);
    p.f('uIntensity', cfg.light.intensity); p.f('uSoft', cfg.light.softness); p.v3('uLightCol', C('light'));
    p.i('uRamp', 5); p.f('uLightGrad', T('lightGrad')); p.f('uShadowGrad', T('shadowGrad'));
  };
  function drawLines(set, widthCss, side, ch) {
    if (!set.count) return;
    const w = widthCss * dpr, p = P.line.use();
    base(p); p.f('uHalf', Math.max(w, 1) * 0.5); p.f('uAlpha', Math.min(w, 1)); p.f('uSide', side); p.v2('uSet', ch, set.count);
    gl.colorMask(ch === 0, ch === 1, ch === 2, ch === 3);
    gl.bindVertexArray(set.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, set.count);
  }
  function drawDots(set, side, ch, size, halfMax, halftone) {
    if (!set.count) return;
    const p = P.dot.use();
    base(p); p.f('uSide', side); p.f('uSize', size); p.f('uHalfMax', halfMax); p.f('uHalftone', halftone);
    p.f('uHalfSrc', T('halfSrc')); p.v3('uSunH', sunView);
    gl.vertexAttrib1f(2, 1);
    gl.colorMask(ch === 0, ch === 1, ch === 2, ch === 3);
    gl.bindVertexArray(set.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, set.count);
  }
  function putSprite(arr, n, v, alpha, ring, mix, scale) {
    const o = n * 7;
    arr[o] = v[0]; arr[o + 1] = v[1]; arr[o + 2] = v[2]; arr[o + 3] = alpha; arr[o + 4] = ring; arr[o + 5] = mix; arr[o + 6] = scale;
  }
  function drawSprites(set, data, n, size, ringMax, halo, colA, colB) {
    if (!n) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, set.buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data.subarray(0, n * 7));
    const p = P.sprite.use();
    base(p); light(p);
    p.f('uSize', size); p.f('uRingMax', ringMax); p.f('uHalo', halo); p.f('uLightMix', 0.3);
    p.v3('uColA', colA); p.v3('uColB', colB);
    gl.bindVertexArray(set.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
  }

  function draw() {
    if (lost || !W || !H) return;
    const t0 = performance.now(), c = cfg, g = c.globe;

    // the light and shadow ramps, rebuilt only when their stops change (Theme follows the colors)
    const stopsL = gradientStops(c.light.gradient, c.colors, 'light'), stopsS = gradientStops(c.light.shadowGradient, c.colors, 'shadow');
    const rk = stopsL.join() + '|' + stopsS.join();
    gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, rampTex);
    if (rk !== rampKey) {
      rampKey = rk;
      const px = new Uint8Array(512);
      px.set(rampRow(stopsL, 64), 0); px.set(rampRow(stopsS, 64), 256);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 64, 2, gl.RGBA, gl.UNSIGNED_BYTE, px);
    }

    // layout: the globe is placed inside the canvas minus any inset (the designer keeps it clear of its panel)
    const il = T('insL') * dpr, it = T('insT') * dpr, ir = T('insR') * dpr, ib = T('insB') * dpr;
    const iw = Math.max(1, W - il - ir), ih = Math.max(1, H - it - ib);
    R = Math.max(2, cfg.globe.scale * (g.fit === 'cover' ? Math.max(iw, ih) : Math.min(iw, ih)) * 0.5);
    if (c.container.position === 'fixed') {                         // px from the box's top-left, wherever that falls
      cx = il + cfg.container.x * dpr;
      cy = H - (it + cfg.container.y * dpr);
    } else {
      cx = il + iw * 0.5 + cfg.globe.offsetX * iw * 0.5;
      cy = H - (it + ih * 0.5 + cfg.globe.offsetY * ih * 0.5);
    }

    placeGlass();

    // rotation: globe space -> view space, centring (lat, lon) with north up
    const la = lat * DEG, lo = lon * DEG, cl = Math.cos(la), sl = Math.sin(la), co = Math.cos(lo), so = Math.sin(lo);
    rot[0] = co; rot[1] = -sl * so; rot[2] = cl * so;
    rot[3] = 0; rot[4] = cl; rot[5] = sl;
    rot[6] = -so; rot[7] = -sl * co; rot[8] = cl * co;

    // light direction in view space: fixed to the camera (manual) or to the real subsolar point (time of day)
    let sv;
    if (c.light.mode === 'manual') {
      const az = c.light.azimuth * DEG, el = c.light.elevation * DEG;
      sv = [Math.cos(el) * Math.sin(az), Math.cos(el) * Math.cos(az), Math.sin(el)];
    } else {
      const s = ll2v(sun.lat, sun.lon);
      sv = [rot[0] * s[0] + rot[3] * s[1] + rot[6] * s[2], rot[1] * s[0] + rot[4] * s[1] + rot[7] * s[2], rot[2] * s[0] + rot[5] * s[1] + rot[8] * s[2]];
    }
    const sb = T('sunBlend');
    if (sb < 1 && sunFrom) {
      sv = [sunFrom[0] + (sv[0] - sunFrom[0]) * sb, sunFrom[1] + (sv[1] - sunFrom[1]) * sb, sunFrom[2] + (sv[2] - sunFrom[2]) * sb];
      const len = Math.hypot(sv[0], sv[1], sv[2]) || 1;
      sv = [sv[0] / len, sv[1] / len, sv[2] / len];
    }
    sunView = sv;

    const reveal = T('reveal') * (over.reveal === undefined ? 1 : over.reveal), wGrid = T('grid'), wLine = T('line'), wDots = T('dots'), wCity = T('city'), back = T('back'), backGrid = T('backGrid') * wGrid;
    const dotSize = c.land.dotSize * 0.00586 * R;
    const halfMax = 0.5 * 3.3 / Math.sqrt(dotTotal) * R * c.land.halftoneScale;

    // 1. coverage layers (max blending, so overlapping strokes never double up)
    gl.enable(gl.BLEND);
    gl.blendEquation(gl.MAX); gl.blendFunc(gl.ONE, gl.ONE);
    sizeTarget(L1);
    gl.bindFramebuffer(gl.FRAMEBUFFER, L1.fbo); gl.viewport(0, 0, W, H);
    gl.colorMask(true, true, true, true); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    if (wGrid > 0) drawLines(G.grid, g.gridWidth, 1, 0);
    if (wLine > 0 && reveal > 0) drawLines(G.line, c.land.outlineWidth, 1, 1);
    if (wDots > 0 && reveal > 0) drawDots(G.dots, 1, 2, dotSize, halfMax, T('half'));
    if (wCity > 0 && reveal > 0) drawDots(G.city, 1, 3, Math.max(0.9, 0.0023 * R), 0, 0);
    const landBack = back > 0.002 && reveal > 0, useBack = landBack || backGrid > 0.002;
    if (useBack) {
      sizeTarget(L2, W, H, gl.LINEAR);                              // linear, so the half-size blur averages it (the surface reads it texel by texel)
      gl.bindFramebuffer(gl.FRAMEBUFFER, L2.fbo);
      gl.colorMask(true, true, true, true); gl.clear(gl.COLOR_BUFFER_BIT);
      if (backGrid > 0.002) drawLines(G.grid, g.gridWidth, -1, 0);
      if (landBack && wLine > 0) drawLines(G.line, c.land.outlineWidth, -1, 1);
      if (landBack && wDots > 0) drawDots(G.dots, -1, 2, dotSize, halfMax, T('half'));
    }
    // glass: a blurred copy of the far side, at half size, only while some glass is showing
    const landGlass = T('landGlass');
    blurRan = useBack && (T('glass') > 0.001 || landGlass > 0.001);
    if (blurRan) {
      const bw = Math.ceil(W / 2), bh = Math.ceil(H / 2), wide = clamp(R * 0.012, 1, 8), p = P.blur.use();
      sizeTarget(B1, bw, bh, gl.LINEAR); sizeTarget(B2, bw, bh, gl.LINEAR);
      gl.disable(gl.BLEND); gl.colorMask(true, true, true, true);   // every channel: grid, lines and dots all blur
      gl.viewport(0, 0, bw, bh); gl.bindVertexArray(quadVao);
      p.v4('uRect', 0, 0, 1, 1); p.i('uSrc', 6); p.v2('uOut', bw, bh);
      gl.activeTexture(gl.TEXTURE6);
      // widened in octaves (taps 1, 2, 4... texels apart): each pass samples a copy the one before already smoothed, so no line repeats
      let src = L2.tex;
      for (let step = 1; ; step *= 2) {
        const s = Math.min(step, wide);
        gl.bindFramebuffer(gl.FRAMEBUFFER, B1.fbo); gl.bindTexture(gl.TEXTURE_2D, src);
        p.v2('uDir', s / bw, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        gl.bindFramebuffer(gl.FRAMEBUFFER, B2.fbo); gl.bindTexture(gl.TEXTURE_2D, B1.tex);
        p.v2('uDir', 0, s / bh); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        src = B2.tex;
        if (step >= wide) break;
      }
      gl.bindTexture(gl.TEXTURE_2D, null);
      gl.enable(gl.BLEND);
    }

    // 2. the frame itself
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H);
    gl.colorMask(true, true, true, true);
    const bg = C('background'), ba = T('bg');
    gl.clearColor(bg[0] * ba, bg[1] * ba, bg[2] * ba, ba); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.blendEquation(gl.FUNC_ADD); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.bindVertexArray(quadVao);

    const atmo = T('atmo'), A = c.atmosphere, respect = T('respect');
    if (atmo > 0.001 && A.intensity > 0) {
      const p = P.atmo.use();
      p.v4('uRect', 0, 0, 1, 1); p.v2('uCenter', cx, cy); p.f('uRadius', R);
      p.v3('uGlowCol', C('glow')); p.v3('uGlowInCol', C('glowInner'));
      p.f('uStrength', A.intensity * atmo); p.f('uThick', A.thickness); p.f('uFall', 9 - 7.8 * A.softness);
      p.f('uGradient', T('grad')); p.f('uUnder', T('under')); p.f('uRespect', respect);
      let ux = sunView[0] * respect, uy = -1 * (1 - respect) + sunView[1] * respect;
      const ul = Math.hypot(ux, uy);
      if (ul < 0.05) { ux = 0; uy = -1; } else { ux /= ul; uy /= ul; }
      p.v2('uUnderDir', ux, uy); p.v3('uSun', sunView);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    // Modules draw under the globe here: the unit quad is bound (attribute 0: corners -1..1, four vertices, TRIANGLE_STRIP),
    // blending is premultiplied "over", the frame is the target. A module may change the program in use and nothing else.
    if (mods.length) hook('under', gl);

    const s = P.surface.use();
    s.v4('uRect', cx / W * 2 - 1, cy / H * 2 - 1, (R + 2) / W * 2, (R + 2) / H * 2);
    s.v2('uCenter', cx, cy); s.f('uRadius', R); s.m3('uRot', rot);
    light(s);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, L1.tex);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, useBack ? L2.tex : blankTex);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, maskTex);
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, sdfTex);
    gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, blurRan ? B2.tex : blankTex);
    const oc = C('ocean'), glass = T('glass');
    s.v4('uOcean', oc[0], oc[1], oc[2], T('ocean'));
    s.f('uGlass', glass); s.f('uFarBlur', blurRan ? c.ocean.blur * glass : 0); s.f('uGlassEdge', c.ocean.edge * glass * 0.8);
    s.f('uLandGlass', landGlass); s.f('uLandGlassA', c.land.glassOpacity); s.f('uLandBlur', blurRan ? c.land.glassBlur * landGlass : 0);
    s.v3('uDotCol', C('dots')); s.v3('uLineCol', C('outline')); s.v3('uGridCol', C('grid')); s.v3('uCityCol', C('cityLights'));
    const pm = T('pat');
    if (pm >= 1) patA = patB;
    s.i('uPatA', patA); s.i('uPatB', patB); s.f('uPatMix', pm >= 1 ? 0 : pm);
    s.v3('uPatColA', patA === 1 || patA === 2 ? C('fill') : C('dots'));
    s.v3('uPatColB', patB === 1 || patB === 2 ? C('fill') : C('dots'));
    s.f('uWGrid', wGrid); s.f('uWLine', wLine); s.f('uWDots', wDots); s.f('uWCity', wCity);
    s.f('uReveal', reveal); s.f('uBack', landBack ? back : 0); s.f('uBackGrid', useBack ? T('backGrid') : 0); s.f('uGridPx', g.gridWidth * dpr);
    const hexN = Math.max(2, Math.round(55 * c.land.density)), meshN = Math.max(2, Math.round(40 * c.land.density));
    const texel = TAU / maskTexW;
    s.f('uHexN', hexN); s.f('uHexGap', c.land.hexGap); s.f('uHexLod', Math.max(0, Math.log2(1.1071 / hexN / texel) - 1));
    s.f('uMeshN', meshN); s.f('uMeshLod', Math.max(0, Math.log2(1.1071 / meshN / texel) - 1.5));
    s.f('uHatchStep', 0.9 / c.land.density * DEG); s.f('uContourStep', 0.55 / c.land.density);
    s.f('uRelief', c.land.contourRelief); s.f('uLinePx', c.land.lineWidth * dpr);
    s.v3('uHatchAxis', ll2v(90 - c.land.hatchAngle, -173));   // the rings close over the Bering Sea and the South Atlantic, where there is no land to show them
    s.f('uSheen', T('sheen'));
    const gr = T('grad'), gi = C('glowInner'), go = C('glow');
    s.v4('uRim', go[0] + (gi[0] - go[0]) * gr, go[1] + (gi[1] - go[1]) * gr, go[2] + (gi[2] - go[2]) * gr, 0.6 * A.intensity * atmo);
    s.f('uRimPow', clamp(1.6 / A.thickness, 1.5, 14)); s.f('uRimSun', respect);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    // 3. markers
    const mw = T('markers') * reveal;
    if (mw > 0.001 && markers.length) {
      let n = 0;
      const pulse = c.markers.pulse;
      for (const m of markers) {
        if (n >= MAX_SPRITES) break;
        let al = smooth(clamp((nowS - m.born) / 0.3, 0, 1));
        if (m.died !== null) al *= 1 - smooth(clamp((nowS - m.died) / 0.3, 0, 1));
        if (al <= 0) continue;
        putSprite(spriteData, n++, m.v, al * mw, pulse ? (motionClock * 0.45 + m.seed + 1) % 1 : -1, 0, 1);
      }
      drawSprites(G.markers, spriteData, n, Math.max(1, c.markers.size * 0.0065 * R), 4.2, 0.28, C('markers'), C('markers'));
    }

    // 4. arcs and their end points
    const aw = T('arcs') * reveal;
    if (aw > 0.001 && arcs.length) {
      const ar = c.arcs, pulse = ar.endpoint === 'pulse', idle = T('idle');
      let n = 0, e = 0;
      for (const a of arcs) {
        if (n >= MAX_ARCS) break;
        const t = arcClock - a.t0, life = a.dur * (1 + ar.trail) + 0.6;
        let env = smooth(clamp(t / 0.3, 0, 1)) * (1 - smooth(clamp((t - life + 0.6) / 0.6, 0, 1)));
        // hold: the whole path drawn as a still line (nothing is moving, or the arc has arrived and looping is off)
        let hold = idle;
        if (a.held) hold = 1; else if (!ar.loop) hold = Math.max(hold, smooth(clamp((t - a.dur) / 0.5, 0, 1)));
        const path = ar.path * env + (1 - ar.path * env) * hold, w = a.fade * aw;
        env = Math.max(env, hold);
        const o = n * 10;
        arcData[o] = a.a[0]; arcData[o + 1] = a.a[1]; arcData[o + 2] = a.a[2];
        arcData[o + 3] = a.b[0]; arcData[o + 4] = a.b[1]; arcData[o + 5] = a.b[2];
        arcData[o + 6] = t / a.dur; arcData[o + 7] = path * w; arcData[o + 8] = w * (1 - idle); arcData[o + 9] = ar.height * (0.3 + 0.7 * a.om / PI);
        n++;
        if (ar.endpoint !== 'none') {
          const arrived = pulse ? Math.max(hold, smooth(clamp((t - a.dur) / 0.15, 0, 1))) : 1;
          putSprite(endData, e++, a.a, env * w, pulse && t >= 0 && t < 0.9 ? t / 0.9 : -1, 0, 1);
          putSprite(endData, e++, a.b, env * w * arrived, pulse && t >= a.dur && t < a.dur + 0.9 ? (t - a.dur) / 0.9 : -1, 1, 1);
        }
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, G.arcs.buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, arcData.subarray(0, n * 10));
      const p = P.arc.use();
      base(p); light(p);
      p.f('uHalf', ar.width * dpr * 0.5); p.f('uTrail', ar.trail); p.f('uBehind', 0.3); p.f('uLightMix', 0.35);
      p.v3('uColA', C('arcStart')); p.v3('uColB', C('arcEnd'));
      gl.bindVertexArray(G.arcs.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (ARC_SEGMENTS + 1) * 2, n);
      drawSprites(G.ends, endData, e, Math.max(1.5, ar.width * dpr * 1.25), 5, 0, C('arcStart'), C('arcEnd'));
    }
    if (mods.length) hook('draw', gl);
    gl.bindVertexArray(null);
    drawMs += (performance.now() - t0 - drawMs) * 0.1;
  }

  /* ---- loop, resize, visibility ---- */
  function frame(ms) {
    rafId = 0;
    if (destroyed || !shouldRun()) return;
    const t = ms / 1000;
    let dt = lastT ? t - lastT : 0.016;
    lastT = t; nowS = t;
    if (dt > 0.1) dt = 0.1; else if (dt < 0) dt = 0;
    ticks++;
    if (t - fpsT >= 0.5) { fps = ticks / (t - fpsT); ticks = 0; fpsT = t; }
    let active = step(dt);
    if (mods.length && hook('frame', dt)) active = true;
    if (overDirty) applyOver();
    if (active || dirty) { dirty = false; draw(); }
    rafId = requestAnimationFrame(frame);
    if (window.devicePixelRatio !== seenDpr) resize();   // a window dragged to a screen of another density keeps its size, so nothing else reports it
  }
  const shouldRun = () => pageVisible && onScreen && !paused && !lost;
  function ensureLoop() {
    if (!rafId && !destroyed && shouldRun()) { lastT = 0; rafId = requestAnimationFrame(frame); }
  }
  function wake() { dirty = true; ensureLoop(); }
  // How much a CSS transform on the page shrinks or grows the canvas on screen: the canvas still draws its own laid-out box.
  function screenScale(rect) {
    const ow = canvas.offsetWidth, oh = canvas.offsetHeight;
    const sx = ow ? rect.width / ow : 1, sy = oh ? rect.height / oh : 1;
    return Math.abs(sx - 1) > 0.01 || Math.abs(sy - 1) > 0.01 ? [sx, sy] : [1, 1];   // within 1% is only rounding of a fractional width
  }
  function resize() {
    if (destroyed) return;
    const rect = canvas.getBoundingClientRect(), s = screenScale(rect), bw = rect.width / s[0], bh = rect.height / s[1];
    seenDpr = window.devicePixelRatio;
    const real = seenDpr || 1;
    dpr = Math.min(real, opts.maxDpr || 2);
    // The browser snaps the box to whole device pixels, which width × ratio only approximates at fractional scales such as 125%.
    // A canvas one pixel off is resampled and its thin lines go soft, so the size the browser reports is used whenever it is current.
    const exact = boxW > 0 && Math.abs(boxW - bw * real) < 1.5 && Math.abs(boxH - bh * real) < 1.5, k = dpr / real;
    const w = Math.max(1, Math.round(exact ? boxW * k : bw * dpr)), h = Math.max(1, Math.round(exact ? boxH * k : bh * dpr));
    if (w !== canvas.width || h !== canvas.height) { canvas.width = w; canvas.height = h; }
    W = canvas.width; H = canvas.height;
    dirty = true;
    if (mods.length) hook('resize');
    if (overDirty) applyOver();
    if (shouldRun() && !lost) { tickTweens(); dirty = false; draw(); }   // redraw now so a resize never shows a blank frame
    ensureLoop();
  }
  const onVisibility = () => { pageVisible = !document.hidden; ensureLoop(); };
  const onBox = entries => {
    const e = entries[entries.length - 1], b = e && e.devicePixelContentBoxSize && e.devicePixelContentBoxSize[0];
    boxW = b ? b.inlineSize : 0; boxH = b ? b.blockSize : 0;
    resize();
  };
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(onBox) : null;
  const io = typeof IntersectionObserver === 'function' ? new IntersectionObserver(es => { onScreen = es[es.length - 1].isIntersecting; ensureLoop(); }) : null;
  const onMotionPref = () => { reduced = !!(mq && mq.matches) && opts.reducedMotion !== 'ignore'; wake(); };

  /* ---- pointer and keyboard ---- */
  const local = e => { const r = canvas.getBoundingClientRect(), s = screenScale(r); return [(e.clientX - r.left) / s[0], (e.clientY - r.top) / s[1]]; };
  function overGlobe(e) {
    const p = local(e), dx = p[0] - cx / dpr, dy = p[1] - (H - cy) / dpr, rr = R / dpr * 1.03;
    return dx * dx + dy * dy <= rr * rr;
  }
  const setCursor = () => { canvas.style.cursor = dragging ? 'grabbing' : hovering && cfg.interaction.drag ? 'grab' : ''; };
  function onDown(e) {
    if (!cfg.interaction.drag || (e.pointerType === 'mouse' && e.button !== 0) || pointerId !== null || !overGlobe(e)) return;
    pointerId = e.pointerId; dragging = true; velLat = velLon = 0; inputs++;
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* not capturable */ }
    lastPt = local(e);
    samples = [[performance.now(), lonT, latT]];
    setCursor(); wake();
  }
  function onMove(e) {
    if (e.pointerType !== 'touch') {
      const h = overGlobe(e);
      if (h !== hovering) { hovering = h; setCursor(); wake(); }
    }
    if (!dragging || e.pointerId !== pointerId) return;
    const p = local(e), dx = p[0] - lastPt[0], dy = p[1] - lastPt[1];
    lastPt = p;
    const k = cfg.interaction.dragSpeed * 2 / DEG / (R / dpr);     // degrees per CSS pixel; 0.5 tracks the pointer 1:1
    lonT -= dx * k / Math.max(0.35, Math.cos(lat * DEG));
    latT = clamp(latT + dy * k, -90, 90);
    const now = performance.now();
    samples.push([now, lonT, latT]);
    while (samples.length > 2 && now - samples[0][0] > 120) samples.shift();
    wake();
  }
  function onUp(e) {
    if (e.pointerId !== pointerId) return;
    try { canvas.releasePointerCapture(e.pointerId); } catch (err) { /* already released */ }
    pointerId = null; dragging = false;
    const now = performance.now(), a = samples[0], b = samples[samples.length - 1];
    if (e.type === 'pointerup' && !isStill() && samples.length > 1 && now - b[0] < 80 && b[0] - a[0] > 15) {
      const s = (b[0] - a[0]) / 1000;
      velLon = clamp((b[1] - a[1]) / s, -720, 720);
      velLat = clamp((b[2] - a[2]) / s, -720, 720);
    }
    if (e.pointerType === 'touch') hovering = false;
    setCursor(); wake();
  }
  const onLeave = () => { if (hovering) { hovering = false; setCursor(); wake(); } };
  function onKey(e) {
    const stepDeg = e.shiftKey ? 15 : 5;
    if (!cfg.interaction.drag) return;
    if (e.key === 'ArrowLeft') lonT -= stepDeg;
    else if (e.key === 'ArrowRight') lonT += stepDeg;
    else if (e.key === 'ArrowUp') latT = clamp(latT + stepDeg, -90, 90);
    else if (e.key === 'ArrowDown') latT = clamp(latT - stepDeg, -90, 90);
    else return;
    e.preventDefault(); velLat = velLon = 0; inputs++;
    if (lockOffset !== null) lockOffset = wrap180(lonT - sun.lon);
    wake();
  }
  // A canvas that has lost its context is painted as a blank box with a broken-picture mark, so it steps aside until the context is back.
  let ownOpacity = '';
  const onLost = e => {
    e.preventDefault();
    if (!lost) { ownOpacity = canvas.style.opacity; canvas.style.opacity = '0'; }
    lost = true;
    setStatus('error', 'The graphics context was lost. The globe will come back when the browser restores it.', 'context');
  };
  const onRestored = () => {
    lost = false; landReady = false;
    try { initGL(); } catch (err) { setStatus('error', 'The globe could not restart its graphics.', String(err && err.message)); return; }
    hook('restore');
    canvas.style.opacity = ownOpacity;
    setStatus('loading', ''); buildLand(); resize();
  };

  /* ---- config changes ---- */
  // Eases the light from where it is to wherever a change has just put it, instead of letting it jump.
  function blendSun() {
    if (!cfg.light.enabled || isStill()) return;
    sunFrom = sunView.slice();
    tw.sunBlend = { v: 0, from: 0, to: 1, t0: nowS, dur: 0.5 };
    dirty = true;
  }
  function reconcile(prev, o, patch) {
    const c = cfg, pl = prev.light, l = c.light, pg = patch.globe;
    applyTweens(false, o);
    if (!o.live && (JSON.stringify(prev.container) !== JSON.stringify(c.container) || prev.globe.backgroundTransparent !== c.globe.backgroundTransparent)) applySize();
    if (prev.interaction.drag !== c.interaction.drag) setFocusable();
    if (mods.length) hook('reconcile', prev, c);
    // A latitude or longitude in the patch turns the globe there, unless it only echoes where the globe already is.
    if (pg && 'latitude' in pg && c.globe.latitude !== reported.lat) { latT = c.globe.latitude; velLat = 0; }
    if (pg && 'longitude' in pg && c.globe.longitude !== reported.lon) {
      lonT += wrap180(c.globe.longitude - wrap180(lonT)); velLon = 0; autoVel = 0;
      if (lockOffset !== null) lockOffset = wrap180(lonT - sun.lon);
    }
    if (prev.land.detail !== c.land.detail) { clearTimeout(landTimer); landTimer = setTimeout(buildLand, landReady ? 160 : 0); }
    if (prev.land.density !== c.land.density) rebuildDots();
    if (c.land.style === 'contour' && landReady) ensureSdf();
    const newMarkers = prev.markers.count !== c.markers.count || prev.markers.source !== c.markers.source || prev.markers.seed !== c.markers.seed;
    if (newMarkers) syncMarkers();
    if (c.arcs.source === 'markers' && (newMarkers || prev.arcs.source !== 'markers')) retireArcs(true);
    else if (prev.arcs.source !== c.arcs.source) retireArcs(false);
    if (!prev.arcs.loop && c.arcs.loop) for (const a of arcs) if (!a.retire && arcClock - a.t0 > a.dur) { a.retire = true; a.held = true; }
    const sameMoment = pl.now === l.now && pl.date === l.date && pl.clock === l.clock && pl.zone === l.zone;
    if (o.live) { if (!sameMoment) resetAnchor(); return; }          // an override moves the light itself: nothing to blend
    if (!o.replace && pl.animate && !l.animate && sameMoment) { if (simOffset !== 0) commitSun(); }           // paused: stay put
    else if (o.replace || !sameMoment || (l.animate && !pl.animate && l.now)) { resetAnchor(); blendSun(); }
    if (pl.mode !== l.mode) blendSun();
  }

  /* ---- public API ---- */
  const api = {
    canvas: canvas,
    // Merges a partial config into the current one. Options: { transition: 400 } eases color changes over that many
    // milliseconds; { replace: true } treats the object as a whole new config instead of a patch.
    update(patch, o) {
      if (destroyed) return api;
      const prev = cfg;
      patch = isObj(patch) ? patch : {}; o = o || {};
      design = o.replace ? sanitize(patch) : sanitize(merge(clone(design), migrate(patch)));
      cfg = live();
      noteMissing(cfg);
      reconcile(prev, o, patch);
      wake();
      return api;
    },
    // The designed config, never a value a module is animating. Latitude and longitude are where the globe is turned, or
    // is on its way to; with a timeline they are the designed view, since the timeline turns the globe on its way there.
    getConfig() {
      const c = clone(design);
      if (!c.timeline.enabled) { c.globe.latitude = Math.round(latT * 100) / 100 + 0; c.globe.longitude = Math.round(wrap180(lonT) * 100) / 100 + 0; }
      return c;
    },
    getView() { return { latitude: reported.lat, longitude: reported.lon }; },
    getSun() { return { ms: sun.ms, latitude: sun.lat, longitude: sun.lon }; },
    getStats() {
      return { fps: fps, drawMs: drawMs, dots: dotCount, segments: geo ? geo.segmentCount : 0, markers: markers.length, arcs: arcs.length,
        radius: R / dpr, dpr: dpr, width: W, height: H, land: landTier, maskWidth: maskTexW, ready: landReady, status: status.state, blur: blurRan };
    },
    // Keep the globe clear of UI that overlaps the canvas (CSS pixels).
    setInset(v, animate) {
      const d = animate ? 0.32 : 0;
      tween('insL', (v && v.left) || 0, d); tween('insT', (v && v.top) || 0, d); tween('insR', (v && v.right) || 0, d); tween('insB', (v && v.bottom) || 0, d);
      wake();
      return api;
    },
    setOptions(o) {
      if (o && 'forceMotion' in o) forceMotion = !!o.forceMotion;
      if (o && o.touchAction) canvas.style.touchAction = o.touchAction;
      wake();
      return api;
    },
    pause() { paused = true; return api; },
    resume() { paused = false; ensureLoop(); return api; },
    retry() { if (!destroyed && !lost) { setStatus('loading', ''); buildLand(); } return api; },
    // Draws a fresh frame and hands back a PNG blob.
    snapshot(cb, type) { if (destroyed || lost) return; tickTweens(); draw(); canvas.toBlob(cb, type || 'image/png'); },
    // Draws `frames` frames back to back and returns the average milliseconds each took, GPU time included.
    benchmark(frames) {
      if (destroyed || lost || !W) return 0;
      const n = Math.max(1, frames || 30), px = new Uint8Array(4), t = performance.now();
      for (let i = 0; i < n; i++) { draw(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }
      return (performance.now() - t) / n;
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      cancelAnimationFrame(rafId); clearTimeout(landTimer);
      placeGlass();                                                  // destroyed: the glass disc goes
      hook('destroy');
      if (ro) ro.disconnect();
      if (io) io.disconnect();
      if (mq && mq.removeEventListener) mq.removeEventListener('change', onMotionPref);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('resize', resize);
      ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'pointerleave', 'keydown', 'webglcontextlost', 'webglcontextrestored'].forEach((n, i) =>
        canvas.removeEventListener(n, [onDown, onMove, onUp, onUp, onLeave, onKey, onLost, onRestored][i]));
      if (noteEl) noteEl.remove();
      restoreSize();
      if (canvas !== target) {                                       // the engine's own canvas goes, and its context with it
        const ext = gl.getExtension('WEBGL_lose_context');
        if (ext) ext.loseContext();
        if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
      } else {                                                       // a canvas the page lent keeps its context, so a globe can be created on it again
        if (lost) canvas.style.opacity = ownOpacity;
        for (const o of owned) gl['delete' + o[0]](o[1]);
        owned.length = 0;
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.colorMask(true, true, true, true); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      }
    }
  };

  try { initGL(); }
  catch (err) {
    console.error(err);
    setStatus('error', 'The globe could not start its graphics.', String(err && err.message));
    return api;
  }
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onUp);
  canvas.addEventListener('pointerleave', onLeave);
  canvas.addEventListener('keydown', onKey);
  const setFocusable = () => { canvas.tabIndex = cfg.interaction.drag ? 0 : -1; };   // with nothing to do there, the keyboard skips the globe
  setFocusable();
  canvas.addEventListener('webglcontextlost', onLost);
  canvas.addEventListener('webglcontextrestored', onRestored);
  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('resize', resize);
  if (mq && mq.addEventListener) mq.addEventListener('change', onMotionPref);
  if (ro) {
    try { ro.observe(canvas, { box: 'device-pixel-content-box' }); }
    catch (err) { ro.observe(canvas); }                             // where that box is not offered, the size is worked out from the ratio instead
  }
  if (io) io.observe(canvas);
  syncMarkers();
  initModules();
  if (gl.isContextLost()) { onLost({ preventDefault() {} }); return api; }   // handed a canvas whose context is already gone: say so, and start when it returns
  resize();
  setStatus('loading', '');
  buildLand();
  return api;
}

const API = {
  version: VERSION,
  create: create,
  use: use,
  modules: () => MODULES.map(m => m.name),
  sanitize: sanitize,
  DEFAULT_CONFIG: DEFAULT_CONFIG,
  OVERLAY: Object.freeze(OVERLAY),
  KEYFRAME: Object.freeze(KEYFRAME),
  KEYFRAME_KEYS: KEYFRAME_KEYS,
  RANGES: RANGES,
  ENUMS: ENUMS,
  LAND_URLS: LAND_URLS,
  GRADIENTS: GRADIENTS,
  time: { subsolar: subsolar, wallToUtc: wallToUtc, utcToWall: utcToWall, zoneOffset: zoneOffset },
  util: { normHex: normHex, clone: clone, merge: merge, sanitizeList: sanitizeList, migrate: migrate, gradientStops: gradientStops, rampRow: rampRow }
};
if (typeof module === 'object' && module.exports) module.exports = API;
root.AnimatedGlobe = API;
})(typeof window !== 'undefined' ? window : typeof globalThis !== 'undefined' ? globalThis : this);
