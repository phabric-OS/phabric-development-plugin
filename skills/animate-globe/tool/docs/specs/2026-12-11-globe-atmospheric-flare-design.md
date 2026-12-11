# Atmospheric Flare: design

Date: 2026-12-11. Branch: `feature/globe-atmospheric-flare`. A new feature beside the Atmosphere of `2026-12-08-globe-features-design.md`; it changes nothing in that spec.

Marks: **[user]** decided by the user. **[my call]** decided by the author, open to correction. **[builder]** left to the builder.

## 1. Intent

The designer gets a new section, **Atmospheric Flare**: a glow around the globe that differs from Atmosphere in two ways. **[user]**

1. **A crisp edge.** The flare stops at the globe's edge. Nothing it draws (glow, gradient, under glow, motion) lands inside the globe. A designer can then set the ocean to Clear and have the page show through the middle of the globe, untinted, with the land and ocean exactly as designed.
2. **Its own motion engine.** The flare moves, and the designer shapes how: a soft candle flicker, a solar flare, and five more motions.

Why Atmosphere cannot do the first today: three of its parts land inside the disc. The halo fades in from 86% of the radius, the under glow is a pool drawn behind the whole globe, and the surface shader adds a rim just inside the edge. A solid ocean hides all three. A clear ocean shows them.

## 2. Goals, non-goals, anti-goals

**Goals**
- A `flare` config section and a panel section named "Atmospheric Flare", separate from Atmosphere. Both can be on at once. **[user: separate section] [my call: both at once]**
- The crisp edge of section 5.4: with the flare on, every pixel inside the globe is the same, to the last bit, as with the flare off. This holds for every ocean mode, every motion, the gradient and the under glow. **[user]**
- The look controls Atmosphere has: color, gradient with an inner color, intensity, thickness, softness, under glow, respect sun. All of them stay outside the edge. **[user]**
- Seven motions: Still, Flicker, Breathe, Solar flare, Aurora, Solar wind, Pulse rings. **[user]** Each has its own sliders (5.6).
- The flare round-trips through Copy config, Import, the share link, templates and every export, like every other setting.
- A `flare` keyframe type, so a timeline can ease the flare's intensity the way it eases the atmosphere's. **[my call]**

**Non-goals**
- No change to Atmosphere: not its look, not its code, not its shading inside the edge.
- The flare is drawn in view space, like Atmosphere. Its rays and eruptions do not turn with the globe.
- Two colors only (flare and inner). No gradient presets from the shared gradient library.
- One motion at a time. Motions are not layered.
- No bursts on request, no burst keyframe, no reaction to the visitor's drag (see section 8, later opportunities).
- The intro recipes do not change. A Fade in already fades the flare, because it fades the canvas. The Draw intros leave the flare alone, as they leave the atmosphere alone.
- The Randomize button does not switch the flare on or change its settings. It applies a theme, as today, and a theme now sets the flare's two colors (5.10). **[my call]**

**Anti-goals**
- Any flare pixel inside the globe.
- Motion for a visitor who asks for reduced motion, or motion that keeps a resting globe drawing frames.
- A simple export that grows past the new cap of section 3.
- A flare that fails without saying so: a missing module, or a shader a browser refuses.
- Any change to how an existing design looks.

## 3. Constraints

- House rules of the tool (see the animate-globe-sustainment skill): engine and modules have no dependencies; every setting is a config key; optional drawing code lives in a module with a `uses(config)` rule in `MODULE_BLOCKS`; never fail silently; reduced motion respected; the export is a contract.
- **Size cap of the core (user's decision, 2026-12-11):** the stripped core may grow by at most 1,500 characters, from the cap of 115,728 to at most **117,228**. It is 115,715 today. The core changes of 5.2 are estimated at about 900. The builder sets the cap in `tests/lib.test.mjs` to what the core actually measures after this work, rounded up to the next 100, and never above 117,228. If the work does not fit, stop and ask the user.
- Size cap of the timeline module: 18,000 characters, 17,588 today as its test measures it. Section 5.8 adds about 60.
- A new cap for the flare module: at most **16,000** characters stripped, asserted in `tests/lib.test.mjs`. The estimate is 11,000 to 13,000. Stripping leaves template literals alone, so the shader's own comments and indentation count: the builder keeps the GLSL lean. **[my call]**
- WebGL2 only, as today.

## 4. Approaches

Where the code and the settings live:

| | Approach | Trade-off |
|---|---|---|
| **A (chosen)** | The flare's settings join the core's config tables. All drawing and motion code goes in a new module, `globe-flare.js` | The way overlays and the timeline are built. Every config has the same shape. Every export grows by about 1.3% at most, and the cap is raised |
| B | The core gets only a hook that lets a module bring its own settings | Simple exports grow by about 0.3%. But the `flare` section would exist only when the module is loaded, and no other module works this way |
| C | Trim about 1,500 characters from the core first, then build A | No raise, but it rewrites engine code that has nothing to do with the flare |

A was chosen by the user, with the raise.

How the edge is kept crisp (author's choice; the user handed over the how) **[my call]**:

| | Approach | Trade-off |
|---|---|---|
| **1 (chosen)** | The flare's own shader multiplies everything it draws by an edge mask, as its last step | One place to get right and one place to test. Costs nothing extra |
| 2 | Add a "crisp" switch to the core's atmosphere shader | Every export would carry it, and the motion engine would have to live in the core too |
| 3 | Draw the flare everywhere, then cut the disc out with a stencil or a second pass | More GL state for the same picture, and a second pass per frame |

## 5. Design

### 5.1 Config

One new section and two new colors. Every key has a default in `DEFAULT_CONFIG`, and a range in `RANGES` or values in `ENUMS`.

| Key | Default | Range or values | What it does |
|---|---|---|---|
| `flare.enabled` | `false` | | The flare, on or off |
| `flare.intensity` | `1` | 0 to 2, step 0.01 | How bright the glow is |
| `flare.thickness` | `0.3` | 0.02 to 1, step 0.01 | How far the glow reaches at rest, in globe radii |
| `flare.softness` | `0.5` | 0 to 1, step 0.01 | How gently the glow fades into the background |
| `flare.gradient` | `false` | | Fades from the inner color at the edge to the flare color further out |
| `flare.underGlow` | `false` | | A pool of light beneath the globe, cut off at its edge |
| `flare.respectSun` | `true` | | Brighter on the day side, dimmer on the night side. Needs the sun on, under Light |
| `flare.motion` | `'flicker'` | `none`, `flicker`, `breathe`, `solar`, `aurora`, `wind`, `pulse` | Which motion runs |
| `flare.speed` | `1` | 0.1 to 3, step 0.01 | How fast the motion runs |
| `flare.strength` | `0.5` | 0 to 1, step 0.01 | How much the motion changes the flare. At 0 the flare holds its still pose |
| `flare.detail` | `0.5` | 0 to 1, step 0.01 | How much fine structure the motion has. The panel names it per motion (5.9) |
| `flare.eruptions` | `0.4` | 0 to 1, step 0.01 | Solar flare only: how often an eruption starts. 0 is never |
| `flare.eruptionSize` | `0.5` | 0 to 1, step 0.01 | Solar flare only: how far eruptions reach |
| `flare.angle` | `90` | 0 to 360, step 1 | Solar wind only: where the wind blows to. 0 is up, 90 is right, as `light.azimuth` |
| `flare.seed` | `1` | 1 to 9999, whole numbers | Which pattern of rays, curtains and eruptions the design gets |
| `colors.flare` | `'#FFB45C'` | hex | The flare color |
| `colors.flareInner` | `'#FFF1D6'` | hex | The inner color, for the gradient and for Aurora |

The defaults are a warm amber, so a flare switched on beside the blue Atmosphere reads as its own thing. **[my call]** The default motion is Flicker, so a designer who switches the flare on sees what the section is for. **[my call]**

`animated-globe.d.ts` gains a `GlobeFlare` interface, a `FlareMotion` union, `flare: GlobeFlare` in `GlobeConfig`, the two colors in `GlobeColors`, and `'flare'` in `KeyframeType`.

### 5.2 Core changes (the only ones)

1. `DEFAULT_CONFIG`, `RANGES`, `ENUMS` and `INTEGERS` gain the entries of 5.1.
2. `KEYFRAME_KEYS` gains `flare:intensity`.
3. `draw()` calls a new module hook, `under(gl)`, after the classic atmosphere pass and before the globe's surface pass. So the flare lies over the atmosphere and under the globe, its markers and its arcs. The contract, written at the hook: the engine's unit quad is bound (attribute 0: corners from -1 to 1, four vertices as a triangle strip), blending is premultiplied "over" (`ONE, ONE_MINUS_SRC_ALPHA`), the frame is the target. A module may change the program in use and nothing else.
4. The module context gains `color(name)`: the color as the engine has eased it, as `[r, g, b]`. So `update(patch, { transition })` eases the flare's colors as it eases the others.
5. `noteMissing` also names `flare`: a design with `flare.enabled` and no module named `flare` says so once per page with `console.info`, in the words it uses for overlays and the timeline.

### 5.3 The flare module (`src/engine/globe-flare.js`, script id `globe-flare`, module name `flare`)

Registers with `AnimatedGlobe.use({ name: 'flare', init })`. It touches no DOM and never refers to the designer. It has two halves:

- **Signals** (JavaScript, once per frame, pure): from the settings, the motion clock and the seed, a short list of numbers called channels. Section 5.5.
- **Field** (GLSL, once per pixel): one fragment shader that turns the channels into the picture. It uses no textures: all structure comes from noise worked out in the shader. Sections 5.4 and 5.6.

The module compiles its own program the first time the flare is drawn, and again after `restore()`, the way the overlays module does. If the shader does not compile or link, the module says so once with `console.error`, the flare is off for that globe, and the globe draws as if `flare.enabled` were false. `destroy()` deletes the program: the engine cannot do it for a module, and a canvas the page lent keeps its graphics context.

It draws in the `under` hook, on one quad that bounds the farthest the flare can reach (`extent`, below), clipped to the canvas. With `flare.enabled` false or `flare.intensity` 0 it makes no GL call at all.

Switching `flare.enabled` eases the whole flare in or out over 0.45 seconds, as Atmosphere does. Under reduced motion the change is immediate.

It exposes `AnimatedGlobe.flare = { MOTIONS, util: { signals, events, extent } }` for the tests and the designer.

### 5.4 The crisp edge

With `d` the distance of a pixel from the globe's center in radii and `R` the radius in device pixels, the flare's edge mask is

```
mask = clamp((d - 1) * R + 0.5, 0, 1)
```

This is exactly one minus the coverage the surface shader gives the disc's own edge (`clamp((1 - d) * R + 0.5, 0, 1)`). So:

- More than half a pixel inside the edge, the mask is 0. The shader returns `vec4(0)` there before it works anything out.
- The flare and the disc meet along one antialiased ring, one pixel wide, with no gap and no overlap.
- The glow is at its brightest right at the edge and falls away outward. It does not fade in towards the edge, as Atmosphere's halo does. Stated so it can be tested: for the Still motion, on any line out from the center, the highest alpha lies within 1.5 pixels of the edge, and from there outward the alpha never rises. This holds at every size, thickness, softness and intensity. (How fast the glow falls away is the designer's to set, so no test asks for a share of the peak at a set distance.) **[my call]**

The mask is applied once, as the shader's last step, to the sum of everything it has drawn: halo, rim line, gradient, under glow, every motion, and the dither noise. Nothing is added after it. No motion has a path of its own around it.

The flare never sets the surface shader's inner rim (`uRim`). That stays Atmosphere's.

### 5.5 The motion engine: clock, still pose, signals

**When it moves. [my call]** By the rule the markers and arcs follow: the flare moves while `globe.preview` is on or the pointer is over the globe or dragging it, and never for a visitor who asks for reduced motion (`state().still`). While it moves, the module's `frame()` returns true, so the engine keeps drawing. At rest it returns false, and the globe costs nothing.

**The motion clock.** The module keeps its own clock, in seconds. It advances by `dt × flare.speed` while the flare moves, and stops otherwise. Everything that moves is a pure function of this clock, the settings and the seed. Nothing is accumulated from frame to frame. So a motion can be stopped, resumed and replayed, and a test can pin the clock: an override named `flareClock` (a path with no dot, so "one module's word to another") replaces the clock while it is set.

**The still pose.** Every motion has two kinds of parts:

- *Structure*: what the flare is made of. Solar's rays and turbulence, Aurora's curtains, the wind's tail. Structure is always drawn.
- *Events*: what happens over time. The flicker's dips, the breath, eruptions, rings in flight. Events are scaled by a weight `w`, from 0 to 1.

`w` eases to 1 over 0.5 seconds when the flare starts moving and back to 0 when it stops. With `w` at 0 the flare shows its still pose: its structure, held where the clock stopped, with no dip, no swell, no eruption and no ring. Under reduced motion the clock is 0 and `w` is 0, so the still pose is the same picture every time. That is also what a snapshot of a resting globe shows.

Changing `flare.motion` eases `w` to 0 over 0.25 seconds, switches, and eases back. Under reduced motion it switches at once.

**Signals.** `signals(flare, clock, w, sun)` returns the channels the shader needs, among them: `gain` (brightness of the whole ring), `reach` (how far the whole ring reaches), the motion's number, `strength × w`, `detail`, the wind's direction, the phases of the rings in flight, and the eruptions in flight. With `w` at 0, `gain` and `reach` are 1 and there are no eruptions and no rings, for every motion.

**Eruptions** are also a pure function: `events(flare, clock)`. Time is cut into slots. Each slot holds at most one eruption, and a hash of the seed and the slot's number decides whether it has one, when in the slot it starts, at what angle, how wide, how large, how long it lasts and of which kind. The eruptions in flight at a clock time are found by looking back over the last few slots. At most six are in flight at once; a seventh is dropped.

`extent(flare)` returns the farthest the flare can draw, in radii from the edge, for the settings given: the base reach, the motion's largest stretch, the largest eruption, the last ring and the under glow. The quad of 5.3 is sized from it, and a test checks that nothing is drawn beyond it.

### 5.6 The field: base glow and the seven motions

`h` is the height of a pixel above the edge in radii (`d - 1`), `θ` its angle around the globe, `T` the thickness.

**Base glow (every motion).** Atmosphere's recipe without its fade-in: a halo `(1 - x)² · exp(-fall · x)` with `x = h / (T · reach)` and `fall = 9 - 7.8 · softness`, plus a tight rim line `exp(-h / 0.014)` that hugs the edge. The color runs from the inner color at the edge to the flare color further out when the gradient is on, and is the flare color otherwise. Respect sun and the under glow use Atmosphere's formulas. The under glow is then cut by the mask, so it shows as a crescent beneath the globe, or towards the sun when Respect sun is on.

The numbers below are where the builder starts. The builder tunes them by eye in the designer; the behaviour in words is what must hold. **[builder]**

| Motion | Structure (always drawn) | Events (scaled by `w` and Strength) | Detail slider |
|---|---|---|---|
| **Still** (`none`) | The base glow | None | Hidden |
| **Flicker** | The base glow | Brightness wanders like a candle's: a slow irregular drift (about 1.3 a second at speed 1), a fast faint tremble (about 7 a second), and now and then a gutter, a sharp dip that recovers in about a third of a second. The reach shortens as the flame dims. With the gradient on, dips lean to the flare color and peaks to the inner color | Unevenness: at 0 the whole ring flickers as one flame; at 1 each stretch of the ring flickers by itself |
| **Breathe** | The base glow | Brightness and reach swell and fall together on a smooth wave, 4 seconds a breath at speed 1 | Hidden |
| **Solar flare** | See below | See below | Rays |
| **Aurora** | Curtains: tall narrow rays around the ring that lengthen the reach where they stand. The color shifts between the flare color and the inner color along the ring, whether or not the gradient is on | The curtains drift sideways, ripple in height and shimmer | Curtains: how many, and how fine |
| **Solar wind** | The glow is pressed thin and bright on the side the wind comes from, and drawn out into a long tail on the other side, with streaks along it | The streaks flow down the tail | Streaks: how strongly the tail is streaked |
| **Pulse rings** | The base glow | Rings leave the edge on a steady beat, widen and fade as they travel out to 1.6 times the thickness. The rim brightens as each one leaves | Rings: 1 to 4 in flight at once |

**Solar wind's direction:** `flare.angle`, or straight away from the sun when Respect sun is on and the sun is on. When the sun is almost straight behind or in front of the globe, so it has no side, the wind falls back to `flare.angle`.

**Solar flare** is the heaviest motion. It has three layers:

1. **Corona.** Turbulence that streams outward: noise stretched along the radius and carried away from the edge by the clock, with a second noise bending the first so it boils instead of sliding. It brightens and dims the halo in patches and frays its outer edge. Strength sets its contrast.
2. **Rays.** Long streamers at angles the seed picks, where the reach is up to 2.8 times the thickness. They drift slowly around the ring. The Rays slider (`detail`) sets how far they stand out; at 0 the corona is even all the way round.
3. **Eruptions**, from `events` (5.5). `flare.eruptions` sets how often one starts: never at 0, about one every 12 seconds at 0.1, about one a second at 1, at speed 1. `flare.eruptionSize` sets the largest height: 0.1 to 0.6 globe radii. Each eruption is one of two kinds:
   - **Jet** (about two in three): a tongue that shoots out from the edge, fast at first and slowing, narrower towards its tip, with a bright head. The head then leaves the tongue and travels on as a thin arc that widens and fades, while the tongue behind it cools.
   - **Loop** (about one in three): an arch that rises from two feet on the edge, holds, then thins and fades. It is drawn as part of a circle centred on the edge; the mask hides the half that would lie inside the globe, which is what makes it read as a loop.

   Each eruption also lifts the brightness of the whole corona for a moment: a quick flash that decays slowly. With Respect sun on and the sun on, more eruptions start on the day side. With the gradient on, the cores of eruptions take the inner color.

At strength 0 the Solar flare is its still pose: the corona and its rays, with no eruption.

### 5.7 Performance

- Only the ring of pixels between the edge and `extent` is shaded. Inside the globe the shader returns at once.
- Noise is three octaves of value noise. The eruption loop skips an empty slot.
- A moving flare makes the engine draw every frame, as pulsing markers do. A resting flare costs nothing.
- Check: in the designer at its default size, `getStats().fps` with Solar flare moving stays within 5% of the same design with the flare off, on the builder's machine. The builder records both numbers in the plan's ledger. **[builder]**

### 5.8 Timeline

- Timeline module: `PROPS.flare = [['intensity', 'flare.intensity', 'mul', 0, 4]]`. Nothing else changes there.
- `globe-lib.js`: `KEYFRAME_NAMES.flare = 'Flare'`, so "+ Keyframe" offers it.
- `globe-app.js`: the keyframe card for `flare` has one row, Intensity, built as the atmosphere's is.
- For a visitor with reduced motion the timeline does not play, as today, and the flare shows its still pose at the designed intensity.

### 5.9 Designer (`globe-app.js`)

A section "Atmospheric Flare", directly after "Atmosphere". Its header shows the motion's name when the flare is on, and "Off" otherwise. Rows, each shown only when it applies:

| Row | Key | Shown when |
|---|---|---|
| Flare: On / Off | `flare.enabled` | Always |
| Note: "Atmosphere also shades inside the globe's edge. For a clean center with this ocean, switch Atmosphere off." | | The flare and Atmosphere are both on and the ocean is not Solid |
| Flare color | `colors.flare` | Flare on |
| Gradient: On / Off | `flare.gradient` | Flare on |
| Inner color (sub-row) | `colors.flareInner` | Gradient on, or motion is Aurora |
| Intensity, Thickness, Softness | `flare.intensity`, `.thickness`, `.softness` | Flare on |
| Under glow: On / Off | `flare.underGlow` | Flare on |
| Respect sun: On / Off, with Atmosphere's note when the sun is off | `flare.respectSun` | Flare on |
| Motion: a menu of the seven | `flare.motion` | Flare on |
| Strength, Speed | `flare.strength`, `flare.speed` | Motion is not Still |
| Unevenness / Rays / Curtains / Streaks / Rings | `flare.detail` | Flicker / Solar flare / Aurora / Solar wind / Pulse rings |
| Eruptions, Eruption size | `flare.eruptions`, `flare.eruptionSize` | Solar flare |
| Direction | `flare.angle` | Solar wind, unless the sun sets the direction |
| Note: "The wind blows away from the sun." | | Solar wind, and the sun sets the direction |
| Pattern: Shuffle | `flare.seed` | Solar flare, Aurora, Solar wind |
| Note: "The flare moves while Preview is on, or while the pointer is over the globe." | | Motion is not Still and Preview is off |

- The Motion row is a menu, not a segmented control: seven names do not fit in a row. If the panel has no menu row yet, the builder adds one in the panel's own style. **[builder]**
- "All colors" under Colors gains Flare and Flare inner.

### 5.10 Themes

The designer's rule is that a theme sets every color, and Atmosphere's glow colors are theme colors. The flare's two colors follow that rule: they are theme colors too. **[my call]** The designer builds its list of theme colors from `DEFAULT_CONFIG.colors`, so they join every theme operation by themselves; what follows keeps designs, themes and keyframes made before this change reading as they do today.

- **Built-in themes** each get a flare color and an inner color that suit them. Mono's pair is the default pair of 5.1, so the default design still reads as Mono.
- **A design saved before this change** has no flare colors. When the designer loads one (share link, import, template), the two missing colors come from the theme the design names, when its other colors match that theme; a design that names no theme takes them from any theme its other colors match. Otherwise they are the defaults. So a design saved on Cyber Cyan still opens as Cyber Cyan, not as Custom. A design that names "custom" is left alone: a share link leaves out every value that equals its default, so a new design whose flare was set back to amber by hand looks the same in a link as an old one, and its name is what tells them apart. The engine's `sanitize` is not changed for this: it fills the defaults, which no one sees, because such a design has the flare off.
- **A theme a user saved before this change** has 13 colors and keeps 13: loading it no longer fills the gaps from the defaults. Applying it leaves the flare's colors as they are, and a design matches it on the colors it has. "Save theme" saves all 15 from now on.
- **A theme keyframe made before this change** carries 13 colors. Its card still names its theme, and it leaves the flare's colors as designed.
- **Randomize** applies a theme's colors as it does today, so it sets the flare's colors when the theme has them. It changes nothing else of the flare.

In matching, a flare color is skipped only when one side does not have it. Every other color is compared as today.

### 5.11 Export (`kit.js`) and tooling

- `MODULE_BLOCKS` gains `{ id: 'globe-flare', uses: c => c.flare.enabled }`, after `globe-draw`.
- `tools/sources.mjs` (`SCRIPTS`), `index.html` (a script tag after `globe-draw`) and `tools/node-kit.mjs` gain `globe-flare`. `npm run build` refreshes `dist/animated-globe.html`.
- `tools/install-react.mjs`: its `modules` report gains `flare: config.flare.enabled`.
- The integration prompt, for a design with the flare on, gains one line under "About this design": the flare glows outside the globe's edge only and moves only while the globe animates, and `animated-globe.js` in the kit includes the flare code, so the file is kept whole. The builder words it in the prompt's voice. **[builder]**
- **What changes in the exports** (the export is a contract):
  - Every export: `globe.config.json`, and every place the config is printed, gains the `flare` section and the two colors. The engine file grows by the core changes of 5.2.
  - A design with the flare on: the engine file also carries the flare module, and the prompt carries the line above.
  - Nothing else. The builder proves it by comparing each export tab before and after, for a plain design and for one with overlays and a timeline: the only differences are the ones listed here.
- `SKILL.md` of animate-globe names no module ids today, so no change is expected there. The builder checks it again at the gate.

## 6. Tests

**Node** (`npm test`), in a new `tests/flare.test.mjs` unless noted:

- `sanitize`: the defaults of 5.1; numbers are clamped; an unknown motion falls back to `flicker` with a note.
- `signals`: with `w` at 0, `gain` and `reach` are 1 and there are no eruptions and no rings, for every motion. With `strength` 0 the same. The same clock, settings and seed give the same channels. Flicker's `gain` stays between `1 - strength` and 1.25. Breathe repeats every `4 / speed` seconds. Pulse rings holds 1 to 4 phases, evenly spaced. Solar wind's direction follows `flare.angle`, follows the sun when it should, and falls back when the sun has no side.
- `events`: `eruptions` 0 gives none; never more than six; every age is between 0 and 1; the same clock gives the same list; a later clock never changes an eruption that has started; no eruption is higher than `eruptionSize` allows.
- `extent`: for a sweep of settings, no channel draws beyond it.
- `kit.test.mjs`: a plain design's engine has no flare module; a design with the flare on has it, after the draw module. The test that pins the list of modules gains the new id.
- `lib.test.mjs`: the core fits its new cap, the flare module fits 16,000, and the flare block strips to code that compiles (the existing loop over `SCRIPTS` covers this). `KEYFRAME_NAMES` still matches `KEYFRAME_KEYS`.
- `types.test.mjs`: passes with the new interface, colors and keyframe type.
- `timeline.test.mjs`: a `flare` keyframe eases `flare.intensity`.

**Browser** (a new `tests/flare.browser.mjs`, run in the served designer like the others). The first two are the ones the feature rests on:

- **`no-bleed`**: for each ocean mode (solid, glass, clear) with a solid and a clear background, for each motion at several pinned clock times (Solar flare with an eruption in flight), with the gradient and the under glow on: every pixel more than one pixel inside the globe's edge is the same, to the last bit, as in the same design with the flare off.
- **`crisp-edge`**: the statement of 5.4, with the Still motion, a clear ocean and a clear background, along lines out from the center at several angles: the alpha is 0 at 1.5 pixels inside the edge; the highest alpha on the line lies within 1.5 pixels outside the edge; from there outward it never rises by more than the dither's one level. Run at two globe sizes, at thickness 0.02, 0.3 and 1, at softness 0 and 1, and at intensity 0.5, 1 and 2.
- `off-unchanged`: with the flare off, the frame is the same, to the last bit, as that of a globe created without the module. (`use()` replaces a module by name for globes created afterwards, so the test can register an empty one under the name `flare` for the comparison.)
- `moves` and `rests`: for each motion but Still, frames differ over time with Preview on; with Preview off and no pointer, the frames come to rest and the engine stops drawing.
- `reduced-motion` (needs it emulated): frames do not change over time, and they equal the still pose.
- `restore`: after a lost and restored graphics context the flare is back, the same picture at a pinned clock.
- `shader-failure`: with the module's shader broken on purpose, the globe reaches `ready`, the console says why once, and the frame equals the design with the flare off. The engine's own fallback covers only the engine's programs, so the draw suite's trick does not apply here: the test breaks the flare's shader itself, through the graphics context a probe module is given.
- `compiles`: every motion draws with status `ready` and no console error.
- Designer: the section's rows show and hide per 5.9; the Motion menu changes the config; a `flare` keyframe can be added and its card shows Intensity; the export carries the module only with the flare on.
- Themes (5.10): a 13-color design on a built-in theme other than Mono opens as that theme; a 13-color saved theme applies without changing the flare's colors and is still shown as the design's theme; a 13-color theme keyframe's card names its theme; the default design and Reset read as Mono.

Tests pin the clock through a probe module that keeps the context it is given, as `tests/draw.browser.mjs` does.

## 7. Gate

As in the sustainment skill: `npm test` green, no new browser failures against the base branch, `npm run build` refreshed and committed, all three size caps hold (core, timeline module, flare module), the export differences are exactly those of 5.11, and `SKILL.md` of animate-globe still matches the tool.

## 8. Later opportunities for the motion engine (not built now)

Found while designing this, in rough order of worth:

1. **Bursts on request.** `globe.flare.burst({ angle, size })`, so the host page can set off an eruption when something happens: a sale, an alert, a deploy.
2. **A burst keyframe.** One eruption at a chosen moment and angle in a timeline, for an intro that ends on a flare.
3. **Reacting to the visitor.** The flare surges when the globe is flung and swells on hover.
4. **Tied to the globe's data.** An eruption at the bearing where an arc lands, or at a marker.
5. **Gradient presets.** Ember, Aurora, Ice and the rest of the shared gradient library, with three stops instead of two colors.
6. **More motions.** Storm (forks of lightning), Orbiting glint (a bright spot that circles the rim), Embers (sparks that drift off the edge), Eclipse (a dark disc with a corona, as a preset).
7. **Anchored activity.** Eruptions tied to places on the globe, so they turn with it.
8. **Layered motions.** Two at once, such as Solar flare with Flicker.

Items 1 and 2 are cheap to add later because eruptions are a pure function of the clock: a burst on request is one more entry in the list `events` returns. Item 1 needs a method on the instance, and item 2 an override the timeline sets; neither exists yet.

## 9. Left to the builder

- Every number in 5.6, within the behaviour its row describes.
- The shader's noise functions and how the eruption shapes are drawn.
- The slot length and hash of `events`, and how strongly Respect sun weights eruptions to the day side.
- The menu row for Motion, if the panel has none.
- The flare colors of each built-in theme.
- The wording of the notes, tips and the integration prompt's line.

## 10. Calls made by Claude, to review

- The flare's two colors are theme colors, like Atmosphere's glow colors, with the rules of 5.10 so that nothing saved before this change opens differently. The other way would be to keep them out of themes altogether (as `flare.color` and `flare.innerColor`): simpler, but then picking a theme never recolors the flare.
- "Crisp" is tested as: the brightest point is at the edge and the glow never rises outward (5.4). Not as a share of the peak at a set distance, which would depend on the thickness the designer picks.
- Atmosphere and the flare can both be on. A note in the panel says what Atmosphere does to a clear center.
- The flare moves only while the globe animates (Preview on, or the pointer over the globe), like markers and arcs. It does not have a Play button of its own.
- At rest and under reduced motion the flare shows a still pose that keeps its structure (rays, curtains, tail) and drops its events.
- One `detail` key serves five motions under five names, instead of five keys.
- The default motion is Flicker and the default colors are amber.
- A `flare` keyframe type for intensity. No intro recipe changes.
- The flare is drawn over Atmosphere and under the globe, its markers and its arcs.
- The flare module has a size cap of its own: 16,000 characters.
- Randomize does not switch the flare on or change its settings; the theme it applies does set the flare's colors.
