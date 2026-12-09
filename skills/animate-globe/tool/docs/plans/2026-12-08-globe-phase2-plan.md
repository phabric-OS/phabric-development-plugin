# Globe Phase 2 Implementation Plan: glass and gradients

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task by task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Phase 2 of the globe feature round:
- a shared gradient library
- gradient light and gradient shadow
- glass ocean, which blurs the far side, and the page too when the background is Clear
- glass land on the Solid style
- an export that strips code comments, so a simple globe stays within the size budget

**Architecture:**
- **Engine:** all drawing lives in `#globe-engine`, by the user's choice (spec 8.6). It gains:
  - the new config keys and the `GRADIENTS` table
  - a 64×2 ramp texture read by the shared `lightAt()`
  - a half-resolution separable blur of the far-side layer `L2`
  - the glass terms in `FS_SURFACE`
  - a `backdrop-filter` disc behind the canvas
- **`#globe-lib`:** gains `stripComments(src)`. The app's `engineSource()` runs every exported block through it.
- **`#globe-app`:** gains the panel rows, the gradient swatches and two built-in template changes.

**Tech Stack:**
- Plain ES2020 and WebGL2, with no dependencies.
- `node:test` for logic tests.
- The Playwright MCP tools (`mcp__plugin_playwright_playwright__*`) against `node tests/serve.mjs 8765` for browser checks. Playwright blocks `file://`.

**Spec:** `docs/specs/2026-12-08-globe-features-design.md`. Phase 2 covers:
- section 8, including 8.6 (export size)
- the Ocean, Land and Light parts of section 11
- the verification items in section 12 that apply

## Global Constraints

- **One file:** a self-contained `index.html` with inline CSS and JS. The only new files are dev-only, under `tests\*`.
- **Engine independence:** the engine stays dependency-free and never refers to the designer UI or to `#globe-lib`.
- **Settings:** every setting is a config key with a default and a range or enum, so Copy config, Import, the share link and the exports keep round-tripping.
- **Size budget:** with no overlays and no timeline, the exported `animated-globe.js` is at most **112,728 characters**, which is 102,480 × 1.10. Measure it after comment stripping.
- **Comment stripping (spec 8.6):** formatting and line breaks are kept, and so is the `/*!` banner. Text inside strings and template literals, the shaders included, is never changed. The designer's own copy keeps its comments.
- **Old inputs:** v1 configs, v1 links and phase-1 v2 configs (without the new keys) load to the new defaults with no notes.
- **Clear errors:** every failure has a clear error state. A browser without `backdrop-filter` degrades to tint only, silently, because that is the designed fallback and not an error.
- **Restrained look:**
  - Rows appear only when relevant, with 8px spacing.
  - Use the existing row helpers (`segRow`, `rangeRow`, `colorRow`, `block`) and the existing CSS.
  - Gradient swatches follow the `.themes`/`.theme` chip pattern.
- **Copy style:** plain sentences, no exclamation marks.
- **Performance:** the blur pass runs only while glass is on (ocean Glass, or Solid style with fill Glass). The target is no drop below 60 fps in the F stats with everything on.
- **No git.** The project is not a repository and the user has not approved `git init`, so there are no commit steps.

## Review Focus

1. **Glass on a canvas the page lent, or on a host the page styles.**
   - Expected: with `create(canvasEl)`, the engine never inserts a disc into the page's own parent element. It renders tint only.
   - Expected: with an engine-made canvas, the disc sits under the canvas in the host and leaves with `destroy()`.
   - (Test: Task 5.)
2. **Resize, DPR change and context loss while glass is on.**
   - Expected: the half-resolution blur targets follow the canvas size.
   - Expected: after `WEBGL_lose_context` → restore, glass renders again with no GL errors and no stale blurred frame.
   - (Test: Task 4.)
3. **Glass land kept while the style changes.**
   - Expected: with `land.fillMode: 'glass'`, the hex, hatch and other styles ignore it. Going back to Solid brings the glass back.
   - Expected: changing the theme updates the Theme gradient, in both the swatch and the ramp, without a reload.
   - (Tests: Tasks 3, 6 and 7.)
4. **Source that could fool the comment stripper.** This covers:
   - URLs in strings (`LAND_URLS`)
   - `//` comments in GLSL inside template literals
   - regex literals that contain `/` or `*`
   - division after `)`
   - escaped quotes

   Expected: the stripped engine behaves the same as the original. (Test: Task 2.)
5. **Old and phase-1 configs.**
   - Expected: a phase-1 template or link (no `ocean.opacity`, no `light.colorMode`) loads with the new defaults and no notes.
   - Expected: a link with `ocean.mode: 'glass'` reloads to Glass.
   - (Tests: Tasks 1 and 9.)

---

## File structure

| Path | Responsibility |
|---|---|
| `index.html`: `#globe-engine` | New keys, `GRADIENTS`, `util.gradientStops`/`util.rampRow`, the ramp texture and `GLSL_LIGHT`, the blur targets and `FS_BLUR`, the glass terms in `FS_SURFACE`, the page-blur disc, and `getStats().blur` |
| `index.html`: `#globe-lib` | `stripComments(src)` |
| `index.html`: `#globe-app` | `engineSource` stripping, the Ocean/Land/Light panel rows, `gradientRow`, `.grads` CSS, and the built-in template changes |
| `tests/load.mjs` | Also exports `blockText(id)` and `loadSource(src, globalName)` |
| `tests/pixels.mjs` (new, dev-only) | In-page helpers for the browser checks: `mountGlobe(cfg)`, `pixelAt(globe, x, y)` and `region(globe, x, y, w, h)` |
| `tests/engine.test.mjs`, `tests/lib.test.mjs` | New `node:test` cases |

**Commands:**
- Logic tests: run `node --test "tests/*.test.mjs"` from `C:\Users\SykesTravis\PROJECTS\DESIGNS\animated.globe`. 27 tests pass today.
- Dev server: run `node tests/serve.mjs 8765` in the background, then open `http://127.0.0.1:8765/`. Stop it at the end.
- In-page helpers: `const P = await import('/tests/pixels.mjs?v=N')`. Bump `N` after editing the file.

---

### Task 1: Config keys and the gradient library

**Files:**
- Modify: `index.html` `#globe-engine`: `DEFAULT_CONFIG` (around line 501), `RANGES` (558), `ENUMS` (577) and the `API` object (2671)
- Test: `tests/engine.test.mjs`

**Interfaces:**
- **Produces:**
  - `AnimatedGlobe.GRADIENTS: Array<{ id: string, name: string, stops: string[] }>`, in this order:

    | id | name | stops |
    |---|---|---|
    | `golden` | Golden hour | `['#FFF4D6', '#FFC36B', '#FF7A3D']` |
    | `dusk` | Dusk | `['#6A5A9E', '#2E2A63', '#0B1026']` |
    | `twilight` | Twilight | `['#F49AC1', '#7A5CC4', '#1C2A5E']` |
    | `aurora` | Aurora | `['#7CFFCB', '#34C6F5', '#7A4BFF']` |
    | `ember` | Ember | `['#FFD27A', '#FF6B35', '#7A1E0E']` |
    | `ice` | Ice | `['#FFFFFF', '#BFE6FF', '#5A9BD5']` |
    | `neon` | Neon | `['#00E5FF', '#FF3DF2']` |
    | `mono` | Mono | `['#FFFFFF', '#6B6B6B']` |

    The table is frozen.
  - `AnimatedGlobe.util.gradientStops(id, colors, role) -> string[]`, where `role` is `'light' | 'shadow'`:
    - `'theme'` with role `'light'` gives `[colors.light, colors.glowInner]`.
    - `'theme'` with role `'shadow'` gives `[colors.glow, colors.background]`.
    - An unknown id falls back to `golden`'s stops for `'light'` and `dusk`'s for `'shadow'`.
    - It returns a new array every time.
  - `AnimatedGlobe.util.rampRow(stops, n) -> Uint8Array`:
    - The result has length `n * 4` and is RGBA. Alpha is always 255.
    - Stops are evenly spaced, with linear interpolation in sRGB, rounded with `Math.round`.
  - New config keys, with defaults and ranges:
    - `ocean`: `{ mode: 'solid', opacity: 0.35, blur: 0.5, edge: 0.3 }`. `opacity`, `blur` and `edge` are each `[0, 1, 0.01]`.
    - `land.fillMode: 'solid'`, `land.glassOpacity: 0.5`, `land.glassBlur: 0.4`. Both numbers are `[0, 1, 0.01]`.
    - `light.colorMode: 'solid'`, `light.gradient: 'golden'`, `light.shadowMode: 'flat'`, `light.shadowGradient: 'dusk'`.
  - New `ENUMS`:
    - `'ocean.mode': ['solid', 'glass', 'clear']`
    - `'land.fillMode': ['solid', 'glass']`
    - `'light.colorMode': ['solid', 'gradient']`
    - `'light.shadowMode': ['flat', 'gradient']`
    - `'light.gradient'` and `'light.shadowGradient'`: `['theme'].concat(GRADIENTS.map(g => g.id))`

- [ ] **Step 1: Write the failing tests** in `tests/engine.test.mjs`:

```js
test('phase 2 defaults', () => {
  const c = G.sanitize({});
  assert.deepEqual({ ...c.ocean }, { mode: 'solid', opacity: 0.35, blur: 0.5, edge: 0.3 });
  assert.deepEqual([c.land.fillMode, c.land.glassOpacity, c.land.glassBlur], ['solid', 0.5, 0.4]);
  assert.deepEqual([c.light.colorMode, c.light.gradient, c.light.shadowMode, c.light.shadowGradient], ['solid', 'golden', 'flat', 'dusk']);
});
test('a phase 1 config gains the phase 2 defaults with no notes', () => {
  const notes = [];
  const c = G.sanitize({ version: 2, ocean: { mode: 'clear' }, light: { enabled: true } }, notes);
  assert.equal(c.ocean.mode, 'clear');
  assert.equal(c.ocean.opacity, 0.35);
  assert.equal(c.light.colorMode, 'solid');
  assert.deepEqual([...notes], []);
});
test('glass and gradient values are clamped and enumerated', () => {
  const notes = [];
  const c = G.sanitize({ ocean: { mode: 'glass', opacity: 3, blur: -1 }, light: { gradient: 'plasma', shadowGradient: 'theme' }, land: { fillMode: 'frosted' } }, notes);
  assert.equal(c.ocean.mode, 'glass');
  assert.equal(c.ocean.opacity, 1);
  assert.equal(c.ocean.blur, 0);
  assert.equal(c.light.gradient, 'golden');
  assert.equal(c.light.shadowGradient, 'theme');
  assert.equal(c.land.fillMode, 'solid');
  assert.equal(notes.length, 4);
});
test('the gradient library', () => {
  const ids = G.GRADIENTS.map(g => g.id);
  assert.deepEqual(ids, ['golden', 'dusk', 'twilight', 'aurora', 'ember', 'ice', 'neon', 'mono']);
  for (const g of G.GRADIENTS) assert.ok(g.stops.length >= 2 && g.stops.length <= 3, g.id);
  assert.deepEqual([...G.ENUMS['light.gradient']], ['theme', ...ids]);
  assert.deepEqual([...G.ENUMS['light.shadowGradient']], ['theme', ...ids]);
  const col = G.sanitize({}).colors;
  assert.deepEqual([...G.util.gradientStops('theme', col, 'light')], [col.light, col.glowInner]);
  assert.deepEqual([...G.util.gradientStops('theme', col, 'shadow')], [col.glow, col.background]);
  assert.deepEqual([...G.util.gradientStops('ember', col, 'light')], ['#FFD27A', '#FF6B35', '#7A1E0E']);
  assert.deepEqual([...G.util.gradientStops('nope', col, 'shadow')], [...G.GRADIENTS[1].stops]);
});
test('rampRow interpolates evenly spaced stops', () => {
  const r = G.util.rampRow(['#000000', '#FF0000', '#FFFFFF'], 5);
  assert.equal(r.length, 20);
  assert.deepEqual([...r.slice(0, 4)], [0, 0, 0, 255]);
  assert.deepEqual([...r.slice(4, 8)], [128, 0, 0, 255]);
  assert.deepEqual([...r.slice(8, 12)], [255, 0, 0, 255]);
  assert.deepEqual([...r.slice(16, 20)], [255, 255, 255, 255]);
});
```

- [ ] **Step 2: Run the tests and watch them fail**

  Run: `node --test "tests/*.test.mjs"`

  Expected: the 5 new tests fail (`G.GRADIENTS` undefined, missing keys) and the 27 old ones pass.

- [ ] **Step 3: Implement the keys, `GRADIENTS`, `gradientStops` and `rampRow`.**
  - Put `GRADIENTS` above `ENUMS`, so the enums can be built from it.
  - Export it on `API` as `GRADIENTS`.
  - Add `gradientStops` and `rampRow` to `API.util`.
  - Also replace the `ocean` comment in `DEFAULT_CONFIG` with `// solid | glass | clear (v1: globe.oceanTransparent)`.

- [ ] **Step 4: Run the tests and watch them pass**

  Run: `node --test "tests/*.test.mjs"`

  Expected: 32/32 pass.

---

### Task 2: The export strips comments

**Files:**
- Modify: `index.html` `#globe-lib` (add `stripComments` and export it on `root.GlobeLib`, line 2836)
- Modify: `index.html` `#globe-app` `engineSource` (line 4115)
- Modify: `tests/load.mjs`
- Test: `tests/lib.test.mjs`

**Interfaces:**
- **Produces:** `GlobeLib.stripComments(src: string) -> string`. It works in one left-to-right scan with these states: code, `'…'`, `"…"`, template literal (with nested `${…}` code, tracked by brace depth), regex literal (including `[…]` classes), line comment and block comment.
  - **What it removes:** `//…` and `/*…*/` comments in code. A comment starting `/*!` stays.
  - **When a comment is the only thing on its line(s):** those whole lines go, including their line breaks.
  - **A trailing comment:** it goes, together with the whitespace before it.
  - **Formatting:** every other character stays, including blank lines and indentation.
  - **Regex detection:** a `/` in code starts a regex when the last significant token is one of these:
    - the start of input
    - any of `( , = : [ ! & | ? { } ; + - * % < > ~ ^`
    - one of the keywords `return typeof case do else in of new delete void throw yield await`

    Otherwise it is division.
- **Produces:** `engineSource(c)` returns `stripComments(blockText(...))` for every block it joins. The block order and the `MODULE_BLOCKS` filter are unchanged.
- **Produces:** `tests/load.mjs` exports `blockText(id)` and `loadSource(src, globalName)`. `loadSource` evaluates a source string in a fresh context, the same one `loadBlock` uses. `loadBlock` then calls `loadSource`.

- [ ] **Step 1: Write the failing tests** in `tests/lib.test.mjs`. Import `{ loadBlock, blockText, loadSource }` from `./load.mjs`.

```js
test('stripComments removes comments and nothing else', () => {
  const src = [
    '/*! banner */',
    '// whole line',
    '  const a = 1; // trailing',
    "const s = 'http://x.y/*not*/', t = 'it\\'s // kept', d = \"// no\";",
    'const g = `uniform float x; // glsl kept\n${ b /* inner */ }`;',
    'const r = /\\/\\/[*/]+/g, q = (a) / 2 / 1;',
    '/* block',
    '   over lines */',
    '',
    'end();'
  ].join('\n');
  assert.equal(L.stripComments(src), [
    '/*! banner */',
    '  const a = 1;',
    "const s = 'http://x.y/*not*/', t = 'it\\'s // kept', d = \"// no\";",
    'const g = `uniform float x; // glsl kept\n${ b  }`;',
    'const r = /\\/\\/[*/]+/g, q = (a) / 2 / 1;',
    '',
    'end();'
  ].join('\n'));
});
test('the stripped engine still runs, keeps its shaders and fits the size budget', () => {
  const out = L.stripComments(blockText('globe-engine'));
  assert.ok(out.trim().startsWith('/*! Animated Globe'));
  assert.ok(out.includes('https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/land-110m.json'));
  assert.ok(out.includes('// soft glint on the water'));          // a GLSL comment inside a template literal
  assert.equal(out.includes('Every setting lives in this one object'), false);
  const H = loadSource(out, 'AnimatedGlobe');
  assert.deepEqual(plain(H.sanitize({})), plain(G.sanitize({})));
  assert.deepEqual(plain(H.GRADIENTS), plain(G.GRADIENTS));
  assert.ok(out.trim().length + 1 <= 112728, 'stripped engine is ' + (out.trim().length + 1) + ' chars');
});
```

- [ ] **Step 2: Run the tests and watch them fail**

  Run: `node --test "tests/*.test.mjs"`

  Expected: both new tests fail with `L.stripComments is not a function`. Everything else passes.

- [ ] **Step 3: Implement `stripComments`, the `load.mjs` exports and the `engineSource` change.**

- [ ] **Step 4: Run the tests and watch them pass**

  Run: `node --test "tests/*.test.mjs"`

  Expected: 34/34 pass.
  - Write the stripped length into the ledger. The phase-1 estimate was about 99,800, which leaves about 12.9 KB of room for Tasks 3 to 6.
  - The size assertion re-runs at every later task, so it guards the budget as glass and gradients land.

---

### Task 3: Gradient light and gradient shadow

**Files:**
- Modify: `index.html` `#globe-engine`:
  - `GLSL_LIGHT` (line 1114)
  - `applyTweens` (1725)
  - the GL resources and `initGL` (1757–1883)
  - `light(p)` (2200)
  - the start of the surface pass in `draw()`
  - `getStats()` (2584)
- Create: `tests/pixels.mjs`
- Test: browser checks through Playwright

**Interfaces:**
- **Consumes:** `GRADIENTS`, `util.gradientStops` and `util.rampRow` from Task 1.
- **Produces (GLSL):**
  - `GLSL_LIGHT` declares `uniform sampler2D uRamp; uniform float uLightGrad, uShadowGrad;`.
  - Ramp row 0 (`v = 0.25`) is the light ramp. Row 1 (`v = 0.75`) is the shadow ramp. Sample at `u = (0.5 + t * 63.0) / 64.0`.
  - `lightAt(n)` keeps its signature and becomes:
    - Let `d = dot(n, uSun)`.
    - **Day color:** `mix(uLightCol, ramp(clamp(1.0 - d, 0.0, 1.0), row 0), uLightGrad) * uIntensity`. This is 0 at the subsolar point and 1 at the terminator.
    - **Night color:** `mix(vec3(uAmbient), ramp(clamp(-d, 0.0, 1.0), row 1) * min(uAmbient * 2.5, 1.0), uShadowGrad)`. This is 0 at the terminator and 1 in deep night.
    - Ambient 0 still means a black night. The default Ambient of 0.15 shows the ramp at about 38%.
    - The result keeps today's shape: `mix(vec3(1.0), mix(night, dayCol, dayAt(n)), uSunOn)`.
- **Produces (JS):**
  - `rampTex`: 64×2 RGBA8, LINEAR, CLAMP_TO_EDGE, made in `initGL` through `own('Texture', …)`. It is bound to **texture unit 5** at the start of every `draw()`.
  - The ramp is rebuilt with `texSubImage2D` only when its key changes. The key is the two `gradientStops(...)` results joined.
  - `light(p)` also sets `p.i('uRamp', 5)`, `p.f('uLightGrad', T('lightGrad'))` and `p.f('uShadowGrad', T('shadowGrad'))`. Arcs and markers go through `light(p)`, so they pick it up.
  - The tweens:
    - `tween('lightGrad', c.light.colorMode === 'gradient' ? 1 : 0, 0.3)`
    - `tween('shadowGrad', c.light.shadowMode === 'gradient' ? 1 : 0, 0.3)`
- **Produces (`tests/pixels.mjs`, browser only, no Node APIs):**
  - `mountGlobe(cfg, size = 400)` adds a `position:fixed; left:0; top:0; z-index:9999` div of `size` CSS px to the page. It calls `AnimatedGlobe.create(div, cfg, { maxDpr: 1, onStatus })` and resolves `{ globe, el }` once status is `'ready'`. It rejects on `'error'`.
  - `pixelAt(globe, x, y) -> Promise<[r, g, b, a]>` takes device-px coordinates from the canvas's top-left. It goes through `globe.snapshot` → `createImageBitmap` → a 2D canvas.
  - `region(globe, x, y, w, h) -> Promise<Uint8ClampedArray>` does the same for a block of pixels.
  - Every check below uses a 400 px globe with `globe: { offsetX: 0, offsetY: 0, scale: 0.8, fit: 'contain', grid: false, preview: false }`, so the center is (200, 200).

- [ ] **Step 1: Write the failing browser check.**
  - Base config:
    - `land: { style: 'solid' }`, `colors: { fill: '#808080', ocean: '#808080', background: '#000000' }`
    - `globe.latitude: 0, longitude: -140`, so the Pacific is centered
    - `light: { enabled: true, mode: 'manual', azimuth: 0, elevation: 90 }`, which puts the sun at the viewer and the subsolar point at the center
  - Assertions:
    - **(a) Solid light:** with `colors.light '#FFFFFF'`, the center pixel has `|r − b| <= 6`.
    - **(b) Gradient light:** `globe.update({ light: { colorMode: 'gradient', gradient: 'ember' } })`, wait 400 ms, and the center pixel has `r > b * 1.5`.
    - **(c) Gradient shadow:** `update({ light: { elevation: -90, ambient: 0.4, shadowMode: 'gradient', shadowGradient: 'aurora' } })`, wait 400 ms, and the center pixel has `b > r + 20`. With `shadowMode: 'flat'`, it has `|r − b| <= 6`.
    - **(d) Theme gradient:** with `shadowGradient: 'theme'`, `update({ colors: { background: '#FF0000' } })` makes the center pixel's `r > b + 20` within 600 ms, with no reload. Deep night is the Theme shadow's last stop, `colors.background`, and the globe covers the center, so the background itself doesn't show there.
    - **(e) Light off:** with the light off, the center pixel equals the unlit fill (`|r − 128| <= 4`) whatever `colorMode` says.

  Run it in `browser_evaluate` against the dev server with `const P = await import('/tests/pixels.mjs?v=1')`.

- [ ] **Step 2: Run the check and watch it fail**

  Expected: (b), (c) and (d) fail (no color shift), and (a) and (e) pass.

- [ ] **Step 3: Implement the ramp texture, `GLSL_LIGHT`, `light(p)` and the tweens.**

- [ ] **Step 4: Run the check and watch it pass**

  Expected: (a)–(e) all pass, and `browser_console_messages` shows no errors.

  Then run `node --test "tests/*.test.mjs"`. Expected: 34/34 pass, size assertion included.

---

### Task 4: Glass ocean, the far side

**Files:**
- Modify: `index.html` `#globe-engine`:
  - a new `FS_BLUR` beside `FS_ATMO`
  - `FS_SURFACE` (uniforms around 1215, ocean and far side around 1383–1392, edge before the sheen)
  - `sizeTarget` (1814)
  - `initGL`
  - `applyTweens`
  - `draw()`
  - `getStats()`
- Test: browser checks

**Interfaces:**
- **Consumes:** `ocean.mode/opacity/blur/edge` (Task 1), `uRamp`/`uLightGrad` (Task 3) and the `tests/pixels.mjs` helpers.
- **Produces:**
  - `sizeTarget(t, w = W, h = H, filter = gl.NEAREST)`. Existing callers are unchanged.
  - Two blur targets, `B1` and `B2` (`layerTarget()`), sized `ceil(W / 2) × ceil(H / 2)` with LINEAR filtering.
  - `P.blur = program(VS_RECT, FS_BLUR)`. `FS_BLUR` has `uniform sampler2D uSrc; uniform vec2 uDir;`, takes 9 taps at offsets −4…4 × `uDir`, and uses weights `0.227027, 0.1945946, 0.1216216, 0.054054, 0.016216`.
  - The blur runs with blending off, then blending is restored:
    1. `L2 → B1`, horizontal, with `uDir = (step / B1.w, 0)`
    2. `B1 → B2`, vertical, with `uDir = (0, step / B1.h)`
    3. `step = clamp(R * 0.012, 1.0, 8.0)`
  - The blur runs only when `useBack && (T('glass') > 0.001 || T('landGlass') > 0.001)`. Task 6 adds `landGlass`; until then, treat it as 0.
  - The tweens:
    - `tween('glass', c.ocean.mode === 'glass' ? 1 : 0, 0.3)`
    - `'ocean'` now targets `clear ? 0 : glass ? c.ocean.opacity : 1`
  - New `FS_SURFACE` uniforms:
    - `uL2b` (unit 4: `B2.tex`, or `blankTex` when the blur did not run)
    - `uGlass` (`T('glass')`)
    - `uFarBlur` (`c.ocean.blur * T('glass')`)
    - `uGlassEdge` (`c.ocean.edge * T('glass') * 0.8`)
  - The surface composition changes:
    - **Ocean first, then the far side:**
      ```glsl
      vec3 col = uOcean.rgb * lit * uOcean.a * (1.0 - uGlass); float a = uOcean.a * (1.0 - uGlass);
      // far side: L2 = mix(texelFetch(uL2, px, 0), texture(uL2b, gl_FragCoord.xy / vec2(textureSize(uL1, 0))), blurMix), with blurMix = uFarBlur in this task
      over(col, a, uOcean.rgb * lit, uOcean.a * uGlass);   // the glass tint over the far side
      ```
      At `uGlass = 0` this is exactly today's output.
    - **Edge:** after the land lines and before the sheen, `over(col, a, mix(uLightCol, texture(uRamp, vec2(0.5 / 64.0, 0.25)).rgb, uLightGrad), pow(1.0 - z, 3.0) * uGlassEdge)`.
    - **`getStats()`** gains `blur: boolean`, which is whether the blur ran in the last drawn frame.

- [ ] **Step 1: Write the failing browser check.**
  - Base config:
    - `colors: { background: '#FFFFFF', ocean: '#000000' }`, `globe: { backgroundTransparent: false, backside: 0, gridBack: 0 }`
    - `land.style: 'outline'`, with the Pacific centered as in Task 3
  - Assertions:
    - **(a) Solid ocean:** with `ocean.mode 'solid'`, the center pixel is `<= 8` in every channel, and `getStats().blur === false`.
    - **(b) Glass tint:** with `ocean: { mode: 'glass', opacity: 0.35, blur: 0, edge: 0 }`, after 400 ms the center pixel is `166 ± 12`, because 65% of the white background shows. `getStats().blur === false` while `backside` and `gridBack` are 0.
    - **(c) Blur:** set `globe.backside: 0.5`, `gridBack: 0.5`, `grid: true` and `ocean.blur: 0`. Over a 40×40 region at the center, record the luminance range (max − min). With `ocean.blur: 1`, the range is at most 70% of that, and `getStats().blur === true`.
    - **(d) Edge:** with `edge: 1` and `colors.light '#FF0000'`, a pixel 2 px inside the limb at (200 + R − 2, 200) has `r > g + 40`. Take `R` from `0.8 * 200`.
    - **(e) Resize:** set the div to 300 px, wait 300 ms, and (b)'s tint still holds at the new center (150, 150).
    - **(f) Context loss:** use `gl.getExtension('WEBGL_lose_context')` on the globe's canvas, `loseContext()` then `restoreContext()`, and wait for `'ready'`. (b) holds again, with no console errors.

- [ ] **Step 2: Run the check and watch it fail**

  Expected: (b)–(f) fail, because `'glass'` sanitizes to a mode the engine draws as solid. (a) passes.

- [ ] **Step 3: Implement the blur targets, `FS_BLUR`, the surface terms, the tweens and `getStats().blur`.**

- [ ] **Step 4: Run the check and watch it pass**

  Expected: (a)–(f) pass with no console errors.

  Then run `node --test "tests/*.test.mjs"`. Expected: 34/34 pass.

---

### Task 5: The page blur behind a Clear background

**Files:**
- Modify: `index.html` `#globe-engine`:
  - `create()`, near the canvas setup (around line 1592)
  - `draw()`, after `cx`, `cy` and `R` are known
  - `destroy` in the api
- Test: browser checks

**Interfaces:**
- **Consumes:** `ocean.mode`, `ocean.blur` and `globe.backgroundTransparent`.
- **Produces:** an engine-owned `<div data-globe-glass>`.
  - **When it exists:** only while all of these hold:
    - `c.ocean.mode === 'glass'`
    - `c.globe.backgroundTransparent`
    - the engine made the canvas, so `canvas !== target`
    - `CSS.supports('backdrop-filter', 'blur(1px)') || CSS.supports('-webkit-backdrop-filter', 'blur(1px)')`
  - **Placement:** it goes in with `host.insertBefore(div, canvas)`.
  - **Style:** `position:absolute; pointer-events:none; border-radius:50%`, plus `left`, `top`, `width` and `height` in CSS px:
    - `left = canvas.offsetLeft + (cx - R) / dpr`
    - `top = canvas.offsetTop + (H - cy - R) / dpr`
    - `size = 2R / dpr`
  - **Blur:** `backdrop-filter` and `-webkit-backdrop-filter` are both `blur(Npx)`, where `N = Math.min(24, c.ocean.blur * (R / dpr) * 0.08)` rounded to 0.1.
  - **Updates:** in `draw()`, only when the style string changes.
  - **Removal:** when the condition stops holding, and in `destroy()`.

- [ ] **Step 1: Write the failing browser check.**
  - **(a) Clear background:** with `mountGlobe({ ocean: { mode: 'glass', blur: 1 }, globe: { backgroundTransparent: true, … } })`, `el.querySelector('[data-globe-glass]')` exists. Its `getBoundingClientRect()` center is within 2 px of (200, 200), its width is `2R ± 2`, and its `style.backdropFilter || style.webkitBackdropFilter` contains `blur(`.
  - **(b) Solid background:** `update({ globe: { backgroundTransparent: false } })` removes it.
  - **(c) Clear again:** going back to Clear brings it back. `destroy()` removes it.
  - **(d) Lent canvas:** `AnimatedGlobe.create(canvasEl, sameCfg)` on a canvas inside a test div adds no `[data-globe-glass]` anywhere in the document.
  - **(e) No support:** stub `CSS.supports = () => false` before `mountGlobe`. No div is added, there are no console errors, and the Task 4 (b) tint still renders.
  - **(f) Designer:** pick Clear plus Glass and take a screenshot, so the checkerboard is seen blurred inside the disc.

- [ ] **Step 2: Run the check and watch it fail**

  Expected: (a) and (c) fail because there is no div. (b), (d) and (e) pass trivially.

- [ ] **Step 3: Implement the disc.**

- [ ] **Step 4: Run the check and watch it pass**

  Expected: (a)–(e) pass, and the (f) screenshot shows a blurred checkerboard inside the globe and a sharp one outside.

  Then run `node --test "tests/*.test.mjs"`. Expected: 34/34 pass.

---

### Task 6: Glass land on the Solid style

**Files:**
- Modify: `index.html` `#globe-engine`: `FS_SURFACE` (the pattern block around 1394–1402, and the far-side `blurMix`), `applyTweens` and `draw()`
- Test: browser checks

**Interfaces:**
- **Consumes:** the Task 4 blur and far-side sampling, and the `land.fillMode/glassOpacity/glassBlur` keys.
- **Produces:**
  - `tween('landGlass', c.land.style === 'solid' && c.land.fillMode === 'glass' ? 1 : 0, 0.3)`
  - New uniforms:
    - `uLandGlass` (`T('landGlass')`)
    - `uLandGlassA` (`c.land.glassOpacity`)
    - `uLandBlur` (`c.land.glassBlur * T('landGlass')`)
  - `FS_SURFACE` changes:
    - **Under land:** `blurMix = mix(uFarBlur, uLandBlur, land * uLandGlass)`.
    - **Solid fill weight:** pattern id 1 is the solid fill. Its weight is multiplied by `mix(1.0, uLandGlassA, uLandGlass)`, as `wA` when `uPatA == 1` and `wB` when `uPatB == 1`. Other patterns are untouched.
  - The blur condition from Task 4 now includes `T('landGlass') > 0.001`.

- [ ] **Step 1: Write the failing browser check.**
  - Base config:
    - `land: { style: 'solid' }`, `colors: { fill: '#FFFFFF', ocean: '#000000', background: '#000000' }`
    - `globe: { latitude: 20, longitude: 10, backside: 0, gridBack: 0 }`, so the center is the Sahara
  - Assertions:
    - **(a) Solid fill:** the center pixel is `>= 245`.
    - **(b) Glass fill:** with `land: { fillMode: 'glass', glassOpacity: 0.5 }`, after 400 ms the center pixel is `128 ± 14`, and `getStats().blur === true` once `backside: 0.4` is set.
    - **(c) Hex:** with `land.style: 'hex'`, the center pixel matches the hex style with `fillMode: 'solid'` within 4 per channel.
    - **(d) Back to Solid:** returning to `'solid'` shows (b)'s value again.

- [ ] **Step 2: Run the check and watch it fail**

  Expected: (b) and (d) fail, at about 255. (a) and (c) pass.

- [ ] **Step 3: Implement the shader change, the tween and the uniforms.**

- [ ] **Step 4: Run the check and watch it pass**

  Expected: (a)–(d) pass.

  Then run `node --test "tests/*.test.mjs"`. Expected: 34/34 pass.

---

### Task 7: Panel rows and gradient swatches

**Files:**
- Modify: `index.html` `#globe-app`: `buildPanel` (Globe 3333–3334, Land after 3378, Light 3437), plus a new `gradientRow` beside `themesRow` (3147)
- Modify: `index.html` CSS, adding `.grads` and `.grad` beside the `.themes` rules
- Test: browser checks

**Interfaces:**
- **Consumes:** `G.GRADIENTS` and `G.util.gradientStops` (Task 1).
- **Produces:** `gradientRow(key, aria, role) -> (parent, def) => void`.
  - **Structure:** a `role="radiogroup"` box with `aria-label` set to `aria`. It holds one `label.grad` per option, in the order Theme, then `GRADIENTS`. Each label contains:
    - a radio
    - an `<i class="chip">` whose `background` is `linear-gradient(90deg, …stops)`
    - the name text
  - **Visibility and state:** it mounts with `block(parent, box, def.when, sync)`. `sync` checks the current value and repaints the Theme chip from `cfg.colors`.
  - **Change:** `setValue(key, id)`.
- **Rows, in place of today's:**
  - **Globe:**
    - `{ k: 'ocean.mode', label: 'Ocean', seg: [['solid','Solid'], ['glass','Glass'], ['clear','Clear']] }`
    - `colors.ocean`, labeled `Color` when solid and `Tint` (aria `Glass tint`) when glass, `sub`
    - `ocean.opacity` `Opacity`, tip *How strongly the tint covers what is behind the glass.*, sub, when glass
    - `ocean.blur` `Blur`, tip *How much the far side, and the page behind a clear background, is blurred.*, sub, when glass
    - `ocean.edge` `Edge`, tip *A thin bright rim around the glass.*, sub, when glass
  - **Land:** after `Land fill`:
    - `{ k: 'land.fillMode', label: 'Fill', seg: [['solid','Solid'], ['glass','Glass']], when: style('solid') }`
    - `land.glassOpacity` `Opacity` and `land.glassBlur` `Blur`, both sub, when Solid style and glass
  - **Light:** in place of `colors.light`:
    - `{ k: 'light.colorMode', label: 'Light color', seg: [['solid','Solid'], ['gradient','Gradient']], when: sun }`
    - `colors.light` `Color` (aria `Light color`), sub, when sun and solid
    - `{ custom: gradientRow('light.gradient', 'Light gradient', 'light'), when: sun && gradient }`
    - `{ k: 'light.shadowMode', label: 'Shadow', seg: [['flat','Flat'], ['gradient','Gradient']], when: sun, tip: 'Flat: the night side is a plain grey set by Ambient. Gradient: it shades through a color ramp, as bright as Ambient allows.' }`
    - `{ custom: gradientRow('light.shadowGradient', 'Shadow gradient', 'shadow'), when: sun && shadow gradient }`
  - **Section chips:** the Light chip and the Colors list are unchanged.

- [ ] **Step 1: Write the failing browser check** in the designer at `http://127.0.0.1:8765/`, driven through `GlobeDesigner.apply` and real clicks:
  - **(a) Glass rows:** clicking the Ocean `Glass` radio makes `GlobeDesigner.config.ocean.mode === 'glass'` and shows the Opacity, Blur and Edge rows. `Clear` hides them, along with the Tint row.
  - **(b) Fill rows:** the Fill row shows only when the Land style is Solid. With `fillMode: 'glass'`, choosing Hex hides Fill, Opacity and Blur. The config keeps `fillMode: 'glass'`.
  - **(c) Light gradient:** with the light on, `Gradient` under Light color shows a radiogroup named `Light gradient` with 9 options. Clicking `Ember` sets `light.gradient: 'ember'`. With the light off, Light color, Shadow and both swatch rows are hidden.
  - **(d) Theme chip:** after a theme change, the Theme chip's background contains the new theme's `light` and `glowInner` colors.
  - **(e) Keyboard:** arrow keys move the checked swatch, because these are native radios.
  - **(f) Spacing:** take a screenshot of the Light section with both gradient rows open to check spacing (8px) and quietness.

- [ ] **Step 2: Run the check and watch it fail**

  Expected: (a)–(e) fail because the rows don't exist.

- [ ] **Step 3: Implement the rows, `gradientRow` and the CSS.**

- [ ] **Step 4: Run the check and watch it pass**

  Expected: (a)–(e) pass, and the screenshot looks like the rest of the panel.

---

### Task 8: Built-in templates

**Files:**
- Modify: `index.html` `#globe-app` `BUILT_IN_TEMPLATES` (line 3609)
- Test: browser check

**Interfaces:**
- **Consumes:** every Task 1 key.
- **Produces:**
  - **Night Lights:** its `light` patch gains `shadowMode: 'gradient', shadowGradient: 'dusk'`.
  - **Glass Orb:** a new built-in, `builtIn('glass-orb', 'Glass Orb', 'orbit', { … })`, placed after Night Lights. Its patch:
    - `ocean: { mode: 'glass', opacity: 0.3, blur: 0.7, edge: 0.45 }`
    - `land: { style: 'solid', fillMode: 'glass', glassOpacity: 0.55, glassBlur: 0.3, outline: true }`
    - `globe: { grid: true, gridBack: 0.5, backside: 0.35, preview: true }`
    - `light: { enabled: true, mode: 'manual', azimuth: 305, elevation: 25, ambient: 0.25, colorMode: 'gradient', gradient: 'twilight' }`
    - `atmosphere: { enabled: true, intensity: 0.7 }`

    The spec names Glass Orb as a template to add in the phase that makes it possible.

- [ ] **Step 1: Write the failing browser check.**
  - **(a)** The Templates section lists 5 built-ins, in this order: Minimal Mono, Night Lights, Glass Orb, Network, Blueprint.
  - **(b)** Applying Glass Orb gives `ocean.mode === 'glass'` and `land.fillMode === 'glass'`.
  - **(c)** Applying Night Lights gives `light.shadowMode === 'gradient'`.
  - **(d)** For every built-in, `AnimatedGlobe.sanitize(config, notes)` leaves `notes` empty.

- [ ] **Step 2: Run the check and watch it fail**

  Expected: (a), (b) and (c) fail.

- [ ] **Step 3: Implement both template changes.**

- [ ] **Step 4: Run the check and watch it pass**

  Expected: (a)–(d) pass. Take a screenshot of Glass Orb in the designer to check its look: restrained, with readable land.

---

### Task 9: Phase verification

**Files:** none changed, unless a check fails. A failure means a fix, test-first, in the task that owns the code, with a ledger ruling.

- [ ] **Step 1: Round trips.** In the designer, apply a config with every phase-2 key off its default:
  - `ocean: { mode: 'glass', opacity: 0.6, blur: 0.2, edge: 0.9 }`
  - `land: { style: 'solid', fillMode: 'glass', glassOpacity: 0.3, glassBlur: 0.8 }`
  - `light: { enabled: true, colorMode: 'gradient', gradient: 'neon', shadowMode: 'gradient', shadowGradient: 'theme' }`

  Then confirm each of these:
  - Copy config → Import gives a deep-equal config.
  - Reloading the share link gives a deep-equal config.
  - Template save → list → apply through the fake folder (`import('/tests/fake-dir.mjs?v=N')`) gives a deep-equal config.
  - A v1 config (`{ globe: { oceanTransparent: true } }`) imports as `clear` with no notes.

  Expected: all four hold.

- [ ] **Step 2: Size.**
  - `GlobeDesigner.engineSource(AnimatedGlobe.sanitize({})).length <= 112728`
  - `GlobeDesigner.engineSource(GlassOrbConfig)` has the same length, because no module is in use.

  Expected: both hold. Write the number into the ledger.

- [ ] **Step 3: Exports.** For the default design and for Glass Orb, get the exported `globe.html` text from the export dialog's maker. Load it with Playwright `page.setContent(html)` in a new tab and wait for the globe's `'ready'` status.

  Expected: no console errors, and a screenshot that matches the designer at the same size.

- [ ] **Step 4: Performance.** At 1440×900 and DPR 2, apply Glass Orb with arcs on, press F, and read the fps over 5 s. Also compare `globe.benchmark(120)` with glass on and with glass off.

  Expected: 60 fps.
  - Headless Chromium may render in software. If it does, record the numbers and the renderer string (`WEBGL_debug_renderer_info`) in the ledger.
  - In that case, ask the user in the final message to check the F stats on their own GPU. A software renderer's fps is not the spec's measure.

- [ ] **Step 5: Run the logic tests a final time**

  Run: `node --test "tests/*.test.mjs"`

  Expected: 34/34 pass.

- [ ] **Step 6: Clean up.** Stop the dev server, close the browser, and delete `.playwright-mcp` with Bash `rm -rf ./.playwright-mcp`.

  Expected: the project holds only `docs\`, `tests\` and `index.html`.
