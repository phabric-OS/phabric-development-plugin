# Draw Intros Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Seven "Draw: <type>" intros that draw the globe progressively, as a new `draw` keyframe type played by a new optional engine module.

**Architecture:** The timeline module evaluates `draw` keyframes into two overrides, `draw` (0..1) and `drawStyle`. A new module, `globe-draw.js`, turns them into uniforms for three core shaders that it patches when they are compiled, through a small hook in the core. Only exports whose design has a draw keyframe carry the module.

**Tech Stack:** Plain JavaScript (no dependencies), WebGL2 / GLSL ES 3.00, Node's built-in test runner, browser suites run in the served designer through Playwright.

**Spec:** `docs/specs/2026-12-09-globe-draw-intro-design.md` (read it first; section numbers below refer to it).

All paths are under `skills/animate-globe/tool/`. Run commands from there.

## Global Constraints

- Engine and modules have no dependencies and never refer to the designer.
- Size caps in `tests/lib.test.mjs` are not raised: stripped core ≤ 115,728 characters (115,466 now), stripped timeline module < 18,000 (17,320 now). If a task cannot fit, stop and ask the user.
- At amount 1, and for any design without a draw keyframe, the globe renders exactly as before.
- Every uniform the draw module sets means "hidden": all zeros is the finished globe.
- Never fail silently: a patch that does not take logs one `console.error`; a draw keyframe without the module logs one `console.info`.
- Style ids, in this order: `line`, `spiral`, `stipple`, `sweep`, `poles`, `ripple`, `scatter`. Mask modes: 0 none, 1 spiral, 2 sweep, 3 poles, 4 ripple, 5 scatter.
- Commit after each task on `feature/globe-draw-intro`. No push.

## Review Focus

1. A draw amount outside 0..1 or not a number (a spring ease overshoots): `plan` clamps, never returns NaN. Test in Task 3.
2. A design that shows none of grid, coastlines or dots (Solid style, grid off): Single line and Stipple still end finished and never divide by zero. Test in Task 3.
3. A second draw keyframe that runs the amount back down in another style (an "erase"): the values follow, and the module switches style only when a style is named. Tests in Tasks 2 and 3.
4. A draw keyframe in a timeline that is off, or in a design whose timeline has no draw: the export carries no draw module. Test in Task 6.
5. A lost and restored graphics context midway through a draw: the uniforms are sent again. Browser check in Task 7.

---

### Task 0: Baselines

**Files:** none changed. Keep the outputs in the session scratchpad.

- [ ] **Step 1:** Run `npm test`. Expected: 116 pass.
- [ ] **Step 2:** Record SHA-256 of every `kit.kitFiles(c, { tier, land: null })` file text, for a plain design (`sanitize({})`) and for one with an overlay and a `zoomIn` intro, using `tools/node-kit.mjs`.
- [ ] **Step 3:** `npm run serve` in the background; in the served designer run `overlays.browser.mjs` and `timeline.browser.mjs` (`const m = await import('/tests/<name>'); await m.run()`), and record the failing check names. These are the base failures.

### Task 1: Core hook and the keyframe type

**Files:**
- Modify: `src/engine/globe-engine.js` (`KEYFRAME_KEYS` string; `program`; `drawLines`; the `ctx` object in `initModules`)
- Modify: `src/engine/animated-globe.d.ts`
- Test: `tests/engine.test.mjs`, `tests/lib.test.mjs` (existing cap), `tests/types.test.mjs` (existing)

**Interfaces:**
- Produces: keyframe type `draw` with keys `amount`, `style`. `AnimatedGlobe.use({ name, init, glsl })` where `glsl(src: string) => string` is called for the vertex and the fragment source of every program. Uniform `uSet = vec2(channel, instance count)` set in `drawLines` (channel 0 grid, 1 coastline). `ctx.P`: the engine's programs (`P.line`, `P.dot`, `P.surface`), each with `use()`, `f`, `v2`, `v3`, `v4`.

- [ ] **Step 1: Failing test** in `tests/engine.test.mjs`:

```js
test('a draw keyframe survives sanitize', () => {
  const notes = [], c = G.sanitize({ timeline: { keyframes: [{ type: 'draw', dur: 3, from: { amount: 0, style: 'spiral' }, to: { amount: 'design', style: 'spiral' } }] } }, notes);
  assert.deepEqual(notes, []);
  assert.deepEqual(plain(c.timeline.keyframes[0].from), { amount: 0, style: 'spiral' });
  assert.deepEqual(plain(c.timeline.keyframes[0].to), { amount: 'design', style: 'spiral' });
  assert.ok(G.ENUMS['timeline.keyframes.type'].includes('draw'));
});
```

- [ ] **Step 2:** Run `node --test tests/engine.test.mjs`. Expected: this test fails (the type is unknown).
- [ ] **Step 3:** Add `draw:amount,style|` to the `KEYFRAME_KEYS` string, after `landReveal:amount|`. Add `'draw'` to `KeyframeType` in the `.d.ts`, after `'landReveal'`, and `export type DrawStyle = 'line' | 'spiral' | 'stipple' | 'sweep' | 'poles' | 'ripple' | 'scatter';` with a doc comment that a draw keyframe's `from`/`to` hold `amount` and `style`.
- [ ] **Step 4:** In `program(vs, fs)`: pass both sources through every `MODULES[i].glsl` that exists; build from the patched sources; if that throws and a source was changed, build from the core's own instead. Keep it as short as it can be: the cap is the constraint.
- [ ] **Step 5:** In `drawLines`, after `base(p)`: `p.v2('uSet', ch, set.count);`. In `initModules`, add `P: P` to `ctx`.
- [ ] **Step 6:** Run `npm test`. Expected: all pass, including the size cap and the types tests. If the cap fails, shorten; if it still fails, stop and ask the user.
- [ ] **Step 7:** Commit: `animate-globe: draw keyframe type and a shader hook for modules`.

### Task 2: Timeline module

**Files:**
- Modify: `src/engine/globe-timeline.js` (`PROPS`, `designValue`, `stateAt`, `inOrder`)
- Test: `tests/timeline.test.mjs`, `tests/lib.test.mjs` (existing 18,000 cap)

**Interfaces:**
- Consumes: Task 1's keyframe type.
- Produces: `stateAt(...).values.draw` (number 0..1) and `.values.drawStyle` (string) while a draw keyframe is in the timeline; `designValue(design, path)` is 1 for every path without a dot.

- [ ] **Step 1: Failing tests** in `tests/timeline.test.mjs`:

```js
test('draw: the amount eases and the style is a name', () => {
  const d = design([{ type: 'draw', at: 0, dur: 2, from: { amount: 0, style: 'sweep' }, to: { amount: 'design', style: 'sweep' } }]);
  near(at(d, 0).values.draw, 0); near(at(d, 1).values.draw, 0.5); near(at(d, 2).values.draw, 1);
  assert.equal(at(d, 1).values.drawStyle, 'sweep');
  assert.equal(U.designValue(d, 'draw'), 1); assert.equal(U.designValue(d, 'drawStyle'), 1);
});
test('draw: a later keyframe can run it back in another style, and the other switches stay booleans', () => {
  const d = design([{ type: 'draw', at: 0, dur: 1, from: { amount: 0, style: 'line' }, to: { amount: 1, style: 'line' } },
    { type: 'draw', at: 2, dur: 1, to: { amount: 0, style: 'ripple' } }, { type: 'arcs', at: 0, to: { enabled: true } }]);
  near(at(d, 1.5).values.draw, 1); assert.equal(at(d, 1.5).values.drawStyle, 'line');
  near(at(d, 2.5).values.draw, 0.5); assert.equal(at(d, 2.5).values.drawStyle, 'ripple');
  assert.equal(at(d, 1).values['arcs.enabled'], true);
});
test('draw: without its module the timeline says so once', () => {
  // run stateAt on a draw timeline with console.info captured: exactly one message naming the draw module, and none on a second design
});
```

Write the third test with a captured `console.info` in a fresh vm context (see how the file's existing `vm.runInContext(blockText('globe-timeline'), c)` test builds one).

- [ ] **Step 2:** Run `node --test tests/timeline.test.mjs`. Expected: the three fail.
- [ ] **Step 3:** Implement per spec 5.2: the `PROPS.draw` entry; `designValue` returns 1 for a path with no dot; in `stateAt`, a switch value that is a string is not coerced; in `inOrder`'s cache-miss branch, the once-per-page note when a keyframe is a draw and `!G.draw`. Message: `"The draw module isn't loaded, so this globe goes without its draw."`
- [ ] **Step 4:** Run `npm test`. Expected: all pass, the timeline cap included.
- [ ] **Step 5:** Commit: `animate-globe: the timeline evaluates draw keyframes`.

### Task 3: The draw module's plan

**Files:**
- Create: `src/engine/globe-draw.js`
- Modify: `tools/sources.mjs` (`SCRIPTS`: `'globe-draw'` after `'globe-timeline'`), `tools/node-kit.mjs` (load it), `index.html` (script tag after `globe-timeline`'s, in the page's own style)
- Test: `tests/draw.test.mjs` (new)

**Interfaces:**
- Produces: `AnimatedGlobe.draw = { STYLES: string[], util: { plan, layers, patch } }` (`patch` arrives in Task 4).
  - `layers(config) => { grid: boolean, coast: boolean, dots: boolean }`: `globe.grid`; the outline rule of `applyTweens` (`style !== 'dots' && (style === 'outline' || style === 'dotsOutline' || land.outline)`); dots for `dots`, `dotsOutline`, `halftone`.
  - `plan(style, amount, has) => { rim, grid, coast, dots, fade: { grid, coast, dots, fill }, mode, p }`, every number in 0..1 (1 = shown), `mode` an integer 0..5.

`plan` rules (spec 5.4):
- `amount` is clamped to 0..1; not a number counts as 1. At 1: everything 1, `mode` 0, `p` 1.
- A mask style: `mode` 1..5, `p` = amount, everything else 1.
- `line` and any unknown style, when `has.grid || has.coast`: phases rim (weight 1, if `has.grid`), grid (4, if `has.grid`), coast (5, if `has.coast`), rest (1.5). Otherwise: dots (8.5, if `has.dots`), rest (1.5).
- `stipple`: dots (7, if `has.dots`), rest (3).
- A phase's key runs 0 → 1 across its share of the amount, phases in order. `rest` is the value of every `fade` key that has no phase of its own in that plan. Keys with a phase keep `fade` 1. `rim`, `grid`, `coast`, `dots` without a phase are 1.

- [ ] **Step 1: Failing tests** in `tests/draw.test.mjs` (load with `loadBlock('globe-draw', 'AnimatedGlobe', ['globe-engine'])`):

```js
const ALL = { grid: true, coast: true, dots: true }, NONE = { grid: false, coast: false, dots: false };
const DONE = { rim: 1, grid: 1, coast: 1, dots: 1, fade: { grid: 1, coast: 1, dots: 1, fill: 1 }, mode: 0, p: 1 };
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
  for (const s of D.STYLES) for (let a = 0; a <= 1.0001; a += 0.05) for (const v of flat(P(s, a, NONE))) assert.ok(v >= 0 && v <= 5 && isFinite(v), s);
});
test('more amount never hides anything', () => { /* for every style and for ALL, NONE and each single layer: every number of plan() is non-decreasing over amount 0..1 in steps of 0.01, mode apart */ });
test('layers follow the engine', () => {
  const L = (land, grid) => plain(D.util.layers(G.sanitize({ land: land, globe: { grid: grid } })));
  assert.deepEqual(L({ style: 'dotsOutline' }, true), { grid: true, coast: true, dots: true });
  assert.deepEqual(L({ style: 'dots', outline: true }, false), { grid: false, coast: false, dots: true });
  assert.deepEqual(L({ style: 'solid', outline: false }, true), { grid: true, coast: false, dots: false });
  assert.deepEqual(L({ style: 'halftone', outline: true }, true), { grid: true, coast: true, dots: true });
  assert.deepEqual(L({ style: 'outline', outline: false }, false), { grid: false, coast: true, dots: false });
});
```

- [ ] **Step 2:** Run `node --test tests/draw.test.mjs`. Expected: fails (no such block).
- [ ] **Step 3:** Create the module in the shape of `globe-timeline.js` (IIFE, `const G = root.AnimatedGlobe; if (!G) return;`, a header comment saying what it is and that it is optional). Implement `STYLES`, `layers`, `plan`; set `G.draw`. Register the block in `tools/sources.mjs`, `tools/node-kit.mjs` and `index.html`. Do not call `G.use` yet.
- [ ] **Step 4:** Run `npm test`. Expected: all pass except `tests/build.test.mjs` if it reports a stale `dist` (rebuilt in Task 8; if it blocks, run `npm run build` now).
- [ ] **Step 5:** Commit: `animate-globe: the draw module's plan`.

### Task 4: The shader patch and the running module

**Files:**
- Modify: `src/engine/globe-draw.js`
- Test: `tests/draw.test.mjs`

**Interfaces:**
- Consumes: Task 1's `glsl` hook, `uSet`, `ctx.P`; Task 2's overrides, read with `ctx.value('draw')` and `ctx.value('drawStyle')`.
- Produces: `util.patch(src) => { src: string, name: '' | 'line' | 'dot' | 'surface', ok: boolean }`. `name` is `''` for any other shader (`src` unchanged, `ok` true). When an anchor is missing, `src` is the input and `ok` is false. The module registers as `G.use({ name: 'draw', init, glsl: s => patch(s).src })`.

Recognise each shader by a token only it has: line `uniform float uRadius, uHalf, uSide;` (the arc shader has `in vec3 aB;` too), dot `in float aAmp;`, surface `uPatMix`. Uniforms and anchors:

| Shader | Uniforms added | Anchor → change |
|---|---|---|
| line (vertex) | `uniform vec2 uSet, uDrawL;` (`uDrawL` = hidden fraction of grid, of coastlines) | `vec3 a = uRot * aA, b = uRot * aB;` → compute `dl = (1 − hidden for this channel) × uSet.y − gl_InstanceID` first, and end the segment at `mix(aA, aB, clamp(dl, 0, 1))`. `if (a.z * uSide < 0.0 && b.z * uSide < 0.0)` → also cull when `dl <= 0` |
| dot (vertex) | `uniform float uDrawD;` (hidden part of the lattice) | `if (zs <= 0.0)` → also cull a land dot (`uHalfMax > 0.0`) when `(1.0 - aPos.y) * 0.5 >= 1.0 - uDrawD` |
| surface (fragment) | `uniform vec4 uDrawK, uDrawM; uniform vec3 uDrawC;` (`uDrawK` = hidden grid, coast, dots, fill; `uDrawM` = mode, 1 − p, hidden rim, sweep start as a longitude fraction; `uDrawC` = ripple centre, globe space) and the functions below, before `void main() {` | after `vec3 g = n * uRot;`: `dA` = mask at `g`, `dB` = mask at `vec3(q, -z) * uRot`, `dK = 1.0 - uDrawK`. After `vec4 L1 = texelFetch(uL1, px, 0);`: `L1 *= dK * dA`. After the `L2` line (anchor `, blurMix);`): `L2 *= vec4(dK.xyz, 1.0) * dB`. After `uPatMix * uReveal;`: scale `wA` and `wB` by `dK.w * dA`. `max(L1.r, ring)` → the ring times `dK.x * dA` and times the rim's drawn part (angle from the top, clockwise). After the front coastline `over(...)` call: the edge line, `over(col, a, uLineCol, edge)` |

Mask (the algorithm the tests do not fix; tune the constants by eye):

```glsl
float drawT(vec3 g) {            // when this point is reached, 0..1
  int m = int(uDrawM.x + 0.5);
  float u = atan(g.x, g.z) / TAU + 0.5, v = 0.5 - asin(clamp(g.y, -1.0, 1.0)) / PI;
  if (m == 1) return (floor(v * 8.0 - u) + u + 1.0) / 9.0;        // spiral: 8 turns, north to south (tuned from 12)
  if (m == 2) return fract(u - uDrawM.w);                          // sweep: east from the start meridian
  if (m == 3) return v;                                            // poles: north to south
  if (m == 4) return acos(clamp(dot(g, uDrawC), -1.0, 1.0)) / PI;  // ripple: out from the centre
  return hash3(floor(g * 7.0 + 0.5));                              // scatter: patches
}
float drawM(vec3 g) {            // 1 where drawn
  if (uDrawM.x < 0.5) return 1.0;
  const float w = 0.03;
  return clamp(((1.0 - uDrawM.y) * (1.0 + w) - drawT(g)) / w, 0.0, 1.0);
}
```

Edge line: `4 * m * (1 - m)` of the front mask value, times about 0.7, for modes 1 to 4 only.

`init(ctx)` returns `{ frame, restore }`:
- `frame`: style memory (a `drawStyle` in `STYLES` replaces the style in use, anything else leaves it; it starts as `line`); amount is `ctx.value('draw')`, or 1 when undefined; `plan(style, amount, layers(ctx.config()))`; send the uniforms only when the plan or the centre changed. `uDrawM.w` is `(design longitude − 90) / 360 + 0.5`; `uDrawC` is the designed centre as a unit vector (`x = cos(lat) sin(lon)`, `y = sin(lat)`, `z = cos(lat) cos(lon)`). Returns false.
- On start and in `restore`: check each of the three programs for one of its uniforms (`gl.getUniformLocation(gl.getParameter(gl.CURRENT_PROGRAM), name)` after `use()`); if any is missing, log once `Globe module "draw" could not patch the engine's shaders, so a Draw shows the finished globe.` and send nothing from then on. `restore` also forgets what was last sent.

- [ ] **Step 1: Failing tests** in `tests/draw.test.mjs`. Cut the shader sources out of `blockText('globe-engine')` with a regex over ``const (VS|FS)_\w+ = GLSL \+ `…`;`` (evaluate nothing):

```js
test('the patch finds the three shaders, each anchor once, and leaves the others alone', () => {
  const by = {};
  for (const [name, src] of shaders) { const r = D.util.patch(src); assert.equal(r.ok, true, name); if (r.name) by[r.name] = [name, src, r.src]; else assert.equal(r.src, src, name); }
  assert.deepEqual(Object.keys(by).sort(), ['dot', 'line', 'surface']);
  assert.deepEqual([by.line[0], by.dot[0], by.surface[0]], ['VS_LINE', 'VS_DOT', 'FS_SURFACE']);
  for (const n in by) assert.notEqual(by[n][2], by[n][1]);
  for (const [n, u] of [['line', 'uDrawL'], ['dot', 'uDrawD'], ['surface', 'uDrawK'], ['surface', 'uDrawM'], ['surface', 'uDrawC']]) assert.ok(by[n][2].includes(u), u);
  assert.equal(D.util.patch(by.surface[2]).src, by.surface[2], 'a shader is not patched twice');
});
test('a missing anchor leaves the shader as it was', () => {
  const src = shaders.get('VS_LINE').replace('vec3 a = uRot * aA, b = uRot * aB;', 'vec3 a = uRot * aA; vec3 b = uRot * aB;'), r = D.util.patch(src);
  assert.deepEqual([r.name, r.ok, r.src === src], ['line', false, true]);
});
test('the module registers itself with a shader hook', () => assert.ok(G.modules().includes('draw')));
```

Every anchor must occur exactly once in its shader: `patch` checks that, and returns `ok: false` otherwise.

- [ ] **Step 2:** Run `node --test tests/draw.test.mjs`. Expected: the three fail.
- [ ] **Step 3:** Implement `patch`, `init` and the `G.use` call.
- [ ] **Step 4:** Run `npm test`. Expected: all pass.
- [ ] **Step 5:** In the served designer, open the page and confirm the globe still draws and the console has no error (a compile failure would fall back and log). Then, in the page console, add a draw keyframe with `GlobeDesigner.apply(...)` for each style and scrub: each style reveals the globe and ends on the design. Tune the constants.
- [ ] **Step 6:** Commit: `animate-globe: the draw module patches the shaders and draws`.

### Task 5: The intros

**Files:**
- Modify: `src/designer/globe-lib.js` (`INTROS`, `KEYFRAME_NAMES`, `introKeyframes`, exports)
- Test: `tests/lib.test.mjs`

**Interfaces:**
- Produces: `GlobeLib.DRAW_STYLES: [id, name][]` = Single line, Spiral, Stipple, Sweep, Pole to pole, Ripple, Scatter, in the style order. Intro ids `drawLine`, `drawSpiral`, `drawStipple`, `drawSweep`, `drawPoles`, `drawRipple`, `drawScatter`, named `Draw: <style name>`, appended to `INTROS`. `KEYFRAME_NAMES.draw = 'Draw'`, after `landReveal`.

Recipe (spec 5.5): `draw` at 0 for the length, from `{ amount: 0, style }` to `{ amount: 'design', style }`; `markers` at 85% of the length (on the 0.05 grid) from `{ show: false }` to `{ show: 'design' }`; `arcs` at the length from `{ enabled: false }` to `{ enabled: 'design' }`. Lengths and eases: line 4 easeInOut; spiral 3 easeInOut; stipple 3 easeOut; sweep 2.5 easeInOut; poles 2.5 easeInOut; ripple 2.5 easeOut; scatter 2.5 linear.

- [ ] **Step 1: Failing tests.** In the existing `every intro is a valid group of keyframes…` test: append the seven ids to `ids`; allow a draw intro up to its own length (4, 3 or 2.5 s) where the others get 2.5; exempt the `style` key from "every `to` value is `'design'`". Add:

```js
test('draw intros: one draw keyframe each, in its style', () => {
  assert.deepEqual([...L.DRAW_STYLES.map(s => s[0])], [...LD.draw.STYLES]);   // LD: the engine with globe-draw loaded
  const want = { drawLine: ['line', 4, 'easeInOut'], drawSpiral: ['spiral', 3, 'easeInOut'], drawStipple: ['stipple', 3, 'easeOut'], drawSweep: ['sweep', 2.5, 'easeInOut'],
    drawPoles: ['poles', 2.5, 'easeInOut'], drawRipple: ['ripple', 2.5, 'easeOut'], drawScatter: ['scatter', 2.5, 'linear'] };
  for (const id in want) {
    const ks = plain(L.introKeyframes(id, G.sanitize({}))), d = ks.filter(k => k.type === 'draw');
    assert.equal(d.length, 1, id);
    assert.deepEqual([d[0].from.style, d[0].to.style, d[0].dur, d[0].ease, d[0].from.amount, d[0].to.amount, d[0].at], [want[id][0], want[id][0], want[id][1], want[id][2], 0, 'design', 0], id);
    assert.deepEqual(ks.map(k => k.type), ['draw', 'markers', 'arcs'], id);
    assert.equal(L.INTROS.find(i => i.id === id).name, 'Draw: ' + L.DRAW_STYLES.find(s => s[0] === want[id][0])[1]);
  }
  assert.equal(L.KEYFRAME_NAMES.draw, 'Draw');
});
```

- [ ] **Step 2:** Run `node --test tests/lib.test.mjs`. Expected: these fail.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run `npm test`. Expected: all pass.
- [ ] **Step 5:** Commit: `animate-globe: seven Draw intros`.

### Task 6: Designer card and the export rule

**Files:**
- Modify: `src/designer/globe-app.js` (`kfNumbers`, `addKf`, `renderKfCard`), `src/export/kit.js` (`MODULE_BLOCKS`), `tools/install-react.mjs` (its `modules` report gains `draw`)
- Test: `tests/kit.test.mjs`

**Interfaces:**
- Consumes: `GlobeLib.DRAW_STYLES`.
- Produces: `MODULE_BLOCKS` ids `['globe-overlays', 'globe-timeline', 'globe-draw']`; `globe-draw` is used by a design with a timeline (`hasTimeline`) that has a keyframe of type `draw`.

- [ ] **Step 1: Failing tests** in `tests/kit.test.mjs`: update the id list; add

```js
test('the draw module is exported only for a design that draws', () => {
  const kf = [{ type: 'draw', dur: 2, from: { amount: 0, style: 'sweep' }, to: { amount: 'design', style: 'sweep' } }];
  const yes = G.sanitize({ timeline: { enabled: true, keyframes: kf } }), off = G.sanitize({ timeline: { enabled: false, keyframes: kf } });
  const other = G.sanitize({ timeline: { enabled: true, keyframes: [{ type: 'opacity', from: { opacity: 0 }, to: { opacity: 'design' } }] } });
  const has = c => engineSource(c).includes("name: 'draw'");
  assert.deepEqual([has(yes), has(off), has(other), has(G.sanitize({}))], [true, false, false, false]);
  assert.ok(engineSource(yes).indexOf("name: 'timeline'") < engineSource(yes).indexOf("name: 'draw'"), 'the timeline comes first');
});
```

- [ ] **Step 2:** Run `node --test tests/kit.test.mjs`. Expected: fails.
- [ ] **Step 3:** Implement the `MODULE_BLOCKS` entry and the `install-react.mjs` report.
- [ ] **Step 4:** Designer: `kfNumbers('draw')` is the `landReveal` row (Amount, 0 to 1). In `renderKfCard`, for a draw, one **Style** select from `DRAW_STYLES` placed before the To values: it shows `to.style` (or `from.style`, or `line`), and writes the choice to `to` and, when `from` is set, to `from`. In `addKf`, a draw starts 2 s long with `from { amount: 0, style: 'line' }` and `to { amount: 1, style: 'line' }`.
- [ ] **Step 5:** Run `npm test`. Expected: all pass.
- [ ] **Step 6:** In the served designer: Intro ▾ lists the seven; choosing each plays it; the bracket is named; the card's Style select changes what plays; **+ Keyframe → Draw** adds a keyframe that draws; the Export engine text has the draw module only with a draw keyframe.
- [ ] **Step 7:** Commit: `animate-globe: Draw in the designer and in exports`.

### Task 7: Browser suite

**Files:**
- Create: `tests/draw.browser.mjs` (shape of `tests/timeline.browser.mjs`: `run(names) -> { pass, fail: [{ name, message }] }`)

Checks (spec 6), each mounting its own 400 px globe with `timeline: 'manual'` where it scrubs:
- `compiles`: the globe reaches `ready`; `P.surface`, `P.line`, `P.dot` each have their draw uniform.
- `style-<id>` for the seven: with grid, coastlines and dots on, the count of "ink" pixels inside the disc at 0 s is near the count for the same design with grid off and land hidden; midway it is between; at the end the frame equals the same design without a timeline (same pixels, small tolerance).
- `no-draw-unchanged`: a design with a non-draw timeline at its end equals the design without one.
- `fallback`: a module registered with a `glsl` that breaks a shader does not stop a new globe reaching `ready`; unregister it by registering the same name without `glsl`.
- `skip-keeps-style`: play a `ripple` draw, drag midway; until the timeline is over the module's style stays `ripple` (read it from the uniform: `uDrawM.x` is 4 until the mode goes to 0).
- `restore`: lose and restore the context midway through a held draw (`WEBGL_lose_context`), then the frame matches the one before the loss.
- `reduced-motion` (needs emulation): the globe is finished from the first frame.
- Designer: `intro-menu` (the seven entries, choosing one adds `draw`, `markers`, `arcs` in the intro group and names the bracket), `card-style` (the select changes `from.style` and `to.style`), `add-draw` (the + Keyframe entry), `export-module` (`GlobeDesigner.engineSource`).

- [ ] **Step 1:** Write the suite.
- [ ] **Step 2:** Run it in the served designer. Expected: all pass (`reduced-motion` with emulation on).
- [ ] **Step 3:** Run `overlays.browser.mjs` and `timeline.browser.mjs`. Expected: no failure that is not in Task 0's list.
- [ ] **Step 4:** Commit: `animate-globe: browser checks for Draw`.

### Task 8: Gate and docs

**Files:**
- Modify: `dist/animated-globe.html` (built), `docs/specs/2026-12-08-globe-features-design.md` (a `draw` row in 10.2 and the Draw rows in 10.4, pointing at the new spec), `../SKILL.md` only if it no longer matches

- [ ] **Step 1:** `npm run build`, then `npm test`. Expected: all pass, `build.test.mjs` included.
- [ ] **Step 2:** Export hashes against Task 0: the prompt and the snippet are unchanged for both designs; the engine file and the page differ (the core hook). Put the result in the commit message.
- [ ] **Step 3:** Report the sizes: stripped core, timeline and draw modules.
- [ ] **Step 4:** Read `../SKILL.md` for anything the change makes untrue (the handoff's `modules` can now name `globe-draw`).
- [ ] **Step 5:** Commit: `animate-globe: Draw intros: build, spec and gate`, saying what changed in exports and how it was checked. Then run `/pdp:update-plugin` (sustainment skill, Release step 2). No push.
