/* The designer's pure logic: no DOM at load time, so it can be tested outside a browser. Never part of an export. */
(function (root) {
'use strict';

const same = (a, b) => a === b || (a !== null && b !== null && typeof a === 'object' && typeof b === 'object' && JSON.stringify(a) === JSON.stringify(b));

// What differs from b, section by section. Lists and nested objects count as one value each.
function diffConfig(a, b) {
  const out = {};
  for (const sec in a) {
    const av = a[sec], bv = b ? b[sec] : undefined;
    if (av !== null && typeof av === 'object' && !Array.isArray(av)) {
      for (const k in av) if (!same(av[k], bv && bv[k])) (out[sec] = out[sec] || {})[k] = av[k];
    } else if (!same(av, bv)) out[sec] = av;
  }
  return out;
}

// The design rides along in the address: '#c=' + base64url of the UTF-8 JSON.
function encodeLink(obj) {
  if (!obj || !Object.keys(obj).length) return '';
  let bin = '';
  new TextEncoder().encode(JSON.stringify(obj)).forEach(b => { bin += String.fromCharCode(b); });
  return '#c=' + btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function decodeLink(hash) {
  const m = /^#c=([A-Za-z0-9_-]+)$/.exec(hash || '');
  if (!m) return null;
  try {
    const bin = atob(m[1].replace(/-/g, '+').replace(/_/g, '/'));
    return JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, ch => ch.charCodeAt(0))));
  } catch (e) { return null; }
}

// CSS declarations for the element an embed puts the globe in.
function wrapperCss(c) {
  const k = c.container, out = [];
  out.push(k.width === 'fixed' ? 'width: ' + k.widthPx + 'px' : 'width: 100%');
  out.push(k.height === 'fixed' ? 'height: ' + k.heightPx + 'px' : k.height === 'aspect' ? 'aspect-ratio: ' + k.aspect : 'height: 100vh');
  if (k.radius > 0 && !c.globe.backgroundTransparent) out.push('border-radius: ' + k.radius + 'px', 'overflow: hidden');
  return out.join('; ');
}

/* ---------- templates: animated.globe\templates\<slug>\<slug>.config.json (+ .preview.png) ---------- */
// A template's folder name and file prefix: lowercase ASCII words joined by hyphens, at most 40 characters.
function slugify(name) {
  const s = String(name || '').normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/, '');
  return s || 'template';
}
const isObj = o => o !== null && typeof o === 'object' && !Array.isArray(o);
async function exists(dir, name) {
  try { await dir.getDirectoryHandle(name); return true; } catch (e) { if (e && e.name === 'NotFoundError') return false; throw e; }
}
async function writeFile(dir, name, data) {
  const w = await (await dir.getFileHandle(name, { create: true })).createWritable();
  await w.write(data);
  await w.close();
}
async function fileOrNull(dir, name) {
  try { return await (await dir.getFileHandle(name)).getFile(); } catch (e) { if (e && e.name === 'NotFoundError') return null; throw e; }
}

// True when dir is the folder this designer lives in: its index.html carries the designer's own script, which no export has.
async function isDesignerFolder(dir) {
  try {
    const f = await fileOrNull(dir, 'index.html');
    return !!f && /<script id="globe-app"[\s>]/.test(await f.text());   // inline (dist) or with a src (split source)
  } catch (e) { return false; }
}

// A folder in the designer server's templates store (tools/serve.mjs, /api/fs), shaped like the parts of
// FileSystemDirectoryHandle that templateStore uses. With it, templates live outside the tool folder, which is
// read-only inside a plugin install, and no folder picker is needed. path: '' for the store's root.
// fetchFn: window.fetch (or a stand-in in tests). serverBacked marks it as already trusted: there is no designer
// index.html to check for.
function serverDir(name, path, fetchFn) {
  const url = p => '/api/fs/' + p.split('/').filter(Boolean).map(encodeURIComponent).join('/');
  const child = n => (path ? path + '/' : '') + n;
  const fail = async res => {
    let e = {};
    try { e = await res.json(); } catch (x) { /* not JSON */ }
    throw Object.assign(new Error(e.message || 'HTTP ' + res.status), { name: e.name || (res.status === 404 ? 'NotFoundError' : 'InvalidStateError') });
  };
  const ok = async res => { if (!res.ok) await fail(res); return res; };
  const kind = async p => { const res = await fetchFn(url(p) + '?stat'); if (res.status === 404) return null; return (await (await ok(res)).json()).kind; };
  const notFound = n => Object.assign(new Error('"' + n + '" was not found.'), { name: 'NotFoundError' });
  const mismatch = (n, what) => Object.assign(new Error(n + ' is a ' + what), { name: 'TypeMismatchError' });
  const file = (n, p) => ({
    kind: 'file', name: n,
    async getFile() { const b = await (await ok(await fetchFn(url(p)))).blob(); return Object.assign(b, { name: n }); },
    async createWritable() {
      const parts = [];
      return { async write(x) { parts.push(x); }, async close() { await ok(await fetchFn(url(p), { method: 'PUT', body: new Blob(parts) })); } };
    }
  });
  return {
    kind: 'directory', name: name, serverBacked: true,
    async getDirectoryHandle(n, o) {
      const p = child(n), k = await kind(p);
      if (k === 'file') throw mismatch(n, 'file');
      if (!k) { if (!(o && o.create)) throw notFound(n); await ok(await fetchFn(url(p) + '?dir', { method: 'PUT' })); }
      return serverDir(n, p, fetchFn);
    },
    async getFileHandle(n, o) {
      const p = child(n), k = await kind(p);
      if (k === 'directory') throw mismatch(n, 'folder');
      if (!k) { if (!(o && o.create)) throw notFound(n); await ok(await fetchFn(url(p), { method: 'PUT', body: '' })); }
      return file(n, p);
    },
    async removeEntry(n, o) { await ok(await fetchFn(url(child(n)) + (o && o.recursive ? '?recursive' : ''), { method: 'DELETE' })); },
    async *values() {
      for (const e of await (await ok(await fetchFn(url(path) + '?list'))).json()) yield e.kind === 'directory' ? serverDir(e.name, child(e.name), fetchFn) : file(e.name, child(e.name));
    },
    async queryPermission() { return 'granted'; },
    async requestPermission() { return 'granted'; }
  };
}

// Logos are the one part of a config too large for a link and kept in their own files in a template (spec 9.6).
const logosOf = o => (isObj(o) && Array.isArray(o.overlays) ? o.overlays.filter(v => isObj(v) && v.type === 'logo') : []);
// A copy without the logos' SVG text; dropped says whether any logo had some.
function stripLogos(obj) {
  if (!logosOf(obj).length) return { obj: obj, dropped: false };
  const c = JSON.parse(JSON.stringify(obj));
  let dropped = false;
  for (const o of logosOf(c)) { if (o.svg) dropped = true; delete o.svg; }
  return { obj: c, dropped: dropped };
}
// A copy whose logos point at files <slug>.logo-<n>.svg, numbered in list order, and those files.
function splitLogos(config, slug) {
  const c = JSON.parse(JSON.stringify(config)), files = [];
  for (const o of logosOf(c)) {
    if (typeof o.svg !== 'string' || !o.svg) continue;
    const name = slug + '.logo-' + (files.length + 1) + '.svg';
    files.push({ name: name, text: o.svg });
    o.svg = { file: name };
  }
  return { config: c, files: files };
}
// A template's text files as [{ name, text }]: its logos first, since the config points at them, then <slug>.config.json
// carrying meta. A saved folder and a downloaded zip hold the same ones.
function templateFiles(config, slug, meta) {
  const split = splitLogos(config, slug);
  split.config.meta = meta;
  return split.files.concat({ name: slug + '.config.json', text: JSON.stringify(split.config, null, 2) + '\n' });
}
// The reverse: each { file } becomes that file's text, or '' with its name in missing. read: name -> Promise<string|null>.
async function joinLogos(data, read) {
  const missing = [];
  if (!logosOf(data).length) return { data: data, missing: missing };
  const c = JSON.parse(JSON.stringify(data));
  for (const o of logosOf(c)) {
    if (typeof o.svg === 'string' || !('svg' in o)) continue;
    const name = isObj(o.svg) && typeof o.svg.file === 'string' ? o.svg.file : null;
    let text = null;
    if (name) { try { text = await read(name); } catch (e) { text = null; } }
    if (typeof text === 'string') o.svg = text;
    else { o.svg = ''; if (name) missing.push(name); }
  }
  return { data: c, missing: missing };
}

/* ---- timeline: intros and the drawer's helpers (spec 10.4, 10.5) ---- */
// The styles a draw keyframe can have (the engine's draw module holds the ids), and each one's intro: [seconds, ease].
const DRAW_STYLES = [['line', 'Single line'], ['spiral', 'Spiral'], ['stipple', 'Stipple'], ['sweep', 'Sweep'], ['poles', 'Pole to pole'], ['ripple', 'Ripple'], ['scatter', 'Scatter']];
const DRAW_INTROS = { line: [4, 'easeInOut'], spiral: [3, 'easeInOut'], stipple: [3, 'easeOut'], sweep: [2.5, 'easeInOut'], poles: [2.5, 'easeInOut'], ripple: [2.5, 'easeOut'], scatter: [2.5, 'linear'] };
const drawIntroId = style => 'draw' + style[0].toUpperCase() + style.slice(1);
const INTROS = [['fade', 'Fade in'], ['zoomIn', 'Zoom in'], ['zoomOut', 'Zoom out'], ['slideLeft', 'Slide in left'], ['slideRight', 'Slide in right'],
  ['slideTop', 'Slide in top'], ['slideBottom', 'Slide in bottom'], ['rise', 'Rise'], ['spinUp', 'Spin up'], ['drawOn', 'Draw on'], ['sunrise', 'Sunrise sweep'],
  ['flyTo', 'Fly to'], ['arcBurst', 'Arc burst']].concat(DRAW_STYLES.map(s => [drawIntroId(s[0]), 'Draw: ' + s[1]])).map(i => ({ id: i[0], name: i[1] }));
const KEYFRAME_NAMES = { zoom: 'Zoom', position: 'Position', rotation: 'Rotation', flyTo: 'Fly to', rotationSpeed: 'Rotation speed', opacity: 'Opacity', light: 'Light',
  atmosphere: 'Atmosphere', flare: 'Flare', landReveal: 'Land reveal', draw: 'Draw', landStyle: 'Land style', theme: 'Theme', arcs: 'Arcs', markers: 'Markers',
  overlayBegin: 'Begin', overlayPause: 'Pause', overlayStop: 'Stop', overlayFadeIn: 'Fade in', overlayFadeOut: 'Fade out' };
// The + Keyframe menu. Zoom is offered as Zoom in and Zoom out; both make a 'zoom' keyframe, because they drive the
// same scale (one lane), so a zoom out eases from wherever a zoom in left the globe. factor: the end scale over the start.
const ZOOM_STEP = 1.5;
const KEYFRAME_CHOICES = Object.keys(KEYFRAME_NAMES).reduce((all, t) => all.concat(t === 'zoom'
  ? [{ id: 'zoomIn', type: 'zoom', name: 'Zoom in', factor: ZOOM_STEP }, { id: 'zoomOut', type: 'zoom', name: 'Zoom out', factor: 1 / ZOOM_STEP }]
  : [{ id: t, type: t, name: KEYFRAME_NAMES[t] }]), []);
// The globe's scale where keyframe k starts: its own from, or what the keyframes before it leave. Same-time keyframes
// after it in the list do not count.
function zoomStart(k, design) {
  const U = (typeof window !== 'undefined' ? window : globalThis).AnimatedGlobe.timeline.util, list = design.timeline.keyframes;
  const i = list.indexOf(k), prior = list.filter((x, j) => x.at < k.at || (x.at === k.at && j < i));
  const v = U.stateAt({ keyframes: prior.concat([Object.assign({}, k, { to: null })]) }, design, k.at).values['globe.scale'];
  return typeof v === 'number' ? v : design.globe.scale;
}
// 1 for a zoom that ends larger than it starts, -1 for smaller, 0 for neither (or not a zoom).
function zoomDirection(k, design) {
  if (k.type !== 'zoom' || !k.to || !('scale' in k.to)) return 0;
  const U = (typeof window !== 'undefined' ? window : globalThis).AnimatedGlobe.timeline.util;
  const a = zoomStart(k, design), r = U.resolve(k.to.scale, design.globe.scale, 'mul');
  const b = typeof r === 'number' && isFinite(r) ? Math.min(3, Math.max(0.05, r)) : design.globe.scale;
  return Math.abs(b - a) < 1e-6 ? 0 : b > a ? 1 : -1;
}
// A keyframe's name: a zoom by where it goes (Zoom in, Zoom out, or Zoom when it holds), every other type by its type.
function keyframeName(k, design) {
  if (k.type !== 'zoom' || !design) return KEYFRAME_NAMES[k.type];
  const d = zoomDirection(k, design);
  return d > 0 ? 'Zoom in' : d < 0 ? 'Zoom out' : 'Zoom';
}
// An intro's keyframes, starting at 0 s. Every value is 'design' or relative to it, so a later change in the panel
// carries through, and every type ends on the design.
function introKeyframes(id, design) {
  const D = 'design', fixed = design.container.position === 'fixed';
  const kf = (type, at, dur, ease, from, to) => ({ type: type, at: at, dur: dur, ease: ease, group: 'intro', from: from, to: to });
  const fadeIn = dur => kf('opacity', 0, dur, 'easeOut', { opacity: 0 }, { opacity: D });
  // from beyond the frame's edge: fractions of the box, or pixels when the position is fixed
  const far = fixed ? 1.5 * Math.max(design.container.widthPx, design.container.heightPx) : 3;
  const slide = (axis, sign) => [kf('position', 0, 1.8, 'easeOut', { [axis]: { rel: sign * far } }, { [axis]: D }), fadeIn(0.5)];
  // Draw: the globe is drawn in one style; the markers come on near the end (85%, on the 0.05 s grid) and the arcs after it.
  const drawn = DRAW_STYLES.find(s => drawIntroId(s[0]) === id);
  if (drawn) {
    const style = drawn[0], dur = DRAW_INTROS[style][0];
    return [kf('draw', 0, dur, DRAW_INTROS[style][1], { amount: 0, style: style }, { amount: D, style: style }),
      kf('markers', Math.round(dur * 17) / 20, 0, 'linear', { show: false }, { show: D }), kf('arcs', dur, 0, 'linear', { enabled: false }, { enabled: D })];
  }
  switch (id) {
    case 'fade': return [fadeIn(1.5)];
    case 'zoomIn': return [kf('zoom', 0, 2, 'easeOut', { scale: { rel: 0.3 } }, { scale: D }), fadeIn(0.6)];
    case 'zoomOut': return [kf('zoom', 0, 2, 'easeOut', { scale: { rel: 1.8 } }, { scale: D }), fadeIn(0.6)];
    case 'slideLeft': return slide('x', -1);
    case 'slideRight': return slide('x', 1);
    case 'slideTop': return slide('y', -1);
    case 'slideBottom': return slide('y', 1);
    case 'rise': return [kf('position', 0, 2, 'easeOut', { y: { rel: fixed ? far : 1.2 } }, { y: D }), kf('rotationSpeed', 0, 2.5, 'easeIn', { speed: 0 }, { speed: D }), fadeIn(0.6)];
    case 'spinUp': return [kf('rotationSpeed', 0, 2.5, 'easeOut', { speed: { rel: 8 } }, { speed: D })];
    case 'drawOn': return [kf('landReveal', 0, 2, 'easeInOut', { amount: 0 }, { amount: D }), kf('markers', 1.6, 0, 'linear', { show: false }, { show: D }),
      kf('arcs', 2, 0, 'linear', { enabled: false }, { enabled: D })];
    case 'sunrise': return [design.light.mode === 'time' ? kf('light', 0, 2.5, 'easeInOut', { timeOfDay: { rel: -6 } }, { timeOfDay: D })
      : kf('light', 0, 2.5, 'easeInOut', { azimuth: { rel: -120 } }, { azimuth: D })];
    case 'flyTo': return [kf('rotation', 0, 2.5, 'easeInOut', { lat: D, lon: { rel: 180 } }, { lat: D, lon: D })];
    case 'arcBurst': return [kf('landReveal', 0, 0.8, 'easeOut', { amount: 0 }, { amount: D }), kf('arcs', 0.3, 0, 'linear', { enabled: false }, { enabled: true }),
      kf('arcs', 2.2, 0, 'linear', null, { enabled: D })];
    default: return [];
  }
}
// The patch that gives a design an intro: the keyframes of an earlier intro go, hand-made ones stay. 'none' only
// removes. A timeline with keyframes is on; one left with none is off.
function applyIntro(config, id) {
  const made = introKeyframes(id, config), keep = config.timeline.keyframes.filter(k => k.group !== 'intro'), all = made.concat(keep);
  const patch = { timeline: { enabled: all.length > 0, intro: made.length ? id : 'none', keyframes: all } };
  if (id === 'sunrise') patch.light = { enabled: true };             // nothing to sweep with the sun off
  return patch;
}
// The keyframes that deleting keyframe `id` removes. A Draw intro's draw keyframe is the intro: the markers and arcs it
// turns on only finish its drawing, so the whole intro goes with it, as Intro ▾ None would take it, and nothing of it
// is left behind. Any other keyframe goes alone, a Draw intro's markers and arcs included.
function keyframesToDelete(timeline, id) {
  const k = timeline.keyframes.find(x => x.id === id);
  if (!k) return [];
  return k.type === 'draw' && k.group === 'intro' ? timeline.keyframes.filter(x => x.group === 'intro') : [k];
}
// The drawer's lanes: one per type in use, in the engine's order, then one per overlay that has keyframes.
function lanes(timeline, overlays) {
  const G = (typeof window !== 'undefined' ? window : globalThis).AnimatedGlobe, out = [];
  const sorted = timeline.keyframes.slice().sort((a, b) => a.at - b.at);
  for (const type in G.KEYFRAME_KEYS) {
    const items = type.indexOf('overlay') === 0 ? [] : sorted.filter(k => k.type === type);
    if (items.length) out.push({ key: type, label: KEYFRAME_NAMES[type], items: items });
  }
  for (const o of overlays) {
    const items = sorted.filter(k => k.target === o.id);
    if (items.length) out.push({ key: 'overlay:' + o.id, label: o.name, items: items });
  }
  return out;
}
// A time on the timeline: to a tenth of a second, or a hundredth when free (Shift held), within 0 to 600 s.
function snapTime(t, free) { const n = free ? 100 : 10; return Math.min(600, Math.max(0, Math.round(t * n) / n)); }

// root: the animated.globe folder (a FileSystemDirectoryHandle, or anything with the same methods).
// The flare's two colors joined the themes after the other thirteen. A design, a saved theme or a theme keyframe from
// before has thirteen colors, and these keep each of them reading as it did.
const FLARE_COLORS = ['flare', 'flareInner'];
const isFlare = k => FLARE_COLORS.indexOf(k) >= 0;
// Whether two sets of colors are the same theme: every key equal, but a flare color only when both sides have one.
function sameColors(a, b, keys) { return keys.every(k => (isFlare(k) && (a[k] === undefined || b[k] === undefined)) || a[k] === b[k]); }
// The colors of a design. raw is the design as it was given (a link's partial object, an imported or template config,
// or null) and colors its sanitized colors, where a flare color raw did not give is the default. Such a color comes
// from the design's theme instead: the theme raw names, when the other colors match it, or with no name the first
// theme they match. A design that names "custom", or a theme that is gone or does not match, keeps the default.
// A color raw gave is never changed. themes: [{ id, colors }]. Returns a new object.
function fillFlareColors(raw, colors, themes) {
  const out = Object.assign({}, colors), given = isObj(raw) && isObj(raw.colors) ? raw.colors : {};
  const missing = FLARE_COLORS.filter(k => typeof given[k] !== 'string');
  if (!missing.length) return out;
  const rest = Object.keys(colors).filter(k => !isFlare(k));
  const fits = t => rest.every(k => t.colors[k] === colors[k]);
  const name = isObj(raw) && typeof raw.theme === 'string' ? raw.theme : '';
  const from = themes.filter(t => (!name || t.id === name) && fits(t));
  for (const k of missing) { const t = from.find(x => typeof x.colors[k] === 'string'); if (t) out[k] = t.colors[k]; }
  return out;
}

function templateStore(root) {
  const G = (typeof window !== 'undefined' ? window : globalThis).AnimatedGlobe;
  // No templates folder yet means none saved, but only if the chosen folder itself is still there: reading it throws when it was moved or deleted.
  const folder = create => (create ? root.getDirectoryHandle('templates', { create: true }) : root.getDirectoryHandle('templates').catch(async e => {
    if (!(e && e.name === 'NotFoundError')) throw e;
    await root.values().next();
    return null;
  }));
  // One template folder's contents, or throws if its config is not readable JSON.
  async function read(dir, slug) {
    const t = await dir.getDirectoryHandle(slug), f = await fileOrNull(t, slug + '.config.json');
    if (!f) return null;
    let data;
    try { data = JSON.parse(await f.text()); } catch (e) { data = null; }
    if (!isObj(data)) throw new Error('isn\'t valid JSON');
    data = (await joinLogos(data, async n => { const lf = await fileOrNull(t, n); return lf ? lf.text() : null; })).data;
    const meta = isObj(data.meta) ? data.meta : {};
    // A template saved before the flare has no flare colors, and its config keeps none: the designer gives it its theme's
    // when it is applied (fillFlareColors), and a copy of it is the same file, not one with the defaults written in.
    const config = G.sanitize(data);
    for (const k of FLARE_COLORS) if (!(isObj(data.colors) && typeof data.colors[k] === 'string')) delete config.colors[k];
    return { slug: slug, name: typeof meta.name === 'string' && meta.name ? meta.name : slug, savedAt: typeof meta.savedAt === 'string' ? meta.savedAt : '',
      config: config, preview: await fileOrNull(t, slug + '.preview.png') };
  }
  // Writes a template's files into its folder. Each file is replaced only once its new copy is written, so a failed
  // write leaves the old template whole. Then the template's own files the new one lacks (a stale preview) are removed;
  // anything else a person put in the folder stays.
  async function write(dir, slug, config, name, savedAt, preview) {
    const t = await dir.getDirectoryHandle(slug, { create: true }), keep = [];
    for (const f of templateFiles(config, slug, { name: String(name).trim().slice(0, 64) || slug, savedAt: savedAt })) { await writeFile(t, f.name, f.text); keep.push(f.name); }
    if (preview) { await writeFile(t, slug + '.preview.png', preview); keep.push(slug + '.preview.png'); }
    const stale = [];
    for await (const e of t.values()) if (e.kind === 'file' && e.name.indexOf(slug + '.') === 0 && keep.indexOf(e.name) < 0) stale.push(e.name);
    for (const n of stale) await t.removeEntry(n);
  }
  async function copy(slug, newName, keep) {
    const dir = await folder(true), to = slugify(newName), src = await read(dir, slug);
    if (!src) throw new Error('"' + slug + '" has no config file');
    if ((to !== slug || !keep) && await exists(dir, to)) return { status: 'exists', slug: to };   // only a rename may keep its own folder
    const png = src.preview ? await src.preview.arrayBuffer() : null;   // read now: the old folder may be replaced below
    await write(dir, to, src.config, newName, keep ? src.savedAt : new Date().toISOString(), png);
    if (keep && to !== slug) await dir.removeEntry(slug, { recursive: true });
    return { status: 'saved', slug: to };
  }
  return {
    async list() {
      const items = [], errors = [], dir = await folder(false);
      if (!dir) return { items: items, errors: errors };
      for await (const e of dir.values()) {
        if (e.kind !== 'directory') continue;
        try { const t = await read(dir, e.name); if (t) items.push(t); }
        catch (err) { errors.push({ slug: e.name, message: err && err.message ? err.message : String(err) }); }
      }
      items.sort((a, b) => (a.savedAt < b.savedAt ? 1 : a.savedAt > b.savedAt ? -1 : 0));
      return { items: items, errors: errors };
    },
    async save(config, name, preview, o) {
      const dir = await folder(true), slug = slugify(name);
      if (!(o && o.overwrite) && await exists(dir, slug)) return { status: 'exists', slug: slug };
      await write(dir, slug, config, name, new Date().toISOString(), preview);
      return { status: 'saved', slug: slug };
    },
    async remove(slug) { await (await folder(true)).removeEntry(slug, { recursive: true }); },
    rename: (slug, newName) => copy(slug, newName, true),
    duplicate: (slug, newName) => copy(slug, newName, false),
    async readThemes() {
      const dir = await folder(false), f = dir && await fileOrNull(dir, '_themes.json');
      if (!f) return [];
      try {
        const list = JSON.parse(await f.text());
        return Array.isArray(list) ? list.filter(t => isObj(t) && typeof t.id === 'string' && typeof t.name === 'string' && isObj(t.colors)) : [];
      } catch (e) { return []; }
    },
    async writeThemes(list) { await writeFile(await folder(true), '_themes.json', JSON.stringify(list, null, 2) + '\n'); }
  };
}

// The export's copy of a script: its code comments go, everything else stays as it was (spec 8.6).
// One scan over code, strings, template literals (and the code inside their ${}), regex literals and comments.
// A comment becomes a marker first; then a line that held only comments is dropped, and a trailing comment takes
// the spaces before it along. /*! comments stay.
function stripComments(src) {
  const MARK = '\u0000';
  if (src.indexOf(MARK) >= 0) return src;
  const n = src.length, WORD = /[A-Za-z0-9_$]/, SPACE = /\s/, PUNCT = /[(,=:[!&|?{};+\-*%<>~^]/;
  const KEYWORD = /^(return|typeof|case|do|else|in|of|new|delete|void|throw|yield|await)$/;
  let out = '', last = '';
  const regexHere = () => !last || (last.length === 1 && PUNCT.test(last)) || KEYWORD.test(last);
  function quoted(i, q) {
    let j = i + 1;
    while (j < n && src[j] !== q && src[j] !== '\n') j += src[j] === '\\' ? 2 : 1;
    j = Math.min(n, j + 1);
    out += src.slice(i, j);
    return j;
  }
  function regex(i) {
    let j = i + 1, inClass = false;
    while (j < n && src[j] !== '\n') {
      const c = src[j];
      if (c === '\\') { j += 2; continue; }
      j++;
      if (c === '[') inClass = true;
      else if (c === ']') inClass = false;
      else if (c === '/' && !inClass) break;
    }
    while (j < n && /[a-z]/i.test(src[j])) j++;
    out += src.slice(i, j);
    return j;
  }
  function template(i) {
    let j = i + 1;
    out += '`';
    while (j < n) {
      const c = src[j];
      if (c === '\\') { out += src.slice(j, j + 2); j += 2; }
      else if (c === '`') { out += c; return j + 1; }
      else if (c === '$' && src[j + 1] === '{') { out += '${'; const keep = last; last = '{'; j = code(j + 2, true); last = keep; }
      else { out += c; j++; }
    }
    return j;
  }
  // parens: one entry per open "(", true when it follows if/while/for/with, so the ")" closing it may precede a regex.
  function code(i, inTemplate) {
    let depth = 0;
    const parens = [];
    while (i < n) {
      const c = src[i], d = src[i + 1];
      if (c === '/' && d === '/') { const e = src.indexOf('\n', i); out += MARK; i = e < 0 ? n : e; }
      else if (c === '/' && d === '*') {
        const e = src.indexOf('*/', i + 2), end = e < 0 ? n : e + 2, body = src.slice(i, end);
        // a comment between two tokens on one line becomes a space, so "a/*x*/b" can't turn into "ab"
        const gap = body.indexOf('\n') < 0 && /[^\s\u0000]$/.test(out) && end < n && !SPACE.test(src[end]) ? ' ' : '';
        out += body[2] === '!' ? body : gap + MARK + body.replace(/[^\n]/g, '').replace(/\n/g, '\n' + MARK);
        i = end;
      }
      else if (c === '\'' || c === '"') { i = quoted(i, c); last = 'x'; }
      else if (c === '`') { i = template(i); last = 'x'; }
      else if (c === '/' && regexHere()) { i = regex(i); last = 'x'; }
      else if (c === '}' && inTemplate && depth === 0) { out += c; return i + 1; }
      else if (SPACE.test(c)) { out += c; i++; }
      else if (WORD.test(c)) { let j = i; while (j < n && WORD.test(src[j])) j++; last = src.slice(i, j); out += last; i = j; }
      else if ((c === '+' || c === '-') && d === c) { out += c + d; last = 'x'; i += 2; }   // i++ / 2 divides
      else if (c === '(') { parens.push(/^(if|while|for|with)$/.test(last)); out += c; last = c; i++; }
      else if (c === ')') { out += c; last = parens.pop() ? '{' : c; i++; }
      else { if (c === '{') depth++; else if (c === '}') depth--; out += c; last = c === '}' ? '{' : c; i++; }
    }
    return i;
  }
  code(0, false);
  const lines = [];
  for (const line of out.split('\n')) {
    if (line.indexOf(MARK) < 0) { lines.push(line); continue; }
    const bare = line.split(MARK).join('');
    if (!bare.trim()) continue;
    lines.push(/\u0000\s*$/.test(line) ? bare.replace(/\s+$/, '') : bare);
  }
  return lines.join('\n');
}

root.GlobeLib = { FLARE_COLORS: FLARE_COLORS, sameColors: sameColors, fillFlareColors: fillFlareColors, stripComments: stripComments, diffConfig: diffConfig, encodeLink: encodeLink, decodeLink: decodeLink, wrapperCss: wrapperCss, slugify: slugify, isDesignerFolder: isDesignerFolder, templateStore: templateStore, serverDir: serverDir,
  stripLogos: stripLogos, splitLogos: splitLogos, joinLogos: joinLogos, templateFiles: templateFiles,
  INTROS: INTROS, DRAW_STYLES: DRAW_STYLES, KEYFRAME_NAMES: KEYFRAME_NAMES, KEYFRAME_CHOICES: KEYFRAME_CHOICES, zoomStart: zoomStart, zoomDirection: zoomDirection, keyframeName: keyframeName, introKeyframes: introKeyframes, applyIntro: applyIntro, keyframesToDelete: keyframesToDelete, lanes: lanes, snapTime: snapTime };
})(typeof window !== 'undefined' ? window : globalThis);
