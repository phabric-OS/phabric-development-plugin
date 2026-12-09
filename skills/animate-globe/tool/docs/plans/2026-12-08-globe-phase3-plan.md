# Globe Phase 3 Implementation Plan: overlays

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task by task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Text and logo overlays attached to the globe in three ways (Screen, Ring, Surface), with shared effect presets, web fonts, a strict SVG cleaner, a panel section to edit them, and exports, links and templates that carry them.

**Architecture:**
- **Core (`#globe-engine`), kept small:**
  - the overlay field table
  - `sanitize()` support for the `overlays` list
  - a hook through which a module registers the SVG cleaner
  - a one-time console note when overlays are present but the module is missing
  - two small additions to the module context: `options`, and a `restore` hook after context loss
- **`#globe-overlays`, a new block between `#globe-engine` and `#globe-lib`:**
  - registers itself with `AnimatedGlobe.use()`
  - holds the cleaner, the font table and loader, the SVG layer (Screen and Ring), the WebGL Surface pass, and pure helpers on `AnimatedGlobe.overlays.util` that are tested in Node
  - the export carries this block only when `overlays.length > 0`
- **`#globe-lib`:**
  - a hardened `stripComments` (deferred item M3 from phase 2)
  - logo helpers for links and templates
- **`#globe-app`:** the Overlays section, the overlay cards, and the export, link and template wiring.

**Tech Stack:**
- Plain ES2020, WebGL2 and SVG, with no dependencies.
- Fontsource woff2 files from jsDelivr, with pinned versions.
- `node:test` for logic.
- The Playwright MCP tools against `node tests/serve.mjs 8765` for browser checks.

**Spec:** `docs/specs/2026-12-08-globe-features-design.md`. Phase 3 covers:
- section 9
- sections 6.2 to 6.4 as they apply to overlays
- section 7.3 (logo files in templates)
- the Overlays entry in section 11
- the phase 3 items in section 12

## Global Constraints

- **One file:** a self-contained `index.html`. The only new files are dev-only, under `tests\`.
- **Engine independence:** the core and `#globe-overlays` stay dependency-free and never refer to the designer UI or to `#globe-lib`. `#globe-overlays` touches no DOM at load time; it only registers itself, so it loads in Node.
- **Settings:** every overlay field has a default and a range or enum in the core tables (spec 6.2), so Copy config, Import, the link and the exports keep round-tripping.
- **Size budget:** with no overlays and no timeline, the stripped exported `animated-globe.js` stays at most **112,728 characters**. The existing test in `tests/lib.test.mjs` enforces this. Core additions in Task 2 must fit in the roughly 3.7 K that is left, so the drawing code goes in the module.
- **Libraries:** fonts load only from `https://cdn.jsdelivr.net/npm/@fontsource/<pkg>@<exact version>/files/`. Use the latin subset only.
- **Safety:** an SVG reaches the page only after `cleanSvg`. Every logo is drawn as an isolated image document (`<image href="data:image/svg+xml,…">` or `Image`), never as inline markup. Text always goes in through `textContent` or `fillText`, never as HTML.
- **Clear errors:** a failed font, a bad or oversized logo, a missing logo file and a failed font download for offline export each show a readable message. Nothing rejects unhandled.
- **Restrained look:**
  - Use the existing row helpers and CSS, 8px spacing.
  - Cards follow the template card pattern (⋯ menu).
  - Rows appear only when they apply.
- **Copy style:** plain sentences, no exclamation marks.
- **Motion:** the ring's own spin holds still whenever the globe holds still (`state().still`: Preview off and not hovered, or reduced motion).
- **No git:** the project is not a repository, so there are no commit steps.

## Review Focus

1. **Two globes on one page, and destroy then re-create** (SPA remounts, and the designer's lent canvas).
   - Expected: no shared SVG ids between layers.
   - Expected: `destroy()` removes only its own layer and puts back the canvas's own `aria-label`.
   - Expected: font faces are added once.
   - (Task 5: `two-globes`, `destroy-cleans`.)
2. **A host that is transformed or offset:** the designer's Tablet frame is scaled by a CSS transform, and the canvas may not sit at the host's 0,0.
   - Expected: overlays stay registered with the globe within 2 px.
   - (Task 9: `frame-align`.)
3. **Text that looks like markup, or is in a script the latin font lacks** (`<b>&amp;</b>`, `東京`, emoji).
   - Expected: it is drawn literally, unsupported glyphs come from the fallback stack, and a Surface raster still succeeds.
   - (Task 5: `literal-text`. Task 8: `surface-cjk`.)
4. **A 150 KB logo while a slider is dragged.**
   - Expected: no re-cleaning of the same string.
   - Expected: no rebuild of the SVG layer when only the view moves.
   - (Task 3: `cleaner-cache`. Task 5: `no-rebuild-on-move`.)
5. **Context loss, and a font that fails, mid-session.**
   - Expected: Surface textures come back after restore.
   - Expected: a failed font leaves no unhandled rejection, and the Surface raster is redrawn with the fallback stack.
   - (Task 8: `surface-context-loss`. Task 4: `font-fail`.)

## Calls this plan makes (for the user to check)

1. **Logos are isolated images.** Each logo is drawn as its own SVG image document. That rules out id and `<style>` clashes between logos, so the per-logo id and selector prefixing in spec 9.6 is not needed. The cleaner stays idempotent as a result.
2. **One texture per Surface overlay**, at most 12, instead of one shared atlas.
3. **`distance` ranges by mode.** `sanitize` clamps `distance` to `[0, 3]`. The module and the panel apply the per-mode range: screen `[0, 3]`, ring `[0.8, 3]`, surface `[0, 0.5]`.
4. **Switching attach mode resets `distance`** to that mode's default (screen 1.25, ring 1.25, surface 0.02) when the current value falls outside the new mode's range.
5. **Ring text is centred on `angle`.** The text reads upright on the side `angle` points to: clockwise when `0 < angle < 180`, otherwise counterclockwise.
6. **Angle and rotation directions.** `angle` is measured counterclockwise from the right, so 90 is above. A positive `rotation` turns counterclockwise. Text size is the cap height, using one cap-height ratio of 0.7 for every font.
7. **Self-hosting fonts.** `options.fontUrls` is a base URL string; the files keep their Fontsource names. The offline export passes `options.fontData` (file key → data URL).
8. **Template thumbnails show Surface overlays only**, because Screen and Ring overlays are DOM and not part of `snapshot()`.
9. **Deleting an overlay** gives an Undo toast instead of a confirm dialog.
10. **Title case** capitalizes the first letter of each word and leaves the other letters as typed.
11. **Phase-2 item M3** is fixed with exact fixture tests plus a compile check of every block, not an acorn dev dependency.

---

## File structure

| Path | Responsibility |
|---|---|
| `index.html`: `#globe-engine` | `OVERLAY` defaults, overlay `RANGES`/`ENUMS`, `FONT_IDS`, `fieldsOf()`, list handling and the logo pass in `sanitize()`, `use()` modules may carry `cleanSvg`, the missing-module note, `ctx.options`, `hook('restore')` |
| `index.html`: `#globe-overlays` (new) | Module registration, `cleanSvg`/`cleanReport`, `FONTS` and the loader, the SVG layer, ring geometry, effects, the Surface GL pass, `AnimatedGlobe.overlays.util` |
| `index.html`: `#globe-lib` | `stripComments` fixes, `stripLogos`, `splitLogos`, `joinLogos`, and the template store reading and writing logo files |
| `index.html`: `#globe-app` | The Overlays section and cards, `MODULE_BLOCKS`, the prompt section, offline fonts, link toast, template zip and open |
| `tests/engine.test.mjs`, `tests/lib.test.mjs` | New Node cases |
| `tests/overlays.test.mjs` (new) | Node cases for `AnimatedGlobe.overlays.util`, loading engine + overlays with `loadBlock('globe-overlays', 'AnimatedGlobe', ['globe-engine'])` |
| `tests/overlays.browser.mjs` (new, dev-only) | Named in-page checks and `run(names) → Promise<{ pass: number, fail: { name, message }[] }>`. It reuses `tests/pixels.mjs` |

**Commands:**
- **Logic tests:** `node --test "tests/*.test.mjs"` from the project folder. 34 pass today.
- **Browser checks:**
  - Start `node tests/serve.mjs 8765` and open `http://localhost:8765/`.
  - Evaluate `(await import('/tests/overlays.browser.mjs?v=N')).run([...names])`, raising `N` after each edit to the file.
  - "PASS" means `fail` is empty.
  - Hash-only navigation does not reload the page: use `page.reload()`.
  - Save screenshots under `.playwright-mcp\`.

---

### Task 1: Harden `stripComments` (phase-2 M3)

**Files:** Modify `index.html` `#globe-lib` `stripComments`. Test `tests/lib.test.mjs`.

**Interfaces:** Produces the same `stripComments(src) → string` with three fixes. Every later block (including `#globe-overlays`) goes through it.

- [ ] **Step 1: Write the failing tests** in `tests/lib.test.mjs`:

```js
test('stripComments keeps tokens apart and reads / after ++, --, if (…) and }', () => {
  const s = L.stripComments;
  assert.equal(s('a/*x*/b\n'), 'a b\n');
  assert.equal(s('i++ / 2 // half\n'), 'i++ / 2\n');
  assert.equal(s('n-- / 2 // half\n'), 'n-- / 2\n');
  assert.equal(s('if (ok) /[//]/.test(t)\n'), 'if (ok) /[//]/.test(t)\n');
  assert.equal(s('{}\n/[/*]/.test(t)\n'), '{}\n/[/*]/.test(t)\n');
  assert.equal(s('a = (b) / 2 // c\n'), 'a = (b) / 2\n');          // after an ordinary ")" it is still division
});
test('every block strips to code that compiles, and stripping twice changes nothing', () => {
  const ids = [...HTML.matchAll(/<script id="(globe-[a-z]+)">/g)].map(m => m[1]);   // HTML: readFileSync of index.html
  assert.ok(ids.length >= 4);
  for (const id of ids) {
    const once = L.stripComments(blockText(id));
    assert.doesNotThrow(() => new vm.Script(once), id);
    assert.equal(L.stripComments(once), once, id);
  }
});
```

- [ ] **Step 2: Run** `node --test "tests/*.test.mjs"`. Expected: the first test FAILS on the `i++`, `if (ok)` and `{}` cases and on `a b`. The second may pass; it is the guard for Task 3.
- [ ] **Step 3: Implement the three fixes in `stripComments`:**
  - **Mid-line comment between two tokens:** when the marker sits between two non-space characters, it becomes one space. Otherwise it becomes nothing.
  - **`++` and `--`:** consume both characters and set `last = 'x'`. A following `/` is then division.
  - **`)` and `}`:** keep a paren stack. A `(` right after `if`, `while`, `for` or `with` pushes `true`, and any other `(` pushes `false`. On `)`, pop; if the popped value was `true`, set `last = '{'` so a regex may follow. Any `}` in code sets `last = '{'`.
- [ ] **Step 4: Run** the tests. Expected: PASS, 36/36. The size-budget test still passes.

### Task 2: Core overlay schema, logo pass and module context

**Files:** Modify `index.html` `#globe-engine`: `DEFAULT_CONFIG`, `RANGES`, `INTEGERS`, `ENUMS`, a new `OVERLAY`, `FONT_IDS`, `fieldsOf`, `sanitize`, `use`, `initModules`, `onRestored`, `create` and `update`. Test `tests/engine.test.mjs`.

**Interfaces:**
- **Produces:**
  - `DEFAULT_CONFIG.overlays = []`
  - `API.OVERLAY`, a frozen default item: the spec 9.2 object without `id`, with `type: 'text'`, `name: 'Text'`, `svg: ''` and `font: 'inter'`
  - `ENUMS['overlays.font'] = FONT_IDS`
- **`FONT_IDS`**, 13 ids in this order: `system-sans`, `system-serif`, `system-mono`, `inter`, `dm-sans`, `manrope`, `space-grotesk`, `sora`, `archivo`, `bebas-neue`, `playfair-display`, `fraunces`, `jetbrains-mono`.
- **`RANGES`** (all `overlays.*`):
  - `distance [0,3,0.01]`, `angle [0,360,1]`, `tilt [0,80,1]`, `spinSpeed [-10,10,0.1]`
  - `lat [-90,90,0.1]`, `lon [-180,180,0.1]`, `rotation [-180,180,1]`
  - `size [0.02,2,0.01]`, `opacity [0,1,0.01]`, `weight [100,900,100]` (integer)
  - `letterSpacing [-0.2,1,0.01]`, `lineHeight [0.8,3,0.05]`
- **`ENUMS`** (all `overlays.*`):
  - `type [text,logo]`, `attach [screen,ring,surface]`, `follow [globe,custom,none]`
  - `align [left,center,right]`, `case [none,upper,lower,title]`, `color [original,mono,fill]`
  - `fill.kind [solid,theme,gradient]`, `fill.gradient GRADIENT_IDS`
  - `outline.preset [none,thin,bold,double]`, `glow.preset [none,soft,neon,under]`
- **String limits:** `overlays.text` 500 characters, `overlays.svg` 204,800 (200 × 1024), everything else 64.
- **`fieldsOf(def, path)`** builds the `checkField` specs:
  - `ENUMS[path]` gives an enum.
  - A number gives a number with `RANGES[path]` and `INTEGERS[path]`.
  - A boolean gives a bool.
  - A 7-character string starting with `#` gives a color.
  - Any other string gives a string with its limit.
  - An object recurses.
- **Modules may carry `cleanSvg(svg) → string`.** `sanitize` uses the first registered module that has one.
- **Module context:** `ctx.options` is the `create()` options. Modules may provide `restore()`, which is called after a context restore, once `initGL()` succeeds.
- **Logo pass in `sanitize`:**
  - Text items always get `svg: ''`, with no note.
  - A logo with no cleaner gets `svg: ''` and the note `"overlays[i].svg" needs the overlays module to be cleaned, so the logo was left out.`
  - A cleaner that throws gives `svg: ''` and the note `"overlays[i].svg" couldn't be cleaned and was left out.`
- **Missing-module note:** printed with `console.info` once per page, from `create()` and from `update()`, when `overlays.length > 0` and no module named `overlays` is registered. Text: `This globe has overlays, but the overlays module isn't loaded, so they aren't drawn.`

- [ ] **Step 1: Write the failing tests** in `tests/engine.test.mjs`. Use a fresh `loadBlock('globe-engine', 'AnimatedGlobe')` per test that registers a module.

```js
test('overlays default to [] and items fill from OVERLAY', () => {
  assert.deepEqual([...G.sanitize({}).overlays], []);
  const o = G.sanitize({ overlays: [{ text: 'Hi' }] }).overlays[0];
  assert.equal(o.id, 'ov-1'); assert.equal(o.type, 'text'); assert.equal(o.attach, 'screen');
  assert.equal(o.distance, 1.25); assert.equal(o.angle, 90); assert.equal(o.size, 0.12); assert.equal(o.text, 'Hi');
  assert.equal(o.font, 'inter'); assert.equal(o.weight, 600); assert.equal(o.svg, '');
  assert.deepEqual({ ...o.fill }, { kind: 'solid', color: '#FFFFFF', gradient: 'golden' });
  assert.deepEqual({ ...o.outline }, { preset: 'none', color: '#000000' });
  assert.deepEqual({ ...o.glow }, { preset: 'none', color: '#8FB8FF' });
});
test('overlay fields are clamped, checked and noted', () => {
  const notes = [], o = G.sanitize({ overlays: [{ size: 9, attach: 'orbit', weight: 650, bogus: 1,
    fill: { kind: 'paint', color: 'red', extra: 1 }, text: 'x'.repeat(501) }] }, notes).overlays[0];
  assert.equal(o.size, 2); assert.equal(o.attach, 'screen'); assert.equal(o.weight, 650);
  assert.equal(o.fill.kind, 'solid'); assert.equal(o.fill.color, '#FFFFFF'); assert.equal(o.text, 'Connected worldwide');
  for (const re of [/overlays\[0\]\.size/, /overlays\[0\]\.bogus/, /overlays\[0\]\.fill\.extra/, /overlays\[0\]\.text/]) assert.ok(notes.some(n => re.test(n)), String(re));
  assert.equal(G.sanitize({ overlays: [{ text: 'y'.repeat(500) }] }).overlays[0].text.length, 500);
});
test('at most 12 overlays, with unique ids', () => {
  const c = G.sanitize({ overlays: Array.from({ length: 14 }, () => ({ id: 'a' })) });
  assert.equal(c.overlays.length, 12); assert.equal(new Set(c.overlays.map(o => o.id)).size, 12);
});
test('logos: dropped without a cleaner, cleaned with one, text items never keep svg', () => {
  const G1 = loadBlock('globe-engine', 'AnimatedGlobe'), notes = [];
  assert.equal(G1.sanitize({ overlays: [{ type: 'logo', svg: '<svg/>' }] }, notes).overlays[0].svg, '');
  assert.ok(notes.some(n => /overlays module/.test(n)));
  assert.equal(G1.sanitize({ overlays: [{ type: 'text', svg: '<svg/>' }] }).overlays[0].svg, '');
  G1.use({ name: 'overlays', init() {}, cleanSvg: s => s.replace('<script>x</script>', '') });
  assert.equal(G1.sanitize({ overlays: [{ type: 'logo', svg: '<svg><script>x</script></svg>' }] }).overlays[0].svg, '<svg></svg>');
  const G2 = loadBlock('globe-engine', 'AnimatedGlobe'), n2 = [];
  G2.use({ name: 'overlays', init() {}, cleanSvg() { throw new Error('bad'); } });
  assert.equal(G2.sanitize({ overlays: [{ type: 'logo', svg: '<svg/>' }] }, n2).overlays[0].svg, '');
  assert.ok(n2.some(n => /couldn't be cleaned/.test(n)));
});
test('every numeric and enum overlay field has a table entry', () => {
  for (const k in G.OVERLAY) if (typeof G.OVERLAY[k] === 'number') assert.ok(G.RANGES['overlays.' + k], k);
  assert.equal(G.ENUMS['overlays.font'].length, 13); assert.equal(G.ENUMS['overlays.font'][3], 'inter');
});
```

- [ ] **Step 2: Run.** Expected: FAIL, because `overlays` is not a setting.
- [ ] **Step 3: Implement** the Interfaces above. Process the list in `sanitize` after the section loop with `sanitizeList(input.overlays, { cap: 12, idPrefix: 'ov', fields }, notes, 'overlays')`, then the logo pass. Build `fields` once at load time. Write the tables compactly, since the budget is tight.
- [ ] **Step 4: Run.** Expected: PASS. Note the stripped engine size printed by the budget test's message (temporarily log it) in the ledger. It must be ≤ 112,728.
- [ ] **Step 5: Browser check of the context additions.** This runs before `#globe-overlays` exists, so the missing-module note can show.
  - In the designer page, register a test module whose `init(ctx)` records `typeof ctx.options` and counts `restore()` calls.
  - Mount with `mountGlobe({ overlays: [{}] })`.
  - Lose and restore the context with `WEBGL_lose_context`.
  - Expected: `'object'`, a restore count of 1, and exactly one console info message with the missing-module text.

### Task 3: The `#globe-overlays` block and the SVG cleaner

**Files:**
- Modify `index.html`: add `<script id="globe-overlays">` directly after `#globe-engine`.
- Test: `tests/overlays.test.mjs` (new) and `tests/overlays.browser.mjs` (new; holds the cleaner checks).

**Interfaces:**
- **Produces:**
  - `AnimatedGlobe.use({ name: 'overlays', init, cleanSvg })`
  - `AnimatedGlobe.overlays = { cleanSvg(svg) → string, cleanReport(svg) → { svg, removed: { [label]: n }, warnings: string[], error: '' | 'too large' | 'not an SVG' }, summary(removed) → string, util: {} }`
- **Error results:** `cleanSvg` returns `''` on any error.
- **Cache:** results are memoized by input string (Map, at most 16 entries, oldest dropped). A cleaned output also maps to itself.
- **Removal labels**, in this order:
  - `script`
  - `event handler`
  - `embedded content` (foreignObject, iframe, embed, object)
  - `external link` (external or `javascript:` href/xlink:href, external `url()`, `@import`)
  - `animation` (SMIL elements, `@keyframes`, `animation*` declarations)
  - `editor metadata` (metadata, `sodipodi:*`, `inkscape:*`, `i:*`)
  - `image` (non-PNG/JPEG `<image>`)
  - `filter image` (feImage)
  - `unsupported element` (anything not on the allow-list; its content goes with it)
- **`summary`:** `'Removed: 1 script, 3 animations.'`. Plural adds `s`. An empty `removed` gives `''`.
- **Warnings (exact copy):**
  - `The logo has text in it. Convert text to outlines in your editor so it looks the same everywhere.`
  - `The logo holds a bitmap image, so it isn't fully vector.`
  - `Its filters may look different on the globe's surface.`
- **Kept elements:**
  - Spec 9.6: `svg g path rect circle ellipse line polyline polygon defs use linearGradient radialGradient stop clipPath mask symbol title desc style`
  - Text: `text tspan textPath`
  - `image` with a `data:image/png` or `data:image/jpeg` href
  - `filter` plus its primitives except `feImage`
- **Unwrapped:** `a` is removed and its children are kept.
- **`use`:** kept only with an internal `#id` href.
- **Attributes:** an allow-list of presentation and geometry attributes, plus the `id`, `class`, `style`, `xmlns*` and `xml:space` attributes. CSS in `style` elements and `style` attributes is filtered by the same rules.
- **Size checks:** `> 204,800` characters is `'too large'`. A parse error, or a root that isn't `svg`, is `'not an SVG'`.
- **Missing `viewBox`:** use `0 0 width height` when both are plain numbers. Otherwise, mount the cleaned result briefly in a hidden `<svg>` in `document.body` and use `getBBox()`.

- [ ] **Step 1: Write the failing tests.**
  - **`tests/overlays.test.mjs`:** loading `globe-overlays` after `globe-engine` in Node does not throw, `G.modules()` includes `'overlays'`, and `G.overlays.summary({ script: 1, animation: 3 })` is `'Removed: 1 script, 3 animations.'`.
  - **`tests/overlays.browser.mjs`:** create the file with `run(names)` and these checks:
    - `cleaner-hostile`: fixture with:
      - a `<script>` setting `window.__pwned`, an `onload`, a `foreignObject`
      - an `<image href="https://example.com/x.png">`, `<animate>`, `<set>`
      - `<style>@import url(https://x);@keyframes k{}</style>`, `<a href="javascript:alert(1)"><rect/></a>`
      - `<use href="https://x#y"/>`, `<use href="#ok"/>`, `sodipodi:namedview`, a `<pattern>`

      Expected:
      - none of `script, foreignObject, animate, set, a, pattern` remain
      - no attribute name starts with `on`, and the output contains neither `javascript:` nor `https://x`
      - the `rect` and `use[href="#ok"]` remain
      - `removed` is `{ script: 1, 'event handler': 1, 'embedded content': 1, 'external link': 3, animation: 3, 'editor metadata': 1, image: 1, 'unsupported element': 1 }`

      Counting rules behind those numbers:
      - Unwrapping an `a` that had an href counts as one `external link`.
      - The other two external links are `@import` and `use[href="https://x#y"]`.
      - The three animations are `animate`, `set` and `@keyframes`.
    - `cleaner-no-exec`: put the cleaned fixture in the page both inline and as an `<img>` data URL, wait 200 ms. Expected: `window.__pwned === undefined`.
    - `cleaner-idempotent`: `cleanSvg(cleanSvg(x)) === cleanSvg(x)` for the fixture and for a plain logo.
    - `cleaner-limits`: 204,801 characters gives `error === 'too large'`; `'<html/>'` and `'<svg'` give `'not an SVG'`.
    - `cleaner-viewbox`: `<svg width="100" height="50">` gives `viewBox="0 0 100 50"`. With no size, the viewBox comes from `getBBox()` of a `<rect x="10" y="20" width="30" height="40">` as `10 20 30 40`.
    - `cleaner-keeps`: a PNG data `<image>` is kept with the bitmap warning; `<text>` is kept with the text warning; `<filter><feImage/><feGaussianBlur/></filter>` keeps the filter and blur, removes `feImage`, and adds the filter warning.
    - `cleaner-cache`: wrap `DOMParser.prototype.parseFromString` with a counter. Clean a 150 KB generated logo twice. Expected: the counter rises by 1, not 2.
- [ ] **Step 2: Run** Node and the browser checks. Expected: FAIL (no block).
- [ ] **Step 3: Implement** the block skeleton (`init` returns `{}` for now) and the cleaner.
- [ ] **Step 4: Run.** Expected: Node passes, including Task 1's all-blocks check that now covers `globe-overlays`, and `run(['cleaner-hostile', 'cleaner-no-exec', 'cleaner-idempotent', 'cleaner-limits', 'cleaner-viewbox', 'cleaner-keeps', 'cleaner-cache'])` passes.

### Task 4: Fonts

**Files:** Modify `#globe-overlays`. Tests: `tests/overlays.test.mjs` and `tests/overlays.browser.mjs`.

**Interfaces:**
- **Produces `AnimatedGlobe.overlays.FONTS`**, frozen and ordered as `FONT_IDS`. Each entry is `{ id, name, kind: 'sans'|'serif'|'mono', pkg: string|null, version: string|null, weights: number[], italic: boolean }`.
- **System entries** have `pkg: null` and weights 100 to 900. Their stacks:
  - sans: `system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`
  - serif: `ui-serif, Georgia, "Times New Roman", serif`
  - mono: `ui-monospace, "SF Mono", Menlo, Consolas, monospace`

  Web fonts fall back to the stack of their `kind`.
- **`util.pickWeight(font, w) → number`:** the nearest weight the font has; a tie goes to the lower weight.
- **`util.fontFace(id, weight, italic, options) → { family, key, url, style, weight }`:**
  - `family` is `'"AG <name>", <stack>'` for web fonts and the stack for system fonts.
  - `key` is `<pkg>-latin-<weight>-<normal|italic>`, or `''` for system fonts. It uses `normal` when the font has no italic; the browser then slants it, while `style` stays `italic`.
  - `url` priority: `options.fontData[key]`, then `options.fontUrls + key + '.woff2'`, then `https://cdn.jsdelivr.net/npm/@fontsource/<pkg>@<version>/files/<key>.woff2`.
- **`util.fontsInUse(config, options) → { key, url }[]`:** unique, for text overlays with a web font.
- **`loadFont(face) → Promise<boolean>`** (on `AnimatedGlobe.overlays`):
  - uses the `FontFace` API and adds the face to `document.fonts` once per key
  - memoized
  - never rejects
  - `fontState(key) → 'loading' | 'ok' | 'failed'`
- **Weights to start from** (verify in Step 3):
  - Inter 100 to 900, italic
  - DM Sans 100 to 900, italic
  - Manrope 200 to 800
  - Space Grotesk 300 to 700
  - Sora 100 to 800
  - Archivo 100 to 900, italic
  - Bebas Neue 400
  - Playfair Display 400 to 900, italic
  - Fraunces 100 to 900, italic
  - JetBrains Mono 100 to 800, italic

- [ ] **Step 1: Write the failing tests.**
  - **Node (`tests/overlays.test.mjs`):**
    - FONTS ids equal `G.ENUMS['overlays.font']`.
    - Every web font has `version` matching `/^\d+\.\d+\.\d+$/`.
    - `pickWeight(bebas, 700) === 400`, `pickWeight(inter, 650) === 600`, `pickWeight(manrope, 100) === 200`.
    - `fontFace('inter', 600, false, {})`:
      - `.key === 'inter-latin-600-normal'`
      - its url is `https://cdn.jsdelivr.net/npm/@fontsource/inter@<v>/files/inter-latin-600-normal.woff2`
      - with `{ fontUrls: '/fonts/' }` the url is `/fonts/inter-latin-600-normal.woff2`
      - with `{ fontData: { 'inter-latin-600-normal': 'data:x' } }` the url is `'data:x'`
    - `fontFace('manrope', 400, true, {})`: `.key === 'manrope-latin-400-normal'` and `.style === 'italic'`.
    - `fontFace('system-serif', 400, false, {})`: `.key === ''` and the family starts with `ui-serif`.
    - `fontsInUse` returns one entry for two text overlays sharing Inter 600, and none for a logo or a system font.
  - **Browser:**
    - `font-load`: `loadFont(fontFace('inter', 600, false, {}))` resolves `true`, and `document.fonts.check('600 12px "AG Inter"')` is true.
    - `font-fail`: with `{ fontUrls: '/nope/' }` it resolves `false`, `fontState` is `'failed'`, and an `unhandledrejection` listener saw nothing.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Pin the versions.**
  - For each package, get the latest 5.x version from `https://data.jsdelivr.com/v1/packages/npm/@fontsource/<pkg>/resolved?specifier=5`.
  - Send a HEAD request to every listed weight's normal file, and to each italic file.
  - Drop any weight or italic that does not return 200, and write a ledger ruling for each one dropped.
  - Then implement the Interfaces.
- [ ] **Step 4: Run.** Expected: PASS for Node and for `run(['font-load', 'font-fail'])`.

### Task 5: The SVG layer and Screen overlays

**Files:** Modify `#globe-overlays`. Tests: `tests/overlays.test.mjs` and `tests/overlays.browser.mjs`.

**Interfaces:**
- **Consumes:** `ctx` from Task 2 (`host`, `canvas`, `config()`, `state()`, `options`, `wake`) and `fontFace` and `loadFont` from Task 4.
- **Produces these `util` helpers:**
  - **`distanceFor(ov) → number`:** the per-mode clamp from Calls 3.
  - **`screenPos(ov, s) → { x, y, r }`:** CSS px within the canvas box, with `s = { cx, cy, R, dpr, H }` from `state()`. The formulas:
    - `r = R/dpr`
    - `x = (cx + d·R·cos a)/dpr`
    - `y = (H − cy − d·R·sin a)/dpr`
  - **`caseText(text, mode) → string`.**
  - **`labelText(base, overlays) → string`:** `base`, ending in exactly one `.`, then the visible text overlays' texts joined by `'. '`. With no visible text it returns `base` unchanged.
- **The layer:**
  - `<svg data-globe-overlays aria-hidden="true">` inserted right after the canvas in `canvas.parentElement`, created the first time an overlay exists
  - style `position:absolute; pointer-events:none; overflow:visible`, with left, top, width and height from the canvas's `offsetLeft`, `offsetTop`, `offsetWidth` and `offsetHeight`
  - every id inside is prefixed `ag<instance>-`, where `instance` is a module-level counter
  - one group per overlay, in list order, so later cards draw on top (spec 9.1)
- **Text:**
  - a `<text>` element with font from `fontFace`, `font-size = size·r/0.7`, `font-weight`, `font-style`, `letter-spacing` in em, and `text-anchor` from `align`
  - one `<tspan>` per line, `dy` = `lineHeight` em, with the block centred vertically on the point
  - content set with `textContent` only
- **Logo:** an `<image>` whose href is the cleaned SVG as a data URL. Width is `size·r`, height comes from the viewBox aspect, and it is centred.
- **Transform:** `translate(x y) rotate(−rotation)` (positive is counterclockwise). The group's `opacity` is set, and hidden overlays are not drawn.
- **Updates:**
  - `reconcile` rebuilds only the overlays whose JSON or effective colors changed.
  - The core's `draw` hook moves the layer and updates transforms when `cx, cy, R, dpr, W, H` or the spin values change, without rebuilding nodes.
  - `resize` moves the layer.
  - `destroy` removes the layer and restores the canvas's original `aria-label`.
- **Accessibility:** `aria-label` becomes `labelText(original, overlays)` on every reconcile.

- [ ] **Step 1: Write the failing tests.**
  - **Node:**
    - `screenPos({ distance: 1.25, angle: 90, attach: 'screen' }, { cx: 200, cy: 150, R: 100, dpr: 2, H: 300 })` is `{ x: 100, y: 12.5, r: 50 }`; angle 0 and distance 1 give `{ x: 150, y: 75, r: 50 }`.
    - `distanceFor` of a surface overlay at 1.25 is 0.5, and of a ring at 0.5 is 0.8.
    - `caseText('hello wide wOrld', 'title') === 'Hello Wide WOrld'`, plus upper, lower and none.
    - `labelText('Interactive globe', [visible 'A', hidden 'B', a logo]) === 'Interactive globe. A'`, and a base already ending in `.` gets no second one.
  - **Browser** (mount with `pixels.mountGlobe`; the globe centre is the box centre; read `r` from `getStats().radius`):
    - `screen-place`: a text overlay at distance 1.25, angle 90 has its `<text>` bbox centre within 2 px of `(200, 200 − 1.25·r)`.
    - `screen-layer`: the layer exists, has `aria-hidden="true"`, its `previousElementSibling` is the canvas, and its `pointer-events` is `none`.
    - `aria`: the canvas label is `'Interactive globe. Connected worldwide'`.
    - `literal-text`: text `'<b>&amp;</b>'` is the exact `textContent`, and there is no `b` element.
    - `logo-screen`: a logo at size 0.5 has an `<image>` with width `0.5·r` (±0.5).
    - `two-globes`: two mounts, then destroy the first. The second layer remains, the first is gone, the two id sets didn't intersect, and the second's aria label is unchanged.
    - `destroy-cleans`: after `destroy()` on a lent canvas, the canvas's original `aria-label` is back.
    - `no-rebuild-on-move`: keep a reference to the overlay's `<text>`, `update({ globe: { latitude: 10 } })`, wait 2 frames. Expected: it is the same node, still connected.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run.** Expected: PASS for all eight checks and Node.

### Task 6: Ring overlays

**Files:** Modify `#globe-overlays`. Tests: `tests/overlays.test.mjs` and `tests/overlays.browser.mjs`.

**Interfaces:**
- **Produces these `util` helpers:**
  - **`spinStep(ov, dt, still) → degrees`:** `spinSpeed·6·dt` for `follow: 'custom'` while not still, otherwise 0.
  - **`ringSpin(ov, lon, acc) → degrees`:** `'globe'` gives `−lon`, `'custom'` gives `acc`, `'none'` gives 0.
  - **`ringGeom(ov, s, spin) → { cx, cy, rx, ry, upper, sweep, d }`**, in CSS px:
    - `rx = distanceFor(ov)·R/dpr`, `ry = rx·cos(tilt)`, and `point(θ) = (cx + rx cos θ, cy − ry sin θ)`.
    - `upper = 0 < angle < 180`, and `sweep = upper ? 1 : 0`.
    - `θ0 = angle + spin + 180`.
    - `d = M point(θ0) A rx ry 0 1 sweep point(θ0+180) A rx ry 0 1 sweep point(θ0+360)`, with numbers through `+v.toFixed(2)`, in the form `M100 137.5A62.5 62.5 0 1 1 100 12.5A…`.
  - **`repeatText(text, unitPx, circPx) → string`:** `(text + ' · ')` repeated `max(1, floor(circPx/unitPx))` times.
- **Rendering:**
  - Text goes on a `<textPath>` over the path, with `startOffset="50%"` and `text-anchor="middle"`. Line breaks become spaces.
  - With `repeat`, the text is `repeatText` of the measured unit (Canvas2D `measureText` with the same font) and `textLength` = the path length, with `lengthAdjust="spacing"`.
  - A logo sits at `point(angle + spin)`, upright.
  - When `tilt > 0`, the content is drawn twice:
    - a front copy clipped to `y ≥ cy`
    - a back copy clipped to `y < cy`, under a luminance mask: a white rect, plus the globe disc `(cx, cy, R/dpr)` filled with the gray whose level is `globe.backside`
  - When `tilt === 0`, there is one unclipped copy.
- **Spin:** the accumulated spin lives per overlay in the module. The `frame(dt)` hook adds `spinStep` and returns `true` while any ring spins, which keeps the loop running.

- [ ] **Step 1: Write the failing tests.**
  - **Node:**
    - `ringGeom({ attach: 'ring', distance: 1.25, angle: 90, tilt: 0 }, { cx: 200, cy: 150, R: 100, dpr: 2, H: 300 }, 0).d === 'M100 137.5A62.5 62.5 0 1 1 100 12.5A62.5 62.5 0 1 1 100 137.5'`.
    - Tilt 60 gives `ry === 31.25`. Angle 270 gives `sweep === 0`.
    - `ringSpin` for globe with lon 30 is −30.
    - `spinStep` for custom 10 over 0.5 s is 30, and 0 when still.
    - `repeatText('AB', 10, 95)` is `'AB · '` nine times.
  - **Browser:**
    - `ring-path`: the textPath's path `d` equals `ringGeom` for the live state.
    - `ring-back-mask`: with tilt 60 there are two clipped copies and only the back one has a `mask`; with tilt 0 there is one copy and no mask.
    - `ring-spin`: with preview on, custom spin 10 and 1 s waited, the path start moved by about 60° (±15°).
    - `ring-still`: with `page.emulateMedia({ reducedMotion: 'reduce' })` and the same setup, the path `d` doesn't change over 1 s.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run.** Expected: PASS.

### Task 7: Effects

**Files:** Modify `#globe-overlays`. Tests: `tests/overlays.test.mjs` and `tests/overlays.browser.mjs`.

**Interfaces:**
- **Produces `util.effects(ov, colors, em) → { fill: { color } | { stops } | null, strokes: { width, color, cut }[], glows: { blur, dy, alpha, color }[] }`**, all in px. It is shared by the SVG layer and the Surface raster.
- **`em`:**
  - for text, the font size in px
  - for a logo, `0.25 × min(width, height)` in px
- **Fill:**
  - `solid` uses `fill.color`.
  - `theme` uses `colors.dots`.
  - `gradient` uses `AnimatedGlobe.util.gradientStops(fill.gradient, colors, 'light')`.
- **Logos:**
  - `color: 'original'` gives `fill: null`.
  - `color: 'mono'` gives `{ color: fill.color }`.
  - `color: 'fill'` uses the fill preset.
  - `double` acts as `thin`.
- **Strokes,** outermost first (widths ×em):
  - thin: `[0.08]`
  - bold: `[0.18]`
  - double: `[0.24, 0.16 cut, 0.08]`
- **Glows** `[blur σ, dy]` ×em:
  - soft: `[0.25, 0]` at α 0.5
  - neon: `[0.05, 0]` and `[0.25, 0]`, both at α 1
  - under: `[0.18, 0.15]` at α 0.8
- **SVG mapping:**
  - **Text:**
    - each stroke is a copy of the text with `stroke-width`, `stroke-linejoin="round"`, and fill in the stroke color
    - a `cut` stroke goes through a mask (white `0.24em`, black `0.16em`, white `0.08em` copies)
    - the fill copy is last, using a color or `url(#…grad)` (a horizontal `linearGradient` with `objectBoundingBox` units and stops evenly spaced)
  - **Glows:** one filter on the group: per glow `feGaussianBlur` of `SourceAlpha` → `feOffset dy` → `feFlood` color and alpha → `feComposite in`, merged under `SourceGraphic`. The filter region is −50%/200%.
  - **Logos:**
    - mono: `feFlood` + `feComposite in SourceAlpha`
    - gradient fill: a `mask` with `mask-type: alpha` holding the image, over a rect with the gradient
    - outline: `feMorphology dilate` (radius = half the stroke width) on `SourceAlpha` → flood → merged under

- [ ] **Step 1: Write the failing tests.**
  - **Node, with `em = 10`:**
    - thin gives `strokes [{ width: 0.8, cut: false }]`
    - double gives widths `[2.4, 1.6, 0.8]` with `cut` `[false, true, false]`
    - a logo with double gives one stroke of 0.8
    - neon gives glows `[{ blur: 0.5, dy: 0, alpha: 1 }, { blur: 2.5, dy: 0, alpha: 1 }]`
    - under gives `[{ blur: 1.8, dy: 1.5, alpha: 0.8 }]`
    - theme fill gives `colors.dots`
    - a gradient `'ice'` gives three stops
    - a logo with `original` gives `fill === null`
  - **Browser:**
    - `fx-thin`: the stroke copy's `stroke-width` is `0.08 ×` the font px.
    - `fx-double`: the mask holds three text copies.
    - `fx-neon`: the filter has two `feGaussianBlur` elements with `stdDeviation` `0.05em` and `0.25em` in px.
    - `fx-theme-follow`: `update({ colors: { dots: '#FF0000' } })` makes the fill `#FF0000`.
    - `fx-logo-mono`: the flood color equals `fill.color`.
  - **Visual:** save one screenshot of four overlays (thin, double, neon, under) to `.playwright-mcp\phase3-fx.png` and look at it.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run.** Expected: PASS. The screenshot shows four distinct, legible treatments.

### Task 8: Surface overlays

**Files:** Modify `#globe-overlays`. Tests: `tests/overlays.test.mjs` and `tests/overlays.browser.mjs`.

**Interfaces:**
- **Consumes:**
  - the `draw(gl)` hook, which the core calls after arcs
  - `restore()` (Task 2)
  - `effects`, `fontFace` and `loadFont`
- **Produces these `util` helpers:**
  - **`surfaceBasis(lat, lon, rotation) → { n, e, u }`** in globe space:
    - `n = ll2v(lat, lon)` (`+y` north, longitude 0 faces `+z`)
    - `e = [cos l, 0, −sin l]`, `u = n × e`
    - then `e` and `u` turn by `rotation` about `n`, counterclockwise seen from outside
  - **`rasterNeeded(screenPx, rasterPx) → boolean`:**
    - `true` when `rasterPx === 0`, or when `target/rasterPx > 1.5` or `< 1/1.5`
    - `target = min(2048, 2·screenPx)`
- **`AnimatedGlobe.overlays.stats() → { rasters, textures }`**, for checks.
- **GL:**
  - **Program:** the module's own program over a 16×16 vertex grid.
    - `p = normalize(n + (2u−1)·hw·e + (2v−1)·hh·u)·(1 + distanceFor(ov))`
    - `view = uRot·p` (`uRot` from `state().rot`)
    - `pos = uCenter + view.xy·uRadius`, which matches the core's sprite shader
    - `hw = size/2` in radii, and `hh` from the raster's aspect
  - **Fragment colour:** the premultiplied texture × opacity × `mix(backside, 1, smoothstep(−0.08, 0.08, view.z))`.
  - **Lighting**, when `light.enabled`: × `mix(ambient, 1, smoothstep(−softness, softness, dot(normalize(view), sunView)))·intensity`.
  - **Textures:** unit 7, LINEAR_MIPMAP_LINEAR with `generateMipmap`, `UNPACK_PREMULTIPLY_ALPHA_WEBGL` on.
  - **Draw order:** list order.
  - **State left behind:** blend on with `(ONE, ONE_MINUS_SRC_ALPHA)`, colorMask all true, active texture 0, VAO null.
  - **`restore()`** rebuilds the program and re-uploads the cached raster canvases.
- **Raster:**
  - **Text:** Canvas2D after `loadFont` settles; a failed font uses the stack.
    - order: glows (shadow passes, `shadowBlur = 2σ`, drawn with the far-offset trick so only the shadow lands), then strokes outermost first (`cut` with `destination-out`), then the fill
    - padding is large enough for the largest glow and stroke
  - **Logo:** the cleaned SVG as an `Image` with `width` and `height` set to the raster px.
    - mono and gradient fill use `source-in` on a scratch canvas
    - outline stamps the silhouette in 16 directions at the stroke radius
    - glows use shadow passes
  - **Re-raster** when `rasterNeeded`, or when the overlay's visual fields, font or colors change. After an async raster, call `ctx.wake()`.

- [ ] **Step 1: Write the failing tests.**
  - **Node:**
    - `surfaceBasis(0, 0, 0)` is `{ n: [0,0,1], e: [1,0,0], u: [0,1,0] }`, and `surfaceBasis(0, 0, 90)` has `e ≈ [0,1,0]`, `u ≈ [−1,0,0]` (±1e−9).
    - `surfaceBasis(90, 0, 0).e` is finite.
    - `rasterNeeded(100, 0)` is true, `rasterNeeded(100, 200)` false, `rasterNeeded(100, 120)` true, `rasterNeeded(1500, 2048)` false.
  - **Browser** (BASE config, view at lat/lon 0, light off):
    - `surface-pixels`: a text `'MMMM'`, surface, lat 0, lon 0, size 0.6, fill `#FF0000`. Expected: `pixelAt(centre)` has r > 150 and g < 80.
    - `surface-back`: `update({ globe: { longitude: 180 } })`, wait 1 s. Expected: the centre pixel is not reddish.
    - `surface-cjk`: the text `'東京 🌍'` has `stats().rasters` increase, and no error is thrown.
    - `surface-reraster`: change `globe.scale` from 0.4 to 1.4. Expected: `stats().rasters` increases by exactly 1 for one overlay.
    - `surface-context-loss`: lose and restore the context. Expected: the centre pixel is reddish again, and `gl.getError() === 0` for the page's context.
    - `surface-under-dom`: a Screen and a Surface overlay together; the Screen layer is above the canvas, so the Surface is beneath it by construction (assert DOM order).
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run.** Expected: PASS, and Node is green.

### Task 9: Panel — the Overlays section

**Files:** Modify `index.html` `#globe-app` (`buildPanel`, the row helpers and CSS). Browser checks are in `tests/overlays.browser.mjs`, run against the designer.

**Interfaces:**
- **Consumes:**
  - `G.OVERLAY`, `G.RANGES['overlays.*']` and the ENUMS
  - `AnimatedGlobe.overlays.{ FONTS, cleanReport, summary, loadFont, util.fontFace, util.pickWeight, util.distanceFor }`
- **Produces:**
  - `patchOverlay(id, patch)` and `setOverlays(list)`, which update the config through `globe.update({ overlays })`
  - `renderOverlayCards()`, which rebuilds the cards only when the list's `id:type` sequence changes and drops the cards' old entries from `binds`
- **Row helpers:** `colorRow` gains the `def.get` and `def.put` overrides that the other row helpers already have.

**Section:**
- **Position:** `section('Overlays', c => [c.overlays.length ? String(c.overlays.length) : 'None', c.overlays.length > 0], …)` right after Land.
- **Buttons:** **+ Add text** and **+ Add logo**. At 12 overlays they are disabled, with the title `At most 12 overlays.`
- **Empty note:** `Text and logos you add sit on, around or in front of the globe.`
- **Adding:**
  - **+ Add text** appends `OVERLAY` with name `Text <n>`.
  - **+ Add logo** opens a file picker (`.svg,image/svg+xml`).
    - The logo is appended as `Logo <n>` only once `cleanReport` succeeds.
    - An error toasts `<file> is <n> KB. A logo can be at most 200 KB.` or `Couldn't read <file>: it isn't a valid SVG.`.

**Card:**
- **Header:**
  - a disclosure button (`aria-expanded`) that collapses the body
  - a name text field (maxlength 64)
  - an eye button (`aria-label` "Hide <name>" or "Show <name>", `aria-pressed`)
  - a ⋯ menu with Duplicate, Move up, Move down and Delete, built like the template card menu
  - Delete toasts `<name> deleted.` with Undo.
- **Body rows,** each with `get`/`put` bound to the overlay:
  - **Attach:** Screen | Ring | Surface. A switch applies Calls 4.
  - **Screen:**
    - Distance, slider `[0,3]`
    - Angle
    - Rotation
  - **Ring:**
    - Radius, slider `[0.8,3]`
    - Angle
    - Tilt
    - Follow: Globe | Custom | None
    - Spin, a sub row shown when Custom
    - Repeat: Off | On, text only
  - **Surface:**
    - Latitude
    - Longitude
    - Altitude, slider `[0,0.5]`
    - Rotation
  - **Size,** whose label carries a hint span `≈ <px> px`: cap height (text) or width (logo), from `size × getStats().radius`.
  - **Opacity.**
  - **Text only:**
    - **Text:** a textarea, maxlength 500.
    - **Font:** a select with an optgroup System and an optgroup Web fonts. Changing the font snaps the weight with `pickWeight`.
    - **Weight:** a select of the font's weights, with names: 100 Thin, 200 Extra light, 300 Light, 400 Regular, 500 Medium, 600 Semibold, 700 Bold, 800 Extra bold, 900 Black.
    - **Italic:** Off | On.
    - **Spacing.**
    - **Line height,** screen and surface only.
    - **Align:** Left | Center | Right, screen and surface only.
    - **Case:** None | ABC | abc | Abc, with aria labels None, Upper, Lower, Title.
  - **Logo only:**
    - a **Choose SVG** button
    - a "Paste SVG code" `more` holding a textarea and a **Use this code** button
    - the report line: `summary(removed)`, plus each warning as a `.note`
    - when `svg === ''`, the note `Logo missing. Choose the SVG again.`
    - **Color:** Original | Mono | Fill.
  - **Effects:**
    - **Fill:** Solid | Theme | Gradient, hidden for a logo in Original.
      - a Color sub row when Solid
      - a `gradientRow`-style swatch sub row when Gradient (reuse `gradientRow`'s markup through a `get`/`put` variant)
    - **Outline:** None | Thin | Bold | Double. Double is not offered for logos. A Color sub row shows when not None.
    - **Glow:** None | Soft | Neon | Under. A Color sub row shows when not None.
  - **Font note:** the result of `loadFont(fontFace(...))` for the card's font. `false` shows `.note` `Font didn't load, so a system font stands in.`

- [ ] **Step 1: Write the failing browser checks,** run in the designer page (reload first):
  - `panel-add-text`: click **+ Add text**. Expected:
    - a card appears with the name `Text 1`
    - the section chip reads `1`
    - the stage layer has a `<text>` reading `Connected worldwide`
  - `panel-edit`: type in Text. Expected: the stage text matches within 2 frames.
  - `panel-attach-rows`: switch to Ring. Expected:
    - Radius, Tilt and Follow are visible, Latitude is not
    - `distance` is still 1.25
    - switching to Surface sets `distance` to 0.02
  - `panel-menu`: Duplicate, then Move up. Expected: the order is `[copy, original]`. Delete then Undo restores two cards.
  - `panel-eye`: Hide. Expected: the overlay is not drawn and `visible` is `false`.
  - `panel-cap`: with 12 overlays the add buttons are disabled.
  - `panel-logo`: use `browser_file_upload` with the Task 3 hostile fixture saved as `.playwright-mcp\hostile.svg`. Expected:
    - a logo card is added
    - its report line starts `Removed: 1 script`
    - a 250 KB file toasts the 200 KB message and adds nothing
  - `panel-font-note`: block `**/@fontsource/fraunces*` with `page.route`, then pick Fraunces. Expected: the card shows `Font didn't load, so a system font stands in.`
  - `frame-align`: at the Tablet device frame, a screen overlay at distance 0 has its `<text>` bbox centre within 2 px of the canvas's on-screen centre (`getBoundingClientRect`).
  - `panel-hint`: the Size hint equals `Math.round(size × getStats().radius)`.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run.** Expected: all ten checks pass. Take a screenshot of the section with one text card and one logo card open, save it to `.playwright-mcp\phase3-panel.png`, and check that it follows the 8px rhythm and existing row styling.

### Task 10: Links and templates carry logos correctly

**Files:**
- Modify `index.html` `#globe-lib`: `stripLogos`, `splitLogos`, `joinLogos`, `templateStore.read`/`write`.
- Modify `#globe-app`: the link writer, `downloadTemplate`, `openTemplateFiles` and the `accept` attribute.
- Test: `tests/lib.test.mjs` (with `tests/fake-dir.mjs`).

**Interfaces:**
- **`GlobeLib.stripLogos(obj) → { obj, dropped: boolean }`:** a copy with `svg` deleted from every logo overlay. Anything without `overlays` passes through.
- **`GlobeLib.splitLogos(config, slug) → { config, files: { name, text }[] }`:**
  - Logos with an svg, in list order, become `<slug>.logo-<n>.svg`, numbered from 1.
  - In the config copy their `svg` becomes `{ file: name }`.
- **`GlobeLib.joinLogos(data, read: name → Promise<string|null>) → Promise<{ data, missing: string[] }>`:**
  - `{ file }` becomes the text, or `''` with the name added to `missing`.
  - Any other non-string `svg` becomes `''`.
- **Template store:**
  - `write()` writes the logo files before the config; they count as the template's own files for the stale clean-up.
  - `read()` joins from the template folder before `sanitize`.
- **Designer:**
  - The link uses `stripLogos`. The first time `dropped` is true in a session, it toasts `Logos aren't kept in the link. Save a template to keep them.`
  - The zip fallback includes the logo files.
  - **Open template** accepts `.svg` too and joins from the picked files. Missing files toast `<names> weren't among the files, so those logos are missing.`

- [ ] **Step 1: Write the failing tests** in `tests/lib.test.mjs`:

```js
test('stripLogos removes only logo svg', () => {
  const r = L.stripLogos({ overlays: [{ type: 'logo', svg: '<svg/>' }, { type: 'text', text: 'a' }] });
  assert.equal(r.dropped, true); assert.equal('svg' in r.obj.overlays[0], false); assert.equal(r.obj.overlays[1].text, 'a');
  assert.equal(L.stripLogos({ globe: { scale: 1 } }).dropped, false);
});
test('splitLogos and joinLogos round-trip, and report a missing file', async () => {
  const c = { overlays: [{ type: 'logo', svg: '<svg>1</svg>' }, { type: 'text' }, { type: 'logo', svg: '<svg>2</svg>' }, { type: 'logo', svg: '' }] };
  const s = L.splitLogos(c, 'night');
  assert.deepEqual(s.files.map(f => f.name), ['night.logo-1.svg', 'night.logo-2.svg']);
  assert.deepEqual(s.config.overlays[2].svg, { file: 'night.logo-2.svg' });
  const files = Object.fromEntries(s.files.map(f => [f.name, f.text]));
  const j = await L.joinLogos(s.config, async n => files[n] ?? null);
  assert.deepEqual(j.data.overlays.map(o => o.svg ?? null), ['<svg>1</svg>', null, '<svg>2</svg>', '']);
  const k = await L.joinLogos(s.config, async () => null);
  assert.deepEqual(k.missing, ['night.logo-1.svg', 'night.logo-2.svg']);
});
test('templates write logo files, read them back, and drop stale ones', async () => {
  // with fake-dir: register a pass-through cleaner on the lib's AnimatedGlobe, save a config with two logos,
  // check both .svg files exist and the config holds { file }; read back: svg strings equal the originals;
  // save again with one logo: night.logo-2.svg is gone.
});
```

- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** the library functions and the store changes, then the designer wiring.
- [ ] **Step 4: Run** Node, then check in the browser:
  - A logo design's link has no `<svg` in the decoded hash, and the toast shows once.
  - Reload from that link. The card shows `Logo missing. Choose the SVG again.`
  - Expected: Node passes, and both browser observations hold.

### Task 11: Exports

**Files:** Modify `index.html` `#globe-app`: `MODULE_BLOCKS`, `promptText`, `pageText`, the offline option and its label.

**Interfaces:**
- **`MODULE_BLOCKS`:** `[{ id: 'globe-overlays', uses: c => c.overlays.length > 0 }]`.
- **`pageText(c, land, tier, fonts)`:** `fonts` is `{ key: dataUrl }` or `null`. When it is set, the create call passes `{ fontData: FONTS }`, with `const FONTS = …;` written next to `LAND`.
- **Offline label:** `Build the coastline data and fonts into the page, so it also works with no network. This makes the file much larger.`
- **Font fetching:** each `AnimatedGlobe.overlays.util.fontsInUse(c, {})` URL is fetched once (cached like `landFiles`) and turned into base64. If any font fails, the offline page leaves fonts to the network and toasts `A font did not download, so the page will load fonts from the network instead.`
- **Prompt:** when `c.overlays.length > 0`, insert a section `## Overlays` after `## Coastline data`. Its exact lines:
  1. `This design has <n> overlay(s). The engine draws them itself: Screen and Ring overlays in an SVG layer it adds over the canvas, Surface overlays inside the WebGL canvas.`
  2. `` - Overlays need a container element. Pass an element, not a bare `<canvas>`, so the layer has somewhere to go. ``
  3. When any web font is used: `` - Fonts load from `https://cdn.jsdelivr.net`. With a Content Security Policy, allow that origin in `font-src`, or host the woff2 files here and pass `fontUrls: '/path/to/fonts/'` (the files keep their names, for example `inter-latin-600-normal.woff2`). ``
  4. When any logo exists: `` - Logos are carried inside the config as cleaned SVG text. Keep `globe.config.json` whole; do not move the logos out of it. ``
  5. One check line is added to Checks: `- [ ] Every overlay shows: <comma-separated text overlay texts and "a logo" per logo>.`
- **Options table** in the prompt gains two rows:
  - `` `fontUrls` | Base URL for self-hosted overlay fonts ``
  - `` `fontData` | `{ key: dataUrl }` of fonts that are already loaded ``

- [ ] **Step 1: Write the failing browser checks,** against the designer's export dialog:
  - `export-module`: with no overlays, the Engine tab text has no `name: 'overlays'`. With one text overlay it has it, and its length minus the no-overlay length equals the stripped module length (±2).
  - `export-prompt`: with one text and one logo, the prompt contains `## Overlays`, `font-src` and `cleaned SVG text`. Without overlays it contains no `## Overlays`.
  - `export-offline-fonts`: with Inter 600 in use and Offline on, the Standalone page contains `data:font/woff2;base64,` and `fontData: FONTS`.
  - `export-page-runs`: save the page text to `.playwright-mcp\p3-globe.html`, serve and open it. Expected: no console errors or warnings, the overlay `<text>` exists, and `document.fonts.check('600 12px "AG Inter"')` is true.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run.** Expected: PASS. `node --test` is still green, with the budget test unchanged.

### Task 12: Phase 3 verification sweep (spec 12)

**Files:** none new; this adds checks to `tests/overlays.browser.mjs` only.

- [ ] **Step 1: Round trips** (`rt-copy`, `rt-link`, `rt-template`). Use a design with 1 screen text (neon), 1 ring text (tilt 50, custom spin, repeat), 1 surface text (gradient fill) and 1 logo (mono, thin outline).
  - **Copy config → Import:** the configs are deep-equal.
  - **Link:** after reload, the configs are equal apart from the logo `svg`.
  - **Template:** save to the fallback zip, then Open template with the unzipped `.config.json` and `.svg` files. The configs are equal, logos included.
- [ ] **Step 2: Hostile SVG end to end.** Load the fixture through the panel, export the Standalone page and open it. Expected: `window.__pwned` stays undefined, and the cleaned SVG in the exported config contains none of the removed items.
- [ ] **Step 3: Reduced motion.** Emulate it, then wait 2 s. Expected: the ring's path `d` doesn't change.
- [ ] **Step 4: Performance.**
  - At 1440×900 viewport and DPR 2, load glass ocean plus six overlays: two screen, two ring with spin, two surface.
  - Run `globe.benchmark(60)` and read the F stats over 5 s.
  - Expected: the benchmark is ≤ 16 ms per frame and the F stats fps holds at 60. Record the numbers. A failure here is a finding for the final review, not something to tune silently.
- [ ] **Step 5: Failure states.** For each of these, screenshot it and check the readable message:
  - a blocked font: the card note
  - an oversized logo: the toast
  - a missing logo file: the toast and the card note
  - offline fonts failing: the toast
- [ ] **Step 6: Full suites.** Run `node --test "tests/*.test.mjs"` (all pass), and `run()` with every check name (all pass). Record both in the ledger, then go on to the final review.
