import test from 'node:test';
import assert from 'node:assert/strict';
import { loadBlock } from './load.mjs';

const G = loadBlock('globe-overlays', 'AnimatedGlobe', ['globe-engine']);
const O = G.overlays, U = O.util;

test('the overlays module loads without a DOM and registers itself', () => {
  assert.ok(G.modules().includes('overlays'));
  assert.equal(typeof O.cleanSvg, 'function');
});
test('summary lists removals in order, plural with s', () => {
  assert.equal(O.summary({ script: 1, animation: 3 }), 'Removed: 1 script, 3 animations.');
  assert.equal(O.summary({ animation: 1, script: 2 }), 'Removed: 2 scripts, 1 animation.');
  assert.equal(O.summary({ 'unsupported style': 2, 'external link': 1 }), 'Removed: 1 external link, 2 unsupported styles.');
  assert.equal(O.summary({}), '');
});

/* ---- fonts ---- */
test('FONTS follow FONT_IDS and pin exact versions', () => {
  assert.deepEqual([...O.FONTS].map(f => f.id), [...G.ENUMS['overlays.font']]);
  for (const f of O.FONTS) if (f.pkg) assert.match(f.version, /^\d+\.\d+\.\d+$/, f.id);
});
test('pickWeight snaps to the nearest weight, the lower on a tie', () => {
  const F = id => O.FONTS.find(f => f.id === id);
  assert.equal(U.pickWeight(F('bebas-neue'), 700), 400);
  assert.equal(U.pickWeight(F('inter'), 650), 600);
  assert.equal(U.pickWeight(F('manrope'), 100), 200);
});
test('fontFace builds the family, file key and url', () => {
  const v = O.FONTS.find(f => f.id === 'inter').version;
  const a = U.fontFace('inter', 600, false, {});
  assert.equal(a.key, 'inter-latin-600-normal');
  assert.equal(a.url, 'https://cdn.jsdelivr.net/npm/@fontsource/inter@' + v + '/files/inter-latin-600-normal.woff2');
  assert.match(a.family, /^"AG Inter", system-ui/);
  assert.equal(U.fontFace('inter', 600, false, { fontUrls: '/fonts/' }).url, '/fonts/inter-latin-600-normal.woff2');
  assert.equal(U.fontFace('inter', 600, false, { fontData: { 'inter-latin-600-normal': 'data:x' } }).url, 'data:x');
  const m = U.fontFace('manrope', 400, true, {});
  assert.equal(m.key, 'manrope-latin-400-normal'); assert.equal(m.style, 'italic');
  const s = U.fontFace('system-serif', 400, false, {});
  assert.equal(s.key, ''); assert.ok(s.family.startsWith('ui-serif'));
});
test('fontsInUse lists each web font file once, text overlays only', () => {
  const c = G.sanitize({ overlays: [{ text: 'a' }, { text: 'b' }, { type: 'logo' }, { font: 'system-sans' }] });
  const u = U.fontsInUse(c, {});
  assert.equal(u.length, 1); assert.equal(u[0].key, 'inter-latin-600-normal');
});

/* ---- screen placement and text ---- */
test('screenPos places by distance and angle in CSS px', () => {
  const s = { cx: 200, cy: 150, R: 100, dpr: 2, H: 300 };
  assert.deepEqual({ ...U.screenPos({ distance: 1.25, angle: 90, attach: 'screen' }, s) }, { x: 100, y: 12.5, r: 50 });
  assert.deepEqual({ ...U.screenPos({ distance: 1, angle: 0, attach: 'screen' }, s) }, { x: 150, y: 75, r: 50 });
});
test('distanceFor clamps to the attach mode', () => {
  assert.equal(U.distanceFor({ attach: 'surface', distance: 1.25 }), 0.5);
  assert.equal(U.distanceFor({ attach: 'ring', distance: 0.5 }), 0.8);
  assert.equal(U.distanceFor({ attach: 'screen', distance: 0 }), 0);
});
test('caseText', () => {
  assert.equal(U.caseText('hello wide wOrld', 'title'), 'Hello Wide WOrld');
  assert.equal(U.caseText('Hi there', 'upper'), 'HI THERE');
  assert.equal(U.caseText('Hi There', 'lower'), 'hi there');
  assert.equal(U.caseText('Hi', 'none'), 'Hi');
});
test('labelText adds visible text overlays to the label', () => {
  const list = [{ type: 'text', visible: true, text: 'A' }, { type: 'text', visible: false, text: 'B' }, { type: 'logo', visible: true, text: 'C' }];
  assert.equal(U.labelText('Interactive globe', list), 'Interactive globe. A');
  assert.equal(U.labelText('Interactive globe.', list), 'Interactive globe. A');
  assert.equal(U.labelText('Interactive globe', []), 'Interactive globe');
});

/* ---- ring ---- */
test('ringGeom draws a two-arc path that starts opposite the angle', () => {
  const s = { cx: 200, cy: 150, R: 100, dpr: 2, H: 300 };
  const g = U.ringGeom({ attach: 'ring', distance: 1.25, angle: 90, tilt: 0 }, s, 0);
  assert.equal(g.d, 'M100 137.5A62.5 62.5 0 1 1 100 12.5A62.5 62.5 0 1 1 100 137.5');
  assert.ok(Math.abs(U.ringGeom({ attach: 'ring', distance: 1.25, angle: 90, tilt: 60 }, s, 0).ry - 31.25) < 1e-9);
  assert.equal(U.ringGeom({ attach: 'ring', distance: 1.25, angle: 270, tilt: 0 }, s, 0).sweep, 0);
});
test('ringSpin and spinStep', () => {
  assert.equal(U.ringSpin({ follow: 'globe' }, 30, 5), -30);
  assert.equal(U.ringSpin({ follow: 'custom' }, 30, 5), 5);
  assert.equal(U.ringSpin({ follow: 'none' }, 30, 5), 0);
  assert.equal(U.spinStep({ follow: 'custom', spinSpeed: 10 }, 0.5, false), 30);
  assert.equal(U.spinStep({ follow: 'custom', spinSpeed: 10 }, 0.5, true), 0);
  assert.equal(U.spinStep({ follow: 'globe', spinSpeed: 10 }, 0.5, false), 0);
});
test('repeatText fills the ring with whole copies', () => {
  assert.equal(U.repeatText('AB', 10, 95), 'AB · '.repeat(9));
  assert.equal(U.repeatText('AB', 10, 5), 'AB · ');
});

/* ---- effects ---- */
test('effects: strokes, glows and fills in px of em', () => {
  const colors = G.sanitize({}).colors, base = G.sanitize({ overlays: [{}] }).overlays[0];
  const ov = p => Object.assign(JSON.parse(JSON.stringify(base)), p);
  const P = v => JSON.parse(JSON.stringify(v)), S = e => P(e.strokes.map(s => ({ width: s.width, cut: s.cut })));
  assert.deepEqual(S(U.effects(ov({ outline: { preset: 'thin', color: '#000000' } }), colors, 10)), [{ width: 0.8, cut: false }]);
  const d = U.effects(ov({ outline: { preset: 'double', color: '#000000' } }), colors, 10);
  assert.deepEqual(P(d.strokes.map(s => s.width)), [2.4, 1.6, 0.8]); assert.deepEqual(P(d.strokes.map(s => s.cut)), [false, true, false]);
  assert.deepEqual(S(U.effects(ov({ type: 'logo', color: 'mono', outline: { preset: 'double', color: '#000000' } }), colors, 10)), [{ width: 0.8, cut: false }]);
  const G3 = e => P(e.glows.map(g => ({ blur: g.blur, dy: g.dy, alpha: g.alpha })));
  assert.deepEqual(G3(U.effects(ov({ glow: { preset: 'neon', color: '#FFFFFF' } }), colors, 10)), [{ blur: 0.5, dy: 0, alpha: 1 }, { blur: 2.5, dy: 0, alpha: 1 }]);
  assert.deepEqual(G3(U.effects(ov({ glow: { preset: 'under', color: '#FFFFFF' } }), colors, 10)), [{ blur: 1.8, dy: 1.5, alpha: 0.8 }]);
  assert.deepEqual({ ...U.effects(ov({ fill: { kind: 'theme', color: '#000000', gradient: 'golden' } }), colors, 10).fill }, { color: colors.dots });
  assert.equal(U.effects(ov({ fill: { kind: 'gradient', color: '#000000', gradient: 'ice' } }), colors, 10).fill.stops.length, 3);
  assert.equal(U.effects(ov({ type: 'logo', color: 'original' }), colors, 10).fill, null);
  assert.deepEqual({ ...U.effects(ov({ type: 'logo', color: 'mono', fill: { kind: 'theme', color: '#123456', gradient: 'ice' } }), colors, 10).fill }, { color: '#123456' });
});

/* ---- surface ---- */
test('surfaceBasis: north, east, up at a point, turned by rotation', () => {
  const P = v => JSON.parse(JSON.stringify(v));
  assert.deepEqual(P(U.surfaceBasis(0, 0, 0)), { n: [0, 0, 1], e: [1, 0, 0], u: [0, 1, 0] });
  const b = U.surfaceBasis(0, 0, 90), close = (a, x) => a.every((v, i) => Math.abs(v - x[i]) < 1e-9);
  assert.ok(close(b.e, [0, 1, 0]), String(b.e)); assert.ok(close(b.u, [-1, 0, 0]), String(b.u));
  assert.ok(U.surfaceBasis(90, 0, 0).e.every(Number.isFinite));
});
test('rasterNeeded re-rasters beyond 1.5x either way, capped at 2048', () => {
  assert.equal(U.rasterNeeded(100, 0), true);
  assert.equal(U.rasterNeeded(100, 200), false);
  assert.equal(U.rasterNeeded(100, 120), true);
  assert.equal(U.rasterNeeded(1500, 2048), false);
  assert.equal(U.rasterNeeded(100, 400), true);
});
