# Globe Phase 1 Implementation Plan: config v2, container, templates

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task by task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Phase 1 of the globe feature round:
- config v2 (the `container`, `ocean` and `meta` sections, list support, v1 migration)
- the core module hook
- background framing and container/position settings
- templates saved to and recalled from `animated.globe\templates\<name>\`
- four built-in templates

**Architecture:** Everything stays in `index.html`:
- **The engine** (`<script id="globe-engine">`) gains the config v2 sections, a module registry (`AnimatedGlobe.use`) and container sizing.
- **A new `<script id="globe-lib">`**, placed between the engine and the app, holds the designer's pure logic (link encoding, slugify, wrapper CSS, template storage over a directory-handle interface). Node can test it.
- **The designer** (`<script id="globe-app">`) wires the UI.

**Tech Stack:**
- Plain ES2020 and WebGL2, no dependencies.
- Node 24's built-in `node:test` for logic tests.
- The Playwright MCP tools (`mcp__plugin_playwright_playwright__*`) for browser checks.

**Spec:** `docs/specs/2026-12-08-globe-features-design.md`. Phase 1 covers sections 4, 5, 6 and 7, plus the verification items in section 12 that apply to it.

## Global Constraints

- One self-contained `index.html` with inline CSS and JS. The only new files are dev-only: `tests\*` and `docs\*`.
- The engine block must stay dependency-free and must not refer to the designer UI or to `#globe-lib`.
- Libraries only from cdnjs.cloudflare.com or cdn.jsdelivr.net/npm, with pinned versions. Phase 1 adds none.
- Every setting is a config key with a default and a range or enum, so Copy config, Import, the share link and the exports keep round-tripping.
- There is a clear error state for every failure (land data, template I/O). Nothing fails silently.
- The look is restrained. The panel is a quiet tool: rows appear only when relevant, with 8px spacing and the existing row helpers and CSS classes.
- With no overlays and no timeline, `animated-globe.js` stays within about 10% of today's size. Today's engine block is about 102 KB.
- Old v1 configs and old share links must import, with `globe.oceanTransparent` migrated silently.
- The app's own copy style: plain sentences, no exclamation marks, and toasts that say what happened.

## Review Focus

1. **Template names that slugify to nothing or collide.** "!!!" or "日本" slugify to `template`, and "Night Lights" vs "night-lights" collide. Saving must ask before overwriting and never produce an empty folder name. (Tests: Task 7.)
2. **A hand-edited or corrupt `*.config.json` in `templates\`.** That one template is skipped, a toast names it, and the rest still list. (Tests: Task 7.)
3. **A stored folder handle that no longer works.** Permission was revoked, or the folder was moved or deleted. The designer says so and offers to choose the folder again, instead of failing silently. (Tests: Task 8 browser check, and Task 7 for the error path.)
4. **Old v1 inputs.** A v1 share link, or JSON with `globe.oceanTransparent: true`, loads with `ocean.mode === 'clear'` and no notes. (Tests: Task 2 and Task 5.)
5. **A container smaller than its fixed position, or a fixed container larger than the stage.** The globe draws wherever it falls, with no clamp and no exception, and the stage shows the frame scaled to fit. (Tests: Task 3 browser check and Task 6.)

---

## File structure

| Path | Responsibility |
|---|---|
| `index.html`: `#globe-engine` | Config v2 schema, `sanitize` and migration, `util.sanitizeList`, `use()` and the module context, the effective-value map, container sizing, fixed position |
| `index.html`: `#globe-lib` (new) | `window.GlobeLib`: `diffConfig`, `encodeLink`, `decodeLink`, `slugify`, `wrapperCss`, `templateStore(dir)`. No DOM access at load time |
| `index.html`: `#globe-app` | Panel sections, stage frame and preview controls, templates UI, folder handle persistence, built-in templates, exports |
| `tests/load.mjs` | Reads `index.html`, evaluates a `<script id>` block in a `vm` context, and returns its global |
| `tests/fake-dir.mjs` | An in-memory `FileSystemDirectoryHandle` lookalike, for template storage tests |
| `tests/engine.test.mjs`, `tests/lib.test.mjs` | `node:test` suites |

**Commands used throughout:**
- Logic tests: `node --test "tests/*.test.mjs"` (run from `C:\Users\SykesTravis\PROJECTS\DESIGNS\animated.globe`)
- The designer in the browser: `file:///C:/Users/SykesTravis/PROJECTS/DESIGNS/animated.globe/index.html`

**Commits:** the project is not a git repository yet. If the user approved `git init` at handoff, commit at the end of each task as shown. Otherwise skip the commit steps.

---

### Task 1: Test harness, plus the File System Access check

**Files:**
- Create: `tests/load.mjs`
- Create: `tests/engine.test.mjs`
- Create: `.gitignore` (only if git is in use), containing `.superpowers/`

**Interfaces:**
- Produces: `loadBlock(id: string, globalName: string, preload?: string[]) → object`. It reads `index.html`, extracts the text of `<script id="${id}">`, and runs it with `vm.runInContext` in a context whose `window === globalThis`. It first runs the blocks named in `preload`, in order, in the same context, and then returns `context[globalName]`.

- [ ] **Step 1: Write the smoke test** in `tests/engine.test.mjs`

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadBlock } from './load.mjs';
const G = loadBlock('globe-engine', 'AnimatedGlobe');

test('engine loads without a DOM', () => {
  assert.equal(typeof G.create, 'function');
  assert.equal(typeof G.sanitize, 'function');
});
```

- [ ] **Step 2: Run it.** `node --test "tests/*.test.mjs"` fails with "Cannot find module './load.mjs'".
- [ ] **Step 3: Implement `tests/load.mjs`.** Use a regex on `<script id="ID">([\s\S]*?)</script>`, `vm.createContext({ console })`, then set `ctx.window = ctx`.
- [ ] **Step 4: Run it.** `node --test "tests/*.test.mjs"` passes, with 1 test.
- [ ] **Step 5: Check File System Access from `file://`.** This is the spec's top phase 1 risk.
  - With Playwright, call `browser_navigate` to the designer, then `browser_evaluate`:
    ```js
    () => ({ secure: isSecureContext, picker: typeof showDirectoryPicker, idb: typeof indexedDB })
    ```
  - Expected: `{ secure: true, picker: 'function', idb: 'object' }`. Record the result in the task report.
  - If `picker` is not `'function'`, Task 8 builds the fallback path as the main path, and its banner reads: "Saving straight into the folder needs Chrome or Edge, opened from http://localhost. Templates download as a zip instead."
- [ ] **Step 6: Commit.** `git add tests .gitignore` then `git commit -m "test: add node harness for index.html script blocks"`

---

### Task 2: Config v2 schema, migration and list sanitizing (engine)

**Files:**
- Modify: `index.html`, `#globe-engine`:
  - `DEFAULT_CONFIG` (around lines 431-476)
  - `RANGES`, `INTEGERS` and `ENUMS` (around lines 479-506)
  - `sanitize()` (around lines 554-593)
  - the `API` object (around lines 2442-2452)
- Modify: `index.html`, `#globe-engine`: `applyTweens` line `tween('ocean', c.globe.oceanTransparent ? 0 : 1, 0.3)` (around line 1557)
- Test: `tests/engine.test.mjs`

**Interfaces:**
- Produces:
  - **`DEFAULT_CONFIG`** changes:
    - `version: 2`
    - `ocean: { mode: 'solid' }`
    - `container: { width: 'responsive', widthPx: 960, height: 'responsive', aspect: 1.7778, heightPx: 600, position: 'relative', x: 480, y: 300, radius: 0 }`
    - `meta: { name: '', savedAt: '' }`
    - `globe.oceanTransparent` removed
  - **New table entries:**
    - `ENUMS`: `'ocean.mode': ['solid', 'clear']`, `'container.width': ['responsive', 'fixed']`, `'container.height': ['responsive', 'aspect', 'fixed']`, `'container.position': ['relative', 'fixed']`
    - `RANGES`: `'container.widthPx': [120, 4096, 1]`, `'container.heightPx': [120, 4096, 1]`, `'container.aspect': [0.25, 4, 0.0001]`, `'container.x': [-2048, 4096, 1]`, `'container.y': [-2048, 4096, 1]`, `'container.radius': [0, 64, 1]`
    - `INTEGERS`: all of the px keys and `radius`
  - **`AnimatedGlobe.util.sanitizeList(items, schema, notes, path) → Array`**
    - `schema = { cap: number, idPrefix: string, fields: { [key]: FieldSpec } }`
    - `FieldSpec` is one of:
      - `{ type: 'number', def, range: [min, max, step], int?: true }`
      - `{ type: 'enum', def, values: [] }`
      - `{ type: 'bool', def }`
      - `{ type: 'string', def, max }`
      - `{ type: 'color', def }`
      - `{ type: 'object', fields: { … } }`
    - Each item comes back complete, with defaults filled in. A non-object item is dropped with a note. Lists are truncated at `cap` with a note. A missing or duplicate `id` becomes `idPrefix + '-' + n`, using the lowest free n, starting at 1.
    - No top-level key uses it in phase 1. Phases 3 and 4 register `overlays` and `timeline.keyframes`.

- [ ] **Step 1: Write the failing tests**

```js
test('defaults are v2', () => {
  const c = G.sanitize({});
  assert.equal(c.version, 2);
  assert.equal(c.ocean.mode, 'solid');
  assert.deepEqual(c.container, { width: 'responsive', widthPx: 960, height: 'responsive', aspect: 1.7778, heightPx: 600, position: 'relative', x: 480, y: 300, radius: 0 });
  assert.equal('oceanTransparent' in c.globe, false);
});
test('v1 oceanTransparent migrates silently', () => {
  const notes = [];
  const c = G.sanitize({ version: 1, globe: { oceanTransparent: true } }, notes);
  assert.equal(c.ocean.mode, 'clear');
  assert.deepEqual(notes, []);
  assert.equal(G.sanitize({ globe: { oceanTransparent: false } }).ocean.mode, 'solid');
});
test('an explicit ocean.mode wins over the v1 key', () => {
  assert.equal(G.sanitize({ globe: { oceanTransparent: true }, ocean: { mode: 'solid' } }).ocean.mode, 'solid');
});
test('container values are clamped and enumerated', () => {
  const notes = [];
  const c = G.sanitize({ container: { width: 'fixed', widthPx: 99999, height: 'tall', radius: 7.6 } }, notes);
  assert.equal(c.container.width, 'fixed');
  assert.equal(c.container.widthPx, 4096);
  assert.equal(c.container.height, 'responsive');
  assert.equal(c.container.radius, 8);
  assert.equal(notes.length, 2);
});
test('meta survives', () => {
  assert.deepEqual(G.sanitize({ meta: { name: 'Night Lights', savedAt: '2026-12-08T10:00:00Z' } }).meta, { name: 'Night Lights', savedAt: '2026-12-08T10:00:00Z' });
});
test('sanitizeList fills, clamps, caps and fixes ids', () => {
  const schema = { cap: 2, idPrefix: 'ov', fields: {
    size: { type: 'number', def: 0.12, range: [0.02, 2, 0.01] },
    attach: { type: 'enum', def: 'screen', values: ['screen', 'ring'] },
    fill: { type: 'object', fields: { color: { type: 'color', def: '#FFFFFF' } } } } };
  const notes = [];
  const out = G.util.sanitizeList([{ id: 'ov-1', size: 9 }, { id: 'ov-1', attach: 'nope' }, 'junk', { }], schema, notes, 'overlays');
  assert.equal(out.length, 2);
  assert.deepEqual(out[0], { id: 'ov-1', size: 2, attach: 'screen', fill: { color: '#FFFFFF' } });
  assert.equal(out[1].id, 'ov-2');
  assert.ok(notes.some(n => /overlays/.test(n)));
});
```

- [ ] **Step 2: Run them.** `node --test "tests/*.test.mjs"` fails: version is 1, and `ocean`, `container` and `util.sanitizeList` are undefined.
- [ ] **Step 3: Implement** the schema changes, `sanitizeList`, and the migration in `sanitize()`.
  - **Migration:** if `isObj(input.globe) && typeof input.globe.oceanTransparent === 'boolean'`, and `input.ocean?.mode` is absent, set `out.ocean.mode` to `'clear'` or `'solid'`. Leave `oceanTransparent` out of the "is not a setting" note.
  - **Version:** `out.version` is always 2.
  - **Ocean tween:** change it to `tween('ocean', c.ocean.mode === 'clear' ? 0 : 1, 0.3)`.
- [ ] **Step 4: Run the tests.** `node --test "tests/*.test.mjs"` passes, with 7 tests.
- [ ] **Step 5: Commit.** `git commit -am "feat(engine): config v2 schema, v1 migration, sanitizeList"`

---

### Task 3: Container sizing and fixed position (engine)

**Files:**
- Modify: `index.html`, `#globe-engine`:
  - `create()` options and the state (around lines 1422-1493)
  - `draw()` layout (around lines 2028-2033)
  - `reconcile()` (around line 2312)
  - `destroy()` (around line 2386)
- Modify: `index.html`, `#globe-app`: the `G.create(...)` call (around line 3501), to pass `sizing: 'none'`

**Interfaces:**
- Consumes: `cfg.container` (Task 2).
- Produces:
  - **The option `sizing: 'config' | 'none'`** (default `'config'`). With `'config'`, `create()` applies the container to the element it was given (the host, or the bare canvas):
    - Fixed width sets `style.width = widthPx + 'px'`.
    - Fixed height sets `style.height = heightPx + 'px'`.
    - Aspect height sets `style.aspectRatio = String(aspect)` and `style.height = 'auto'`.
    - `radius > 0` with a Solid background sets `style.borderRadius = radius + 'px'` and `style.overflow = 'hidden'`.
    - Responsive restores whatever inline values were there before `create()`.
    - It is re-applied in `reconcile()` when `container` or `globe.backgroundTransparent` changes, and restored on `destroy()`.
  - **Fixed position:** with `container.position === 'fixed'`, `draw()` uses `cx = il + x * dpr` and `cy = H - (it + y * dpr)`, with no clamping. Relative mode is unchanged.

- [ ] **Step 1: Write the browser check (expected to fail).**
  - With Playwright, call `browser_navigate` to the designer, then `browser_evaluate`:
    ```js
    () => { const d = document.createElement('div'); document.body.append(d);
      const g = AnimatedGlobe.create(d, { container: { width: 'fixed', widthPx: 400, height: 'aspect', aspect: 2, radius: 12 } });
      const r = d.getBoundingClientRect(), s = getComputedStyle(d);
      const out = { w: Math.round(r.width), h: Math.round(r.height), radius: s.borderRadius };
      g.update({ container: { width: 'responsive', height: 'responsive', radius: 0 } });
      out.after = d.style.width + '|' + d.style.aspectRatio + '|' + d.style.borderRadius;
      g.destroy(); d.remove(); return out; }
    ```
  - Expected before implementing: `w` is not 400.
- [ ] **Step 2: Implement** `applySize()` inside `create()`, the fixed-position branch in `draw()`, and the designer's `sizing: 'none'`.
- [ ] **Step 3: Rerun the check.**
  - Expected: `{ w: 400, h: 200, radius: '12px', after: '||' }`.
  - Then, in the designer, `browser_evaluate` with `() => { globe.update({ container: { position: 'fixed', x: -300, y: 5000 } }); return globe.getStats().status; }` must return `'ready'` with no console errors (`browser_console_messages`). This covers Review Focus 5.
- [ ] **Step 4: Run the logic tests.** `node --test "tests/*.test.mjs"` still passes.
- [ ] **Step 5: Commit.** `git commit -am "feat(engine): container sizing and fixed position"`

---

### Task 4: The module hook and effective values (engine), and module-aware export

**Files:**
- Modify: `index.html`, `#globe-engine`:
  - `create()`, adding the module instances
  - `step()`/`frame()`
  - `draw()`, where it reads scale and position
  - `resize()`, `reconcile()`, `destroy()`
  - `API`
- Modify: `index.html`, `#globe-app`: `engineSource()` (around line 3271) and its three callers (the `engine` export, `pageText`, `downloadKit`)
- Test: `tests/engine.test.mjs`

**Interfaces:**
- Produces:
  - **`AnimatedGlobe.use(mod) → AnimatedGlobe`**
    - `mod = { name: string, init(ctx) → instance }`.
    - Registering the same `name` twice replaces the earlier module.
    - `AnimatedGlobe.modules()` returns the registered names in registration order.
  - **`instance` hooks** (all optional), each called inside a try/catch that logs once per hook:
    - `frame(dt) → boolean` (true means keep animating)
    - `draw(gl)`, called after arcs, before `bindVertexArray(null)`
    - `reconcile(prev, cfg)`
    - `resize()`
    - `destroy()`
  - **`ctx`:**
    - `host`, `canvas`, `gl`
    - `config()`, which returns the live `cfg` (read-only by convention)
    - `state()`, which returns `{ cx, cy, R, dpr, W, H, rot: number[9], sunView: number[3], lat, lon, nowS, still: boolean }`
    - `override(path: string, value)`, where `undefined` clears it
    - `wake()`
  - **Effective values:**
    - The core reads `eff(path)` (override, otherwise `cfg`) for `globe.scale`, `globe.offsetX`, `globe.offsetY`, `container.x` and `container.y`.
    - `getConfig()` never includes overrides.
  - **Designer export:**
    - `const MODULE_BLOCKS = []` holds entries `{ id: string, uses(c) → boolean }`. It is empty in phase 1.
    - `engineSource(c)` returns the `#globe-engine` text plus, for each block whose `uses(c)` is true, a newline and that block's text.

- [ ] **Step 1: Write the failing Node test**

```js
test('use() registers modules by name', () => {
  const H = loadBlock('globe-engine', 'AnimatedGlobe');
  H.use({ name: 'a', init: () => ({}) }).use({ name: 'b', init: () => ({}) }).use({ name: 'a', init: () => ({}) });
  assert.deepEqual(H.modules(), ['a', 'b']);
});
```

- [ ] **Step 2: Run it.** It fails, because `H.use` is not a function.
- [ ] **Step 3: Implement** the registry, `ctx`, `eff()`, the hook calls and `MODULE_BLOCKS`/`engineSource(c)`.
- [ ] **Step 4: Run it.** `node --test "tests/*.test.mjs"` passes.
- [ ] **Step 5: Browser check of the lifecycle and overrides.**
  - In the designer, `browser_evaluate`:
    ```js
    () => { const log = []; AnimatedGlobe.use({ name: 't', init(ctx) { log.push('init');
        return { frame() { log.push('frame'); return false; }, destroy() { log.push('destroy'); }, _ctx: ctx }; } });
      const d = document.createElement('div'); d.style.cssText = 'width:300px;height:300px'; document.body.append(d);
      const g = AnimatedGlobe.create(d, {});
      return new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => {
        const before = g.getConfig().globe.scale; g.destroy(); d.remove();
        r({ log: [...new Set(log)], before }); }))); }
    ```
  - Expected: `{ log: ['init', 'frame', 'destroy'], before: 0.9 }`.
- [ ] **Step 6: Check the export size.** In the designer, `browser_evaluate` `() => engineSource(globe.getConfig()).length` and compare it with the length of `#globe-engine` before this phase (about 102 KB). It must be at most about 112 KB.
- [ ] **Step 7: Commit.** `git commit -am "feat(engine): module hook, effective values, module-aware export"`

---

### Task 5: `#globe-lib`: link encoding and wrapper CSS, with the app switched over

**Files:**
- Modify: `index.html`. Add `<script id="globe-lib">` between `#globe-engine` and `#globe-app`.
- Modify: `index.html`, `#globe-app`:
  - Remove `diff` (around lines 3166-3174).
  - `readLink` and `writeLink` call into the lib.
  - `onView` (around line 3107).
  - `pageText` and `snippetText` (around lines 3284-3310).
  - `promptText` (around line 3311), the notes about background and size.
- Test: `tests/lib.test.mjs`

**Interfaces:**
- Produces, on `window.GlobeLib`:
  - **`diffConfig(a, b) → object`:** per-section key diff, as today's `diff()`. Array values and nested objects are compared with `JSON.stringify`.
  - **`encodeLink(obj) → string`:** `'#c=' + base64url(UTF-8 JSON)`, or `''` for `{}`.
  - **`decodeLink(hash) → object | null`**
  - **`wrapperCss(c) → string`:** the declarations for the embed's container element:
    - Width: `width: 100%` (responsive) or `width: ${widthPx}px` (fixed).
    - Height: `height: 100vh` (responsive), `aspect-ratio: ${aspect}` (aspect) or `height: ${heightPx}px` (fixed).
    - Plus `border-radius: ${radius}px; overflow: hidden` when `radius > 0` and the background is Solid.
    - Declarations are joined with `'; '`.
- The app uses `wrapperCss` in `snippetText` (the `style=` attribute) and in `pageText` (`#globe { … }`). In `pageText`, a responsive width and height keep today's `position: fixed; inset: 0`. Otherwise the page centers the box with `body { display: grid; place-items: center }`.
- In `promptText`, the sentence about the size reflects the modes. "Fixed 960 × 600 px", "full width, 16:9 aspect ratio" and "fills its container" are the three shapes.

- [ ] **Step 1: Write the failing tests** in `tests/lib.test.mjs`. Load it with `loadBlock('globe-lib', 'GlobeLib', ['globe-engine'])`. Use `G.sanitize` from the engine to build configs.

```js
test('link round-trips, including arrays and unicode', () => {
  const d = { globe: { scale: 1.2 }, meta: { name: 'Café' }, overlays: [{ id: 'ov-1' }] };
  assert.deepEqual(L.decodeLink(L.encodeLink(d)), d);
  assert.equal(L.encodeLink({}), '');
  assert.equal(L.decodeLink('#c=%%%'), null);
});
test('diffConfig compares arrays by value', () => {
  const a = { overlays: [{ id: 'x' }], globe: { scale: 1 } }, b = { overlays: [{ id: 'x' }], globe: { scale: 1 } };
  assert.deepEqual(L.diffConfig(a, b), {});
  assert.deepEqual(L.diffConfig({ overlays: [{ id: 'y' }], globe: { scale: 1 } }, b), { overlays: [{ id: 'y' }] });
});
test('a v1 link still loads', () => {
  const v1 = L.encodeLink({ globe: { oceanTransparent: true, scale: 1.1 } });
  const c = G.sanitize(L.decodeLink(v1));
  assert.equal(c.ocean.mode, 'clear'); assert.equal(c.globe.scale, 1.1);
});
test('wrapperCss covers the three shapes', () => {
  assert.equal(L.wrapperCss(G.sanitize({})), 'width: 100%; height: 100vh');
  assert.equal(L.wrapperCss(G.sanitize({ container: { width: 'fixed', widthPx: 960, height: 'fixed', heightPx: 600, radius: 12 } })),
    'width: 960px; height: 600px; border-radius: 12px; overflow: hidden');
  assert.equal(L.wrapperCss(G.sanitize({ container: { height: 'aspect', aspect: 1.7778, radius: 12 }, globe: { backgroundTransparent: true } })),
    'width: 100%; aspect-ratio: 1.7778');
});
```

- [ ] **Step 2: Run them.** They fail, because there is no `globe-lib` block.
- [ ] **Step 3: Implement** the block and switch the app to `GlobeLib`.
- [ ] **Step 4: Run them.** `node --test "tests/*.test.mjs"` passes.
- [ ] **Step 5: Browser check.**
  - Open the designer at `index.html#c=` plus a v1 hash encoded as above. `browser_evaluate` `() => globe.getConfig().ocean.mode` returns `'clear'`.
  - Change Scale in the panel, reload, and the value persists.
  - Open Export, then the Embed snippet tab. The snippet contains `width: 100%; height: 100vh`.
- [ ] **Step 6: Commit.** `git commit -am "feat: globe-lib block for link and wrapper CSS"`

---

### Task 6: Panel: Container and background, Ocean, preview behind, stage frames

**Files:**
- Modify: `index.html` CSS: the stage rules (around lines 45-56). Add `.stage-frame`, `.stage.is-sample`, and the stage toolbar.
- Modify: `index.html` markup: `<main class="stage">` (around line 350). Wrap the canvas in `<div class="stage-frame" id="stage-frame">`, and add `<div class="stage-tools" id="stage-tools">`.
- Modify: `index.html`, `#globe-app`:
  - `buildPanel()`, the Globe section (around lines 2931-2950)
  - a new section after Globe
  - `refresh()` (around line 2617)
  - `layout()` (around line 3122)
  - `randomize()`, which keeps working with `ocean.mode`

**Interfaces:**
- Consumes: `cfg.container`, `cfg.ocean.mode` (Task 2), and `sizing: 'none'` (Task 3).
- Produces:
  - **The Globe section's Ocean row:** `{ k: 'ocean.mode', label: 'Ocean', seg: [['solid', 'Solid'], ['clear', 'Clear']] }`. The color sub-row shows when `ocean.mode !== 'clear'`.
  - **The "Layout and background" sub-section is removed.** Fit, Position X and Position Y move to the new section.
  - **A new section, "Container and background"**, between Globe and Interaction. The state chip reads, for example, "Responsive" or "960 × 600". Rows, in order:
    1. **Background:** Solid | Clear (`globe.backgroundTransparent`). Its sub-rows:
       - Color (when Solid)
       - Corner radius (`container.radius`, when Solid)
       - **Preview behind:** Checkerboard | Sample page (when Clear). This is designer-only state, `let previewBehind = 'checker'`, and is not in the config.
    2. **Width:** Responsive | Fixed, with `container.widthPx` as a sub-row when Fixed.
    3. **Height:** Responsive | Aspect | Fixed.
       - Aspect shows a sub-row with a select (16:9 = 1.7778, 4:3 = 1.3333, 1:1 = 1, 21:9 = 2.3333, Custom) and a number field `container.aspect`, which appears when Custom.
       - Fixed shows a `container.heightPx` sub-row.
    4. **Position:** Relative | Fixed (`container.position`).
       - Relative shows Position X and Position Y (`globe.offsetX`/`offsetY`).
       - Fixed shows X and Y (`container.x`/`container.y`), with the slider limited to `[0, widthPx or 1600]` and `[0, heightPx or 1000]`.
    5. **Fit:** as today.
  - **The stage frame**, in `refresh()`:
    - When either dimension isn't responsive, `#stage-frame` gets the container's real px size. Aspect uses the stage width.
    - It is centred in the free stage area (the stage minus the panel insets).
    - It is scaled with `transform: scale(k)`, where `k = min(1, freeW / w, freeH / h)`.
    - A label below it reads `960 × 600 px` or `16:9`.
    - When the frame is active, the globe's inset is 0. In Fill mode, today's `setInset` is used.
    - When both dimensions are responsive, the frame is `inset: 0` with no transform, exactly as today.
  - **The stage toolbar** shows **Fill | Desktop | Tablet | Mobile** (`let deviceView = 'fill'`) only when both dimensions are responsive. Desktop, Tablet and Mobile size the frame to 1440×900, 834×1112 or 390×844 and scale it as above. This is designer-only state.
  - **Sample page:** `.stage.is-sample` paints a dummy hero (an h1 "Build something people remember", a paragraph and a button) in muted greys behind the frame, using CSS only.

- [ ] **Step 1: Browser check before implementing.** In the designer, `browser_snapshot`. It shows no "Container and background" section (the check fails).
- [ ] **Step 2: Implement** the rows, the stage frame, the toolbar and the sample page.
- [ ] **Step 3: Browser checks.**
  - Set Width to Fixed (960) and Height to Fixed (600), then `browser_evaluate` `() => { const r = document.getElementById('stage-frame').getBoundingClientRect(); return [Math.round(r.width / r.height * 100) / 100, globe.getStats().status]; }`. Expected: `[1.6, 'ready']`.
  - Set Background to Clear and Preview behind to Sample page, then `browser_take_screenshot`. The headline is visible behind the globe.
  - Set Height to Aspect, choose 21:9, and confirm the label reads `21:9`.
  - Set Width and Height to Responsive, then click Mobile. The frame's ratio is 390/844 ≈ 0.46.
  - Set Width to Fixed with `widthPx` 4000 on a 1280-wide window. The frame is scaled to fit, the label reads `4000 × …`, and there are no console errors (Review Focus 5).
  - Set Ocean to Clear. `globe.getConfig().ocean.mode === 'clear'`, and the color sub-row is hidden.
  - Click Randomize three times, with no console errors.
- [ ] **Step 4: Run the logic tests.** `node --test "tests/*.test.mjs"` passes.
- [ ] **Step 5: Commit.** `git commit -am "feat(designer): container and background section, stage frame, previews"`

---

### Task 7: Template storage logic (`GlobeLib.templateStore`)

**Files:**
- Modify: `index.html`, `#globe-lib`
- Create: `tests/fake-dir.mjs`
- Test: `tests/lib.test.mjs`

**Interfaces:**
- Consumes: `AnimatedGlobe.sanitize` (via `window.AnimatedGlobe` in the same context).
- Produces:
  - **`slugify(name) → string`:**
    - NFKD, then strip diacritics, then lowercase.
    - Runs of non-`[a-z0-9]` become `-`, with leading and trailing `-` trimmed.
    - At most 40 characters, with no trailing `-` after the cut.
    - `''` becomes `'template'`.
  - **`templateStore(root: DirHandle) → store`**, where `root` is the `animated.globe` folder and the store works inside `root/templates/` (created on the first write):
    - `list() → Promise<{ items: [{ slug, name, savedAt, config, preview: Blob | null }], errors: [{ slug, message }] }>`
      - Lists every subfolder containing `<slug>.config.json`, sorted by `savedAt`, newest first.
      - Invalid JSON, or JSON that isn't an object, goes to `errors` with the message "isn't valid JSON".
      - Folders without a config are ignored. `_themes.json` is not a folder and is ignored.
    - `save(config, name, preview: Blob | null, { overwrite: boolean }) → Promise<{ status: 'saved' | 'exists', slug }>`
      - Writes `<slug>.config.json` (`JSON.stringify(c, null, 2) + '\n'`, with `meta = { name, savedAt: new Date().toISOString() }`) and `<slug>.preview.png` when a preview is given.
      - When the folder exists and `overwrite` is false, it returns `'exists'` and writes nothing.
    - `remove(slug)` uses `removeEntry(slug, { recursive: true })`.
    - `rename(slug, newName) → Promise<{ status, slug }>` writes under the new slug, renaming the files to the new prefix and updating `meta.name`, then removes the old folder. It returns `'exists'` if the target is taken.
    - `duplicate(slug, newName)`, the same as rename but without removing the old folder.
    - `readThemes() → Promise<Array<{ id, name, colors }>>` reads `templates/_themes.json`, or returns `[]` if it is missing or invalid.
    - `writeThemes(list) → Promise<void>`
  - **`DirHandle`:** the subset of `FileSystemDirectoryHandle` that is used:
    - `getDirectoryHandle(name, { create })`
    - `getFileHandle(name, { create })`
    - `removeEntry(name, { recursive })`
    - `values()` (async iterator of `{ kind, name }` handles)
    - `getFile()` (on file handles, returning an object with `text()`, `arrayBuffer()` and `type`)
    - `createWritable()`, which returns `{ write(data), close() }`
  - **`tests/fake-dir.mjs`** exports `class FakeDir` implementing that subset in memory. `NotFoundError` is thrown as a `DOMException`-like `{ name: 'NotFoundError' }`.

- [ ] **Step 1: Write the failing tests**

```js
import { FakeDir } from './fake-dir.mjs';
test('slugify', () => {
  assert.equal(L.slugify('Night Lights'), 'night-lights');
  assert.equal(L.slugify('  Café — Noir!  '), 'cafe-noir');
  assert.equal(L.slugify('!!!'), 'template');
  assert.equal(L.slugify('日本'), 'template');
  assert.equal(L.slugify('a'.repeat(39) + ' b'), 'a'.repeat(39));
});
test('save, list and overwrite guard', async () => {
  const root = new FakeDir(), s = L.templateStore(root), c = G.sanitize({ globe: { scale: 1.1 } });
  assert.deepEqual(await s.save(c, 'Night Lights', null, { overwrite: false }), { status: 'saved', slug: 'night-lights' });
  assert.deepEqual(await s.save(c, 'night-lights', null, { overwrite: false }), { status: 'exists', slug: 'night-lights' });
  const { items, errors } = await s.list();
  assert.equal(items.length, 1); assert.equal(items[0].name, 'Night Lights'); assert.equal(items[0].config.globe.scale, 1.1);
  assert.deepEqual(errors, []);
  assert.ok(root.has('templates/night-lights/night-lights.config.json'));
});
test('a corrupt template is reported, the rest still list', async () => {
  const root = new FakeDir(), s = L.templateStore(root);
  await s.save(G.sanitize({}), 'Good', null, { overwrite: false });
  root.put('templates/broken/broken.config.json', '{ nope');
  const { items, errors } = await s.list();
  assert.deepEqual(items.map(i => i.slug), ['good']);
  assert.deepEqual(errors.map(e => e.slug), ['broken']);
});
test('rename moves files to the new prefix', async () => {
  const root = new FakeDir(), s = L.templateStore(root);
  await s.save(G.sanitize({}), 'Old', null, { overwrite: false });
  assert.deepEqual(await s.rename('old', 'New Name'), { status: 'saved', slug: 'new-name' });
  assert.ok(root.has('templates/new-name/new-name.config.json'));
  assert.equal(root.has('templates/old/old.config.json'), false);
  assert.equal((await s.list()).items[0].name, 'New Name');
});
test('themes file round-trips and tolerates junk', async () => {
  const root = new FakeDir(), s = L.templateStore(root);
  assert.deepEqual(await s.readThemes(), []);
  await s.writeThemes([{ id: 'Mine', name: 'Mine', colors: { background: '#000000' } }]);
  assert.equal((await s.readThemes())[0].name, 'Mine');
  root.put('templates/_themes.json', 'garbage');
  assert.deepEqual(await s.readThemes(), []);
});
```

- [ ] **Step 2: Run them.** They fail, because `L.slugify` is not a function.
- [ ] **Step 3: Implement** `FakeDir` (with `has(path)` and `put(path, text)` test helpers), `slugify` and `templateStore`.
- [ ] **Step 4: Run them.** `node --test "tests/*.test.mjs"` passes.
- [ ] **Step 5: Commit.** `git commit -am "feat(lib): template storage over a directory handle"`

---

### Task 8: Templates UI, folder access, fallback and saved themes

**Files:**
- Modify: `index.html` markup: add `<dialog id="dlg-template">` next to the other dialogs (around line 396).
- Modify: `index.html` CSS: add the template grid, the cards and the ⋯ menu, reusing the `.themes` and `.btn` styling.
- Modify: `index.html`, `#globe-app`:
  - A new `templatesSection()` called first in `buildPanel()`.
  - `saveThemeRow` (around line 2775), which persists through the store.
  - The start-up code (around line 3499).

**Interfaces:**
- Consumes: `GlobeLib.templateStore`, `GlobeLib.slugify` (Task 7), `globe.snapshot(cb)` and `replaceConfig(next, o)`.
- Produces, in the app:
  - **`folder`,** an object:
    - `get() → Promise<DirHandle | null>`: the handle from IndexedDB (database `animated-globe`, store `handles`, key `root`).
    - `connect() → Promise<DirHandle | null>`: `showDirectoryPicker({ id: 'animated-globe', mode: 'readwrite' })`. If the chosen folder has no `index.html`, it asks "This folder has no index.html. Use it anyway?". It stores the handle.
    - `ensure() → Promise<DirHandle | null>`: `queryPermission`, then `requestPermission({ mode: 'readwrite' })`. It returns `null` when permission is denied.
  - **The Templates section:**
    - Built-in tiles are rendered by `renderTemplates()`, with Yours shown after `list()`.
    - **Save template** opens `#dlg-template`:
      - It has a name field (`maxlength` 40) and a live "Saves to templates\\{slug}\\" hint.
      - Its actions are Cancel and Save.
      - On `'exists'`, the dialog shows the line `"{slug}" already exists.` with a Replace button.
    - **Open template** appears only in fallback mode. It is a multi-file input accepting `.json` and `.png`. It reads the `.config.json` through `G.sanitize` and applies it.
    - Each card in Yours has a ⋯ menu with Rename, Duplicate and Delete. Delete asks first with "Delete {name}? This removes its folder.".
    - Applying a template calls `replaceConfig(config, { transition: 400 })` and shows the toast `'{name} applied.'` with Undo.
  - **The fallback:**
    - It applies when `showDirectoryPicker` is missing or the user cancels the first connect.
    - Save downloads `{slug}.zip`, containing `templates/{slug}/{slug}.config.json` and `.preview.png`, through the existing `zip()` and `download()`.
    - A note in the section explains the fallback, using the exact text from Task 1, Step 5.
  - **Saved themes:** when a folder is connected, `saveThemeRow` appends to `readThemes()` and calls `writeThemes()`. The toast becomes "Saved "{id}" to templates\\_themes.json.". Themes are loaded into `userThemes` at start-up after `folder.get()`. Without a folder, today's behavior and copy stay.
  - **Error copy** (the toasts):
    - `Couldn't save {name}: {reason}.`
    - `{n} template(s) couldn't be read: {slugs}.`
    - `The templates folder isn't reachable any more.`, with a **Choose folder** action. This covers Review Focus 3.

- [ ] **Step 1: Browser check before implementing.** `browser_snapshot` shows no "Templates" section.
- [ ] **Step 2: Implement** the section, dialog, `folder`, fallback and themes persistence.
- [ ] **Step 3: Browser checks.**
  - **Fallback:** in the designer, `browser_evaluate` `() => { delete window.showDirectoryPicker; }`, then reload with that set by an init script, or call it before clicking. Then click Save template, enter "Night Lights" and Save. A download named `night-lights.zip` appears (`browser_network_requests` or the download event), and the toast confirms it.
  - **Connected path, with a stubbed handle:**
    - Expose `window.__fakeRoot`, an in-page `FakeDir` built by evaluating the `tests/fake-dir.mjs` source with `browser_evaluate`.
    - Stub it with `showDirectoryPicker = async () => __fakeRoot`, and add `queryPermission`/`requestPermission` returning `'granted'`.
    - Save "Night Lights". The card appears under Yours with a thumbnail.
    - Save "night lights" again. The dialog shows `"night-lights" already exists.` (Review Focus 1).
    - Rename it to "Dusk". The card name updates.
    - Put a corrupt `templates/broken/broken.config.json` into `__fakeRoot` and reopen the panel. The toast reads `1 template couldn't be read: broken.` (Review Focus 2).
    - Make `requestPermission` return `'denied'` and click Save. The toast reads "The templates folder isn't reachable any more." with Choose folder (Review Focus 3).
  - **Apply and Undo:** click a Yours card, then Undo. `globe.getConfig()` equals the config from before the click.
- [ ] **Step 4: Manual step for the user** (it can't be automated): in Edge or Chrome, open the designer, Save template "Night Lights", and choose the `animated.globe` folder. Confirm that `animated.globe\templates\night-lights\night-lights.config.json` and `.preview.png` exist, then reload and confirm the card is listed.
- [ ] **Step 5: Run the logic tests.** `node --test "tests/*.test.mjs"` passes.
- [ ] **Step 6: Commit.** `git commit -am "feat(designer): templates section, folder access, zip fallback, saved themes"`

---

### Task 9: Built-in templates

**Files:**
- Modify: `index.html`, `#globe-app`: add `BUILT_IN_TEMPLATES` beside `THEMES` (around line 2498), and render the Built-in group in `templatesSection()`.

**Interfaces:**
- Consumes: `THEMES`, `styleIcon(id)`, and `replaceConfig`.
- Produces:
  - **`BUILT_IN_TEMPLATES: Array<{ id, name, patch }>`.** Applying one calls `replaceConfig(G.sanitize(merge(clone(DEF), patch)), { transition: 400 })`. The four phase 1 entries:
    - `minimal-mono`, "Minimal Mono": theme `mono`, `dotsOutline`, density 0.9, dotSize 0.35, grid width 0.75, `preview: true`, speed 0.2.
    - `night-lights`, "Night Lights": theme `noir`, `dots`, light enabled, mode `time`, now true, `cityLights` true, ambient 0.08, softness 0.18, atmosphere on, intensity 0.8. (Phase 2 adds the shadow gradient `dusk`.)
    - `network`, "Network": theme `cyber`, `dots`, markers 60 with pulse, arcs enabled (count 14, loop), `preview: true`.
    - `blueprint`, "Blueprint": theme `blueprint`, `hatch` with hatchAngle 45, grid on, gridWidth 1, markers hidden.
  - **Thumbnails** (no WebGL): a 64×40 tile whose background is the theme's `background`. A circle filled with the theme's `ocean` contains `styleIcon(style)`, colored with the theme's `dots`. The tile reuses the `.theme`/`.tile` CSS.
  - **Saving from a built-in** sets the dialog's name field to "{name} copy". Built-ins have no ⋯ menu.

- [ ] **Step 1: Browser check before implementing.** `browser_snapshot` shows no "Built-in" group.
- [ ] **Step 2: Implement it.**
- [ ] **Step 3: Browser checks.**
  - Click each built-in in turn. After each, `browser_evaluate` `() => [globe.getConfig().land.style, globe.getStats().status]` matches the template (for example `['hatch', 'ready']` for Blueprint), with no console errors.
  - Undo restores the previous config.
  - `browser_take_screenshot` of the Templates section shows four distinct thumbnails.
- [ ] **Step 4: Commit.** `git commit -am "feat(designer): four built-in templates"`

---

### Task 10: Phase verification

**Files:** none changed, unless a check fails.

- [ ] **Step 1: Run the logic tests.** `node --test "tests/*.test.mjs"` passes. Report the test count.
- [ ] **Step 2: Round trips** (`browser_evaluate` in the designer):
  - Copy config, then Import gives an identical config. Build `JSON.stringify(globe.getConfig())`, import that text through `#import-code` and `importNow()`, and compare.
  - A share-link reload gives an identical config.
  - A v1 JSON `{ "globe": { "oceanTransparent": true } }` imports with no notes, and `ocean.mode === 'clear'`.
  - Template save, list and apply gives an identical config, apart from `meta`.
- [ ] **Step 3: Exports:**
  - Download the kit and open `globe.html` from it (`browser_navigate` to the extracted file).
  - There are no console errors, and with a fixed 960×600 container the box is 960×600.
  - The `animated-globe.js` size is at most about 112 KB.
- [ ] **Step 4: Failure states:**
  - Block the land URL (`browser_network_request` route abort for `world-atlas`) and reload. The designer's error notice shows with Try again.
  - The template error toasts were checked in Task 8.
- [ ] **Step 5: Accessibility sanity checks:**
  - The new section's rows are reachable by Tab.
  - The radio groups have `aria-label`s.
  - The dialog traps focus. The `<dialog>` default is enough, as long as `showModal()` is used.
- [ ] **Step 6: Update the memory note.** Phase 1 is shipped, and the export rule is now "core + `MODULE_BLOCKS` in use". The note is `C:\Users\SykesTravis\.claude\projects\C--Users-SykesTravis-PROJECTS-DESIGNS-animated-globe\memory\animated-globe-constraints.md`.
- [ ] **Step 7: Commit.** `git commit -am "chore: phase 1 verified"`
