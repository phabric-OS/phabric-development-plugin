# Globe Phase 4 Implementation Plan: timeline

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task by task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** A keyframe timeline that choreographs the globe, its light and its overlays into the designed hero: preset intros, Once or Loop playback with a Delay pause, a drawer to edit it, and exports that carry it.

**Architecture:**
- **Core (`#globe-engine`), kept small:**
  - the `timeline` section, `interaction.drag`, and the keyframe rules in `sanitize()`
  - a split between the designed config and the config in effect: modules override values, the engine draws the config in effect, `getConfig()` returns the design
  - a few additions to the module context (`value`, `design`, `view`, input state, instance API from a module)
- **`#globe-timeline`, a new block after `#globe-overlays`:** registers with `AnimatedGlobe.use()`. Holds the pure evaluation (Node-tested), playback, the city names for Fly to, and the instance API. Exported only when `timeline.enabled` and there are keyframes.
- **`#globe-overlays`:** reads the timeline's per-overlay state (alpha, paused) through `ctx.value('overlay:<id>')` and the component opacity through `ctx.value('opacity')`.
- **`#globe-lib`:** intro recipes and the pure helpers of the drawer (lanes, snapping).
- **`#globe-app`:** the Timeline button, the drawer, the keyframe and End state cards, the designed view, exports and prompt, two built-in templates.

**Tech Stack:** plain ES2020, WebGL2, no dependencies. `node:test` for logic. Playwright MCP against `node tests/serve.mjs 8765` for browser checks, in a new `tests/timeline.browser.mjs` built like `tests/overlays.browser.mjs`.

**Spec:** `docs/specs/2026-12-08-globe-features-design.md`. Phase 4 covers section 10, sections 6.1, 6.2 and 6.4 as they apply to the timeline, the two phase 4 rows of the built-in templates table in 7.3, and the phase 4 items in section 12.

## Global Constraints

- **One file:** a self-contained `index.html`. New files only under `tests\`.
- **Engine independence:** the core, `#globe-overlays` and `#globe-timeline` stay dependency-free, never refer to the designer or `#globe-lib`, and touch no DOM at load time.
- **Size budget (user decision, 2026-12-09):** with no overlays and no timeline, the stripped exported core is at most **115,728 characters** (was 112,728). The test in `tests/lib.test.mjs` enforces it. It is 111,727 before this phase.
- **Never in the config:** playback writes overrides only. `getConfig()`, Copy config, the link and templates never hold a mid-animation value (spec 10.1).
- **Reduced motion:** the timeline does not play. The globe shows the view the timeline ends on at once.
- **Settings:** every timeline and keyframe field has a default and a range or enum in the core.
- **Clear errors:** a keyframe that cannot be used is dropped with a note. Nothing rejects unhandled.
- **Restrained look:** existing row helpers and CSS, 8px rhythm, rows and lanes only when they apply. Copy is plain sentences with no exclamation marks.
- **No git:** there are no commit steps.

## Calls made in this plan, to review

- `target` and `group` are `''` when unset, not `null`; `null` is read as `''` without a note. `from` and `to` are `null` or an object.
- `interaction.drag: false` turns off both dragging and the arrow keys.
- After Once, an overlay's shown or hidden state holds: one hidden by Stop or Fade out stays hidden, and reduced motion shows those final states. A loop has no last frame to rest on, so at rest (hover pause, reduced motion) all its overlays show. (Changed after the phase review.)
- `{ rel: k }` multiplies for scale, intensity, opacity and rotation speed, and adds for position, latitude, longitude and light angles.
- Theme colors blend inside the module, frame by frame. Land style, arcs and markers keyframes are switches that ride the engine's existing fades, so scrubbing across them shows a short fade instead of an exact frame.
- Without the timeline module, an instance has no `timeline` property.
- City names for Fly to live in the timeline module, not the core.
- A `target` on a keyframe type that takes none is cleared without a note.
- The core fades only its glass disc under an `opacity` override. The timeline module fades the canvas (keeping the canvas's own opacity), and the overlays module fades its layer. This kept the core inside its budget.
- A rotation keyframe always lands on its target, even when a frame skips past its end.
- In a loop, a hover or drag eases to the End state over 0.4 s (the spec gives no time for this).
- `timeline: 'manual'` removes only the automatic start and the reactions to visitors. A loop still plays again by itself once `play()` is called, so the designer previews loops.
- Space plays and pauses only when focus is on nothing, the globe, a bar, the End state marker or the playhead. On any other button, choice or field, Space stays that control's own key.
- Arrow keys and Delete act on the selected keyframe only when focus is in the lanes or on nothing, so they never fight the globe's own arrow keys or a slider.
- The Timeline button sits at the top left of the stage, not in the stage toolbar, because that toolbar hides when the box is not responsive. The F stats moved down to make room.
- The transport bar is 48 px tall (32 px controls on the 8 px rhythm), not 40. The lanes area grows with its lanes, up to eight rows, then scrolls.
- There is no separate on and off switch: the first keyframe turns the timeline on, and removing the last turns it off.
- Choosing an intro does not play it. Applying a template that has a timeline opens the drawer and plays it once.
- "+ Keyframe" for an overlay type targets the first overlay; the card's Overlay row changes it. These types are offered only when the design has overlays.
- The keyframe card also has "Starts from" (where it is, or set values), which the spec's list does not name, so an intro's starting values can be edited. Switch values (arcs, markers, direction, land style, theme) offer "Design" as a choice; numbers use "Relative to design".
- Deleting an overlay deletes its keyframes, and the toast's Undo restores both.
- "Use current view" rounds to 0.1 degrees, like the Latitude and Longitude rows.
- Brand Reveal and Logo Orbit use Fit: Contain at scale 0.6, so their rings stay inside the frame.
- Sizes after this phase, comments stripped: core 115,295 characters (budget 115,728), overlays module 40,913, timeline module 16,245.

## Review Focus

1. **Destroy during playback, and two globes with timelines on one page.** Expected: no timers or overrides outlive an instance; each plays on its own.
2. **A config change during playback** (the designer edits Scale while the timeline plays). Expected: `'design'` and `rel` values follow the new design on the next frame; nothing snaps back to an old value.
3. **Zero-length and overlapping keyframes** (`dur: 0`, two zooms at the same `at`, a keyframe at 600 s). Expected: no NaN reaches the engine; the later keyframe wins.
4. **An overlay removed while keyframes target it.** Expected: `sanitize` drops those keyframes with a note, and the drawer loses the lane.
5. **Interaction at the edges:** a drag in the last frames of Once, a hover during the loop's ease back, the tab hidden mid-play. Expected: one clean hand-off to the End state or the wait, never two eases fighting.

---

### Task 1: Core config and keyframe rules

**Files:** Modify `index.html` (`#globe-engine`: defaults, tables, `sanitize`, `noteMissing`). Test `tests/engine.test.mjs`, `tests/lib.test.mjs` (budget number).

**Interfaces — Produces:**
- `DEFAULT_CONFIG.interaction.drag = true`
- `DEFAULT_CONFIG.timeline = { enabled: false, play: 'once', delayPause: 3, intro: 'none', keyframes: [] }`; `timeline.play` is `'once' | 'loop'`; `timeline.delayPause` is `[0, 30, 0.1]`
- `AnimatedGlobe.KEYFRAME = { type: 'zoom', at: 0, dur: 1, ease: 'easeOut', target: '', group: '', from: null, to: null }`; `at` `[0, 600, 0.01]`, `dur` `[0, 60, 0.01]`; `ease` is `linear | easeIn | easeOut | easeInOut | spring`; `group` is `'' | 'intro'`
- `AnimatedGlobe.KEYFRAME_KEYS`: `{ zoom: ['scale'], position: ['x', 'y'], rotation: ['lat', 'lon'], flyTo: ['city', 'lat', 'lon'], rotationSpeed: ['speed', 'direction'], opacity: ['opacity'], light: ['azimuth', 'elevation', 'timeOfDay'], atmosphere: ['intensity'], landReveal: ['amount'], landStyle: ['style'], theme: ['colors'], arcs: ['enabled'], markers: ['show'], overlayBegin: [], overlayPause: [], overlayStop: [], overlayFadeIn: [], overlayFadeOut: [] }`
- A value in `from` or `to` is a finite number, `'design'`, `{ rel: finite number }`, a boolean, a string of at most 64 characters, or for `colors` an object of `#RRGGBB` strings under the config's own color names.

- [x] **Step 1: failing tests** in `tests/engine.test.mjs`:
  - `timeline defaults and interaction.drag`: `sanitize({}).timeline` deep-equals the default above; `interaction.drag === true`; `sanitize({ timeline: { play: 'bounce', delayPause: 99 } })` gives `play: 'once'`, `delayPause: 30`, with notes.
  - `keyframes are validated item by item`: input of five keyframes: a good zoom (`from: { scale: { rel: 0.3 } }, to: { scale: 'design' }`); one with `type: 'warp'`; a zoom with `to: { scale: 'big', bogus: 1 }`; an `overlayFadeIn` with `target: 'ov-9'` and no such overlay; a `theme` with `to: { colors: { dots: '#12AB34', nope: '#000000', light: 'red' } }`. Expect three kept (ids `kf-1..`), the zoom's values unchanged, the bad zoom's `to` equal to `{}`, the theme's colors equal to `{ dots: '#12AB34' }`, and notes matching `/warp/`, `/ov-9/`, `/bogus/`.
  - `keyframe targets`: an `overlayStop` with `target` naming a real overlay is kept; a `zoom` with `target: 'ov-1'` keeps `target: ''`; `target: null` and `group: null` give `''` with no note; 70 keyframes give 64 and a cap note.
  - `a timeline without its module says so once` (same style as the overlays note test).
- [x] **Step 2:** run `node --test "tests/*.test.mjs"`. Expected: the new tests fail.
- [x] **Step 3:** implement. `timeline.keyframes` goes through `sanitizeList` with `{ cap: 64, idPrefix: 'kf' }`, then the per-type value check, then the target check against `out.overlays` (so `overlays` is sanitized first). Set the budget in `tests/lib.test.mjs` to `115728`.
- [x] **Step 4:** run the Node suite. Expected: all pass.

### Task 2: Core: the design and the config in effect

**Files:** Modify `index.html` (`#globe-engine` `create`). Test `tests/timeline.browser.mjs` (new), `tests/engine.test.mjs`.

**Interfaces — Produces** (module context):
- `ctx.override(path, value)`: as today, plus the paths `'opacity'` (0..1, the whole component), `'reveal'` (0..1, multiplies the land's draw-on) and `'overlay:<id>'` (any value, for other modules). `undefined` releases. `'section.key'` paths change the config in effect from the next frame, through the engine's usual reconcile, with no ease added by the override itself.
- `ctx.value(path)`: the override in force, or `undefined`.
- `ctx.design()`: the designed config. `ctx.config()` keeps returning the config in effect.
- `ctx.view(lat, lon, now)`: turns the globe to face there by the shortest way; `now` true skips the easing.
- `ctx.state()` gains `hovering`, `dragging` and `inputs` (a count of drags started and arrow keys used).
- A module instance's `api` object is merged into the instance `create()` returns.
- `getConfig()` returns the design. Its latitude and longitude are the live view only while `timeline.enabled` is false.
- `interaction.drag: false`: no drag, no arrow keys, no grab cursor.

- [x] **Step 1: failing browser checks** in `tests/timeline.browser.mjs` (a `checks` map and `run(names)` like the overlays file; a `mount(config, options)` helper that creates a globe in its own 400×400 box). Each registers a throwaway module with `AnimatedGlobe.use` to reach `ctx`:
  - `override-scale`: overriding `'globe.scale'` to half changes `getStats().radius` to half within two frames; `getConfig().globe.scale` is unchanged; releasing restores the radius.
  - `override-style-fades`: overriding `'land.style'` leaves `getConfig().land.style` alone and `ctx.config().land.style` reads the override.
  - `override-opacity`: `'opacity'` 0.25 gives the canvas a computed opacity of 0.25; releasing restores the canvas's own value.
  - `view-shortest`: from longitude 170, `ctx.view(0, -170, true)` leaves `state().lon` at 190.
  - `designed-view`: with `timeline.enabled` true and one keyframe, after `ctx.view(10, 50, true)` `getConfig().globe.longitude` is still the designed one; with the timeline off it is 50.
  - `drag-off`: with `interaction.drag: false`, a pointer drag and an arrow key leave the view unchanged and `inputs` at 0.
  - `module-api`: a module returning `{ api: { hello: () => 1 } }` gives `globe.hello() === 1`.
- [x] **Step 2:** run them. Expected: all fail.
- [x] **Step 3:** implement. Keep `cfg` as the config in effect so drawing code is untouched; hold the design beside it; rebuild `cfg` and reconcile at the start of a frame when an override changed. An override-driven reconcile must not restart the light blend every frame and must not run the latitude and longitude patch logic.
- [x] **Step 4:** run these checks, the full overlays browser suite and the Node suite. Expected: all pass; the core stays within 115,728.

### Task 3: Timeline module: evaluation

**Files:** Modify `index.html` (new `<script id="globe-timeline">` after `#globe-overlays`). Modify `tests/load.mjs` users as needed. Test `tests/timeline.test.mjs` (new).

**Interfaces — Produces** on `AnimatedGlobe.timeline`:
- `CITIES`: about 60 `{ name, lat, lon }`, sorted by name.
- `util.ease(name, u)`: `u` in 0..1 to eased progress; `spring` overshoots and ends on 1.
- `util.duration(timeline)`: the latest `at + dur`, 0 when empty.
- `util.resolve(value, designValue, how)`: a number stays; `'design'` gives `designValue`; `{ rel: k }` gives `designValue * k` when `how` is `'mul'` and `designValue + k` when `'add'`.
- `util.stateAt(timeline, design, t)`: `{ values: { path: value }, overlays: { id: { alpha, paused } }, face: { lat, lon, u, kf } | null }`. `values` holds only the properties some keyframe drives. `face` is the rotation or flyTo keyframe in force at `t` with its eased progress `u`; the module turns it into a view at run time, because the starting side is wherever the globe faces then.
- Paths: zoom `globe.scale` (clamped to `[0.05, 3]`); position `globe.offsetX`/`globe.offsetY`, or `container.x`/`container.y` when `container.position` is `'fixed'`; rotationSpeed `interaction.speed`, `interaction.direction` and `globe.preview: true`; opacity `opacity`; atmosphere `atmosphere.intensity`; landReveal `reveal`; landStyle `land.style`; theme `colors.<name>`; arcs `arcs.enabled`; markers `markers.show`; light `light.azimuth` and `light.elevation`, or the time-of-day key `light.mode: 'time'` uses.

- [x] **Step 1: failing tests** in `tests/timeline.test.mjs`, with `D = sanitize({ globe: { scale: 0.8 } })`:
  - `ease`: every name gives 0 at 0 and 1 at 1; `easeOut(0.5) > 0.5`; `easeIn(0.5) < 0.5`; `spring` exceeds 1 somewhere.
  - `resolve`: `(0.4, 0.8, 'mul') → 0.4`; `('design', 0.8, 'mul') → 0.8`; `({ rel: 0.5 }, 0.8, 'mul') → 0.4`; `({ rel: 0.1 }, 0.8, 'add') → 0.9`.
  - `a zoom eases from its from to its to`: zoom at 1 for 2 s, linear, `from { rel: 0.5 }`, `to 'design'`: `globe.scale` is 0.4 at `t = 0` and `t = 1`, 0.6 at `t = 2`, 0.8 at `t = 3` and `t = 9`.
  - `no from starts at the value in effect`: a second zoom at 4 with `to: 1.2` and no `from` reads 0.8 at `t = 4` and 1.0 halfway.
  - `a later keyframe cuts in`: zooms `0..4 → 2.0` and `2..3 → 1.0` (linear, first from 1.0): at `t = 2` the value is 1.5; at `t = 2.5` it is 1.25; at `t = 3.5` it is 1.0.
  - `only driven properties appear`: with one zoom, `Object.keys(values)` is `['globe.scale']`.
  - `overlays`: `overlayFadeIn` on `a` at 1 for 1 s gives alpha 0 at 0, 0.5 at 1.5, 1 at 3; an overlay with no keyframes is absent; `overlayPause` sets `paused: true` from its `at`; `overlayStop` gives alpha 0; `overlayBegin` gives alpha 1 and `paused: false`.
  - `instant types switch at their time`: `arcs { enabled: true }` at 2 gives the design value before 2 when there is no `from`, and `true` from 2.
  - `rotation speed turns preview on`: `globe.preview` is `true` in `values` while a rotationSpeed keyframe has started.
  - `face`: a rotation at 1 for 2 s gives `face === null` at 0.5, `u = 0.5` (linear) at 2, and `null` after 3; flyTo with `city` resolves `lat` and `lon` from `CITIES`.
  - `zero length and edge cases`: `dur: 0` gives the `to` value from `at`; no value is ever NaN across `t = 0..10` in steps of 0.05 for a mixed timeline.
  - `duration`: 0 for none; the latest end otherwise.
- [x] **Step 2:** run. Expected: fail (no module).
- [x] **Step 3:** implement the block's pure part and register `{ name: 'timeline', init }` with an `init` that returns `{}` for now.
- [x] **Step 4:** run the Node suite. Expected: all pass.

### Task 4: Timeline module: playback

**Files:** Modify `index.html` (`#globe-timeline` `init`; `#globe-overlays` reads). Test `tests/timeline.browser.mjs`.

**Interfaces — Produces:**
- Instance API `globe.timeline`: `play()`, `pause()`, `seek(seconds)`, `restart()`, and `state()` returning `{ state, t, duration }`.
- Options: `timeline: 'auto' | 'manual'` (default `'auto'`; manual never starts by itself and ignores hover and drag), `onTimeline({ state, t, duration })`, called when the state changes and about ten times a second while `t` moves.
- States: `'idle'`, `'playing'`, `'paused'`, `'waiting'`, `'returning'`, `'ended'`.
- Eases, in seconds: end of Once into the design 0.6; skip on drag or arrow key 0.4; loop back to the start 0.8; resume after the Delay pause 0.8.
- `#globe-overlays`: an overlay's drawn opacity is `ov.opacity × alpha × component opacity`; `paused` holds a ring's own spin.

- [x] **Step 1: failing browser checks** (each mounts with `options.timeline: 'auto'` unless it says manual, and uses short timelines of 0.3 to 0.6 s):
  - `once-plays-and-ends`: a zoom intro: the radius starts near `rel` × design, ends at the design, the state goes `playing` then `ended`, and every override is released (`ctx.value('globe.scale') === undefined`, read through a probe module).
  - `once-skip`: a pointer drag mid-play ends it: within 0.5 s the radius is the design and the state is `ended`.
  - `loop-returns`: in Loop the state passes `returning` and `playing` again, and `t` restarts from 0.
  - `loop-delay-pause`: hovering pauses (`paused`); leaving gives `waiting`; after `delayPause` (0.3 in the check) it returns and plays on from the same `t`, within 0.15 s.
  - `manual-seek`: with `timeline: 'manual'` nothing plays; `seek(0)` gives the starting radius, `seek(duration)` the design; `play()` then `pause()` hold `t`.
  - `reduced-motion-end`: with reduced motion emulated, the state is `ended` at once, the radius is the design, and an overlay with only a Fade in is fully visible while one with a Stop is hidden.
  - `overlay-fade`: an `overlayFadeIn` overlay's layer group has opacity 0 at `seek(0)` and 1 at the end.
  - `opacity-all`: an `opacity` keyframe at `seek(0)` gives the canvas and the overlay layer a computed opacity of 0.
  - `rotation-shortest`: a rotation keyframe to longitude −170 from 170 moves through 180, never through 0 (sample `state().lon` each frame).
  - `config-never-animated`: `getConfig()` sampled every frame of a play equals the designed config throughout.
  - `design-edit-follows`: mid-play `update({ globe: { scale: 0.5 } })`; the play ends at radius for 0.5.
  - `destroy-mid-play`: destroying mid-play throws nothing and leaves no running timer (a probe counts `onTimeline` calls after destroy: 0).
  - `on-timeline`: `onTimeline` reports `playing` with rising `t`, then `ended` once.
- [x] **Step 2:** run. Expected: all fail.
- [x] **Step 3:** implement. The clock advances in the `frame(dt)` hook, so a hidden tab or an off-screen globe holds it. Playback starts on the first frame. All eases between timeline states are one mechanism: a captured set of values blended towards a target set.
- [x] **Step 4:** run these, the overlays browser suite and the Node suite. Expected: all pass.

### Task 5: Intros and drawer helpers (lib)

**Files:** Modify `index.html` (`#globe-lib`). Test `tests/lib.test.mjs`.

**Interfaces — Produces** on `GlobeLib`:
- `INTROS`: `[{ id, name }]` for `fade`, `zoomIn`, `zoomOut`, `slideLeft`, `slideRight`, `slideTop`, `slideBottom`, `rise`, `spinUp`, `drawOn`, `sunrise`, `flyTo`, `arcBurst`, named as in spec 10.4.
- `introKeyframes(id, design)`: that intro's keyframes, each with `group: 'intro'`, no ids, every `to` ending on `'design'` (or on the designed switch for arcs and markers), all starting within 0..2.5 s.
- `applyIntro(timeline, id, design)`: a new timeline: keyframes with `group: 'intro'` replaced by the recipe, the rest kept, `intro: id`, `enabled: true`. `id: 'none'` removes the group and sets `intro: 'none'`.
- `lanes(timeline, overlays)`: `[{ key, label, items: [keyframe] }]`: one lane per non-overlay type in use, in the order of `KEYFRAME_KEYS`, then one per overlay that has keyframes, labelled with the overlay's name.
- `snapTime(t, free)`: `t` rounded to 0.1 unless `free`, never below 0, two decimals.

- [x] **Step 1: failing tests:** every intro's keyframes pass `sanitize` unchanged apart from ids; every recipe's last value per type is `'design'` or the designed switch; `applyIntro` twice with different ids leaves one group and keeps a hand-made keyframe; `'none'` removes the group; `lanes` order and overlay labels; `snapTime(1.234) === 1.2`, `snapTime(1.234, true) === 1.23`, `snapTime(-1) === 0`.
- [x] **Step 2:** run. Expected: fail.
- [x] **Step 3:** implement.
- [x] **Step 4:** run the Node suite. Expected: all pass.

### Task 6: Designer: Timeline button, transport bar, designed view

**Files:** Modify `index.html` (CSS, markup under `#stage`, `#globe-app`). Test `tests/timeline.browser.mjs`.

**Interfaces — Consumes:** `globe.timeline`, `onTimeline`, `GlobeLib.applyIntro`, `INTROS`. **Produces:** `#tl` (the drawer), `#tl-play`, `#tl-mode` (Once | Loop), `#tl-delay`, `#tl-time`, `#tl-add`, `#tl-intro`, `#tl-collapse`, `#tl-toggle` (the stage toolbar's Timeline button), `window.GlobeDesigner.timeline` (the globe's timeline API, for checks). The designer creates its globe with `timeline: 'manual'`.

- [x] **Step 1: failing checks:**
  - `tl-button-opens`: the Timeline button shows the drawer; the globe's bottom inset grows by the drawer's height (the globe's center moves up); closing restores it.
  - `tl-intro-adds`: choosing Zoom in sets `timeline.enabled`, `intro: 'zoomIn'` and intro keyframes; the menu's label reads "Zoom in"; choosing Fade in replaces them.
  - `tl-play`: Play runs to the end and the time readout reaches the total; Space toggles it when focus is not in a field.
  - `tl-mode`: Loop shows the Delay pause field; Once hides it; both write the config.
  - `tl-add-keyframe`: + Keyframe → Zoom adds a zoom at the playhead with absolute values equal to the design.
  - `tl-designed-view`: with the timeline on, dragging the globe does not change `config.globe.longitude`; "Use current view" writes it; with the timeline off, dragging writes it as before.
  - `tl-link-roundtrip`: a timeline survives the share link and Copy config → Import unchanged.
- [x] **Step 2:** run. Expected: fail.
- [x] **Step 3:** implement. The drawer sits under the stage, left of the panel; its height joins `panelInset.bottom`. After any edit while not playing, the designer seeks to the playhead so the stage previews it.
- [x] **Step 4:** run these and the overlays suite. Expected: all pass.

### Task 7: Designer: lanes, cards, keyboard

**Files:** Modify `index.html` (CSS, `#globe-app`). Test `tests/timeline.browser.mjs`.

**Interfaces — Consumes:** `GlobeLib.lanes`, `snapTime`. **Produces:** `.tl-lane[data-key]`, `.tl-bar[data-id]` (a diamond for instant types), `.tl-end` (the End state marker), `#tl-playhead`, `.tl-list` (small screens), the panel card `#kf-card`.

- [x] **Step 1: failing checks:**
  - `tl-lanes`: an intro plus an overlay fade gives one lane per type and one for the overlay, an intro bracket with the intro's name, and the End state marker.
  - `tl-drag-bar`: dragging a bar 100 px right moves `at` by the matching time, snapped to 0.1; with Shift it is not snapped.
  - `tl-resize-bar`: dragging a bar's right edge changes `dur`, not `at`.
  - `tl-scrub`: dragging the playhead changes the time readout and the globe's radius mid-zoom.
  - `tl-select-card`: clicking a bar shows "Keyframe · Zoom" at the top of the panel with Start, Length, Easing and the value rows; editing Length writes `dur`; "Relative to design" turns an absolute scale into `{ rel }` with the same result; Duplicate and Delete work.
  - `tl-end-card`: clicking the End state marker shows Preview, Speed, Direction, On hover and Drag, bound to the same config keys as the panel.
  - `tl-keys`: Delete removes the selected keyframe; ← and → move it 0.1 s; with Shift 1 s.
  - `tl-overlay-removed`: deleting an overlay with keyframes removes its lane, with a toast naming how many keyframes went.
  - `tl-small`: at 600 px wide there are no lanes, and a list of keyframes instead.
- [x] **Step 2:** run. Expected: fail.
- [x] **Step 3:** implement.
- [x] **Step 4:** run the whole browser file and the Node suite. Expected: all pass.

### Task 8: Exports, prompt, templates, verification

**Files:** Modify `index.html` (`MODULE_BLOCKS`, `promptText`, `BUILT_IN_TEMPLATES`). Test `tests/lib.test.mjs`, `tests/timeline.browser.mjs`.

- [x] **Step 1: failing checks and tests:**
  - `export-engine-timeline`: the Engine export holds `#globe-timeline` only when `timeline.enabled` and there are keyframes; with overlays too, the order is core, overlays, timeline.
  - `export-page-plays`: the Standalone page of a Zoom in design, opened in a frame, reaches `ended` with the designed radius and logs no errors.
  - `prompt-timeline`: the prompt names the play mode, the Delay pause when looping, the four API calls, that `getConfig()` returns designed values, and that reduced motion skips to the End state; a design without a timeline has none of that.
  - `templates-built-in`: Brand Reveal and Logo Orbit are listed, pass `sanitize` with no notes, and each applies and plays.
  - Node: the stripped core is within 115,728 with no timeline; the stripped timeline block has no comment left.
- [x] **Step 2:** run. Expected: fail.
- [x] **Step 3:** implement. Logo Orbit's sample logo is drawn for this tool and passes the cleaner unchanged.
- [x] **Step 4: verification (spec 12):** the full Node suite; both browser files including their special-condition checks; reduced motion emulated; everything on (glass, 6 overlays, a looping timeline) at 1440×900 holds 60 fps in the F stats; record the core and module sizes.

## Final review (2026-12-09)

A fresh-context reviewer read the phase against the spec. No critical findings. Six important findings were fixed in one pass, each with a check that failed first:

- A loop's view jumped when a hover ended mid-rotation (`loop-resume-no-jump`).
- A rotation keyframe with a `from` snapped the globe at every loop restart (`loop-from-no-jump`).
- A loop at rest hid overlays that end on a fade out or Stop, Logo Orbit included (`loop-rest-shows-overlays`).
- Time-of-day keyframes did nothing on a design that follows the real clock (`light-time-now`, plus a Node test).
- Selecting a keyframe with the panel hidden or the sheet collapsed showed no card (`tl-card-reveals`, `tl-small`).
- Fly to had a dead "A set place" option and no latitude or longitude rows (`tl-flyto-place`).

Deferred minors:

- In manual mode, overlay overrides stay if the timeline is switched off before any play or seek.
- Switching Loop to Once during a hover pause leaves the timeline paused.
- Past the 64 keyframe cap, an intro or Duplicate drops keyframes without a message.
- A seek exactly to the end does not land a rotation that ends there.
- The end-of-timeline ease snaps a time-of-day value that does not end on the design.
- A selected keyframe can stay selected across an import or template swap when the ids match.
- Accessibility: focus is lost after a tap in the small-screen list; the time readout's label is ignored; the playhead has no Home or End; with Drag off the canvas still takes focus.
- Not measured: the cost of re-sanitizing overlays on each step of a bar drag, and of a theme keyframe on theme-filled overlays.
- The Config JSON export's description still says it holds where the globe is turned, which is not so with a timeline.
- Time-of-day keyframes on a clock-following design use the visitor's local time, whatever `light.zone` says.

Final numbers: 89 Node tests, 49 timeline browser checks, 75 overlay browser checks, all passing.

## Minors pass (2026-12-09, at the user's request)

Eight of the deferred minors were fixed, each with a test written first:

- Manual mode lets go of every override once the timeline is switched off (Node).
- A loop changed to Once during a visitor's pause ends instead of sticking (Node).
- Past the 64 keyframe cap, an intro, Duplicate and + Keyframe add nothing and say so (browser check `tl-cap-says-so`). An intro that does not fit is refused whole, not cut short.
- A seek to the very end lands a rotation that ends there; a visitor's skip still leaves the view alone (Node).
- The ease into the design carries a time of day along instead of snapping it (Node).
- A whole new design (reset, import, template, undo) starts with nothing selected (browser check `tl-swap-deselects`).
- The Config JSON export's description is accurate with a timeline (Node).
- A design that follows the clock reads the time in the light's own time zone (Node).

Node suite: 95 pass. Browser suites, run after this pass with the dev server restarted: 51 timeline checks and 75 overlay checks, all passing, no page errors. The two new browser checks were also run against the page from before the pass and failed there, as they should.

Still deferred: the accessibility items (focus after a tap in the small-screen list, the time readout's label, Home and End on the playhead, the canvas taking focus with Drag off) and the unmeasured costs (re-checking overlays on each step of a bar drag; a theme keyframe on theme-filled overlays).

Timeline module size after this pass, comments stripped: 17,906 characters. Core unchanged at 115,295.

## Last deferred items (2026-12-09)

The four accessibility items were fixed, each with a browser check seen failing first (`tl-a11y`, and two more assertions in `tl-small`):

- Focus stays on the chosen item in the small-screen list after a tap or an arrow nudge.
- The time readout no longer carries a label that screen readers ignore; the playhead slider already reports the time.
- Home and End move the playhead to the start and the end.
- With Drag off, the globe leaves the tab order (the core sets the canvas's `tabIndex`), since its keys do nothing there.

The two unmeasured costs were measured in headless Chromium at 1440 x 900 and need no change:

- One step of a bar drag (a full apply with a logo and five text overlays): about 2 ms.
- A looping theme keyframe over six theme-filled overlays (screen, ring and surface): 60 fps, no frame over 20 ms.

Final numbers: 95 Node tests, 52 timeline browser checks, 75 overlay browser checks, all passing, no page errors. Stripped core 115,466 characters (budget 115,728); timeline module 17,906.

Nothing from the phase review is left open.

## Refine pass (2026-12-09)

A review of the fix passes above, with no change in behaviour:

- The timeline module reads the clock of a time zone through the core's `AnimatedGlobe.time.utcToWall`, in place of its own parsing of a formatted date.
- One `setClock` helper holds the light at a time of day; keyframes and hand-overs both use it.
- A hand-over reads designed values through `designValue`, in place of a second copy of that lookup.
- Releasing everything when the timeline goes is one call.
- The time readout is a labelled group, so its label is read.

After it: 95 Node tests, 52 timeline browser checks and 75 overlay browser checks pass, no page errors. Timeline module 17,319 characters stripped (was 17,906); core unchanged at 115,466.
