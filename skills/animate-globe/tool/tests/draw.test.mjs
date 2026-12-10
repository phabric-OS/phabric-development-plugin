import test from 'node:test';
import assert from 'node:assert/strict';
import { loadBlock, blockText } from './load.mjs';

const G = loadBlock('globe-draw', 'AnimatedGlobe', ['globe-engine']);
const D = G.draw, P = D.util.plan;
const plain = v => JSON.parse(JSON.stringify(v));
const near = (a, b, msg) => assert.ok(Math.abs(a - b) < 1e-9, (msg || '') + ' ' + a + ' vs ' + b);
const flat = o => [o.rim, o.grid, o.coast, o.dots, o.fade.grid, o.fade.coast, o.fade.dots, o.fade.fill, o.p, o.mode];
const ALL = { grid: true, coast: true, dots: true }, NONE = { grid: false, coast: false, dots: false };
const DONE = { rim: 1, grid: 1, coast: 1, dots: 1, fade: { grid: 1, coast: 1, dots: 1, fill: 1 }, mode: 0, p: 1 };

/* ---- plan: a style and an amount as what the shaders need ---- */
test('styles', () => assert.deepEqual([...D.STYLES], ['line', 'spiral', 'stipple', 'sweep', 'poles', 'ripple', 'scatter']));
test('a finished draw is the design, whatever the style or the amount given', () => {
  for (const s of [...D.STYLES, 'nope']) for (const a of [1, 1.2, NaN, undefined, 'x']) assert.deepEqual(plain(P(s, a, ALL)), DONE, s + ' ' + a);
});
test('mask styles: a mode and its progress', () => {
  ['spiral', 'sweep', 'poles', 'ripple', 'scatter'].forEach((s, i) => assert.deepEqual(plain(P(s, 0.25, ALL)), Object.assign({}, DONE, { mode: i + 1, p: 0.25 })));
  assert.equal(P('sweep', -3, ALL).p, 0);
});
test('line: rim, grid, coastlines, then the rest', () => {
  const T = 11.5, a = P('line', 0, ALL);
  assert.deepEqual([a.rim, a.grid, a.coast, a.fade.dots, a.fade.fill, a.fade.grid, a.fade.coast, a.mode], [0, 0, 0, 0, 0, 1, 1, 0]);
  near(P('line', 1 / T, ALL).rim, 1); near(P('line', 1 / T, ALL).grid, 0); near(P('line', 3 / T, ALL).grid, 0.5);
  near(P('line', 5 / T, ALL).grid, 1); near(P('line', 7.5 / T, ALL).coast, 0.5); near(P('line', 10 / T, ALL).fade.fill, 0); near(P('line', 10.75 / T, ALL).fade.dots, 0.5);
  near(P('line', 2.5 / 6.5, { grid: false, coast: true, dots: false }).coast, 0.5);
  near(P('line', 4.25 / 10, { grid: false, coast: false, dots: true }).dots, 0.5);
  assert.deepEqual(plain(P('nope', 0.3, ALL)), plain(P('line', 0.3, ALL)));
});
test('stipple: the dots, then the rest', () => {
  near(P('stipple', 0.35, ALL).dots, 0.5); near(P('stipple', 0.35, ALL).fade.grid, 0); near(P('stipple', 0.85, ALL).fade.coast, 0.5); assert.equal(P('stipple', 0.35, ALL).fade.dots, 1);
  near(P('stipple', 0.4, NONE).fade.fill, 0.4);
});
test('nothing to draw with: still finite, still ends finished', () => {
  for (const s of D.STYLES) {
    for (let a = 0; a <= 1.0001; a += 0.05) for (const v of flat(P(s, a, NONE))) assert.ok(v >= 0 && v <= 5 && isFinite(v), s + ' at ' + a);
    assert.deepEqual(plain(P(s, 1, NONE)), DONE, s);
  }
});
test('more amount never hides anything', () => {
  const sets = [ALL, NONE, { grid: true, coast: false, dots: false }, { grid: false, coast: true, dots: false }, { grid: false, coast: false, dots: true }];
  for (const s of D.STYLES) for (const has of sets) {
    let was = flat(P(s, 0, has));
    for (let i = 1; i <= 100; i++) {
      const now = flat(P(s, i / 100, has));
      for (let j = 0; j < 9; j++) assert.ok(now[j] >= was[j] - 1e-12, s + ' ' + JSON.stringify(has) + ' value ' + j + ' at ' + i / 100);
      was = now;
    }
  }
});
test('layers follow the engine', () => {
  const L = (land, grid) => plain(D.util.layers(G.sanitize({ land: land, globe: { grid: grid } })));
  assert.deepEqual(L({ style: 'dotsOutline' }, true), { grid: true, coast: true, dots: true });
  assert.deepEqual(L({ style: 'dots', outline: true }, false), { grid: false, coast: false, dots: true });
  assert.deepEqual(L({ style: 'solid', outline: false }, true), { grid: true, coast: false, dots: false });
  assert.deepEqual(L({ style: 'halftone', outline: true }, true), { grid: true, coast: true, dots: true });
  assert.deepEqual(L({ style: 'outline', outline: false }, false), { grid: false, coast: true, dots: false });
});

/* ---- patch: the engine's shaders, changed as they are compiled ---- */
// The engine's shader sources, cut from its text: name -> source (the shared chunks between the pieces left out).
const shaders = new Map();
for (const m of blockText('globe-engine').matchAll(/const ((?:VS|FS)_\w+) = GLSL \+ (`[\s\S]*?`);\n/g)) shaders.set(m[1], m[2].replace(/` \+ [\w +]+ \+ `/g, '\n').slice(1, -1));

test('the patch finds the three shaders, each anchor once, and leaves the others alone', () => {
  assert.ok(shaders.size >= 10, 'shaders found in the engine: ' + shaders.size);
  const by = {};
  for (const [name, src] of shaders) { const r = D.util.patch(src); assert.equal(r.ok, true, name); if (r.name) by[r.name] = [name, src, r.src]; else assert.equal(r.src, src, name); }
  assert.deepEqual(Object.keys(by).sort(), ['dot', 'line', 'surface']);
  assert.deepEqual([by.line[0], by.dot[0], by.surface[0]], ['VS_LINE', 'VS_DOT', 'FS_SURFACE']);
  for (const n in by) assert.notEqual(by[n][2], by[n][1]);
  for (const [n, u] of [['line', 'uDrawL'], ['dot', 'uDrawD'], ['surface', 'uDrawK'], ['surface', 'uDrawM'], ['surface', 'uDrawC']]) assert.ok(by[n][2].includes(u), u);
  assert.ok(by.line[2].includes('uSet'), 'the line shader reads the set the engine names');
  assert.equal(D.util.patch(by.surface[2]).src, by.surface[2], 'a shader is not patched twice');
});
test('a missing anchor leaves the shader as it was', () => {
  const src = shaders.get('VS_LINE').replace('vec3 a = uRot * aA, b = uRot * aB;', 'vec3 a = uRot * aA; vec3 b = uRot * aB;'), r = D.util.patch(src);
  assert.deepEqual([r.name, r.ok, r.src === src], ['line', false, true]);
  const twice = shaders.get('VS_DOT').replace('if (zs <= 0.0)', 'if (zs <= 0.0) {} if (zs <= 0.0)'), r2 = D.util.patch(twice);
  assert.deepEqual([r2.name, r2.ok, r2.src === twice], ['dot', false, true], 'an anchor found twice is no anchor');
});
test('the module registers itself with a shader hook', () => {
  assert.ok(G.modules().includes('draw'));
});
