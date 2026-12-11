# Atmospheric Flare Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Execution:** native session, the user's choice (2026-12-11): superpowers:executing-plans.

**Goal:** A new "Atmospheric Flare" for the globe: a glow that never draws inside the globe's edge, with seven motions, as a `flare` config section drawn by a new optional engine module.

**Architecture:** The flare's settings join the core's config tables. A new module, `globe-flare.js`, has a pure half (`signals`, `events`, `extent`: the motion as a function of a clock) and a GLSL half (one fragment shader, masked at the globe's edge), and draws in a new core hook, `under`, between the atmosphere and the globe's surface. Only exports whose design has the flare on carry the module.

**Tech Stack:** Plain JavaScript (no dependencies), WebGL2 / GLSL ES 3.00, Node's built-in test runner, browser suites run in the served designer through Playwright.

**Spec:** `docs/specs/2026-12-11-globe-atmospheric-flare-design.md` (read it first; section numbers below refer to it).

All paths are under `skills/animate-globe/tool/`. Run commands from there.

## Global Constraints

- Engine and modules have no dependencies and never refer to the designer.
- Size caps, asserted in `tests/lib.test.mjs`: stripped core at most **117,228** characters (115,715 now; Task 1 sets the assertion to what the core then measures, rounded up to the next 100); stripped timeline module under 18,000 (17,588 now); stripped flare module at most **16,000**. If a task cannot fit, stop and ask the user.
- Zero bleed: with the flare on, every pixel more than one pixel inside the globe's edge is the same, to the last bit, as with the flare off.
- The edge mask is `clamp((d - 1.0) * uRadius + 0.5, 0.0, 1.0)`. The shader returns `vec4(0.0)` where it is 0, and multiplies the sum of everything it draws by it as its last step. Nothing is added after it.
- Motion ids, in this order (the index is the shader's motion number): `none`, `flicker`, `breathe`, `solar`, `aurora`, `wind`, `pulse`. Names: Still, Flicker, Breathe, Solar flare, Aurora, Solar wind, Pulse rings.
- The flare moves only while `!state().still && (config().globe.preview || state().hovering || state().dragging)`.
- With `flare.enabled` false or `flare.intensity` 0 the module makes no GL call, so every existing design draws exactly as before.
- Never fail silently: a missing module logs one `console.info`; a shader that does not build logs one `console.error`.
- All module state lives inside `init(ctx)`: one page may hold several globes.
- `tests/build.test.mjs` compares `dist/animated-globe.html` with the sources: run `npm run build` before `npm test` in every task that changes `src/`, `index.html` or `styles.css`, and commit `dist/`.
- Commit after each task on `feature/globe-atmospheric-flare`. No push.

## Review Focus

1. A globe cropped by its container (`globe.fit: 'cover'`, or a fixed position with the center outside the canvas): the flare's quad is clipped to the canvas, nothing throws, and the zero-bleed rule still holds. Browser check in Task 4.
2. Device pixel ratio 2: the edge is one device pixel wide and zero bleed holds. Browser check in Task 4.
3. Two globes on one page with different motions: each draws its own flare, and destroying one leaves the other running. Browser check in Task 5.
4. A tab left open for hours: at a clock of 1,000,000 seconds every channel is finite and the picture still changes from one frame to the next. Node test in Task 3, browser check in Task 5.
5. `flare.enabled` and `flare.motion` flipped faster than their eases (a designer scrubbing the panel): every weight stays within 0..1 and finite, and the flare ends in the state last asked for. Node test in Task 5.

---

### Task 0: Baselines, and the documents

**Files:** commit `docs/specs/2026-12-11-globe-atmospheric-flare-design.md` and this plan. Keep the outputs below in the session scratchpad.

- [ ] **Step 1:** `npm test`. Expected: 135 pass.
- [ ] **Step 2:** With `tools/node-kit.mjs`, save the text of every `kit.kitFiles(c, { tier: '50m', land: null })` file for a plain design (`sanitize({})`) and for one with an overlay and a `zoomIn` intro. Task 10 compares against these.
- [ ] **Step 3:** `npm run serve` in the background. In the served designer run `overlays.browser.mjs`, `timeline.browser.mjs` and `draw.browser.mjs` (`const m = await import('/tests/<name>'); await m.run()`), and record the failing check names. These are the base failures.
- [ ] **Step 4:** Commit: `animate-globe: Atmospheric Flare design and plan`.

### Task 1: Core: config, keyframe type, the `under` hook

**Files:**
- Modify: `src/engine/globe-engine.js` (`DEFAULT_CONFIG`, `RANGES`, `INTEGERS`, `ENUMS`, the `KEYFRAME_KEYS` string, `noteMissing`, the `ctx` object in `initModules`, `draw()`)
- Modify: `src/engine/animated-globe.d.ts`
- Modify: `src/designer/globe-app.js` (`THEMES`: two more entries in every list, so the designer keeps working), `src/designer/globe-lib.js` (`KEYFRAME_NAMES`, which a test holds equal to the engine's keyframe types)
- Test: `tests/engine.test.mjs`, `tests/lib.test.mjs` (the cap), `tests/types.test.mjs` (existing)

**Interfaces:**
- Produces: the config keys of spec 5.1, exactly. Keyframe type `flare` with the key `intensity`.
- Produces: module hook `under(gl)`, called in `draw()` after the classic atmosphere pass and before `P.surface.use()`. The engine's unit quad is bound (attribute 0: corners -1..1, four vertices, `TRIANGLE_STRIP`), blending is `ONE, ONE_MINUS_SRC_ALPHA`, the frame is the target. A module may change the program in use and nothing else.
- Produces: `ctx.color(name) => [r, g, b]`, each 0..1, as the engine has eased it.

- [ ] **Step 1: Failing tests** in `tests/engine.test.mjs`:

```js
test('flare: defaults, clamps and the motion list', () => {
  assert.deepEqual(plain(G.sanitize({}).flare), { enabled: false, intensity: 1, thickness: 0.3, softness: 0.5, gradient: false, underGlow: false, respectSun: true,
    motion: 'flicker', speed: 1, strength: 0.5, detail: 0.5, eruptions: 0.4, eruptionSize: 0.5, angle: 90, seed: 1 });
  assert.deepEqual([G.sanitize({}).colors.flare, G.sanitize({}).colors.flareInner], ['#FFB45C', '#FFF1D6']);
  assert.deepEqual([...G.ENUMS['flare.motion']], ['none', 'flicker', 'breathe', 'solar', 'aurora', 'wind', 'pulse']);
  const notes = [], f = G.sanitize({ flare: { intensity: 9, thickness: 0, speed: 0, strength: 2, angle: 400, seed: 3.6, motion: 'storm', enabled: 'yes' } }, notes).flare;
  assert.deepEqual([f.intensity, f.thickness, f.speed, f.strength, f.angle, f.seed, f.motion, f.enabled], [2, 0.02, 0.1, 1, 360, 4, 'flicker', false]);
  assert.ok(notes.some(n => /flare\.motion/.test(n)) && notes.some(n => /flare\.enabled/.test(n)));
  for (const k of ['intensity', 'thickness', 'softness', 'speed', 'strength', 'detail', 'eruptions', 'eruptionSize', 'angle', 'seed']) assert.ok(G.RANGES['flare.' + k], k);
});
test('a flare keyframe survives sanitize', () => {
  const notes = [], c = G.sanitize({ timeline: { keyframes: [{ type: 'flare', dur: 2, from: { intensity: { rel: 0 } }, to: { intensity: 'design' } }] } }, notes);
  assert.deepEqual(notes, []);
  assert.deepEqual(plain(c.timeline.keyframes[0].from), { intensity: { rel: 0 } });
});
test('a design with the flare on and no flare module says so once', () => {
  // a fresh vm context holding only the engine, console.info captured (as tests/timeline.test.mjs does for the draw note)
  // create(null, { flare: { enabled: true } }) throws for want of a container, after the note; a second call adds no note
  // said: ["The flare module isn't loaded, so this globe goes without its flare."]
});
```

- [ ] **Step 2:** `node --test tests/engine.test.mjs`. Expected: the three fail.
- [ ] **Step 3:** Add the tables' entries (5.1), `flare:intensity|` to the `KEYFRAME_KEYS` string after `atmosphere:intensity|`, and `'flare.seed'` to `INTEGERS`. In `DEFAULT_CONFIG`, `flare` goes after `atmosphere`, and the two colors go at the end of `colors`: the designer's theme lists are positional, so the thirteen existing colors must keep their places. `globe-lib.js`: `flare: 'Flare'` in `KEYFRAME_NAMES`, after `atmosphere`.
- [ ] **Step 4:** `noteMissing`: also `flare`, needed when `c.flare.enabled`. `initModules`: `color: C` in `ctx`. `draw()`: `if (mods.length) hook('under', gl);` directly before `const s = P.surface.use();`, with the contract above as a comment. Keep each as short as it can be.
- [ ] **Step 5:** `.d.ts`: `export type FlareMotion = 'none' | 'flicker' | 'breathe' | 'solar' | 'aurora' | 'wind' | 'pulse';`, a `/** @section flare */ export interface GlobeFlare` with the fifteen keys (`motion: FlareMotion`), `flare: GlobeFlare` in `GlobeConfig`, `flare: Hex; flareInner: Hex;` at the end of `GlobeColors`, `'flare'` in `KeyframeType` after `'atmosphere'`.
- [ ] **Step 6:** `globe-app.js`: the comment above `THEMES` names the two new colors; every theme's list gains a flare color and an inner color that suit it. Mono's are `'#FFB45C', '#FFF1D6'`.
- [ ] **Step 7:** Measure the stripped core (the cap test's message prints it when it fails). Set the assertion in `tests/lib.test.mjs` to that size rounded up to the next 100. It must be at most 117,228; if not, shorten, and if it still does not fit, stop and ask the user.
- [ ] **Step 8:** `npm run build`, `npm test`. Expected: all pass, the types tests included.
- [ ] **Step 9:** Commit: `animate-globe: flare settings, keyframe type and an under hook in the core`.

### Task 2: A timeline can ease the flare

**Files:**
- Modify: `src/engine/globe-timeline.js` (`PROPS`), `src/designer/globe-app.js` (`kfNumbers`)
- Test: `tests/timeline.test.mjs`, `tests/lib.test.mjs` (existing: the 18,000 cap)

- [ ] **Step 1: Failing test** in `tests/timeline.test.mjs`:

```js
test('flare: the intensity eases, relative to the design', () => {
  const d = design([{ type: 'flare', at: 0, dur: 2, from: { intensity: { rel: 0 } }, to: { intensity: 'design' } }], { flare: { enabled: true, intensity: 1.4 } });
  near(at(d, 0).values['flare.intensity'], 0); near(at(d, 1).values['flare.intensity'], 0.7); near(at(d, 2).values['flare.intensity'], 1.4);
});
```

- [ ] **Step 2:** Run it. Expected: fails (no value).
- [ ] **Step 3:** `PROPS.flare = [['intensity', 'flare.intensity', 'mul', 0, 4]]`, after `atmosphere`. `kfNumbers`: `case 'flare': return [['intensity', 'Intensity', 'flare.intensity', 'mul', [0, 4, 0.01], [0, 2, 0.01]]];`.
- [ ] **Step 4:** `npm run build`, `npm test`. Expected: all pass, the timeline cap included.
- [ ] **Step 5:** Commit: `animate-globe: a flare keyframe eases the flare's intensity`.

### Task 3: The flare module's pure half

**Files:**
- Create: `src/engine/globe-flare.js`
- Modify: `tools/sources.mjs` (`SCRIPTS`: `'globe-flare'` after `'globe-draw'`), `tools/node-kit.mjs` (load it after `globe-draw`), `index.html` (a script tag after `globe-draw`'s, in the page's own style)
- Test: `tests/flare.test.mjs` (new), `tests/lib.test.mjs` (the module's cap)

**Interfaces:**
- Produces: `AnimatedGlobe.flare = { MOTIONS: string[], util: { signals, events, extent, ramp } }`, and the module registered as `flare` (its `init` returns `{}` until Task 4).
- `events(flare, clock, sun) => Array<{ id, angle, width, age, size, kind }>`, at most 6. `id`: the slot's number, the same for an eruption's whole life. `angle`: radians, 0 is up, clockwise. `width`: half-width in radians. `age`: 0..1. `size`: peak height in radii, at most `0.1 + 0.5 * flare.eruptionSize`. `kind`: 0 jet, 1 loop. `sun`: `[x, y, z]` in view space, or `null`.
- `signals(flare, clock, w, sun) => { motion, gain, reach, k, w, detail, wind: [x, y], rings: number[], events }`. `motion`: index in `MOTIONS`. `k`: `flare.strength * w`. `wind`: a unit vector, where the wind blows to. `rings`: the phases (0..1) of the rings in flight. `sun` as above: the caller passes `null` unless `flare.respectSun` and `light.enabled`.
- `extent(flare) => number`: the farthest the flare draws, in radii beyond the edge.
- `ramp(v, target, dt, seconds) => number`: `v` moved towards `target` by `dt / seconds`, never past it; `seconds <= 0` gives `target`.

- [ ] **Step 1: Failing tests** in `tests/flare.test.mjs` (`const G = loadBlock('globe-flare', 'AnimatedGlobe', ['globe-engine']); const F = G.flare, U = F.util;` and `const fl = more => Object.assign({}, G.sanitize({}).flare, { enabled: true }, more);`):

```js
test('motions, in the order the shader numbers them', () => assert.deepEqual([...F.MOTIONS], [...G.ENUMS['flare.motion']]));
test('the still pose: no weight or no strength means nothing happens, for every motion', () => {
  for (const m of F.MOTIONS) for (const f of [[fl({ motion: m }), 0], [fl({ motion: m, strength: 0 }), 1]]) for (const t of [0, 1.7, 33.3]) {
    const s = U.signals(f[0], t, f[1], null);
    assert.deepEqual([s.gain, s.reach, s.k, s.rings.length, s.events.length], [1, 1, 0, 0, 0], m + ' at ' + t);
  }
});
test('signals are a pure function of the clock, the settings and the seed', () => {
  for (const m of F.MOTIONS) assert.deepEqual(plain(U.signals(fl({ motion: m }), 12.34, 1, null)), plain(U.signals(fl({ motion: m }), 12.34, 1, null)), m);
  assert.notDeepEqual(plain(U.events(fl({ motion: 'solar', eruptions: 1, seed: 1 }), 50, null)), plain(U.events(fl({ motion: 'solar', eruptions: 1, seed: 2 }), 50, null)));
});
test('flicker: the gain wanders within its bounds, and does wander', () => {
  for (const st of [0.2, 0.5, 1]) {
    let lo = 9, hi = 0;
    for (let t = 0; t < 120; t += 1 / 60) { const g = U.signals(fl({ strength: st }), t, 1, null).gain; lo = Math.min(lo, g); hi = Math.max(hi, g); }
    assert.ok(lo >= 1 - st - 1e-9 && hi <= 1.25, st + ': ' + lo + '..' + hi);
    assert.ok(hi - lo > st * 0.3, 'it moves: ' + (hi - lo));
  }
});
test('breathe: one breath is four seconds of the clock', () => {
  const g = t => U.signals(fl({ motion: 'breathe' }), t, 1, null);
  near(g(1.3).gain, g(5.3).gain); near(g(1.3).reach, g(5.3).reach);
  const gains = [], reaches = []; for (let t = 0; t < 4; t += 0.1) { gains.push(g(t).gain); reaches.push(g(t).reach); }
  assert.ok(Math.max(...gains) - Math.min(...gains) > 0.1 && Math.max(...reaches) - Math.min(...reaches) > 0.1, 'brightness and reach both swell');
});
test('pulse: one to four rings, evenly spaced', () => {
  for (const [detail, n] of [[0, 1], [0.34, 2], [0.67, 3], [1, 4]]) {
    const r = [...U.signals(fl({ motion: 'pulse', detail: detail }), 3.21, 1, null).rings].sort((a, b) => a - b);
    assert.equal(r.length, n); for (const p of r) assert.ok(p >= 0 && p < 1);
    for (let i = 1; i < n; i++) near(r[i] - r[i - 1], 1 / n);
  }
});
test('wind: by the angle, or away from the sun when the sun has a side', () => {
  const w = (angle, sun) => U.signals(fl({ motion: 'wind', angle: angle }), 0, 1, sun).wind;
  near(w(0, null)[0], 0); near(w(0, null)[1], 1); near(w(90, null)[0], 1); near(w(90, null)[1], 0);
  near(w(90, [1, 0, 0])[0], -1); near(w(0, [0, 0.6, 0.8])[1], -1);
  near(w(90, [0.01, 0.01, -1])[0], 1, 'a sun straight behind has no side');
});
test('eruptions: none at 0, never more than six, each one itself for its whole life', () => {
  assert.deepEqual(plain(U.events(fl({ motion: 'solar', eruptions: 0 }), 77, null)), []);
  const f = fl({ motion: 'solar', eruptions: 1, eruptionSize: 0.5 }), seen = new Map();
  for (let t = 0; t < 600; t += 0.05) {
    const ev = U.events(f, t, null);
    assert.ok(ev.length <= 6);
    for (const e of ev) {
      assert.ok(e.age >= 0 && e.age <= 1 && e.size > 0 && e.size <= 0.35 + 1e-9 && (e.kind === 0 || e.kind === 1) && e.angle >= 0 && e.angle < 2 * Math.PI, JSON.stringify(e));
      const was = seen.get(e.id);
      if (was) { assert.deepEqual([e.angle, e.width, e.size, e.kind], was.slice(0, 4)); assert.ok(e.age >= was[4]); }
      seen.set(e.id, [e.angle, e.width, e.size, e.kind, e.age]);
    }
  }
  assert.ok(seen.size > 400 && seen.size < 800, 'about one a second at 1: ' + seen.size);
  const few = new Set(); for (let t = 0; t < 600; t += 0.05) for (const e of U.events(fl({ motion: 'solar', eruptions: 0.1 }), t, null)) few.add(e.id);
  assert.ok(few.size > 25 && few.size < 100, 'about one every 12 seconds at 0.1: ' + few.size);
  const kinds = [...seen.values()].filter(v => v[3] === 1).length / seen.size;
  assert.ok(kinds > 0.2 && kinds < 0.5, 'about one loop in three: ' + kinds);
});
test('a clock of a million seconds: finite, and still moving', () => {
  for (const m of F.MOTIONS) {
    const a = U.signals(fl({ motion: m, eruptions: 1 }), 1e6, 1, null), b = U.signals(fl({ motion: m, eruptions: 1 }), 1e6 + 1 / 60, 1, null);
    for (const v of [a.gain, a.reach, a.k, ...a.wind, ...a.rings, ...a.events.flatMap(e => [e.angle, e.width, e.age, e.size])]) assert.ok(isFinite(v), m);
    if (m === 'flicker' || m === 'breathe') assert.notEqual(a.gain, b.gain, m);
    if (m === 'pulse') assert.notEqual(a.rings[0], b.rings[0]);
  }
});
test('extent covers every reach the spec gives', () => {
  const e = more => U.extent(fl(more));
  assert.ok(e({ motion: 'none', thickness: 0.3 }) >= 0.3);
  assert.ok(e({ motion: 'breathe', thickness: 0.3, strength: 1 }) >= 0.45);
  assert.ok(e({ motion: 'solar', thickness: 0.3, detail: 1, eruptionSize: 1 }) >= Math.max(0.3 * 2.8, 0.6));
  assert.ok(e({ motion: 'pulse', thickness: 0.3 }) >= 0.48);
  assert.ok(e({ motion: 'none', thickness: 0.3, underGlow: true }) >= 0.08 + 2.1 * 0.3);
  for (const m of F.MOTIONS) assert.ok(isFinite(e({ motion: m, thickness: 1, strength: 1, detail: 1, eruptionSize: 1, underGlow: true })) && e({ motion: m }) <= 6, m);
});
test('ramp: towards the target, never past it', () => {
  near(U.ramp(0, 1, 0.1, 0.5), 0.2); near(U.ramp(0.95, 1, 0.1, 0.5), 1); near(U.ramp(0.3, 0, 0.1, 0.25), 0); assert.equal(U.ramp(0.3, 1, 0.016, 0), 1);
});
test('the module registers itself', () => assert.ok(G.modules().includes('flare')));
```

And in `tests/lib.test.mjs`: `test('the stripped flare module fits its size cap', ...)`: `L.stripComments(blockText('globe-flare')).length <= 16000`, with the size in the message.

- [ ] **Step 2:** `node --test tests/flare.test.mjs`. Expected: fails to load (no file).
- [ ] **Step 3:** Write the module's frame (the IIFE and `root.AnimatedGlobe` guard of `globe-draw.js`) and the four functions, per spec 5.5 and 5.6. Approach where the tests leave a choice:
  - A small integer hash of `(seed, n)` gives every random number; no state is kept between calls.
  - Flicker's gain is smooth value noise of the clock at about 1.3 a second and 7 a second, plus a gutter from a sharpened third noise; clamp to `[1 - strength, 1.25]`.
  - `events`: the mean time between eruptions, in clock seconds, is `12 ** ((1 - e) / 0.9)` for `e = flare.eruptions` from 0.1 up (12 at 0.1, 1 at 1), and `1.2 / e` below 0.1, so it grows without end towards 0. Slots have a fixed length; the hash decides whether a slot has an eruption so that the mean comes out, and when within the slot it starts. An eruption lasts 2 to 4 seconds. Look back over as many slots as 4 seconds span; keep the six youngest. With a `sun` that has a side, pull each angle towards the sun's side.
  - With `k` at 0 (`strength` 0 or `w` 0) `signals` returns no rings and no eruptions.
  - Every number passed on to the shader later stays small: a phase or an age, never the raw clock.
- [ ] **Step 4:** `npm run build`, `npm test`. Expected: all pass.
- [ ] **Step 5:** Commit: `animate-globe: the flare module's motion as pure functions`.

### Task 4: The flare's shader, the crisp edge, the Still motion

**Files:**
- Modify: `src/engine/globe-flare.js`
- Create: `tests/flare.browser.mjs` (the harness of `tests/draw.browser.mjs`: `mount`, `settle`, `pixels`, `differ`, `count`, a probe module that keeps each globe's `ctx`, `errorsDuring`, `run(names)`)

**Interfaces:**
- Consumes: Task 1's `under` hook and `ctx.color`; Task 3's `signals` and `extent`.
- Produces: `init(ctx)` returns `{ frame(dt), under(gl), restore(), destroy() }`. `destroy()` deletes the program. The override `flareClock` (no dot): while set, it is the motion clock, and the weights are 1 at once, whatever Preview says. Under reduced motion it is ignored: the still pose wins. Tests pin time with it.
- The program's uniforms: `uRect` (as the core's `VS_RECT`), `uCenter`, `uRadius`, `uCol`, `uColIn`, `uLook` (intensity × the enable ease, thickness, fall, gradient), `uUnder` (direction x, y, amount), `uSun` (xyz, respect), `uMotion` (int), `uSig` (gain, reach, k, detail), `uTime`, `uSeed`. Tasks 5 to 7 add `uShape` (structure weight), `uWind`, `uRing`, `uEv[6]`.

- [ ] **Step 1: Write the browser checks** (each mounts with `maxDpr: 1` in a 400 px box unless it says otherwise; "inside" means more than 1 px inside the radius `getStats().radius × dpr`):
  - `compiles`: `flare: { enabled: true, motion: 'none' }` reaches `ready`; `G().modules()` includes `flare`; no console error; pixels outside the edge differ from the flare-off design.
  - `under-hook`: a probe module's `under` is called once per drawn frame with the `gl` of `ctx.gl`; `ctx.color('flare')` is three numbers in 0..1 equal to `#FFB45C`.
  - `off-unchanged`: with an empty module registered as `flare` for one mount and the real one for the next, a design with the flare off gives frames with `count(a, b) === 0`.
  - `no-bleed`: for ocean `solid`, `glass`, `clear` × `backgroundTransparent` false, true, with `gradient` and `underGlow` on, `intensity` 2, `thickness` 1: zero differing pixels inside, against the same design with the flare off. Again at `maxDpr: 2` (with `devicePixelRatio` emulated at 2, else skip and say so), and again with `globe: { fit: 'cover', scale: 1.4, offsetX: 0.9 }` so the globe is cropped and its edge leaves the canvas.
  - `crisp-edge`: spec 6, as written there: Still, clear ocean, clear background; along lines out from the center at 0, 45, 90, 200 and 315 degrees; at box sizes 400 and 900; `thickness` 0.02, 0.3, 1; `softness` 0, 1; `intensity` 0.5, 1, 2. Alpha is 0 at 1.5 px inside; the highest alpha on the line lies within 1.5 px outside the edge; from there outward it never rises by more than 1 level.
  - `within-extent`: with a clear background, alpha is 0 everywhere farther from the edge than `extent(flare) × R + 2` px, and above 0 somewhere outside the edge.
  - `look`: `gradient` on changes the color near the edge towards `flareInner`; `underGlow` on adds alpha below the globe and none inside; `respectSun` with the sun on the right makes the right side brighter than the left.
  - `eases-in`: switching `flare.enabled` on by `update()` gives at least 3 frames of rising alpha at a fixed pixel before it settles; under reduced motion it is there at once (run this half only when reduced motion is emulated).
  - `restore`: lose and restore the context (`WEBGL_lose_context`); after `ready`, the frame equals the one before.
  - `shader-failure`: wrap `ctx.gl.shaderSource` through the probe so the flare's fragment source gains a line that is not GLSL, before the first draw; the globe reaches `ready`, exactly one `console.error` names the flare, the frame equals the flare-off design. Remount without the wrap: the flare is back.
  - `lent-canvas`: `create()` on a `<canvas>` the test made, `destroy()`, `create()` again on the same canvas: the flare draws, and `gl.getError()` is 0.
- [ ] **Step 2:** Serve, run `flare.browser.mjs`. Expected: every check fails (nothing is drawn).
- [ ] **Step 3:** Implement per spec 5.3, 5.4 and the base glow of 5.6. The vertex shader is the core's `VS_RECT` (position from `uRect` and attribute 0). Size the quad from `extent`, clipped to the canvas, and skip the draw when it is empty. Compile on first use; on failure log `'Globe module "flare" could not build its shader, so this globe goes without its flare:'` with the error, once, and stay off until `restore()`. The enable ease is `ramp` over 0.45 s (0 under `still`). `frame(dt)` returns true while that ease runs. Keep the GLSL lean: it counts towards the 16,000.
- [ ] **Step 4:** Run the suite. Expected: all pass. Then look: in the designer, import `{ "flare": { "enabled": true, "motion": "none" }, "ocean": { "mode": "clear" }, "globe": { "backgroundTransparent": true } }`, take a screenshot, and check the edge by eye at 100% and zoomed.
- [ ] **Step 5:** `npm run build`, `npm test`. Expected: all pass, the flare cap included.
- [ ] **Step 6:** Commit: `animate-globe: the flare draws a glow that stops at the globe's edge`.

### Task 5: The motion clock, and Flicker, Breathe, Pulse rings

**Files:** Modify `src/engine/globe-flare.js`; add to `tests/flare.test.mjs` and `tests/flare.browser.mjs`.

**Interfaces:**
- Produces, inside `init`: `clock` (advances by `dt × flare.speed` while moving; 0 under `still`), `w` (events weight: `ramp` to 1 over 0.5 s while moving, to 0 otherwise), `shape` (structure weight: 1, except that a change of `flare.motion` ramps it and `w` to 0 over 0.25 s, switches the motion drawn, and ramps back; with `shape` at 0 every motion is the base glow, so a switch never pops). Under `still`: `w` 0, `shape` 1, the motion switches at once.
- Produces: `util.step(state, flare, moving, still, dt) => state`, the pure update of `{ clock, w, shape, shown }` (`shown`: the motion being drawn), so the rule above is tested in Node.

- [ ] **Step 1: Failing tests** in `tests/flare.test.mjs`:

```js
test('step: moves only while asked to, and rests on the still pose', () => {
  let s = { clock: 0, w: 0, shape: 1, shown: 'flicker' };
  for (let i = 0; i < 60; i++) s = U.step(s, fl({ speed: 2 }), true, false, 1 / 60);
  near(s.clock, 2); assert.equal(s.w, 1);
  for (let i = 0; i < 60; i++) s = U.step(s, fl({ speed: 2 }), false, false, 1 / 60);
  near(s.clock, 2, 'the clock stops'); assert.equal(s.w, 0);
  assert.deepEqual(plain(U.step(s, fl({ motion: 'solar' }), true, true, 1 / 60)), { clock: 0, w: 0, shape: 1, shown: 'solar' }, 'reduced motion: the still pose, at once');
});
test('step: a change of motion fades out, switches, fades in, and survives being flipped mid-fade', () => {
  let s = { clock: 5, w: 1, shape: 1, shown: 'flicker' }, seq = [];
  const want = i => (i < 6 ? 'solar' : i < 9 ? 'aurora' : i < 11 ? 'flicker' : 'pulse');   // flipped faster than the 0.25 s fade
  for (let i = 0; i < 90; i++) {
    const was = s;
    s = U.step(s, fl({ motion: want(i) }), true, false, 1 / 60); seq.push(s.shown);
    for (const v of [s.w, s.shape]) assert.ok(v >= 0 && v <= 1 && isFinite(v));
    if (s.shown !== was.shown) assert.ok(s.shape <= 0.1 && s.w <= 0.1, 'a switch happens only once the flare has faded to its base glow');
  }
  assert.deepEqual([s.shown, s.w, s.shape], ['pulse', 1, 1]);
  assert.deepEqual([...new Set(seq)], ['flicker', 'pulse'], 'motions asked for and withdrawn mid-fade are never shown');
});
```

Browser checks to add:
  - `no-bleed-motions`: as Task 4's `no-bleed` (clear ocean and solid ocean only), for `flicker`, `breathe` and `pulse` at `flareClock` 0, 0.37, 2.1 and 7.9, `strength` 1.
  - `moves`: with `globe.preview: true`, for each of the three, two frames 300 ms apart differ outside the edge. `rests`: with Preview off and no pointer, the frames settle (`settle` passes) and equal the frame at `w` 0; `getStats()` shows the engine no longer drawing (frames counted by a probe's `under` stop rising).
  - `speed-and-strength`: `strength: 0` with Preview on does not change over time; a pinned clock gives the same frame twice.
  - `reduced-motion` (needs it emulated): with Preview on, frames do not change over 500 ms, and setting `flareClock` to 5 does not change them either.
  - `two-globes`: two mounts side by side, `flicker` and `pulse`, Preview on: both change over time; destroy the first, and the second still changes and logs no error.
  - `long-clock`: `flareClock` 1e6 and 1e6 + 0.5: both frames have a flare, and they differ (Flicker and Pulse rings).
  - `restore-moving`: Pulse rings at a pinned clock, the context lost and restored: the frame equals the one before.
  - `keyframe-fades`: a manual timeline with one `flare` keyframe from `{ intensity: 0 }` to `'design'` over 2 s: at 0 s no pixel outside the edge differs from the flare-off design; at 2 s the frame equals the design's.
- [ ] **Step 2:** Run both. Expected: the new ones fail.
- [ ] **Step 3:** Implement `step`, wire it into `frame(dt)` (returns true while moving or while a weight is ramping), send `signals` as uniforms, and add the three motions to the shader per the 5.6 table. Send the shader `uTime` as the clock wrapped at 3,600 s.
- [ ] **Step 4:** Run both suites. Expected: all pass. Then tune by eye: screenshots of each motion at four clock times and `strength` 0.2, 0.5 and 1. Flicker must read as a candle (mostly steady, soft, with rare gutters), not as a strobe: if any two frames 1/60 s apart differ in gain by more than 0.12 outside a gutter, soften it.
- [ ] **Step 5:** `npm run build`, `npm test`. Commit: `animate-globe: the flare's motion clock, with Flicker, Breathe and Pulse rings`.

### Task 6: Solar flare

**Files:** Modify `src/engine/globe-flare.js`; add to `tests/flare.browser.mjs`.

**Interfaces:**
- Consumes: Task 3's `events`. Sends each as `uEv[i] = vec4(angle, width, age, size × w)`, with a negative `width` for a loop and `size` 0 for an empty slot.

- [ ] **Step 1: Browser checks:**
  - `solar-still`: at `w` 0 the corona has structure: along a circle at `0.5 × thickness` above the edge, alpha varies by at least 15% (`detail` 1), and by less than 3% at `detail` 0 with `strength` 0.
  - `solar-erupts`: find, with `G().flare.util.events`, a clock where a jet is in flight with age near 0.4 and one where a loop is; at each, pinned, the frame has alpha above the still pose's at the eruption's angle and at `0.6 × size` above the edge. With `eruptions: 0` it has not.
  - `solar-no-bleed`: `no-bleed` (clear and solid ocean) at those two clocks and two more, `strength` 1, `eruptions` 1, `eruptionSize` 1, gradient and under glow on.
  - `solar-extent`: `within-extent` at those clocks.
  - `solar-sun`: with the sun on at the right and Respect sun on, over 60 s of clock more eruptions start on the right half than on the left (counted through `events` with the `sun` the module passes).
- [ ] **Step 2:** Run. Expected: fail.
- [ ] **Step 3:** Implement the three layers of 5.6: the corona's stretched, bent, outward-streaming noise; the rays; the jet (tongue, bright head that leaves and travels on as a thinning arc) and the loop (part of a circle centred on the edge); the flash through `gain` in `signals`. With the gradient on, eruption cores take `uColIn`.
- [ ] **Step 4:** Run. Expected: pass. Tune by eye from screenshots at `eruptions` 0.1, 0.4 and 1 and `eruptionSize` 0.2, 0.5 and 1, on a dark and on a light theme: jets must read as plasma leaving the surface, loops as arches, and neither as a blob.
- [ ] **Step 5:** Measure: in the designer at its default size, note `getStats().fps` with the flare off and with Solar flare moving (Preview on, `eruptions` 1). Record both here: flare off 60.0 fps, Solar flare 60.0 fps (2026-12-11, designer at 1495 x 1065, globe radius 479 px, DPR 1, Solar flare with strength, rays, eruptions and eruption size all at 1; `benchmark(200)` 4.9 to 6.1 ms a frame with the flare off, 7.7 to 7.8 ms with it). More than 5% apart: cut an octave or shrink the quad before going on.
- [ ] **Step 6:** `npm run build`, `npm test` (the 16,000 cap). Commit: `animate-globe: the Solar flare motion`.

### Task 7: Aurora and Solar wind

**Files:** Modify `src/engine/globe-flare.js`; add to `tests/flare.browser.mjs`.

- [ ] **Step 1: Browser checks:**
  - `aurora-colors`: with the gradient off, `colors.flare` `#00FF00` and `colors.flareInner` `#FF00FF`: some pixels outside the edge are mostly green and some mostly magenta. With motion `none` and the gradient off there are no magenta ones.
  - `aurora-curtains`: along a circle at `0.8 × thickness`, the alpha has at least 6 separate peaks at `detail` 1, and fewer at `detail` 0.
  - `wind-direction`: `angle` 90, sun off: at `1.5 × thickness` above the edge there is alpha on the right (downwind) and none on the left; `angle` 270 swaps them. With the sun on at the right and Respect sun on, the tail is on the left whatever the angle.
  - `no-bleed` and `within-extent` for both, at four pinned clocks, and `moves` for both.
  - `compiles-all`: Task 4's `compiles` for each of the seven motions: status `ready`, no console error.
- [ ] **Step 2:** Run. Expected: fail.
- [ ] **Step 3:** Implement per the 5.6 table. Aurora blends `uCol` and `uColIn` along the ring whether or not the gradient is on. The wind's direction comes from `signals().wind`.
- [ ] **Step 4:** Run. Expected: pass. Tune by eye.
- [ ] **Step 5:** `npm run build`, `npm test`. Commit: `animate-globe: the Aurora and Solar wind motions`.

### Task 8: The designer's section

**Files:**
- Modify: `src/designer/globe-app.js` (`rows`, a new `menuRow`, `buildPanel`), `styles.css` only if the menu needs a rule
- Test: `tests/flare.browser.mjs` (designer checks)

**Interfaces:**
- Produces: a row kind `{ k, label, menu: [[value, text], ...], when, tip }`, a `<select class="field">` mounted like the other rows (reset button, `is-changed`).

- [ ] **Step 1: Designer checks** (after `fresh()`, as `draw.browser.mjs` does):
  - `panel-section`: a section "Atmospheric Flare" directly after "Atmosphere"; its chip reads `Off`, then the motion's name once the flare is on.
  - `panel-rows`: for each motion, exactly the rows of spec 5.9 are shown, with the detail row named Unevenness, Rays, Curtains, Streaks or Rings, and hidden for Still and Breathe.
  - `panel-notes`: the Atmosphere note shows only with both on and an ocean that is not Solid; the Preview note only with a moving motion and Preview off; "The wind blows away from the sun." replaces Direction when the sun is on and Respect sun is on.
  - `panel-menu`: choosing "Solar flare" in the Motion menu sets `flare.motion` to `solar`; its reset button returns it to `flicker`.
  - `panel-shuffle`: Shuffle changes `flare.seed`; it is shown for Solar flare, Aurora and Solar wind only.
  - `panel-colors`: "All colors" lists Flare and Flare inner.
  - `keyframe-card`: "+ Keyframe" offers Flare; its card has one Intensity row.
- [ ] **Step 2:** Run. Expected: fail.
- [ ] **Step 3:** Add `menuRow` and the branch for `d.menu` in `rows` (before the `colors.` test). Add the section after Atmosphere's with the rows of 5.9, in its order and with its texts; tips follow Atmosphere's wording, and the under glow's is "A pool of light beneath the globe, cut off at its edge."
- [ ] **Step 4:** Run. Expected: pass. Check the panel by eye at 1280 px and under 760 px: 8 px rhythm, nothing clipped.
- [ ] **Step 5:** `npm run build`, `npm test`. Commit: `animate-globe: the Atmospheric Flare section in the designer`.

### Task 9: Themes

**Files:**
- Modify: `src/designer/globe-lib.js` (new pure helpers), `src/designer/globe-app.js` (`sameColors`, `themeFor`, `loadThemes`, the first load at `let cfg = ...`, `replaceConfig`, the theme keyframe card's `now`)
- Test: `tests/lib.test.mjs`, `tests/flare.browser.mjs`

**Interfaces:**
- Produces: `GlobeLib.FLARE_COLORS = ['flare', 'flareInner']`.
- `GlobeLib.sameColors(a, b, keys) => boolean`: every key equal, except that a flare color is skipped when either side does not have it.
- `GlobeLib.fillFlareColors(raw, colors, themes) => colors`: `raw` is the design as it was given (possibly a link's partial object, or null), `colors` its sanitized colors, `themes` a list of `{ id, colors }`. For each flare color `raw.colors` does not give: take it from the theme named by `raw.theme` when `colors` matches that theme on every other color; when `raw` names no theme, from the first theme that matches so; otherwise leave it. Never changes a color `raw` gave. Returns a new object.

- [ ] **Step 1: Failing tests** in `tests/lib.test.mjs`:

```js
test('flare colors and themes: old designs keep their theme, explicit choices are kept', () => {
  const D = plain(G.sanitize({}).colors), cyber = Object.assign({}, D, { dots: '#5CF2FF', flare: '#00D8FF', flareInner: '#B8F8FF' }), mono = Object.assign({}, D);
  const old13 = Object.assign({}, D, { dots: '#5CF2FF' });                    // sanitized from a design saved before: the two are the defaults
  const themes = [{ id: 'mono', colors: mono }, { id: 'cyber', colors: cyber }];
  const fill = (raw, c) => plain(L.fillFlareColors(raw, c, themes));
  assert.deepEqual(fill({ theme: 'cyber', colors: { dots: '#5CF2FF' } }, old13), cyber, 'named and matching: the theme gives them');
  assert.deepEqual(fill({ colors: { dots: '#5CF2FF' } }, old13), cyber, 'no name: any theme that matches');
  assert.deepEqual(fill({ theme: 'custom', colors: { dots: '#5CF2FF' } }, old13), old13, 'named custom: left alone');
  assert.deepEqual(fill({ theme: 'cyber', colors: { dots: '#5CF2FF', flare: '#123456' } }, Object.assign({}, old13, { flare: '#123456' })).flare, '#123456', 'a color the design gave is kept');
  assert.deepEqual(fill({ theme: 'cyber', colors: { dots: '#000000' } }, Object.assign({}, D, { dots: '#000000' })).flare, D.flare, 'not matching: the defaults');
  assert.deepEqual(fill(null, D), D); assert.deepEqual(fill({}, D), D);
  const keys = Object.keys(D), saved13 = Object.assign({}, cyber); delete saved13.flare; delete saved13.flareInner;
  assert.equal(L.sameColors(saved13, Object.assign({}, cyber, { flare: '#ABCDEF' }), keys), true, 'a 13-color theme matches whatever the flare is');
  assert.equal(L.sameColors(cyber, Object.assign({}, cyber, { flare: '#ABCDEF' }), keys), false);
  assert.equal(L.sameColors(saved13, Object.assign({}, cyber, { dots: '#000000' }), keys), false);
});
```

Browser checks (spec 6, Themes): a 13-color link on Cyber Cyan opens as Cyber Cyan with that theme's flare colors; a 13-color saved theme applies without changing the flare's colors and stays the selected theme; a 13-color theme keyframe's card names its theme; the default design and Reset read as Mono; Randomize leaves `flare.enabled` and `flare.motion` as they were.

- [ ] **Step 2:** Run. Expected: fail.
- [ ] **Step 3:** Implement the two helpers. In `globe-app.js`: `sameColors` calls the helper with `COLOR_KEYS`; `loadThemes` no longer fills a missing flare color from the defaults (every other color as today); applying a theme patches only the colors it has; the first load and `replaceConfig` pass their input through `fillFlareColors` after `sanitize`, before `themeFor`; the keyframe card's `now` drops from its merged colors any flare color the keyframe does not carry.
- [ ] **Step 4:** Run both. Expected: pass. Open the two templates in `templates/` by hand: "testing-template" reads Cyber Cyan, "tkaccelis" reads as before.
- [ ] **Step 5:** `npm run build`, `npm test`. Commit: `animate-globe: themes set the flare's colors, and older designs keep their theme`.

### Task 10: Exports and tooling

**Files:**
- Modify: `src/export/kit.js` (`MODULE_BLOCKS`, `promptText`), `tools/install-react.mjs` (`modules`)
- Test: `tests/kit.test.mjs`, `tests/flare.browser.mjs`

- [ ] **Step 1: Failing tests** in `tests/kit.test.mjs`: the pinned list becomes `['globe-overlays', 'globe-timeline', 'globe-draw', 'globe-flare']`; and

```js
test('the flare module is exported only for a design with the flare on', () => {
  const on = G.sanitize({ flare: { enabled: true } }), has = c => engineSource(c).includes("name: 'flare'");
  assert.deepEqual([has(on), has(G.sanitize({})), has(G.sanitize({ flare: { motion: 'solar' } }))], [true, false, false]);
  const both = G.sanitize({ flare: { enabled: true }, timeline: { enabled: true, keyframes: [{ type: 'draw', dur: 2, from: { amount: 0, style: 'line' }, to: { amount: 'design', style: 'line' } }] } });
  assert.ok(engineSource(both).indexOf("name: 'draw'") < engineSource(both).indexOf("name: 'flare'"), 'after the draw module');
  assert.ok(K.promptText(on, '50m').includes('Atmospheric Flare') && !K.promptText(G.sanitize({}), '50m').includes('Atmospheric Flare'));
});
```

In the install-react test: `assert.equal(first.modules.flare, false);`. Browser: `export-module`, as the draw suite's, for the flare.

- [ ] **Step 2:** Run. Expected: fail.
- [ ] **Step 3:** `MODULE_BLOCKS` gains `{ id: 'globe-flare', uses: c => c.flare.enabled }` last. `install-react.mjs`: `flare: config.flare.enabled` in `modules`. `promptText`: with the flare on, one line among `notes`: `` - The Atmospheric Flare (`flare`) glows outside the globe's edge only, and moves only while the globe animates. `animated-globe.js` in this kit includes the flare code. Keep the file whole. ``
- [ ] **Step 4:** Compare with Task 0's saved texts, for both designs, file by file. The only differences allowed: the `flare` section and the two colors wherever the config is printed, and the engine text by the core changes of Task 1. Write the differing line counts here: for the plain design and the one with an overlay and a timeline alike, `globe.config.json`, `embed-snippet.html` and `INTEGRATION_PROMPT.md` each lose 1 line and gain 20 (the `flare` section, 17 lines, and the two colors); `animated-globe.js` loses 6 and gains 15 (16 with the timeline module, for its `flare` line); `globe.html` loses 7 and gains 35 (36), the two together (2026-12-11). No file carries the flare module: both designs have the flare off.
- [ ] **Step 5:** `npm run build`, `npm test`. Commit: `animate-globe: exports carry the flare module when the design uses it`.

### Task 11: Gate

- [ ] **Step 1:** `npm run build`, `npm test`. Expected: all pass. Note the three sizes here: core 116,546 (cap 116,600 in the test, of the 117,228 allowed), timeline 17,645 (under 18,000), flare 13,643 (at most 16,000). Measured 2026-12-11, comments stripped.
- [ ] **Step 2:** Serve. Run all four browser suites. Expected: `flare.browser.mjs` all pass (the reduced-motion checks with it emulated, the others with it off); the other three fail only where Task 0 recorded.
- [ ] **Step 3:** The React component is not changed, so no scratch app. Run `install-react.mjs` with a flare design into a scratch folder: `modules.flare` is true and `animated-globe.js` holds `name: 'flare'`. If `npx tsc` is at hand, `tsc --noEmit --strict` on a one-line file that imports the folder's `animated-globe.d.ts` and assigns `{ flare: { motion: 'solar' } }` to a `GlobeConfigInput`; if it is not, say so in the report.
- [ ] **Step 4:** `skills/animate-globe/SKILL.md`: read it against the tool; change it only if a command, file or answer it names changed.
- [ ] **Step 5:** `git status` clean but for intended files; `dist/animated-globe.html` committed. Commit anything left: `animate-globe: Atmospheric Flare, gate`.
