# Animated Globe: next feature round (design)

Date: 2026-12-08. Status: draft for approval.
Scope: `index.html` (the designer and engine) in `animated.globe\`.

Items marked **[my call]** were decided by Claude, not the user. Change any of them freely.

---

## 1. Intent

The globe designer is a one-file tool. The user opens it, designs a globe, and exports the code plus an integration prompt into other projects, where the globe usually serves as a hero component. This round turns it from "a globe" into "a hero piece". It adds:

- **Content:** text and SVG logos that sit on, around or near the globe.
- **Direction:** a keyframe timeline with preset intros that choreograph the globe, its light and its overlays.
- **Placement and framing:** container sizing, positioning and background framing.
- **A richer look:** glass ocean and land, and gradient light and shadow.
- **Reuse:** templates saved into the designer's folder and recalled later, plus built-in starting points.

Every new capability follows the existing structure. Each one is a config key with a default and a range or enum, so Copy config, Import, the share link and every export keep round-tripping. Each one shows in the side panel only when it applies.

## 2. Goals, non-goals, anti-goals

**Goals**
- Text and logo overlays, each attached to the globe in one of three ways: Screen, Ring or Surface.
- A shared effects vocabulary for overlays (fill presets, outline presets, glow presets including under glow).
- A timeline of keyframes, preset intros, Once or Loop playback, and a Delay pause after interaction.
- Container width, height and position modes, plus background framing with a transparency preview.
- Glass ocean (all land styles) and glass land (Solid style only), blurring the far side, and the page too when the background is Clear.
- Gradient light and gradient shadow built from one shared preset gradient library.
- Templates saved to `animated.globe\templates\<name>\` and recalled from there, plus about seven built-in templates.

**Non-goals (this round)**
- A custom gradient editor (presets only).
- Editing SVG content inside the tool.
- Video or GIF export.
- Scroll-triggered playback. (It was offered and not chosen.)
- Loading arbitrary web fonts by URL.
- Writing templates directly to disk in browsers other than Chrome and Edge. They get a zip fallback.

**Anti-goals: a failure even if it works**
- The panel becomes noisy. It must stay a quiet tool, with rows appearing only when relevant and 8px spacing.
- A simple globe (no overlays, no timeline) exports noticeably bigger than it does today. The budget is within about 10%, roughly 10 KB on today's 102 KB engine, to cover config v2, glass and gradients.
- Old v1 configs and old share links stop importing.
- Unsafe SVG content (scripts, handlers, external fetches) reaches the designer DOM or an export.
- The timeline writes its animated values into the saved config, so Copy config captures some mid-animation state.
- Motion that ignores `prefers-reduced-motion`.

## 3. Standing constraints

These carry over from the original build spec:

- **One self-contained `index.html`**, with inline CSS and JS. New code goes into new `<script>` blocks in the same file.
- **Libraries only from cdnjs.cloudflare.com or cdn.jsdelivr.net/npm, with pinned versions.** The engine and its modules stay dependency-free. Fonts come from jsDelivr (Fontsource packages), pinned.
- **Every setting lives in one config object.**
- **A clear error state** for land-data failures, never a silent one. The same applies to fonts, logos and template I/O: each failure gets a readable message.
- **Restrained look:** thin lines, small dots, generous negative space and subtle motion. The globe is the hero and the panel is quiet. One UI font, and 8px panel spacing.

## 4. Approaches considered

1. **Grow the single engine script.** Everything goes into `#globe-engine` and the export stays as it is. Rejected, because every export would carry overlay and timeline code it doesn't use (the engine roughly doubles), and one enormous block is harder to change safely.
2. **A core engine plus optional modules in the same file.** This is the **chosen** approach. `#globe-engine` is the core and takes the small upgrades. `#globe-overlays` and `#globe-timeline` are new blocks that attach to the core through a hook. The export concatenates the core with only the modules the config uses.
3. **An animation library such as GSAP for the timeline.** Ruled out, because the exported engine must stay dependency-free.

**Consequence:** the old rule "exported `animated-globe.js` = the text of `#globe-engine`" becomes "the core plus the modules in use, in a fixed order".

## 5. Delivery phases

Each phase ships and is usable on its own. The phases run in order, because later ones build on earlier ones.

| Phase | Contents |
|---|---|
| 1 | Config v2 (lists, migration, sanitize, share link), the module hook, background framing and the transparency preview, the container and position section, templates (save, recall, zip fallback), built-in templates |
| 2 | Glass ocean, glass land, the shared gradient library, gradient light, gradient shadow |
| 3 | The overlays module: text and logo overlays with Screen, Ring and Surface, effects, fonts, SVG cleaning, export updates |
| 4 | The timeline module: the drawer UI, keyframes, the End state, intros, Once and Loop with Delay pause, export and prompt updates |

Built-in templates that need later features (Glass Orb, Brand Reveal, Logo Orbit) are added in the phase that makes them possible.

---

## 6. Config v2

### 6.1 Shape

The config keeps all v1 sections. It sets `version: 2` and adds the following. The defaults shown are the proposed defaults.

```js
{
  version: 2,
  // existing: theme, globe, interaction, land, markers, arcs, light, atmosphere, colors
  container: {
    width: 'responsive',      // 'responsive' | 'fixed'
    widthPx: 960,             // [120, 4096, 1]
    height: 'responsive',     // 'responsive' | 'aspect' | 'fixed'
    aspect: 1.7778,           // [0.25, 4, 0.0001]  width / height, used when height = 'aspect'
    heightPx: 600,            // [120, 4096, 1]
    position: 'relative',     // 'relative' (globe.offsetX/Y, fractions, as today) | 'fixed'
    x: 480, y: 300,           // px from the container's top-left to the globe's center, used when position = 'fixed'
    radius: 0                 // [0, 64, 1] corner radius of the frame (Solid background only)
  },
  ocean: {
    mode: 'solid',            // 'solid' | 'glass' | 'clear'   (replaces globe.oceanTransparent)
    opacity: 0.35,            // [0, 1, 0.01]   glass tint strength
    blur: 0.5,                // [0, 1, 0.01]   maps to a blur radius
    edge: 0.3                 // [0, 1, 0.01]   bright glass rim
  },
  interaction: { /* existing */ drag: true },   // whether visitors can drag the globe (a phase 4 addition, also shown in the End state card)
  land:  { /* existing */ fillMode: 'solid', glassOpacity: 0.5, glassBlur: 0.4 },   // fillMode: 'solid' | 'glass', Solid style only
  light: { /* existing */ colorMode: 'solid', gradient: 'golden', shadowMode: 'flat', shadowGradient: 'dusk' },
  overlays: [ /* 0..12 overlay objects, section 9 */ ],
  timeline: { /* section 10 */ }
}
```

`globe.offsetX` and `globe.offsetY` stay as they are and remain the relative-mode position.

### 6.2 Validation

`sanitize()` gains:

- **List support:**
  - `overlays` and `timeline.keyframes` are validated item by item against field tables that live in the core.
  - The field tables live in the core so that import and the share link validate even when a module is not loaded.
  - Lists have caps: 12 overlays and 64 keyframes.
  - Missing or duplicate `id`s are regenerated.
  - A keyframe whose `target` names an overlay that doesn't exist is dropped, with a note.
- **Nested objects inside list items** (an overlay's `fill`, for example) follow the same rules as sections today: unknown keys are noted and skipped, and numbers are clamped.
- **Strings:**
  - The 64-character limit stays for ordinary strings.
  - Overlay `text` allows 500 characters.
  - Logo `svg` allows 200 KB.
  - The SVG cleaner (section 9.6) lives in the overlays module and registers itself with the core. `sanitize` runs it on every logo when it is registered, which covers every entry point: panel, import, link, template and `create()`.
  - When the cleaner isn't loaded, `sanitize` drops logo `svg` strings, with a note. Only the overlays module ever draws a logo, so an uncleaned SVG can never render. **[my call, to keep the core small]**
  - The designer always loads every module.
- **Migration from v1:**
  - `globe.oceanTransparent: true` becomes `ocean.mode: 'clear'`.
  - `version: 1` or a missing version is accepted silently, with no note for the renamed key.

### 6.3 The share link

- `diff()` treats each list as a single value: the whole list goes into the link whenever it differs from the default.
- Logo `svg` strings are left out of the link. The first time that happens, a toast says "Logos aren't kept in the link. Save a template to keep them."
- On load, any logo overlay without an SVG shows a "Logo missing" placeholder in its card.

### 6.4 The module hook (core)

`AnimatedGlobe.use(module)` registers a module before `create()`. During `create()`, each registered module's `init(ctx)` is called. The **[builder's]** exact API needs these capabilities:

- **Read the per-frame state:** `cx`, `cy`, `R`, `dpr`, the rotation matrix, `sunView`, the current `lat`/`lon`, `nowS` and `isStill()`.
- **Hook into the engine:**
  - `frame(dt)`, called before the draw
  - a draw call inside the WebGL pass, used by Surface overlays
  - `reconcile(prev, cfg)`, called when the config changes
  - `resize`
  - `destroy`
- **Provide effective-value overrides.** The timeline writes "the value in effect now" for scale, position, lat/lon, rotation speed, opacity, light direction and so on. The core reads `override ?? cfg`. **`cfg` itself is never mutated by the timeline**, so `getConfig()` always returns the designed config.
- **Access the host element**, for the DOM layers used by overlays and the glass disc.
- **Wake the loop.**

A config that uses overlays or a timeline while the matching module isn't loaded logs one console note and otherwise renders normally.

---

## 7. Phase 1: background, container, templates

### 7.1 Background framing

- The existing rows (Background **Solid | Clear** and Color) move into a new panel section, **Container and background**, which replaces the "Layout and background" sub-section of Globe.
- **Solid** adds **Corner radius** (`container.radius`). The engine applies it to the host (`border-radius` plus `overflow: hidden`).
- **Clear** adds a designer-only **Preview behind** choice: **Checkerboard | Sample page**.
  - The sample page is a dummy hero (headline, paragraph, button) drawn behind the stage, so glass and transparency are visible.
  - This choice is not part of the config. **[my call]**

### 7.2 Container and position

Panel rows:

- **Width:** Responsive | Fixed, then a px value when Fixed.
- **Height:** Responsive | Aspect | Fixed, then a ratio (presets 16:9, 4:3, 1:1, 21:9, plus a custom number) or a px value.
- **Position:** Relative | Fixed.
  - Relative shows the existing Position X and Position Y sliders.
  - Fixed shows X and Y in px.
- **Fit** and **Scale** stay where they are.

Behavior:

- **The engine applies the sizing to the host element it's given [my call]:**
  - Fixed sets `width` and `height` in px.
  - Aspect sets `aspect-ratio` and leaves the width to the page.
  - Responsive touches nothing.

  That way the config alone reproduces the frame. When `create()` is given a bare canvas, the sizing is applied to the canvas instead.
- **Fixed position** places the globe center at x, y px inside the container's content box. If the container is smaller than x or y, the globe is drawn wherever that falls; it is not clamped.
- **In the designer:**
  - A fixed or aspect container shows as a framed box on the stage with a size label.
  - A responsive container fills the stage by default, exactly as it does today.
  - Stage buttons **Fill | Desktop | Tablet | Mobile** (1440×900, 834×1112, 390×844) add device-sized preview frames, scaled to fit the stage.
  - The device choice is designer-only and is not part of the config. **[my call]**
  - The engine still gets a real-sized element; any visual scaling is done by a CSS transform on a wrapper, so pointer math must account for it. **[builder]**
- **Exports:**
  - The snippet and the standalone page write the matching wrapper CSS.
  - The integration prompt explains the chosen modes.
  - The prompt stops saying "use 100vh" when the height is fixed or aspect.

### 7.3 Templates

**Storage layout:**

```
animated.globe\
  index.html
  templates\
    _themes.json                     saved color themes (replaces in-memory "Save theme")
    night-lights\
      night-lights.config.json       full v2 config, with logo svg replaced by { "file": "night-lights.logo-1.svg" }
      night-lights.logo-1.svg        each logo, already cleaned
      night-lights.preview.png       thumbnail from engine snapshot(), about 320×200
```

**Names:**
- The name the user types is slugified (lowercase, ASCII, hyphens, at most 40 characters) and becomes the folder name and the file prefix.
- The display name is kept in the config as `meta.name`. `meta` is a new optional top-level key holding `{ name, savedAt }`, and it is ignored by the engine.

**Folder access:**
- The File System Access API is used (`showDirectoryPicker`, id `animated-globe`, readwrite).
- The first save asks the user to choose the `animated.globe` folder. If no `index.html` is in the folder they pick, a warning asks them to confirm.
- The folder handle is kept in IndexedDB. Later sessions call `requestPermission` with one "Allow" click.
- `templates\` is created if it is missing.

**Save:**
- The **Save template** button opens a small dialog that asks for a name. The template stores the designed config, which includes the designed view (section 10.1).
- An existing name asks before overwriting.
- Built-ins are read-only, so saving from one acts as "Save as".

**Recall:**
- A **Templates** section at the top of the panel shows a thumbnail grid in two groups, **Built-in** and **Yours**.
- Yours is filled by scanning `templates\*\*.config.json`.
- Clicking a template applies it with a 400 ms transition and an Undo toast, the same pattern as themes.
- Each card in Yours has a ⋯ menu with Rename, Duplicate and Delete. Delete asks first.

**Fallback** (no File System Access, or access denied):
- Save downloads `<name>.zip` with the same inner layout (`templates/<name>/...`), using the existing `zip()` helper.
- **Open template** takes a multi-file pick of the `.config.json` and its `.svg` files.
- The panel says plainly why direct saving is off.

**Concerns:**
- Whether `showDirectoryPicker` is available when `index.html` is opened from `file://` must be verified early in Chromium. If it isn't, the fallback still covers the feature, and the designer says to open it over `http://localhost` instead. This is the highest technical risk in phase 1.
- Every read and write reports failure in a toast ("Couldn't save night-lights: permission was denied"). Nothing fails silently.

**Built-in templates:** embedded in `index.html` as configs, with thumbnails generated in the browser on first view **[builder's call how]**.

| Name | Idea | Phase |
|---|---|---|
| Minimal Mono | The current default, polished | 1 |
| Night Lights | Time-of-day sun, city lights, dusk shadow gradient (gradient added in phase 2) | 1 (2) |
| Network | Markers and looping arcs, Cyber Cyan | 1 |
| Blueprint | Hatched land, Blueprint theme, grid | 1 |
| Glass Orb | Glass ocean, Clear background, outline land | 2 |
| Brand Reveal | Ring text, Zoom-in intro, End state with slow rotation | 4 |
| Logo Orbit | Neutral sample logo (drawn for this tool) on a tilted ring, Loop | 4 |

---

## 8. Phase 2: glass and gradients

### 8.1 Shared gradient library

- A core table, `GRADIENTS`, holds about eight presets with 2 to 3 stops each:
  - Golden hour
  - Dusk
  - Twilight
  - Aurora
  - Ember
  - Ice
  - Neon
  - Mono
- A **Theme** preset is computed from the current theme's colors, so it follows theme changes. **[my call]** Theme light uses `light → glowInner`, and Theme shadow uses `glow → background`.
- The panel shows the presets as swatches. Overlays (phase 3) reuse the same library.

### 8.2 Gradient light and gradient shadow

- **Light color: Solid | Gradient.**
  - Solid uses `colors.light`, as today.
  - Gradient maps a ramp from the subsolar point (0) to the terminator (1), applied in `lightAt()`.
- **Shadow: Flat | Gradient** is a new row under Light.
  - Flat is today's grey `vec3(uAmbient)`.
  - Gradient maps a ramp from the terminator band (0) into deep night (1), scaled by **Ambient** so that Ambient keeps meaning "how bright the night stays".
- **Implementation:** a small ramp texture (for example 64×2, one row for light and one for shadow), sampled in the shared lighting function. Arcs and markers already use `light(p)`, so they pick it up.
- **Light off:** both rows are hidden when the light is off, as today.

### 8.3 Glass ocean

The **Ocean** row becomes **Solid | Glass | Clear** (`ocean.mode`). Glass shows:

- **Tint:** the existing `colors.ocean`
- **Opacity**
- **Blur**
- **Edge**

How it renders:

- **The far side:**
  - The far-side layer `L2` (land and grid seen through the globe) gets a separable blur pass at half resolution.
  - The surface shader samples the blurred copy under glass ocean, mixed by `ocean.blur`.
  - The tint is laid over at `ocean.opacity`.
  - Edge adds a thin Fresnel rim in the light color (or the rim gradient).
- **The page behind**, only when Background is **Clear**:
  - The engine adds a `div` behind the canvas inside the host: `border-radius: 50%`, positioned and sized to the globe disc every frame it moves.
  - The div has `backdrop-filter: blur(Npx)`, plus the `-webkit-` form.
  - N comes from `ocean.blur` × the radius, capped at 24px.
  - Where `backdrop-filter` isn't supported, it degrades to tint only.
- **The page blur follows the ocean's disc only.** Land-shaped page blur is out of scope. **[my call]**

### 8.4 Glass land (Solid style only)

- A **Fill: Solid | Glass** row appears only when Land style = Solid (`land.fillMode`).
- Glass shows **Opacity** and **Blur**.
- Under land, the shader samples the same blurred far side plus the ocean beneath, and lays the fill color over at `glassOpacity`.
- Switching away from the Solid style keeps the values but hides the rows.

### 8.5 Performance

- The blur pass runs only when glass is on.
- **Target:** with everything on, the designer's stats readout (F key) shows no drop below 60 fps on a typical integrated GPU at DPR 2.

### 8.6 Export size (user decision, 2026-12-08)

- Glass and gradients live in the core engine, not in a module.
- To keep a simple globe within the 10% budget, the exported `animated-globe.js` has its code comments stripped. Formatting and line breaks are kept, so the file stays readable, and the `/*!` banner stays. Text inside strings and template literals (the shaders included) is never touched.
- The designer's own copy of the engine keeps its comments.

---

## 9. Phase 3: overlays module (`#globe-overlays`)

### 9.1 Panel

The **Overlays** section sits after Land. Its header shows the count. It has two buttons, **+ Add text** and **+ Add logo**, and below them a list of cards.

Each card:
- **Header:** name (editable), visibility eye, ⋯ menu (Duplicate, Move up, Move down, Delete).
- **Body:** collapsible.

Layer order is the list order (later cards on top) within each layer. Surface overlays are drawn inside the globe, so they always sit beneath Screen and Ring overlays.

### 9.2 Overlay object

```js
{
  id: 'ov-1', type: 'text' | 'logo', name: 'Headline', visible: true,
  attach: 'screen' | 'ring' | 'surface',
  // placement (fields not used by the current attach mode are kept but ignored)
  distance: 1.25,     // screen: distance from the globe center in globe radii, 0 = centered  [0, 3]
                      // ring: ring radius in globe radii, 1 = on the rim                     [0.8, 3]
                      // surface: altitude above the surface in globe radii                   [0, 0.5]
  angle: 90,          // screen: direction from the center, degrees (90 = above). ring: start angle  [0, 360)
  tilt: 0,            // ring only: 0 = flat circle facing you, up to 80 = an ellipse seen nearly edge-on
  follow: 'globe',    // ring: 'globe' (spins with the globe's rotation) | 'custom' | 'none'
                      // surface: always turns with the globe; screen: never turns
  spinSpeed: 0.2,     // ring + 'custom': turns per minute, signed  [-10, 10]
  repeat: false,      // ring + text: repeat the text around the whole ring, joined by ' · '
  lat: 0, lon: 0,     // surface only
  rotation: 0,        // screen and surface: degrees
  size: 0.12,         // text: cap height in globe radii. logo: width in globe radii   [0.02, 2]
  opacity: 1,
  // text only
  text: 'Connected worldwide', font: 'inter', weight: 600, italic: false,
  letterSpacing: 0, lineHeight: 1.2, align: 'center', case: 'none',   // case: 'none' | 'upper' | 'lower' | 'title'
  // logo only
  svg: '<svg ...>', color: 'original',   // 'original' | 'mono' | 'fill'
  // effects (shared)
  fill:    { kind: 'solid', color: '#FFFFFF', gradient: 'golden' },  // kind: 'solid' | 'theme' | 'gradient'
  outline: { preset: 'none', color: '#000000' },                     // 'none' | 'thin' | 'bold' | 'double'
  glow:    { preset: 'none', color: '#8FB8FF' }                      // 'none' | 'soft' | 'neon' | 'under'
}
```

**Sizes are in globe radii, so overlays scale with the globe and with responsive containers. [my call]** The panel shows the matching px size as a hint.

`fill.kind: 'theme'` uses the theme's `dots` color, so the overlay follows theme changes. **[my call]**

### 9.3 Attach modes and rendering

- **Screen:** drawn in an SVG layer above the canvas, inside the host. It is placed at the globe center plus `distance × R` in the direction `angle`, then rotated by `rotation`. It never turns with the globe.
- **Ring:**
  - Drawn in the same SVG layer as text on a `<textPath>` (or a logo placed on the ring at `angle`).
  - The path is a circle of radius `distance × R`, flattened into an ellipse by `cos(tilt)`.
  - It spins according to `follow` (`'globe'` uses the globe's longitude change).
  - **The back half passes behind the globe** when `tilt > 0`. The ring is drawn as two path segments, and the back segment gets an SVG mask that cuts out the globe disc, letting `globe.backside` show through. No layer sits behind the canvas, so a Solid background never hides the ring.
- **Surface:**
  - Rasterized into a texture atlas: text through Canvas 2D after `document.fonts.load()`, and logos through a cleaned SVG turned into an `Image`.
  - Rasterized at about 2× its on-screen size and re-rasterized when the size changes by more than 1.5×.
  - Drawn by the module inside the WebGL pass as a curved patch at `lat`/`lon`, lifted by `distance`.
  - Fades on the far side using `globe.backside`. It is lit by the light when the sun is on. **[my call]**
  - Effects are baked into the raster.

**Accessibility:**
- The SVG layer is `aria-hidden`.
- Each visible text overlay's text is added to the canvas's `aria-label`, for example "Interactive globe. Connected worldwide".

### 9.4 Effects presets

| Effect | Presets | Screen and Ring (SVG) | Surface (raster) |
|---|---|---|---|
| Fill | Solid, Theme, any gradient | `fill` or a gradient def | Canvas fill or gradient |
| Outline | None, Thin (0.04em), Bold (0.09em), Double (thin plus a gap plus thin) | `stroke` with `paint-order: stroke`, two strokes for Double | `strokeText` |
| Glow | None, Soft (wide blur, 0.5 alpha), Neon (tight plus wide, full alpha), Under (blurred copy offset below, like the atmosphere's under glow) | SVG filter | `shadowBlur` passes |

For logos:
- `color: 'mono'` paints every fill and stroke with `fill.color`.
- `color: 'fill'` applies the fill preset, which can be a gradient across the logo's bounding box.
- `'original'` keeps the logo's own colors, and Fill is hidden.
- Outline on a logo is a silhouette stroke (morphology dilate plus a flood color). Double is disabled for logos. **[my call]**

### 9.5 Fonts

The font picker offers:

- System Sans, System Serif and System Mono (CSS stacks, no download)
- Ten Fontsource fonts with pinned versions from jsDelivr, each listing the weights it supports:
  - Inter
  - DM Sans
  - Manrope
  - Space Grotesk
  - Sora
  - Archivo
  - Bebas Neue (400 only)
  - Playfair Display
  - Fraunces
  - JetBrains Mono

Loading:
- The **overlays module** loads only the fonts and weights in use, by adding `@font-face` rules that point to jsDelivr.
- `options.fontUrls` overrides those URLs so a site can self-host.
- **Offline** export embeds the woff2 files as base64. The integration prompt lists the font origin for CSP (`font-src`).
- A font that fails to load falls back to its stack, and the overlay card shows a small "Font didn't load" note.

### 9.6 SVG logos: cleaning and limits

Input comes from a file picker or a paste, at most 200 KB. The cleaner parses with `DOMParser` (`image/svg+xml`), works through an allow-list of elements and attributes, and serializes the result.

| Kept | Removed | Limited |
|---|---|---|
| `svg`, `g`, `path`, `rect`, `circle`, `ellipse`, `line`, `polyline`, `polygon`, `defs`, `use` (internal `#id` only), `linearGradient`, `radialGradient`, `stop`, `clipPath`, `mask`, `symbol`, `title`, `desc` | `script`, every `on*` attribute, `foreignObject`, `iframe`, `embed`, `object`, `javascript:` URLs, external `href`/`xlink:href`, `@import`, external `url()`, editor metadata (`sodipodi:*`, `inkscape:*`, `i:*`, `metadata`) | `filter` and its primitives are kept, but `feImage` is removed, and they may render differently on Surface |
| `style` elements and attributes, with selectors and IDs prefixed per logo so two logos can't clash | SMIL animation (`animate`, `animateTransform`, `animateMotion`, `set`) and CSS `@keyframes` and `animation`, because they would fight the timeline | `<text>` is kept, with a warning to convert it to outlines, because it uses whatever font is available |
| `viewBox`, `transform`, `fill`, `stroke` and the other presentation attributes | `a` (its content is kept) | Embedded `data:image/png` and `data:image/jpeg` in `<image>` are kept with a "not vector" note. Other `<image>` sources are removed |

After cleaning, the card lists what was removed, for example "Removed: 1 script, 3 animations". An SVG without a usable `viewBox` gets one computed from `getBBox()`.

### 9.7 Exports (phase 3)

- `animated-globe.js` = the core + `#globe-overlays` when `overlays.length > 0`.
- The integration prompt gains a section on overlays covering:
  - Overlays need an element container, not a bare canvas.
  - The font origin for CSP.
  - Logos are carried inside the config.
- Templates write logos as separate `.svg` files (section 7.3).

---

## 10. Phase 4: timeline module (`#globe-timeline`)

### 10.1 Timeline object

**The model (the user's decision): the timeline ends on the design.** The config, as set in the panel, is the hero at rest. Keyframes are the journey into it.

```js
timeline: {
  enabled: false,
  play: 'once',            // 'once' | 'loop'
  delayPause: 3,           // seconds [0, 30], loop only
  intro: 'none',           // id of the intro preset last applied (for the label), or 'none'
  keyframes: [ /* keyframe objects */ ]
}
// There is no separate End state object. The End state IS globe.preview, interaction.speed,
// interaction.direction, interaction.onHover and a new interaction.drag (true | false: whether
// visitors can drag the globe; default true).
```

Keyframe:

```js
{ id: 'kf-1', type: 'zoom', at: 1.2, dur: 1.5, ease: 'easeOut', target: null, group: null,
  from: { scale: { rel: 0.3 } },   // optional: where this keyframe starts; if missing, the value in effect when it starts
  to:   { scale: 'design' } }      // where it ends
// ease: 'linear' | 'easeIn' | 'easeOut' | 'easeInOut' | 'spring'
// group: 'intro' for keyframes an intro preset created
```

**Value forms:** every value field in `from` and `to` takes one of three forms:
- **A number:** absolute.
- **`'design'`:** the designed value from the config.
- **`{ rel: k }`:** relative to the design.
  - For `scale`, `atmosphere.intensity` and `opacity`, it means design × k.
  - For position, lat/lon and light angles, it means design + k.

Intros always use `'design'` and `rel`, so a later panel edit, such as a new Scale, carries through the intro. Keyframes the user adds by hand default to absolute numbers, and their card has a **"Relative to design"** toggle.

**The designed view:**
- While `timeline.enabled` is true, the designer stops writing the live view back into `globe.latitude`/`globe.longitude` (today `onView()` does this).
- Those values are set only by the panel's Latitude and Longitude rows, plus a new **Use current view** button next to them.
- `getConfig()` returns the designed lat/lon, not the live one, whenever a timeline is enabled. Without a timeline, today's behavior is unchanged.

**Never in the config:** the share link, Copy config and templates therefore never capture a mid-animation state.

### 10.2 Keyframe types

| Type | Value | Notes |
|---|---|---|
| `zoom` | `{ scale }` | Uses the `globe.scale` range, and may go below it to 0.05 so intros can start from tiny |
| `position` | `{ x, y }` | Fractions or px, whichever `container.position` is in use |
| `rotation` | `{ lat, lon }` | Which way the globe faces. Takes the shortest path |
| `flyTo` | `{ city }` or `{ lat, lon }` | The same as rotation, picked from the `CITIES` list by name. **This needs a name for each city in `CITIES`: a list of names only for a curated subset of about 60 is enough. [builder]** |
| `rotationSpeed` | `{ speed, direction }` | The auto-rotation speed in effect |
| `opacity` | `{ opacity }` | The whole component, including canvas, overlays and the glass disc. Needed for Fade in |
| `overlayBegin` | — (`target`) | The overlay appears instantly and its motion starts |
| `overlayPause` | — (`target`) | Freezes the overlay's own motion (ring spin) where it is. It stays visible |
| `overlayStop` | — (`target`) | Hides the overlay instantly |
| `overlayFadeIn` / `overlayFadeOut` | — (`target`) | Opacity 0 to 1 or 1 to 0 over `dur` |
| `light` | `{ azimuth, elevation }` or `{ timeOfDay }` | Manual or time mode, matching `light.mode` |
| `atmosphere` | `{ intensity }` | |
| `landReveal` | `{ amount }` | Drives the existing `reveal` value: the "draw on" effect |
| `draw` | `{ amount, style }` | How much of the globe's grid, coastlines, dots and fill is drawn (0 to 1), and in which of seven styles. Needs the draw module (`#globe-draw`). See `2026-12-09-globe-draw-intro-design.md` |
| `landStyle` | `{ style }` | Uses the existing pattern crossfade |
| `theme` | `{ colors }` | Stores the full color set, not a theme id, because themes live only in the designer. The card shows the theme's name. Uses the existing color tweens |
| `arcs` | `{ enabled }` | |
| `markers` | `{ show }` | |

My reading of the user's overlay keyframes **[my call]**:
- "Begin" = appear and start moving.
- "Stop/Pause" is split into **Pause** (freeze) and **Stop** (hide).

An overlay with any keyframes starts hidden until its first Begin or Fade in. An overlay with none is always visible.

**Evaluation rules:**
- **Each keyframe of a type** (and target) eases from its `from` (or the value in effect) to its `to` over `dur`.
- **Before a type's first keyframe**, the property takes that keyframe's `from` if it has one, so an intro starts hidden or small from frame 0. Otherwise it takes the designed value.
- **After the last keyframe of a type**, its value holds until the timeline ends.
- **Overlap:** when keyframes of the same type overlap, the later one cuts in from the current value.
- **Output:** results go to the core as effective-value overrides (section 6.4), never into `cfg`.
- **Rotation during playback:**
  - While a `rotationSpeed` keyframe is in force, auto-rotation runs at its speed even when `globe.preview` is off.
  - Otherwise auto-rotation follows `globe.preview` and `interaction.*`, as today.
- **End of the timeline:** every overridden property eases into its designed value over 0.6 s, and the overrides are released. Properties that intros already ended at `'design'` don't move.

**The End state** is a fixed marker at the end of the timeline lanes. Its card shows and edits the same settings as the panel: Preview (auto-rotate on or off), Speed, Direction, On hover and the new **Drag** (allowed or not). There is one source of truth, and the End state is the design at rest.

**Rotation keyframes** (`rotation`, `flyTo`) take the shortest path from wherever the globe currently faces, so free rotation built up during playback is never undone by spinning backwards.

### 10.3 Playback

**Once:**
- It plays when the globe first becomes visible (the existing `IntersectionObserver`), and holds while the tab is hidden.
- At the end it hands off to the End state, and the timeline is finished for that page view.
- A drag or arrow key during playback skips to the End state: everything eases to its final values over 0.4 s.
- Hover does nothing in Once.

**Loop:**
- When it reaches the end, the properties the timeline drives ease back to their time-0 values over 0.8 s, and it plays again. **[my call]** Without this, a loop would visibly jump.
  - Longitude built up by free rotation is not eased back. The first rotation keyframe of the next pass takes the shortest path.
  - In Loop, the End state applies only to reduced-motion visitors and while the loop is paused. The End state marker is still shown.
- A hover or drag pauses it at time `p`. When the pointer leaves (or the drag ends), it waits `delayPause` seconds, eases the globe back to the values at `p` over 0.8 s, then continues from `p`.
- Any new interaction during the wait restarts the wait.

**Reduced motion:**
- The timeline does not play: the globe shows the End state's resulting view at once.
- Overlay fades become instant, and ring spin stops.

**API**, on the instance returned by `create()`:
- `timeline.play()`, `timeline.pause()`, `timeline.seek(seconds)`, `timeline.restart()`
- The option `onTimeline({ state, t, duration })`
- The option `timeline: 'auto' | 'manual'`. The designer uses manual, so it can scrub.

### 10.4 Intros

The **Intro ▾** menu in the transport bar lists the presets. Choosing one replaces every keyframe with `group: 'intro'`, inserting its recipe at 0 s, and sets `timeline.intro`. Its keyframes stay fully editable. Editing one keeps it in the group, so choosing another intro still replaces it.

Every recipe ends on `'design'`.

| Intro | Recipe (default length about 1.5 to 2.5 s) |
|---|---|
| Fade in | `opacity` 0 → 1 |
| Zoom in | `zoom` from `{ rel: 0.3 }` to `'design'`, with `opacity` 0 → 1 over the first 30% |
| Zoom out | `zoom` from `{ rel: 1.8 }` to `'design'`, with opacity |
| Slide in left / right / top / bottom | `position` from off-frame on that side to the designed position, ease out, with opacity |
| Rise | `position` from below plus `rotationSpeed` easing from 0 to the designed speed |
| Spin up | `rotationSpeed` from a fast spin down to the designed speed, ease out |
| Draw on | `landReveal` 0 → 1, then `markers` and `arcs` on |
| Sunrise sweep | `light` azimuth swept across the globe into its designed angle (the sun is turned on if it is off) |
| Fly to | `rotation` from the opposite side to the designed lat/lon, ease in-out |
| Arc burst | `arcs` on at 0.3 s with a short `landReveal`, then the arcs settle into the designed count |
| Draw: Single line / Spiral / Stipple / Sweep / Pole to pole / Ripple / Scatter | One `draw` from amount 0 to `'design'` in that style (4 s, 3 s, 3 s, then 2.5 s each), `markers` on at 85% and `arcs` on at the end. See `2026-12-09-globe-draw-intro-design.md` |

### 10.5 Timeline drawer (chosen layout: option A)

- **Placement:** under the stage, to the left of the side panel, spanning the stage's width.
- **Collapsed:** one transport bar, about 40px tall:
  - Play/pause, **Once | Loop**, Delay pause (only when Loop)
  - Current time / total
  - **+ Keyframe** (a type menu)
  - **Intro ▾**
  - A collapse chevron
- **Expanded:** about 140px tall, with a ruler and lanes.
  - **Lanes:** one per keyframe type in use, one per overlay that has keyframes, and an **End state** marker at the end.
  - **Bars:** each keyframe is a bar from `at` to `at + dur`. Instant types are diamonds.
  - **Intro bracket:** a bracket labelled with the intro's name spans the intro group.
- **Interaction:**
  - Dragging a bar moves it, with a 0.1 s snap. Shift disables the snap.
  - Dragging a bar's edges changes `dur`.
  - Dragging the playhead scrubs. In the designer, scrubbing previews in place.
  - Clicking selects. The selected keyframe's card ("Keyframe · Zoom") floats over the lower left of the stage, directly above the drawer and in line with its left edge, with its value controls, Start, Length, Easing, Duplicate and Delete. (Until 2026-12-09 it sat at the top of the side panel.)
    - It is an overlay: showing it, editing in it and closing it never move or resize the globe.
    - So selecting a keyframe no longer brings a hidden side panel back, which would move the globe. **[my call]**
    - It is as tall as its rows, 384px wide (less when the stage is narrower), and 16px above the drawer. When the room above the drawer runs out it scrolls inside itself, and it stays below the stage's top row of controls. **[my call]**
    - The End state's card is the same card, in the same place. **[my call]**
    - The floating surfaces stack card, drawer, side panel, so the drawer's menus open over the card in a narrow window. In the page the card follows the drawer, so Tab leaves the lanes for the card. **[my call]**
- **Keyboard:**
  - Space plays and pauses (when focus isn't in a text field)
  - Delete removes the selected keyframe. A Draw intro's draw keyframe takes its whole intro with it, as Intro ▾ None would: its markers and arcs keyframes, the bracket and the intro's name go too, because they only finish the drawing. The card's Delete does the same, and Undo brings it all back
  - ← and → nudge it by 0.1 s, and Shift with an arrow nudges by 1 s
- **The globe while the drawer is open:** the stage's bottom inset grows by the drawer's height through the existing `setInset()`, so the globe stays clear of it.
- **Small screens (< 760px):** the drawer shows only the transport bar plus a list of keyframes. There are no lanes. **[my call]** There is no room over the stage either, so the card heads the bottom sheet, which opens for it. **[my call]**
- **Turning it on:** the timeline is off until the first keyframe or intro is added. The **Timeline** button in the stage toolbar opens the drawer.

### 10.6 Exports (phase 4)

- `animated-globe.js` = the core + `#globe-timeline` when `timeline.enabled` and there are keyframes, + `#globe-draw` when one of those keyframes is a `draw`.
- The integration prompt describes:
  - The playback mode
  - Loop with Delay pause
  - The timeline API
  - That `getConfig()` returns the designed, not the animated, values
  - That reduced motion skips straight to the End state

---

## 11. Panel order after all phases

1. Templates
2. Globe (motion, preview, scale, lat/lon, grid, Ocean: Solid | Glass | Clear, plus the glass rows)
3. Container and background
4. Interaction
5. Land (plus the glass fill on Solid)
6. Overlays
7. Markers
8. Arcs
9. Light (plus Light gradient and Shadow)
10. Atmosphere
11. Colors

The timeline lives in the drawer, not in the panel.

## 12. Verification

The project has no test suite. Each phase is verified in a real browser (Playwright, Chromium):

- **Round trips:**
  - Copy config → Import gives an identical config.
  - The share link reloads to an identical config, apart from logos.
  - A v1 config imports cleanly.
  - Templates save → reload → apply gives an identical config, including logos.
- **Exports:** each phase's exported `globe.html` opens with no console errors and matches the designer at the same size.
  - With no overlays and no timeline, `animated-globe.js` is within about 10% of today's size.
- **Hostile SVG:** an SVG with a `<script>`, an `onload`, a `foreignObject`, an external `<image>` and a SMIL animation is cleaned. The cleaned output contains none of them, and nothing executes.
- **Reduced motion** (emulated): the timeline shows the End state at once, and there are no fades or spin.
- **Performance:** everything on (glass + 6 overlays + timeline) holds 60 fps in the F stats at 1440×900.
- **Failure states:** land, font, logo and template-permission failures each show a readable message.

## 13. Left to the builder

- The exact API of the module hook (section 6.4) and how effective-value overrides are threaded through `draw()` and `step()`.
- How built-in template thumbnails are made.
- City names for `flyTo`.
- Pixel-level styling of the drawer, cards and swatches, within the existing panel's design language.
- The exact preset values for the gradients, outline widths, glow radii and easing curves.
- How `follow: 'globe'` maps the globe's rotation to the ring's spin.

## 14. Calls made by Claude, to review

- The Preview-behind choice (Checkerboard or Sample page) stays out of the config.
- The engine applies Fixed and Aspect sizing to the host element.
- The page blur follows the ocean's disc only, not land shapes.
- Overlay sizes are in globe radii. Theme fill uses the theme's dots color.
- The ring's back half is masked over the canvas (no layer behind the canvas).
- Surface overlays are lit by the sun.
- Double outline is disabled for logos.
- "Stop/Pause" is split into Pause (freeze) and Stop (hide). Overlays with keyframes start hidden.
- A loop eases back to its start before repeating, but never spins the globe backwards.
- A `rotationSpeed` keyframe turns auto-rotation on while it is in force, even with Preview off.
- Hand-added keyframes default to absolute values, with a "Relative to design" toggle. Intros are always relative.
- The SVG cleaner lives in the overlays module. Without that module, logos are dropped. The size budget is 10%.
- The designer stage still fills the window by default. The device frames are extra previews that only the designer uses.
- Theme keyframes store colors, not theme ids. Surface overlays always sit beneath Screen and Ring overlays.
- Small screens get a transport bar plus a list instead of lanes.
- Saved themes move to `templates\_themes.json`.
- (User's decision, not Claude's) The export strips code comments so glass and gradients fit the size budget in the core (section 8.6).
- (User's decision, 2026-12-09) The size budget for a simple globe's engine is raised by 3,000 characters, to 115,728, for the timeline's hooks in the core.
