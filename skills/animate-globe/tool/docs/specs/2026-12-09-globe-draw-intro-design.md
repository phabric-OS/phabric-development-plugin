# Draw intros: design

Date: 2026-12-09. Branch: `feature/globe-draw-intro`. Adds to spec 10 (the timeline) of `2026-12-08-globe-features-design.md`.

Marks: **[user]** decided by the user. **[my call]** decided by the author, open to correction. **[builder]** left to the builder.

## 1. Intent

The timeline's Intro menu gets a family of intros called **Draw**, in which the globe is drawn in front of the visitor instead of fading or sliding in. **[user]**

Today's "Draw on" intro does not draw anything: it fades the land in (`landReveal` 0 → 1), then switches markers and arcs on. The new intros reveal the globe's own ink (rim, grid, coastlines, dots, fills) progressively.

## 2. Goals, non-goals, anti-goals

**Goals**
- Seven Draw types, each one entry in the Intro menu, named "Draw: <type>" **[user]**:
  Single line, Spiral, Stipple, Sweep, Pole to pole, Ripple, Scatter.
- Draw is a keyframe type like any other, so it round-trips through Copy config, Import, the share link, templates and every export, can be added by hand from **+ Keyframe**, and stays editable after an intro is chosen. **[my call]**
- A finished draw is the design, exactly: at amount 1 the globe renders pixel for pixel as it does without the feature.

**Non-goals**
- No pen-tip sprite, no several pens at once, no continent-by-continent order.
- Markers, arcs and overlays are not drawn by the pen. The intro recipes switch markers and arcs on near the end, as "Draw on" does.
- The ocean, the atmosphere and the background are not part of the draw.
- "Draw on" keeps its name and recipe. **[my call]**
- No new panel rows. The style lives on the keyframe and is edited on its card.
- The timeline still does not wait for the coastline data to load (true of every intro today).

**Anti-goals**
- Raising a size cap. Exports that do not use Draw grow only by the core hook, and designs with a timeline also by the few lines the timeline module needs to know the keyframe type (about 250 characters).
- A shader patch that fails silently, or that leaves a globe that does not render: not for a missing anchor, and not for a patched shader that a browser refuses to compile.
- Any change to how a design without a draw keyframe looks.

## 3. Constraints

- House rules of the tool (see the animate-globe-sustainment skill): engine and modules have no dependencies; every setting is a config key; optional drawing code lives in a module with a `uses(config)` rule in `MODULE_BLOCKS`; never fail silently; reduced motion respected; the export is a contract.
- Size caps, both asserted in `tests/lib.test.mjs`. The stripped core is 115,466 of 115,728 characters, so 262 are left; the core hook below is estimated at about 215. The stripped timeline module is 17,320 of 18,000, so 680 are left; section 5.2 is estimated at about 250. If either does not fit, stop and ask the user: neither cap is raised without them.
- WebGL2 only, as today.

## 4. Approaches

| | Approach | Trade-off |
|---|---|---|
| **A (chosen)** | A new engine module `globe-draw.js` plus a small core hook. The module patches three core shaders when they are compiled and sets a few uniforms per frame | Only designs that use Draw carry the code. The core grows by about 215 characters and the timeline module by about 250. The patch depends on the text of the core shaders, so tests guard every anchor |
| B | Build the draw into the core shaders and draw calls | Simplest code, but every export grows by several thousand characters and the size budget must be raised, which is the user's decision |
| C | A recipe from existing keyframes (`landReveal`, `opacity`, `landStyle`) | No engine change, but nothing is drawn progressively. This is what "Draw on" already does |
| D | The same as A, but inside the timeline module | Every design with a timeline would carry the draw code, used or not. The house rule asks for a module per optional feature |

A was chosen by the author; the user handed over the how. **[my call]**

## 5. Design

### 5.1 The keyframe type

- `KEYFRAME_KEYS` gains `draw: ['amount', 'style']`. `sanitize` already accepts a number, `'design'` or `{ rel }` for `amount`, and a string of at most 64 characters for a key named `style`, so it needs no other change.
- `amount`: 0 = nothing drawn, 1 = the finished design. `'design'` resolves to 1.
- `style`: one of `line`, `spiral`, `stipple`, `sweep`, `poles`, `ripple`, `scatter`. An unknown style draws as `line`.
- `animated-globe.d.ts`: `'draw'` joins `KeyframeType`, and a `DrawStyle` union documents the styles.

### 5.2 Timeline module

Kept to what the timeline needs to evaluate the type. Everything else is in the draw module.

- `PROPS.draw = [['amount', 'draw', 'mul', 0, 1], ['style', 'drawStyle', 'set']]`. The override paths `draw` and `drawStyle` have no dot, so they are "one module's word to another" and never change the config in effect.
- `designValue`: any path without a dot is 1 (today's rule for `opacity` and `reveal`, widened). So the designed `draw` is 1, and the designed `drawStyle` is 1 too, which is not a style name: the draw module reads that as "no style said" (5.4).
- `stateAt`: a switch whose value is a string passes through as it is, instead of being coerced to a boolean. Only `style` and `city` values can be strings after `sanitize`, and both other users have their own branch.
- No change to `mixStates`. During a hand-over the style falls back to the designed value (1), and the draw module keeps the last style it was given.
- When a keyframes list with a draw keyframe is first read and no module named `draw` is registered, the timeline module says so once per page with `console.info`, in the words of the core's missing-module note. The globe then shows fully drawn throughout.

### 5.3 Core hook (the only core changes)

1. `KEYFRAME_KEYS` string: `draw:amount,style`.
2. `program(vs, fs)`: each registered module that has a `glsl(src)` function is given both sources and returns them, changed or not. If the changed sources fail to compile or link, the core builds the program from its own sources instead, so a patch can never cost the globe. An error from the core's own sources is thrown as today.
3. `drawLines` sets `uSet = (channel, instance count)` on its program before drawing. Channel: 0 grid, 1 coastline. An unpatched shader has no `uSet`, and setting a missing uniform is a no-op.
4. The module context gains `P`, the engine's programs, so a module can set uniforms on them.

A module declares the shader hook at registration: `AnimatedGlobe.use({ name, init, glsl })`.

### 5.4 The draw module (`src/engine/globe-draw.js`, script id `globe-draw`, module name `draw`)

Public surface: `AnimatedGlobe.draw = { STYLES, util: { plan, patch } }`. `STYLES` is the list of style ids. `plan` and `patch` are pure, for the tests.

**`plan(style, amount, has)`** turns a style and an amount into what the shaders need. `has = { grid, coast, dots }` says which layers the design shows, by the engine's own rules (`globe.grid`; the outline rule in `applyTweens`; `STYLE[land.style][0]`). It returns:
- `rim`, `grid`, `coast`: the fraction of the rim circle, of the grid segments and of the coastline segments that are drawn, in buffer order.
- `dots`: how far down the dot lattice the dots are drawn, from the north pole (0) to the south (1).
- `fade`: an opacity for each of grid (with the rim), coast, dots and fill (fill patterns and city lights).
- `mask`: a mode (0 = none) and its progress, for the styles that reveal by position on the sphere.

At amount 1 every fraction and opacity is 1 and the mask mode is 0, whatever the style.

| Style | What `plan` does |
|---|---|
| `line` | Phases in order, each skipped when the design has no such layer, sharing the time by weight: rim (1), grid (4), coastlines (5), then everything else fades in (1.5). With neither grid nor coastlines, the dots are drawn by count instead (8.5), then the fade |
| `stipple` | Dots by count (7), then everything else fades in (3). Without dots, everything fades in over the whole length |
| `spiral` | Mask: one ribbon of 8 turns from the north pole to the south |
| `sweep` | Mask: a meridian turning once round, starting at the left edge of the designed view (designed longitude − 90°) and moving east, so it crosses the visible face first. The face in view takes 0.7 of the draw and the far side 0.3 |
| `poles` | Mask: a parallel travelling from the north pole to the south |
| `ripple` | Mask: a circle growing from the designed centre (`globe.latitude`, `globe.longitude`) to its antipode. The face in view takes 0.7 of the draw and the far side 0.3 |
| `scatter` | Mask: patches about 8° wide, each appearing at its own random time |

The weights, the number of turns, the patch size and the softness of each mask's edge are starting values. **[builder]** may tune them by eye.

**Order of the ink.** Grid segments are in buffer order: meridians west to east, each south to north, then parallels south to north. Coastline segments are ring by ring in data order. Dots are in the lattice's order, north to south, which is also the order of their height on the sphere, so the dot shader can cut by position and needs no count. The draw uses these orders as they are.

**The shader patch.** `glsl(src)` recognises three core shaders by a token each has alone and patches them at named anchors:
- Line vertex shader: culls instances past the drawn fraction of its set, and shortens the last one so the tip moves smoothly.
- Dot vertex shader: culls land dots below the drawn part of the lattice. City lights, drawn by the same shader, are left alone and follow the fill fade. The shader tells the two apart without a new uniform if it can (city lights are drawn with a halftone size of zero); if that proves fragile, `drawDots` sets `uSet` too, budget allowing. **[builder]**
- Surface fragment shader: multiplies the front and far-side coverage layers, the fill patterns and the rim by the fade and by the mask at that point of the sphere. The mask is evaluated in globe space, so drawn ink turns with the globe, and separately for the far side, so the draw shows through a glass globe and through the far-side grid.
- For the mask styles except `scatter`, a thin bright line in the outline colour marks the moving edge while the draw is under way. **[my call]** The builder may tune or drop it if it reads badly.

Every uniform the module sets means "hidden", so the default of zero is the finished globe: after a restored graphics context, and for a module that has nothing to draw, the patched shaders render exactly as the unpatched ones.

A patch is all or nothing per shader. If an anchor is missing (engine and module out of step), that shader is left as it was. If a browser refuses a patched shader, the core falls back to its own (5.3). Either way the module finds out when it starts, and again after a restored context, by looking for its uniforms in the three programs. If any is missing it logs one `console.error` naming itself and the draw is off: the globe shows finished.

**The style in use.** The module keeps the last style name it was given. A `drawStyle` that is not one of `STYLES` (the designed value 1 during a hand-over, or an unknown name) leaves it as it is; before any style has been named it is `line`.

**Per frame.** In its `frame` hook the module reads `ctx.value('draw')` and `ctx.value('drawStyle')`, runs `plan`, and sends the uniforms only when they changed. With no override, it sends the finished state once. Its `restore` hook resends. The module must be registered after the timeline module so it reads this frame's values: the script order and `MODULE_BLOCKS` order give that.

### 5.5 Intros (`globe-lib.js`)

`INTROS` gains seven entries after the existing thirteen:

| id | Name | Length | Ease |
|---|---|---|---|
| `drawLine` | Draw: Single line | 4 s | easeInOut |
| `drawSpiral` | Draw: Spiral | 3 s | easeInOut |
| `drawStipple` | Draw: Stipple | 3 s | easeOut |
| `drawSweep` | Draw: Sweep | 2.5 s | easeInOut |
| `drawPoles` | Draw: Pole to pole | 2.5 s | easeInOut |
| `drawRipple` | Draw: Ripple | 2.5 s | easeOut |
| `drawScatter` | Draw: Scatter | 2.5 s | linear |

Each recipe is one `draw` keyframe at 0 s from `{ amount: 0, style }` to `{ amount: 'design', style }`, plus `markers` on at 85% of the length and `arcs` on at the end, both ending on `'design'`. All carry `group: 'intro'`.

`GlobeLib.DRAW_STYLES` holds `[id, name]` for the card's select. A test keeps its ids equal to `AnimatedGlobe.draw.STYLES`.

### 5.6 Designer (`globe-app.js`)

- The Intro menu lists the seven new entries (it is built from `INTROS`). The menu already scrolls.
- `KEYFRAME_NAMES.draw = 'Draw'`, so **+ Keyframe** offers Draw and the drawer shows a Draw lane.
- The keyframe card for a draw: a **Style** select and the usual From / To **Amount** sliders (0 to 1), built the way the `landStyle` and `landReveal` cards are. Changing the style writes it to both `from` and `to`.
- A draw keyframe added by hand starts as `from { amount: 0 }`, `to { amount: 1 }`, style `line`, 2 s long, so it shows something at once.
- Deleting a Draw intro's draw keyframe, by the Delete key or the card's Delete, deletes the whole intro, as Intro ▾ None does: its markers and arcs keyframes, the bracket and the menu's name go too, and the toast's Undo brings them back. Its markers or arcs keyframe alone, and a draw keyframe added by hand, still go alone (`GlobeLib.keyframesToDelete`). **[user]**
- `index.html` gets the `globe-draw` script tag after `globe-timeline`.

### 5.7 Export (`kit.js`) and tooling

- `MODULE_BLOCKS` gains `{ id: 'globe-draw', uses: c => hasTimeline(c) && c.timeline.keyframes.some(k => k.type === 'draw') }`, after `globe-timeline`.
- `tools/sources.mjs` (`SCRIPTS`), `tools/node-kit.mjs` and `tools/install-react.mjs` (its `modules` report) learn the new block.
- What changes in exports, to be stated in the commit: the engine text of every export changes by the core hook, with no change in behaviour; a design with a draw keyframe also carries the draw module. The prompt and snippet of a design without a draw keyframe do not change: prove it with SHA-256 hashes before and after, for a plain design and for one with overlays and a timeline.

### 5.8 Behaviour that follows from the existing timeline

- Reduced motion: the timeline shows its end state at once, so the globe is finished from the first frame.
- Loop: the hand-over back to 0 s eases the amount from 1 to 0 over 0.8 s, then the draw plays again.
- A visitor's drag during Once: the globe finishes drawing over 0.4 s, in the same style.

## 6. Tests

**Node (`npm test`)**
- `tests/draw.test.mjs` (new): `plan` at 0, 1 and between for every style; monotonic in amount; phases skip absent layers; unknown style is `line`. `patch` applied to the three shaders cut from the engine source changes each one and finds every anchor exactly once; applied to the other shaders it changes nothing; with an anchor removed it returns the source unchanged and reports it.
- `tests/lib.test.mjs`, existing caps: the stripped core within 115,728 and the stripped timeline module within 18,000.
- `tests/timeline.test.mjs`: a draw keyframe gives `values.draw` and `values.drawStyle` as a string; the other switches are still booleans.
- `tests/lib.test.mjs`: the intro id list; each new recipe sanitizes with no notes; `DRAW_STYLES` matches the module. The existing intro test allows 2.5 s and expects every `to` value to be `'design'`: the Draw recipes are allowed their own lengths (5.5), and their `style` is exempt.
- `tests/kit.test.mjs`: the module list; the draw module is exported only for a design with a draw keyframe.
- `tests/engine.test.mjs`, `tests/types.test.mjs`: a draw keyframe survives `sanitize`; the types match.

**Browser (`tests/draw.browser.mjs`, new, run like the other suites)**
- The patched shaders compile: the globe reaches `ready` with the module loaded, and the module finds its uniforms.
- A module whose `glsl` breaks a shader does not stop the globe: it still reaches `ready` on the core's own shaders.
- A visitor's skip midway through a draw finishes in the style it started in.
- For each style, with a manual timeline: at 0 s no ink shows; midway some does; at the end the frame equals the same design without a timeline.
- With the module loaded and no draw keyframe, a frame equals the reference the other suites already use.
- Designer: the Intro menu lists the seven; choosing one adds its keyframes and names the bracket; the card shows Style and changes it; **+ Keyframe → Draw** adds a working keyframe; the export carries the module only when a draw keyframe exists.
- Reduced motion (emulated): the globe is finished at once.

## 7. Gate

As in the sustainment skill: `npm test` green, no new browser failures against the base branch, `npm run build` refreshed and committed, the size budget holds, export hashes as section 5.7 says, and `SKILL.md` of animate-globe still matches the tool (the handoff's `modules` list can now name `globe-draw`).

## 8. Left to the builder

- All tuning values in 5.4 and the lengths in 5.5.
- The exact uniform layout and anchor strings.
- Whether newly landed dots grow in over a few instances.
- Antialiasing of the spiral's ribbon edge, where it is cheap.
- How the browser suite counts "ink" pixels.
