/*! Animated Globe overlays 1.0.0. Text and logo overlays for the Animated Globe engine. */
(function (root) {
'use strict';

const G = root.AnimatedGlobe;
const SVG_NS = 'http://www.w3.org/2000/svg';

/* ------------------------------------------------------------------ *
 * The SVG cleaner (spec 9.6). A logo is rebuilt from an allow-list of
 * elements and attributes; anything else is left behind and counted.
 * ------------------------------------------------------------------ */
const MAX_SVG = 204800;
const LABELS = ['script', 'event handler', 'embedded content', 'external link', 'animation', 'editor metadata', 'image', 'filter image', 'unsupported style', 'unsupported element'];
const UNCOUNTABLE = { 'embedded content': 1, 'editor metadata': 1 };
const WARN = {
  text: 'The logo has text in it. Convert text to outlines in your editor so it looks the same everywhere.',
  image: 'The logo holds a bitmap image, so it isn\'t fully vector.',
  filter: 'Its filters may look different on the globe\'s surface.'
};
const words = s => s.split(' ').reduce((o, k) => { o[k] = 1; return o; }, {});
const KEEP = words('svg g path rect circle ellipse line polyline polygon defs use linearGradient radialGradient stop clipPath mask symbol title desc style text tspan textPath image filter ' +
  'feBlend feColorMatrix feComponentTransfer feComposite feConvolveMatrix feDiffuseLighting feDisplacementMap feDistantLight feDropShadow feFlood feFuncA feFuncB feFuncG feFuncR ' +
  'feGaussianBlur feMerge feMergeNode feMorphology feOffset fePointLight feSpecularLighting feSpotLight feTile feTurbulence');
const DROP = { script: 'script', foreignObject: 'embedded content', iframe: 'embedded content', embed: 'embedded content', object: 'embedded content',
  animate: 'animation', animateTransform: 'animation', animateMotion: 'animation', animateColor: 'animation', set: 'animation', discard: 'animation',
  metadata: 'editor metadata', feImage: 'filter image' };
const TEXTY = { text: 1, tspan: 1, textPath: 1, title: 1, desc: 1 };
const ATTRS = words('id class style viewBox preserveAspectRatio width height x y x1 y1 x2 y2 cx cy r rx ry fx fy fr d points transform pathLength href ' +
  'offset gradientUnits gradientTransform spreadMethod clipPathUnits maskUnits maskContentUnits filterUnits primitiveUnits ' +
  'fill fill-opacity fill-rule stroke stroke-width stroke-opacity stroke-linecap stroke-linejoin stroke-miterlimit stroke-dasharray stroke-dashoffset ' +
  'opacity clip-path clip-rule mask filter stop-color stop-opacity color display visibility overflow vector-effect paint-order mix-blend-mode isolation ' +
  'shape-rendering color-interpolation color-interpolation-filters flood-color flood-opacity lighting-color ' +
  'font-family font-size font-weight font-style font-variant font-stretch letter-spacing word-spacing text-anchor dominant-baseline alignment-baseline ' +
  'baseline-shift text-decoration writing-mode direction unicode-bidi dx dy rotate textLength lengthAdjust startOffset method spacing side ' +
  'in in2 result stdDeviation mode operator k1 k2 k3 k4 values type tableValues slope intercept amplitude exponent radius scale ' +
  'xChannelSelector yChannelSelector order kernelMatrix divisor bias targetX targetY edgeMode kernelUnitLength preserveAlpha surfaceScale ' +
  'diffuseConstant specularConstant specularExponent limitingConeAngle pointsAtX pointsAtY pointsAtZ azimuth elevation z baseFrequency numOctaves seed stitchTiles');
const EDITOR = /^(sodipodi|inkscape|i|x|graph|a|adobe|sketch|serif|figma)$/;
// A url( that isn't to an id in the logo itself, or another way a CSS value reaches outside.
const BAD_URL = /url\((?!\s*['"]?\s*#)|javascript:|expression\(|-moz-binding|behavior\s*:|(image-set|image|src|cross-fade|element)\(/i;
const PNG_JPEG = /^data:image\/(png|jpe?g);base64,[a-z0-9+/=\s]+$/i;
// Why a CSS value can't stay, as the label it is counted under; '' when it can. An escape could spell anything, so it goes.
const badCss = v => (BAD_URL.test(v) ? 'external link' : v.indexOf('\\') >= 0 ? 'unsupported style' : '');

// CSS from a <style> element or a style attribute, without at-rules (but @media), animation, escapes or outside urls.
function cleanCss(css, count) {
  css = css.replace(/\/\*[\s\S]*?\*\//g, '');
  // every at-rule but @media goes, with its block if it has one
  for (let m; (m = /@(?!media\b)(-[a-z]+-)?([a-z-]*)[^{;]*([{;]|$)/i.exec(css));) {
    let i = m.index + m[0].length, depth = m[3] === '{' ? 1 : 0;
    while (i < css.length && depth) { if (css[i] === '{') depth++; else if (css[i] === '}') depth--; i++; }
    const name = m[2].toLowerCase();
    count(name === 'keyframes' ? 'animation' : name === 'import' || name === 'font-face' ? 'external link' : 'unsupported style');
    css = css.slice(0, m.index) + css.slice(i);
  }
  // then every piece between braces and semicolons is judged on its own, so a declaration is checked wherever it sits:
  // beside a nested rule, or in a block that was never closed. What goes leaves its separators, so nothing is joined.
  return css.replace(/[^{};]+/g, d => {
    const why = /^\s*(-[a-z]+-)?animation[a-z-]*\s*:/i.test(d) ? 'animation' : badCss(d);
    if (why) count(why);
    return why ? '' : d;
  });
}

// Copies the allowed children of `from` into `to`.
function rebuild(from, to, doc, st) {
  for (const n of Array.from(from.childNodes)) {
    if (n.nodeType === 3 || n.nodeType === 4) {
      if (TEXTY[from.localName]) to.appendChild(doc.createTextNode(n.data));
      continue;
    }
    if (n.nodeType !== 1) continue;
    const name = n.localName;
    if (n.prefix && EDITOR.test(n.prefix) || (n.namespaceURI && n.namespaceURI !== SVG_NS && /inkscape|sodipodi|adobe|sketch/i.test(n.namespaceURI))) { st.count('editor metadata'); continue; }
    if (n.namespaceURI && n.namespaceURI !== SVG_NS && n.namespaceURI !== from.namespaceURI) { st.count('unsupported element'); continue; }
    if (DROP[name]) { st.count(DROP[name]); continue; }
    const href = n.getAttribute('href') || n.getAttribute('xlink:href') || '';
    if (name === 'a') { if (href) st.count('external link'); rebuild(n, to, doc, st); continue; }
    if (name === 'use' && href[0] !== '#') { st.count('external link'); continue; }
    if (name === 'image') { if (!PNG_JPEG.test(href)) { st.count('image'); continue; } st.warn.image = 1; }
    if (!KEEP[name]) { st.count('unsupported element'); continue; }
    if (name === 'text' || name === 'textPath') st.warn.text = 1;
    if (name === 'filter') st.warn.filter = 1;
    const el = doc.createElementNS(SVG_NS, name);
    copyAttrs(n, el, st);
    to.appendChild(el);
    // a stylesheet is cleaned as one text: checked node by node, a url( split by a comment or CDATA would pass
    if (name === 'style') el.textContent = cleanCss(n.textContent, st.count); else rebuild(n, el, doc, st);
  }
}
function copyAttrs(n, el, st) {
  for (const a of Array.from(n.attributes)) {
    const name = a.name === 'xlink:href' ? 'href' : a.name, v = a.value;
    if (/^on/i.test(a.localName)) { st.count('event handler'); continue; }
    if (name === 'xml:space') { el.setAttributeNS('http://www.w3.org/XML/1998/namespace', 'xml:space', v); continue; }
    if (!ATTRS[name] || el.hasAttribute(name)) continue;
    if (name === 'href' && v[0] !== '#' && !(el.localName === 'image' && PNG_JPEG.test(v))) { st.count('external link'); continue; }
    if (name === 'style') { el.setAttribute('style', cleanCss(v, st.count)); continue; }
    const why = badCss(v);
    if (why) st.count(why); else el.setAttribute(name, v);
  }
}

// An SVG without a viewBox gets one: from its width and height when both are plain numbers, otherwise from its drawn
// bounds. With one, the viewBox is the logo's box: the root's own size and fit go, so every mode draws the logo alike.
function ensureViewBox(svg) {
  const num = s => (/^\s*\d+(\.\d+)?\s*(px)?\s*$/.test(s || '') ? parseFloat(s) : NaN);
  const w = num(svg.getAttribute('width')), h = num(svg.getAttribute('height'));
  if (!svg.getAttribute('viewBox')) {
    if (w > 0 && h > 0) svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
    else if (typeof document !== 'undefined' && document.body) measure(svg);
  }
  if (svg.getAttribute('viewBox')) for (const a of ['width', 'height', 'preserveAspectRatio']) svg.removeAttribute(a);
}
// Sets the viewBox to the drawn bounds, read from a copy laid out in a closed shadow tree: the page's CSS can't reach in
// and nothing of the logo's can reach the page. The copy goes without the logo's CSS too, since this is the one place
// where something the checks above missed would turn into a request.
function measure(svg) {
  const box = document.createElement('div'), host = document.createElementNS(SVG_NS, 'svg'), copy = document.importNode(svg, true);
  for (const s of Array.from(copy.getElementsByTagName('style'))) s.remove();
  for (const el of [copy].concat(Array.from(copy.getElementsByTagName('*')))) el.removeAttribute('style');
  host.setAttribute('style', 'position:absolute;left:-9999px;top:0;width:1px;height:1px;visibility:hidden');
  host.appendChild(copy);
  box.attachShadow({ mode: 'closed' }).appendChild(host);
  document.body.appendChild(box);
  try {
    const b = copy.getBBox(), r = v => +v.toFixed(3);
    if (b.width > 0 && b.height > 0) svg.setAttribute('viewBox', [b.x, b.y, b.width, b.height].map(r).join(' '));
  } catch (e) { /* not drawable: left without a viewBox */ } finally { box.remove(); }
}

// Results for the last 16 inputs, the newest last. A logo in use is asked for on every change, so it outlives ones only tried.
const cache = new Map();
function remember(key, r) {
  cache.delete(key);
  cache.set(key, r);
  while (cache.size > 16) cache.delete(cache.keys().next().value);
  return r;
}
// { svg, removed: { label: n }, warnings, error: '' | 'too large' | 'not an SVG' }.
function cleanReport(input) {
  const refuse = error => ({ svg: '', removed: {}, warnings: [], error: error });
  if (typeof input !== 'string') return refuse('not an SVG');
  if (input.length > MAX_SVG) return refuse('too large');            // not kept: the cache would hold the whole text
  const hit = cache.get(input), fail = error => remember(input, refuse(error));
  if (hit) return remember(input, hit);
  let doc;
  try { doc = new DOMParser().parseFromString(input, 'image/svg+xml'); } catch (e) { return fail('not an SVG'); }
  const src = doc.documentElement;
  if (!src || src.localName !== 'svg' || doc.getElementsByTagName('parsererror').length) return fail('not an SVG');
  const removed = {}, st = { warn: {}, count: label => { removed[label] = (removed[label] || 0) + 1; } };
  const out = doc.createElementNS(SVG_NS, 'svg');
  copyAttrs(src, out, st);
  rebuild(src, out, doc, st);
  ensureViewBox(out);
  const svg = new XMLSerializer().serializeToString(out);
  const r = { svg: svg, removed: {}, warnings: ['text', 'image', 'filter'].filter(k => st.warn[k]).map(k => WARN[k]), error: '' };
  LABELS.forEach(k => { if (removed[k]) r.removed[k] = removed[k]; });
  if (svg.length > MAX_SVG) return fail('too large');
  remember(svg, { svg: svg, removed: {}, warnings: r.warnings, error: '' });   // a cleaned logo is already clean
  return remember(input, r);
}
const cleanSvg = svg => cleanReport(svg).svg;
// 'Removed: 1 script, 3 animations.', or '' when nothing was removed.
function summary(removed) {
  const parts = LABELS.filter(k => removed && removed[k] > 0).map(k => removed[k] + ' ' + k + (removed[k] === 1 || UNCOUNTABLE[k] ? '' : 's'));
  return parts.length ? 'Removed: ' + parts.join(', ') + '.' : '';
}

/* ------------------------------------------------------------------ *
 * Fonts (spec 9.5): system stacks, and Fontsource files from jsDelivr
 * at pinned versions, latin subset, loaded only when in use.
 * ------------------------------------------------------------------ */
const STACKS = {
  sans: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
  serif: 'ui-serif, Georgia, "Times New Roman", serif',
  mono: 'ui-monospace, "SF Mono", Menlo, Consolas, monospace'
};
// [id, name, kind, version, lightest, heaviest, has italic]. Ordered as the core's FONT_IDS.
const FONTS = Object.freeze([
  ['system-sans', 'System Sans', 'sans'], ['system-serif', 'System Serif', 'serif'], ['system-mono', 'System Mono', 'mono'],
  ['inter', 'Inter', 'sans', '5.3.1', 100, 900, true], ['dm-sans', 'DM Sans', 'sans', '5.3.1', 100, 900, true],
  ['manrope', 'Manrope', 'sans', '5.3.2', 200, 800, false], ['space-grotesk', 'Space Grotesk', 'sans', '5.3.1', 300, 700, false],
  ['sora', 'Sora', 'sans', '5.3.1', 100, 800, false], ['archivo', 'Archivo', 'sans', '5.3.1', 100, 900, true],
  ['bebas-neue', 'Bebas Neue', 'sans', '5.3.1', 400, 400, false], ['playfair-display', 'Playfair Display', 'serif', '5.3.1', 400, 900, true],
  ['fraunces', 'Fraunces', 'serif', '5.3.1', 100, 900, true], ['jetbrains-mono', 'JetBrains Mono', 'mono', '5.3.1', 100, 800, true]
].map(f => {
  const weights = [];
  for (let w = f[4] || 100; w <= (f[5] || 900); w += 100) weights.push(w);
  return Object.freeze({ id: f[0], name: f[1], kind: f[2], pkg: f[3] ? f[0] : null, version: f[3] || null, weights: Object.freeze(weights), italic: f[3] ? f[6] : true });
}));
const fontById = id => FONTS.find(f => f.id === id) || FONTS[3];
// The font's weight nearest to w; a tie goes to the lighter one.
function pickWeight(font, w) {
  let best = font.weights[0];
  for (const x of font.weights) if (Math.abs(x - w) < Math.abs(best - w)) best = x;
  return best;
}
// { family (CSS font-family), key (file name without .woff2, '' for a system font), url, style, weight }.
// A font without an italic loads its upright file, and the browser slants it.
function fontFace(id, weight, italic, options) {
  const f = fontById(id), o = options || {}, w = pickWeight(f, weight);
  const face = { family: STACKS[f.kind], key: '', url: '', style: italic ? 'italic' : 'normal', weight: w };
  if (!f.pkg) return face;
  face.family = '"AG ' + f.name + '", ' + face.family;
  face.key = f.pkg + '-latin-' + w + '-' + (italic && f.italic ? 'italic' : 'normal');
  face.url = (o.fontData && o.fontData[face.key]) || (typeof o.fontUrls === 'string' && o.fontUrls ? o.fontUrls + face.key + '.woff2'
    : 'https://cdn.jsdelivr.net/npm/@fontsource/' + f.pkg + '@' + f.version + '/files/' + face.key + '.woff2');
  return face;
}
// The web font files a config's text overlays need, each once: [{ key, url }].
function fontsInUse(config, options) {
  const seen = {}, out = [];
  for (const o of config.overlays) {
    if (o.type !== 'text') continue;
    const f = fontFace(o.font, o.weight, o.italic, options);
    if (f.key && !seen[f.key]) { seen[f.key] = true; out.push({ key: f.key, url: f.url }); }
  }
  return out;
}
// Loads a face once per page and adds it to document.fonts. Resolves true when it loaded, false when not; never rejects.
const fontLoads = {}, fontStates = {};
function loadFont(face) {
  if (!face || !face.key) return Promise.resolve(true);
  const key = face.key;
  if (fontLoads[key]) return fontLoads[key];
  const done = v => { fontStates[key] = v ? 'ok' : 'failed'; return v; };
  try {
    const ff = new FontFace(face.family.slice(1, face.family.indexOf('"', 1)), 'url("' + face.url.replace(/"/g, '%22') + '")',
      { weight: String(face.weight), style: /italic$/.test(key) ? 'italic' : 'normal', display: 'swap' });
    fontLoads[key] = ff.load().then(() => { document.fonts.add(ff); return done(true); }, () => done(false));
  } catch (e) { fontLoads[key] = Promise.resolve(done(false)); }
  return fontLoads[key];
}
const fontState = key => fontStates[key] || (key ? 'loading' : 'ok');

/* ------------------------------------------------------------------ *
 * Placement and text helpers
 * ------------------------------------------------------------------ */
const DEG = Math.PI / 180;
const DIST = { screen: [0, 3], ring: [0.8, 3], surface: [0, 0.5] };   // distance means a different thing in each mode
function distanceFor(ov) { const r = DIST[ov.attach] || DIST.screen; return Math.min(r[1], Math.max(r[0], ov.distance)); }
// A Screen overlay's point in CSS px inside the canvas box, and the globe radius in CSS px. s: from ctx.state().
function screenPos(ov, s) {
  const d = distanceFor(ov), a = ov.angle * DEG;
  return { x: (s.cx + d * s.R * Math.cos(a)) / s.dpr, y: (s.H - s.cy - d * s.R * Math.sin(a)) / s.dpr, r: s.R / s.dpr };
}
// Title case capitalises each word's first letter and leaves the rest as typed.
function caseText(text, mode) {
  return mode === 'upper' ? text.toUpperCase() : mode === 'lower' ? text.toLowerCase()
    : mode === 'title' ? text.replace(/(^|\s)(\S)/g, (m, a, b) => a + b.toUpperCase()) : text;
}
// How text is laid out, for the SVG layer and the Surface raster alike, so a text overlay looks the same in every mode.
const CAP = 0.7;                                                     // cap height over font size
const linesOf = ov => caseText(ov.text, ov.case).split('\n');
const oneLine = ov => caseText(ov.text.replace(/\s*\n\s*/g, ' '), ov.case);   // on a ring
const baseline = (ov, k, n) => (k - (n - 1) / 2) * ov.lineHeight + 0.35;      // of line k of n, in ems from the block's centre
const cssFont = (f, px) => f.style + ' ' + f.weight + ' ' + px + 'px ' + f.family;
// The canvas label with the visible text overlays read after it: "Interactive globe. Connected worldwide".
function labelText(base, overlays) {
  const texts = overlays.filter(o => o.type === 'text' && o.visible).map(o => o.text.replace(/\s+/g, ' ').trim().replace(/\.+$/, '')).filter(Boolean);
  if (!texts.length) return base;
  const b = base.replace(/[.\s]+$/, '');
  return (b ? b + '. ' : '') + texts.join('. ');
}

// Degrees a custom-spun ring turns in dt seconds (spinSpeed is turns per minute); none while the globe holds still.
const spinStep = (ov, dt, still) => (ov.follow === 'custom' && !still ? ov.spinSpeed * 6 * dt : 0);
// A ring's turn: with the globe (its longitude, opposite way), its own accumulated spin, or none.
const ringSpin = (ov, lon, acc) => (ov.follow === 'globe' ? -lon : ov.follow === 'custom' ? acc : 0);
// A ring in CSS px: an ellipse (cos(tilt) flattens it) around the globe's center, as two half arcs from the point
// opposite `angle`, so text centred on the path sits at `angle` and reads upright there.
function ringGeom(ov, s, spin) {
  const cx = s.cx / s.dpr, cy = (s.H - s.cy) / s.dpr, rx = distanceFor(ov) * s.R / s.dpr, ry = rx * Math.cos(ov.tilt * DEG);
  const upper = ov.angle > 0 && ov.angle < 180, sweep = upper ? 1 : 0, t0 = ov.angle + spin + 180;
  const n = v => +v.toFixed(2), pt = t => n(cx + rx * Math.cos(t * DEG)) + ' ' + n(cy - ry * Math.sin(t * DEG));
  const arc = 'A' + n(rx) + ' ' + n(ry) + ' 0 1 ' + sweep + ' ';
  return { cx: cx, cy: cy, rx: rx, ry: ry, sweep: sweep, d: 'M' + pt(t0) + arc + pt(t0 + 180) + arc + pt(t0 + 360) };
}
const repeatText = (text, unitPx, circPx) => (text + ' · ').repeat(Math.max(1, Math.floor(circPx / unitPx)));

// Effect presets (spec 9.4) in px, for the SVG layer and the Surface raster alike. em: the font size, or for a logo a
// quarter of its shorter side. Strokes are listed outermost first; a cut stroke is the gap in Double.
const STROKES = { thin: [[0.08]], bold: [[0.18]], double: [[0.24], [0.16, 1], [0.08]] };
const GLOWS = { soft: [[0.25, 0, 0.5]], neon: [[0.05, 0, 1], [0.25, 0, 1]], under: [[0.18, 0.15, 0.8]] };   // [blur, dy, alpha]
const r6 = v => Math.round(v * 1e6) / 1e6;
function effects(ov, colors, em) {
  const logo = ov.type === 'logo', f = ov.fill, line = logo && ov.outline.preset === 'double' ? 'thin' : ov.outline.preset;
  return {
    fill: logo && ov.color === 'original' ? null : logo && ov.color === 'mono' ? { color: f.color }
      : f.kind === 'theme' ? { color: colors.dots } : f.kind === 'gradient' ? { stops: G.util.gradientStops(f.gradient, colors, 'light') } : { color: f.color },
    strokes: (STROKES[line] || []).map(x => ({ width: r6(x[0] * em), color: ov.outline.color, cut: !!x[1] })),
    glows: (GLOWS[ov.glow.preset] || []).map(x => ({ blur: r6(x[0] * em), dy: r6(x[1] * em), alpha: x[2], color: ov.glow.color }))
  };
}

/* ------------------------------------------------------------------ *
 * Surface overlays: a raster of the overlay, drawn in GL as a patch
 * curved over the globe at lat/lon and lifted by distance.
 * ------------------------------------------------------------------ */
// Globe space (+y north, longitude 0 faces +z): the outward normal, east and up at a point, turned by rotation degrees
// counterclockwise as seen from outside.
function surfaceBasis(lat, lon, rotation) {
  const p = lat * DEG, l = lon * DEG, c = Math.cos(p);
  const n = [c * Math.sin(l), Math.sin(p), c * Math.cos(l)], e = [Math.cos(l), 0, 0 - Math.sin(l)];
  const u = [n[1] * e[2] - n[2] * e[1], n[2] * e[0] - n[0] * e[2], n[0] * e[1] - n[1] * e[0]];
  const a = rotation * DEG, ca = Math.cos(a), sa = Math.sin(a);
  return { n: n, e: e.map((v, i) => v * ca + u[i] * sa), u: u.map((v, i) => v * ca - e[i] * sa) };
}
// A raster aims at twice its on-screen size, at most 2048 px; it is redone once that target is 1.5x off either way.
const rasterTarget = screenPx => Math.min(2048, Math.max(16, 2 * screenPx));
function rasterNeeded(screenPx, rasterPx) {
  if (!rasterPx) return true;
  const k = Math.min(2048, 2 * screenPx) / rasterPx;
  return k > 1.5 || k < 1 / 1.5;
}
const counts = { rasters: 0, textures: 0 };

const rgba = (hex, a) => 'rgba(' + [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)).join() + ',' + a + ')';
const newCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
function gradientFill(g, stops, x0, x1) {
  const lg = g.createLinearGradient(x0, 0, x1, 0);
  stops.forEach((c, i) => lg.addColorStop(stops.length > 1 ? i / (stops.length - 1) : 0, c));
  return lg;
}
// The finished raster: glows from the body's own alpha (shadow passes, drawn from far off so only the shadow lands), then the body.
function withGlows(body, glows) {
  if (!glows.length) return body;
  const out = newCanvas(body.width, body.height), g = out.getContext('2d'), far = body.width + 100;
  for (const gl of glows) {
    g.shadowColor = rgba(gl.color, gl.alpha); g.shadowBlur = 2 * gl.blur; g.shadowOffsetX = -far; g.shadowOffsetY = gl.dy;
    g.drawImage(body, far, 0);
  }
  g.shadowColor = 'transparent';
  g.drawImage(body, 0, 0);
  return out;
}
const pad = fx => Math.ceil(Math.max(0, ...fx.strokes.map(s => s.width / 2)) + Math.max(0, ...fx.glows.map(g => g.blur * 3 + Math.abs(g.dy))) + 2);
// Text at capPx cap height. Resolves { canvas, px: the raster px the overlay's size spans }, so a new size scales the
// texture it has until a sharper one is drawn.
function rasterText(ov, colors, f, capPx) {
  const fontPx = capPx / CAP, fx = effects(ov, colors, fontPx), lines = linesOf(ov), n = lines.length;
  const m = newCanvas(1, 1).getContext('2d'), font = cssFont(f, fontPx);
  m.font = font;
  if ('letterSpacing' in m) m.letterSpacing = ov.letterSpacing * fontPx + 'px';
  const widths = lines.map(l => m.measureText(l).width), bw = Math.max(1, ...widths);
  const base = k => baseline(ov, k, n) * fontPx;
  const half = Math.max(Math.abs(base(0) - 0.95 * fontPx), Math.abs(base(n - 1) + 0.3 * fontPx)), p = pad(fx);
  const big = Math.max(bw + 2 * p, 2 * (half + p));
  if (big > 2048) return rasterText(ov, colors, f, capPx * 2000 / big);   // long text: smaller, so the raster stays within 2048 px
  const body = newCanvas(bw + 2 * p, 2 * (half + p)), g = body.getContext('2d'), cx = body.width / 2, cy = body.height / 2;
  g.font = font; g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
  if ('letterSpacing' in g) g.letterSpacing = ov.letterSpacing * fontPx + 'px';
  g.textAlign = ov.align;
  const x = ov.align === 'left' ? cx - bw / 2 : ov.align === 'right' ? cx + bw / 2 : cx;
  const each = fn => lines.forEach((l, k) => fn(l, x, cy + base(k)));
  for (const s of fx.strokes) {                                    // outermost first; a cut erases the gap of Double
    g.globalCompositeOperation = s.cut ? 'destination-out' : 'source-over';
    g.strokeStyle = g.fillStyle = s.color; g.lineWidth = s.width;
    each((l, lx, ly) => { g.strokeText(l, lx, ly); g.fillText(l, lx, ly); });
  }
  g.globalCompositeOperation = 'source-over';
  g.fillStyle = fx.fill.stops ? gradientFill(g, fx.fill.stops, cx - bw / 2, cx + bw / 2) : fx.fill.color;
  each((l, lx, ly) => g.fillText(l, lx, ly));
  return { canvas: withGlows(body, fx.glows), px: capPx };
}
// A logo widthPx wide. Resolves { canvas, px }, or rejects when the image can't be decoded.
function rasterLogo(ov, colors, widthPx) {
  const b = logoBox(ov.svg);
  widthPx = Math.min(widthPx, 1800, 1800 * b[0] / b[1]);           // within 2048 px with room for effects
  const w = Math.max(1, Math.round(widthPx)), h = Math.max(1, Math.round(widthPx * b[1] / b[0]));
  const fx = effects(ov, colors, 0.25 * Math.min(w, h)), p = pad(fx);
  const svg = ov.svg.replace(/^<svg\b[^>]*>/, tag => tag.replace(/\s(width|height|preserveAspectRatio)="[^"]*"/g, '')
    .replace(/^<svg/, '<svg width="' + w + '" height="' + h + '" preserveAspectRatio="xMidYMid meet"'));
  const img = new Image();
  img.src = 'data:image/svg+xml,' + encodeURIComponent(svg);
  return img.decode().then(() => {
    const shape = newCanvas(w + 2 * p, h + 2 * p), g = shape.getContext('2d');
    g.drawImage(img, p, p, w, h);
    if (fx.fill) {                                                  // mono or fill: the logo's shape, repainted
      g.globalCompositeOperation = 'source-in';
      g.fillStyle = fx.fill.stops ? gradientFill(g, fx.fill.stops, p, p + w) : fx.fill.color;
      g.fillRect(0, 0, shape.width, shape.height);
    }
    let body = shape;
    if (fx.strokes.length) {                                        // silhouette outline: the shape stamped all round, under it
      const s = fx.strokes[0], r = s.width / 2, sil = newCanvas(shape.width, shape.height), sg = sil.getContext('2d');
      sg.drawImage(shape, 0, 0); sg.globalCompositeOperation = 'source-in'; sg.fillStyle = s.color; sg.fillRect(0, 0, sil.width, sil.height);
      body = newCanvas(shape.width, shape.height);
      const bg = body.getContext('2d');
      for (let i = 0; i < 16; i++) bg.drawImage(sil, r * Math.cos(i * Math.PI / 8), r * Math.sin(i * Math.PI / 8));
      bg.drawImage(shape, 0, 0);
    }
    return { canvas: withGlows(body, fx.glows), px: w };
  });
}

const VS_SURF = `#version 300 es
layout(location = 0) in vec2 aUV;
uniform mat3 uRot;
uniform vec2 uCenter, uViewport, uHalf;
uniform vec3 uN, uE, uU;
uniform float uRadius, uLift;
out vec2 vUV;
out vec3 vView;
void main() {
  vec3 p = normalize(uN + (2.0 * aUV.x - 1.0) * uHalf.x * uE + (1.0 - 2.0 * aUV.y) * uHalf.y * uU) * (1.0 + uLift);
  vView = uRot * p; vUV = aUV;
  gl_Position = vec4((uCenter + vView.xy * uRadius) / uViewport * 2.0 - 1.0, 0.0, 1.0);
}`;
const FS_SURF = `#version 300 es
precision highp float;
in vec2 vUV;
in vec3 vView;
uniform sampler2D uTex;
uniform vec3 uSun;
uniform float uOpacity, uBack, uLight, uAmbient, uIntensity, uSoft;
out vec4 outColor;
void main() {
  vec4 c = texture(uTex, vUV) * uOpacity * mix(uBack, 1.0, smoothstep(-0.08, 0.08, vView.z));
  if (uLight > 0.5) c.rgb *= mix(uAmbient, 1.0, smoothstep(-uSoft, uSoft, dot(normalize(vView), uSun))) * uIntensity;
  outColor = c;
}`;

/* ------------------------------------------------------------------ *
 * The module: one instance per globe. Screen and Ring overlays live in
 * an SVG layer right after the canvas; Surface overlays are drawn in GL.
 * ------------------------------------------------------------------ */
const EM = 100;   // text is laid out at font-size 100 and scaled into place, so a move or resize never rebuilds it
const ANCHOR = { left: 'start', center: 'middle', right: 'end' };
let instances = 0;
function svgEl(name, attrs, parent) {
  const e = document.createElementNS(SVG_NS, name);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}
// Sets an attribute only when its value changes, so an edit or a frame that moves nothing leaves the layer untouched.
function put(el, name, v) { v = String(v); if (el.getAttribute(name) !== v) el.setAttribute(name, v); }
// [width, height] of a cleaned logo's viewBox.
function logoBox(svg) {
  const m = /viewBox="([^"]*)"/.exec(svg), p = m ? m[1].trim().split(/[\s,]+/).map(Number) : [];
  return p[2] > 0 && p[3] > 0 ? [p[2], p[3]] : [1, 1];
}

function init(ctx) {
  const pre = 'ag' + (++instances) + '-', canvas = ctx.canvas, label0 = canvas.getAttribute('aria-label');
  const items = new Map();   // overlay id -> { key, ov, g, and for a ring its path, body, copies, clip and mask parts }
  const spins = {};          // overlay id -> degrees a custom-spun ring has turned
  const surf = new Map();    // overlay id -> a Surface overlay's raster: { key, ov, seq, busy, target, want, timer, canvas, px, tex }
  const gl = ctx.gl;
  let layer = null, placed = '', laid = '', measurer = null, surfOrder = [], prog = null, glFailed = false;
  const setLabel = v => { if (v === null) canvas.removeAttribute('aria-label'); else put(canvas, 'aria-label', v); };
  // What another module (the timeline) says about an overlay just now, { alpha, paused }, and so how opaque it is drawn.
  const said = ov => ctx.value('overlay:' + ov.id);
  const alphaOf = ov => { const o = said(ov); return ov.opacity * (o ? o.alpha : 1); };
  let fade = '';

  function ensureLayer() {
    if (layer || !canvas.parentElement) return;
    layer = svgEl('svg', { 'data-globe-overlays': '', 'aria-hidden': 'true', focusable: 'false' });
    layer.style.cssText = 'position:absolute;pointer-events:none;overflow:visible;margin:0;padding:0;border:0';
    canvas.parentElement.insertBefore(layer, canvas.nextSibling);
  }
  const face = ov => fontFace(ov.font, ov.weight, ov.italic, ctx.options);
  // Text set through textContent only. On a ring it runs along the ring's path as one line.
  function textEl(ov, f, ring) {
    const t = svgEl('text', { 'font-family': f.family, 'font-size': EM, 'font-weight': f.weight, 'font-style': f.style,
      'letter-spacing': ov.letterSpacing * EM, 'text-anchor': ring ? 'middle' : ANCHOR[ov.align] });
    t.style.whiteSpace = 'pre';
    if (ring) {
      svgEl('textPath', { href: '#' + pre + ov.id + '-p', startOffset: '50%' }, t).textContent = oneLine(ov);
      return t;
    }
    const lines = linesOf(ov), n = lines.length;
    lines.forEach((line, k) => { svgEl('tspan', { x: 0, y: baseline(ov, k, n) * EM }, t).textContent = line; });
    return t;
  }
  // One filter: glows (blurred, offset, flooded copies of the shape) and a logo's silhouette outline go under the
  // shape, which a tint can repaint in one color.
  function filterFx(defs, fid, glows, outline, tint) {
    const f = svgEl('filter', { id: fid, x: '-50%', y: '-50%', width: '200%', height: '200%', 'color-interpolation-filters': 'sRGB' }, defs), under = [];
    let src = 'SourceGraphic';
    if (tint) {
      svgEl('feFlood', { 'flood-color': tint, result: 't' }, f);
      svgEl('feComposite', { in: 't', in2: 'SourceAlpha', operator: 'in', result: 'tint' }, f);
      src = 'tint';
    }
    glows.forEach((g, i) => {
      svgEl('feGaussianBlur', { in: 'SourceAlpha', stdDeviation: g.blur, result: 'b' + i }, f);
      svgEl('feOffset', { in: 'b' + i, dx: 0, dy: g.dy, result: 'o' + i }, f);
      svgEl('feFlood', { 'flood-color': g.color, 'flood-opacity': g.alpha, result: 'c' + i }, f);
      svgEl('feComposite', { in: 'c' + i, in2: 'o' + i, operator: 'in', result: 'g' + i }, f);
      under.push('g' + i);
    });
    if (outline) {
      svgEl('feMorphology', { in: 'SourceAlpha', operator: 'dilate', radius: outline.width / 2, result: 'd' }, f);
      svgEl('feFlood', { 'flood-color': outline.color, result: 'dc' }, f);
      svgEl('feComposite', { in: 'dc', in2: 'd', operator: 'in', result: 'line' }, f);
      under.push('line');
    }
    const m = svgEl('feMerge', {}, f);
    under.concat(src).forEach(r => svgEl('feMergeNode', { in: r }, m));
    return 'url(#' + fid + ')';
  }
  function gradientDef(defs, gid, stops) {
    const lg = svgEl('linearGradient', { id: gid, x1: 0, y1: 0, x2: 1, y2: 0 }, defs);
    stops.forEach((c, i) => svgEl('stop', { offset: stops.length > 1 ? i / (stops.length - 1) : 0, 'stop-color': c }, lg));
    return 'url(#' + gid + ')';
  }
  // The overlay's look in units where the font size, or a logo's width, is EM, effects included. Returns its group.
  function content(ov, cfg, parent) {
    const id = pre + ov.id, g = svgEl('g', {}, parent), defs = svgEl('defs', {}, g);   // sanitize keeps ids to letters, digits, _ and -
    if (ov.type === 'logo') {
      const b = logoBox(ov.svg), h = EM * b[1] / b[0], fx = effects(ov, cfg.colors, 0.25 * Math.min(EM, h));
      const box = { x: -EM / 2, y: -h / 2, width: EM, height: h }, inner = svgEl('g', {}, g);
      const image = to => svgEl('image', Object.assign({ preserveAspectRatio: 'xMidYMid meet', href: 'data:image/svg+xml,' + encodeURIComponent(ov.svg) }, box), to);
      if (fx.fill && fx.fill.stops) {                                // a gradient across the logo, shaped by the logo's own alpha
        const m = svgEl('mask', Object.assign({ id: id + '-lm', maskUnits: 'userSpaceOnUse' }, box), defs);
        m.style.maskType = 'alpha';
        image(m);
        svgEl('rect', Object.assign({ fill: gradientDef(defs, id + '-grad', fx.fill.stops), mask: 'url(#' + id + '-lm)' }, box), inner);
      } else image(inner);
      const tint = fx.fill && fx.fill.color;
      if (tint || fx.strokes.length || fx.glows.length) g.setAttribute('filter', filterFx(defs, id + '-fx', fx.glows, fx.strokes[0], tint));
      return g;
    }
    const f = face(ov), fx = effects(ov, cfg.colors, EM), ring = ov.attach === 'ring';
    if (fontState(f.key) !== 'ok') loadFont(f).then(() => { placed = ''; ctx.wake(); });   // a ring re-measures with the real font
    if (fx.glows.length) g.setAttribute('filter', filterFx(defs, id + '-glow', fx.glows));
    const copy = (fill, width, to) => {                               // with a width, stroked in the same colour
      const t = textEl(ov, f, ring);
      t.setAttribute('fill', fill);
      if (width) { t.setAttribute('stroke', fill); t.setAttribute('stroke-width', width); t.setAttribute('stroke-linejoin', 'round'); }
      return (to || g).appendChild(t);
    };
    if (fx.strokes.some(x => x.cut)) {                               // Double: a wide stroke with a band cut out of it by a mask
      const m = svgEl('mask', { id: id + '-dbl', maskUnits: 'userSpaceOnUse', x: -1e5, y: -1e5, width: 2e5, height: 2e5 }, defs);
      fx.strokes.forEach(x => copy(x.cut ? '#000' : '#fff', x.width, m));
      copy(fx.strokes[0].color, fx.strokes[0].width).setAttribute('mask', 'url(#' + id + '-dbl)');
    } else fx.strokes.forEach(x => copy(x.color, x.width));
    copy(fx.fill.stops ? gradientDef(defs, id + '-grad', fx.fill.stops) : fx.fill.color);
    return g;
  }
  function build(ov, cfg) {
    const id = pre + ov.id, g = svgEl('g', { id: id, opacity: alphaOf(ov) }), it = { ov: ov, g: g };
    if (ov.attach !== 'ring') { content(ov, cfg, g); return it; }
    // A ring: its content is drawn once in defs and shown through <use>. Tilted, the half behind the globe is a second
    // copy under a mask that lets globe.backside show through the disc.
    const defs = svgEl('defs', {}, g), big = { x: -1e5, y: -1e5, width: 2e5, height: 2e5 };
    it.path = svgEl('path', { id: id + '-p', fill: 'none' }, defs);
    it.body = content(ov, cfg, svgEl('g', { id: id + '-c' }, defs));
    const copy = (clip, mask) => {
      const w = svgEl('g', {}, g);
      if (clip) w.setAttribute('clip-path', 'url(#' + clip + ')');
      if (mask) w.setAttribute('mask', 'url(#' + mask + ')');
      return svgEl('use', { href: '#' + id + '-c' }, w);
    };
    if (ov.tilt > 0) {
      const clip = n => svgEl('rect', { x: -1e5, width: 2e5, height: 1e5 }, svgEl('clipPath', { id: id + n, clipPathUnits: 'userSpaceOnUse' }, defs));
      it.front = clip('-f'); it.back = clip('-b');
      const m = svgEl('mask', Object.assign({ id: id + '-m', maskUnits: 'userSpaceOnUse' }, big), defs);
      svgEl('rect', Object.assign({ fill: '#fff' }, big), m);
      it.disc = svgEl('circle', {}, m);                              // placed, and shaded for globe.backside, in placeRing
      it.uses = [copy(id + '-f'), copy(id + '-b', id + '-m')];
    } else it.uses = [copy()];
    return it;
  }
  // What an overlay's drawing is made from: its settings without where it is, and the fill its theme gives it. Placement
  // and opacity are applied in place, so dragging those never rebuilds an overlay or draws its raster again, and a theme
  // colour an overlay doesn't use leaves it alone. A ring is rebuilt only when it starts or stops tilting. A logo's SVG
  // is compared as it is, never written into the key.
  const PLACE = { name: 0, lat: 0, lon: 0, rotation: 0, distance: 0, opacity: 0, angle: 0, size: 0, follow: 0, spinSpeed: 0 };
  const lookKey = (ov, colors) => JSON.stringify([Object.assign({}, ov, PLACE, { svg: 0, tilt: ov.attach === 'ring' && ov.tilt > 0 }), effects(ov, colors, 1).fill]);
  const stale = (it, ov, key) => it.key !== key || it.ov.svg !== ov.svg;
  // Rebuilds only the overlays whose drawing changed, then puts the groups in list order.
  function sync(cfg) {
    const shown = cfg.overlays.filter(o => o.visible && !(o.type === 'logo' && !o.svg)), list = shown.filter(o => o.attach !== 'surface');
    if (list.length) ensureLayer();
    if (!layer) list.length = 0;                                     // a canvas with no parent has nowhere to put the layer
    for (const ov of list) {
      const key = lookKey(ov, cfg.colors), it = items.get(ov.id);
      if (!it || stale(it, ov, key)) {
        const fresh = Object.assign(build(ov, cfg), { key: key });
        if (it) it.g.replaceWith(fresh.g);
        items.set(ov.id, fresh);
      } else it.ov = ov;                                             // its opacity is set as it is placed
    }
    for (const [id, it] of items) if (list.indexOf(it.ov) < 0) { it.g.remove(); items.delete(id); delete spins[id]; }
    // Surface overlays: a changed one is rasterised again on the next frame, and keeps its old texture until then
    surfOrder = shown.filter(o => o.attach === 'surface').map(ov => {
      const key = lookKey(ov, cfg.colors);
      let it = surf.get(ov.id);
      if (!it) surf.set(ov.id, it = { key: '', ov: ov, seq: 0, busy: false, target: 0, want: 0, timer: 0, canvas: null, px: 0, tex: null });
      if (stale(it, ov, key)) { it.key = key; it.seq++; it.busy = false; it.target = 0; it.want = 0; clearTimeout(it.timer); }
      it.ov = ov;                                                    // a new size goes through checkRaster's wait
      return it;
    });
    for (const [id, it] of surf) if (surfOrder.indexOf(it) < 0) { dropSurf(it); surf.delete(id); }
    list.forEach((ov, i) => { const g = items.get(ov.id).g; if (layer.childNodes[i] !== g) layer.insertBefore(g, layer.childNodes[i] || null); });
    setLabel(labelText(label0 || '', cfg.overlays) || label0);
    placed = '';
    position();
  }
  // Ring text repeated around the whole ring: whole copies of "text · ", stretched to the ring's length.
  function fillRing(it, f) {
    const ov = it.ov, len = it.path.getTotalLength();
    if (!measurer) measurer = document.createElement('canvas').getContext('2d');
    measurer.font = cssFont(f, EM);
    const unit = oneLine(ov), one = unit + ' · ';
    const w = measurer.measureText(one).width + ov.letterSpacing * EM * one.length;
    const text = repeatText(unit, w, len);
    for (const tp of it.body.querySelectorAll('textPath')) { tp.textContent = text; tp.setAttribute('textLength', len); tp.setAttribute('lengthAdjust', 'spacing'); }
  }
  function placeRing(it, s, k) {
    const ov = it.ov, spin = it.turn;
    const u = ringGeom(ov, { cx: s.cx / k, cy: s.cy / k, R: s.R / k, dpr: s.dpr, H: s.H / k }, spin);   // in the content's units
    put(it.path, 'd', u.d);
    if (ov.type === 'logo') {
      const a = (ov.angle + spin) * DEG;
      put(it.body, 'transform', 'translate(' + (u.cx + u.rx * Math.cos(a)) + ' ' + (u.cy - u.ry * Math.sin(a)) + ')');
    } else if (ov.repeat) {
      // the ring's length in the content's units follows these and not the globe's radius, so a resize doesn't fill it again
      const f = face(ov), fk = [distanceFor(ov), ov.size, ov.tilt, fontState(f.key)].join();
      if (it.filled !== fk) { it.filled = fk; fillRing(it, f); }
    }
    for (const use of it.uses) put(use, 'transform', 'scale(' + k + ')');
    if (it.disc) {
      const cx = s.cx / s.dpr, cy = (s.H - s.cy) / s.dpr, lv = Math.round(255 * ctx.config().globe.backside);
      put(it.front, 'y', cy); put(it.back, 'y', cy - 1e5);
      put(it.disc, 'cx', cx); put(it.disc, 'cy', cy); put(it.disc, 'r', s.R / s.dpr); put(it.disc, 'fill', 'rgb(' + lv + ',' + lv + ',' + lv + ')');
    }
  }
  // Moves the layer onto the canvas and each overlay to its place; nothing is rebuilt.
  function position() {
    if (!layer) return;
    const s = ctx.state(), box = [canvas.offsetLeft, canvas.offsetTop, canvas.offsetWidth, canvas.offsetHeight];
    const key = [s.cx, s.cy, s.R, s.dpr, s.W, s.H].concat(box).join(), moved = key !== placed, at = box.join();
    placed = key;
    if (at !== laid) { laid = at; layer.style.left = box[0] + 'px'; layer.style.top = box[1] + 'px'; layer.style.width = box[2] + 'px'; layer.style.height = box[3] + 'px'; }
    const all = ctx.value('opacity'), f = all === undefined ? '' : String(all);   // the whole component fading
    if (f !== fade) layer.style.opacity = fade = f;
    for (const it of items.values()) {
      const ov = it.ov, r = s.R / s.dpr, k = ov.size * r / (ov.type === 'logo' ? EM : CAP * EM);
      put(it.g, 'opacity', alphaOf(ov));
      if (ov.attach === 'ring') {
        const turn = ringSpin(ov, s.lon, spins[ov.id] || 0);
        if (moved || it.turn !== turn) { it.turn = turn; placeRing(it, s, k); }
      } else if (moved) {
        const p = screenPos(ov, s);
        put(it.g, 'transform', 'translate(' + p.x + ' ' + p.y + ') rotate(' + -ov.rotation + ') scale(' + k + ')');
      }
    }
  }

  /* ---- Surface: rasters and the GL pass ---- */
  function dropSurf(it) {
    clearTimeout(it.timer); it.seq++;
    if (it.tex) { if (!gl.isContextLost()) gl.deleteTexture(it.tex); it.tex = null; counts.textures--; }
  }
  function upload(it) {
    if (!it.canvas || gl.isContextLost()) return;
    if (!it.tex) { it.tex = gl.createTexture(); counts.textures++; }
    gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, it.tex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, it.canvas);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0);
  }
  // Text waits for its font (a font that fails falls back to its stack); a logo for its image.
  function start(it, want) {
    const seq = ++it.seq, ov = it.ov, colors = ctx.config().colors;
    it.busy = true;
    const job = ov.type === 'logo' ? rasterLogo(ov, colors, want) : loadFont(face(ov)).then(() => rasterText(ov, colors, face(ov), want));
    job.then(r => {
      if (seq !== it.seq) return;                                    // changed, removed or destroyed since
      it.canvas = r.canvas; it.px = r.px; it.target = want; it.busy = false;
      counts.rasters++;
      upload(it);
      ctx.wake();
    }, err => {
      if (seq !== it.seq) return;
      it.busy = false; it.target = want;
      console.warn('A surface overlay could not be drawn:', err && err.message ? err.message : err);
    });
  }
  // The first raster at once; a new size only once it has held for a moment, so a slider drag rasterises once.
  function checkRaster(it, s) {
    const screenPx = it.ov.size * s.R, want = rasterTarget(screenPx);
    if (!it.target) { if (!it.busy) start(it, want); return; }
    if (rasterNeeded(screenPx, it.target) && it.want !== want) {
      it.want = want; clearTimeout(it.timer);
      it.timer = setTimeout(() => start(it, want), 150);
    }
  }
  function glInit() {
    const sh = (type, src) => {
      const x = gl.createShader(type);
      gl.shaderSource(x, src); gl.compileShader(x);
      if (!gl.getShaderParameter(x, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(x));
      return x;
    };
    const p = gl.createProgram(), vs = sh(gl.VERTEX_SHADER, VS_SURF), fs = sh(gl.FRAGMENT_SHADER, FS_SURF);
    gl.attachShader(p, vs); gl.attachShader(p, fs); gl.linkProgram(p);
    gl.deleteShader(vs); gl.deleteShader(fs);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p));
    const loc = {};
    'uRot uCenter uViewport uHalf uN uE uU uRadius uLift uTex uSun uOpacity uBack uLight uAmbient uIntensity uSoft'.split(' ').forEach(n => { loc[n] = gl.getUniformLocation(p, n); });
    const N = 16, uv = [], idx = [];                                 // a 16 x 16 grid of vertices, curved over the globe in the shader
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) uv.push(i / (N - 1), j / (N - 1));
    for (let j = 0; j < N - 1; j++) for (let i = 0; i < N - 1; i++) { const a = j * N + i; idx.push(a, a + 1, a + N, a + 1, a + N + 1, a + N); }
    const vao = gl.createVertexArray(), vb = gl.createBuffer(), ib = gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(uv), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    prog = { p: p, loc: loc, vao: vao, vb: vb, ib: ib, n: idx.length };
  }
  // Called by the core after its arcs, into the frame. Leaves blending (ONE, ONE_MINUS_SRC_ALPHA) on, unit 0 active, no VAO.
  function drawSurface() {
    if (!surfOrder.length || glFailed) return;
    const s = ctx.state();
    for (const it of surfOrder) checkRaster(it, s);
    const ready = surfOrder.filter(it => it.tex);
    if (!ready.length) return;
    if (!prog) {
      try { glInit(); } catch (err) { glFailed = true; console.error('Surface overlays could not start their graphics:', err); return; }
    }
    const cfg = ctx.config(), L = prog.loc, l = cfg.light;
    gl.useProgram(prog.p); gl.bindVertexArray(prog.vao);
    gl.enable(gl.BLEND); gl.blendEquation(gl.FUNC_ADD); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.colorMask(true, true, true, true);
    gl.uniformMatrix3fv(L.uRot, false, s.rot); gl.uniform2f(L.uCenter, s.cx, s.cy); gl.uniform2f(L.uViewport, s.W, s.H); gl.uniform1f(L.uRadius, s.R);
    gl.uniform3fv(L.uSun, s.sunView); gl.uniform1f(L.uLight, l.enabled ? 1 : 0); gl.uniform1f(L.uAmbient, l.ambient);
    gl.uniform1f(L.uIntensity, l.intensity); gl.uniform1f(L.uSoft, l.softness); gl.uniform1f(L.uBack, cfg.globe.backside); gl.uniform1i(L.uTex, 7);
    gl.activeTexture(gl.TEXTURE7);
    for (const it of ready) {
      const ov = it.ov, b = surfaceBasis(ov.lat, ov.lon, ov.rotation);
      gl.uniform3fv(L.uN, b.n); gl.uniform3fv(L.uE, b.e); gl.uniform3fv(L.uU, b.u);
      const half = ov.size / it.px / 2;                              // radii per raster px, halved
      gl.uniform2f(L.uHalf, it.canvas.width * half, it.canvas.height * half);
      gl.uniform1f(L.uLift, distanceFor(ov)); gl.uniform1f(L.uOpacity, alphaOf(ov));
      gl.bindTexture(gl.TEXTURE_2D, it.tex);
      gl.drawElements(gl.TRIANGLES, prog.n, gl.UNSIGNED_SHORT, 0);
    }
    gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0); gl.bindVertexArray(null);
  }

  sync(ctx.config());
  return {
    // Custom-spun rings turn here, and keep the loop running while they do.
    frame(dt) {
      let still = null, moving = false;
      for (const it of items.values()) {
        const ov = it.ov;
        if (ov.attach !== 'ring' || ov.follow !== 'custom' || !ov.spinSpeed || (said(ov) || {}).paused) continue;
        if (still === null) still = ctx.state().still;
        const d = spinStep(ov, dt, still);
        if (d) { spins[ov.id] = ((spins[ov.id] || 0) + d) % 360; moving = true; }
      }
      return moving;
    },
    reconcile(prev, cfg) { sync(cfg); },
    draw() { position(); drawSurface(); },
    resize() { placed = ''; position(); },
    // A restored context starts empty: the program is made again and the kept rasters uploaded again.
    restore() {
      prog = null; glFailed = false;
      for (const it of surf.values()) {                              // a raster that finished while the context was lost has no texture yet
        if (it.tex) { it.tex = null; counts.textures--; }
        upload(it);
      }
    },
    destroy() {
      for (const it of surf.values()) dropSurf(it);                  // stops their timers and outdates rasters still being drawn
      surf.clear(); surfOrder = [];
      if (prog && !gl.isContextLost()) { gl.deleteProgram(prog.p); gl.deleteVertexArray(prog.vao); gl.deleteBuffer(prog.vb); gl.deleteBuffer(prog.ib); }
      prog = null;
      if (layer) layer.remove();
      layer = null; items.clear();
      setLabel(label0);
    }
  };
}

const util = { pickWeight: pickWeight, fontFace: fontFace, fontsInUse: fontsInUse, DIST: DIST, distanceFor: distanceFor, screenPos: screenPos, caseText: caseText, labelText: labelText,
  spinStep: spinStep, ringSpin: ringSpin, ringGeom: ringGeom, repeatText: repeatText, effects: effects,
  surfaceBasis: surfaceBasis, rasterNeeded: rasterNeeded };
G.overlays = { cleanSvg: cleanSvg, cleanReport: cleanReport, summary: summary, FONTS: FONTS, loadFont: loadFont, fontState: fontState,
  stats: () => ({ rasters: counts.rasters, textures: counts.textures }), util: util };
G.use({ name: 'overlays', init: init, cleanSvg: cleanSvg });
})(typeof window !== 'undefined' ? window : typeof globalThis !== 'undefined' ? globalThis : this);
