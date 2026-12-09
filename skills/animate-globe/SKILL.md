---
name: animate-globe
description: Design an animated WebGL globe in the Animated Globe designer and build it into the current React + TypeScript project. Opens the designer in the browser for this project; the user customizes the globe, then presses "Add to Current Project", which hands the design and their placement answers (new hero page or an existing page, position, layout, copy, mobile, loading, hosting) back to this session to implement and verify. Use when the user asks for an animated globe, a globe hero, a 3D earth or world background, or says "animate globe" — and when they want to change a globe this skill already added. To change the designer tool itself, use animate-globe-sustainment instead.
---

# Animated Globe: design it, then build it in

The tool lives beside this file in `tool/` (call it `<tool>`). Everything below runs from the user's project folder (`<project>`, the current working directory). The tool needs Node 18+ and nothing installed.

| File | What it does |
|---|---|
| `<tool>/tools/detect-project.mjs <project> --write` | Reads the project and writes `.animated-globe/context.json`. That file holds the framework, router, pages with their sections, styling, the lint setup, and whether self-hosting is required. |
| `<tool>/tools/serve.mjs --project <project> --open` | Serves the designer for this project. It exits 0 after printing `HANDOFF_READY <folder>` once the user presses **Add to Current Project**. |
| `<tool>/tools/install-react.mjs --config <file> --out <folder>` | Writes the component folder: the engine, types, config, `AnimatedGlobe.tsx` and `index.ts`. |

## 1. Preflight

- `package.json` must list `react`, and `tsconfig.json` must exist. If not, say so. Offer to open the designer anyway (`serve.mjs` without `--project`), so the user can design and export by hand.
- If `<project>/.animated-globe/handoff.json` exists, this is a **re-run**. Read it, tell the user the designer will open with their current design, and skip to step 3.

## 2. Read the project

Run `node "<tool>/tools/detect-project.mjs" "<project>" --write`. Then open the pages it found and check the result:

- `pages[].sections` is a guess taken from the JSX. Fix it into the names a person would use ("Hero", "Pricing", "Footer"), and add pages the scan missed (lazy routes, nested routers).
- If the scan got the framework or router wrong, fix `context.json` by hand.
- `constraints.selfHostRequired` is true for Power Apps code apps and for projects with a Content Security Policy. Leave it on.

## 3. Open the designer and wait

Start the server **in the background** (`run_in_background: true`):

```
node "<tool>/tools/serve.mjs" --project "<project>" --open
```

Read its first line for `ANIMATED_GLOBE_URL` and give the user that link. Then tell them:

> The designer is open. Shape the globe, then press **Add to Current Project** and answer the questions. I'll take it from there.

Templates they save go to `~/.animated-globe/templates`. Then **wait for the background task to finish**: do not poll, and do not do other work in the project meanwhile. A finished task whose output has `HANDOFF_READY` means the design arrived. If the user says they are done without sending, or want to stop, stop the task and end there.

## 4. Read the handoff

`<project>/.animated-globe/` now holds these files:

- `handoff.json`: `answers` (below) and `design`. `design` holds `tier`, `landUrl`, `fonts` [{ key, url }], `landNote`, `modules`, `container` and `background`.
- `globe.config.json`: the design.
- `animated-globe.js`, `INTEGRATION_PROMPT.md`, `globe.html` (the reference page), `embed-snippet.html` and `preview.png`.
- `land-<tier>.json`, when self-hosting.

Look at `preview.png`. Ask the user only about what the answers leave unclear. Example: they chose "new page", but the project has no router. Ask whether to add react-router or put the hero on `/`. Never add a dependency without asking.

## 5. Build it in

**a. Component folder.** Run:

```
node "<tool>/tools/install-react.mjs" --config "<project>/.animated-globe/globe.config.json" --out "<project>/<answers.folder>"
```

The folder then holds the engine, its `.d.ts`, the config, `AnimatedGlobe.tsx` and `index.ts`.

- The engine file starts with `eslint-disable` and `@ts-nocheck`. If the project runs Prettier, add the engine file to `.prettierignore`.
- If `answers.componentName` is not `AnimatedGlobe`, add `export { AnimatedGlobe as <Name> } from './AnimatedGlobe';` to `index.ts`, and use `<Name>`.
- **Next.js:** put `'use client';` at the top of `AnimatedGlobe.tsx`. Pages that use it stay server components, and the globe renders as a client island.

**b. Assets**, when `answers.hosting === 'self'`:

- Copy `land-<tier>.json` to `<publicDir>/animated-globe/`. If `design.landNote` says it didn't download, fetch `design.landUrl` yourself.
- Download each `design.fonts[].url` to `<publicDir>/animated-globe/fonts/<key>.woff2`.
- Pass `options={{ landUrls: { '<tier>': base + 'animated-globe/land-<tier>.json' }, fontUrls: base + 'animated-globe/fonts/' }}`. Here `base` is `import.meta.env.BASE_URL` in Vite (code apps are served from a sub-path, so never hard-code `/`), or `''` with Next's `public/`.

With `'cdn'`, pass nothing.

**c. Placement** (`answers.where`):

- `new`: create the page in the project's convention.
  - react-router: `src/pages/<newComponent>.tsx` plus a `<Route path={route}>` next to the existing ones.
  - Next app: `app/<route>/page.tsx`.
  - Next pages: `pages/<route>.tsx`.
  - Build a hero: the globe, plus the copy from `answers.copy`.
- `existing` + `position`:
  - `replace-hero`: swap the current hero for the globe hero. Keep any data or links it had, and show the user what was replaced.
  - `top`: insert the hero as the page's first section.
  - `background`: an absolutely positioned layer behind the page content (`z-index` below it, `pointer-events: none` on the layer only if the design is not draggable). The content stays readable on top.
  - `after`: a new section directly after the `answers.after` section.

**d. Layout** (`answers.layout`; ignore it for `background`):

- `centered`: the globe fills the hero box, with the copy centered above or over it.
- `split-right` / `split-left`: a two-column grid that stacks on small screens.
- `card`: a contained, rounded box.

**e. Copy** (`answers.copy`):

- `write`: use `headline`, `subcopy`, `ctaLabel` and `ctaHref` verbatim.
- `overlays`: no HTML copy; the design's overlays carry the text.
- `placeholder`: clearly marked placeholder text and a `TODO` for each item.

Never invent marketing copy.

**f. Size.** The globe fills the element it is given.

- With `design.container` width or height set to `responsive`, give the element a real height from the layout, e.g. `min-height: min(80vh, 720px)` on a hero. A responsive height on an element with no height draws nothing.
- With `fixed` or `aspect`, the engine sizes the element itself.
- Paint the section behind it in `design.background`, unless that is `transparent`.

**g. Behavior:**

- `loading`: `lazy` is the component's default; `eager` passes `lazy={false}`.
- `touch`: pass `touchAction`.
- `small` (below 768 px):
  - `same`: nothing extra.
  - `smaller`: reduce the box with a media query.
  - `poster`: copy `preview.png` to `<publicDir>/animated-globe/poster.png` and pass `posterSrc` and `posterBelow={768}`.
  - `hide`: hide the box below 768 px with CSS. Lazy creation never starts a hidden globe.
- `wiring`:
  - `static`: use the default `globeDesign`.
  - `theme`: build `config` from `globeDesign` with `colors` taken from the project's light and dark tokens, and switch on the theme. If the project has no theme tokens, ask which colors to use.

**h. Project hygiene.** Follow the project's styling system (Tailwind classes when it uses Tailwind, its own Button component when it has one). Add to `.gitignore`:

```
.animated-globe/*
!.animated-globe/globe.config.json
!.animated-globe/handoff.json
```

Those two files let the next run open the same design and answers.

## 6. Verify

Run each check and report its result. Don't claim one you didn't run.

1. Type check and build: `tsc --noEmit` (or the project's `typecheck` script), the linter, then the project's `build`.
2. Start the dev server in the background and open the page in Playwright:
   - Exactly **one** `<canvas>` inside the globe's box. No console errors or warnings from the globe.
   - `globe` status reaches ready: a canvas with a size above 0, and no "coastline" error notice.
   - Navigate away and back (or unmount and remount) 10 times. There is still one canvas, and no "Too many active WebGL contexts" warning.
   - Resize to 390×844: the `small` choice behaves as chosen, and the page scrolls past the globe on touch when `touch` is `pan-y`.
   - With self-hosting: the network log shows the coastline from the project, not jsDelivr.
3. Screenshot the globe and compare it with `.animated-globe/preview.png`. Allow for size and crop differences, but look for the same style, colors and composition. Explain any difference.
4. Look at the screenshot for the copy: every headline, line and button over or beside the globe must be readable. The project's global styles (an `h1` color, a light theme) can make text vanish against a dark globe. Set the hero's text colors explicitly.

## 7. Report

List the files created or changed, where the globe now is (route or page and section), and each check's result. If a check failed and you couldn't fix it, say so plainly.

**Changing the design later:** run this skill again. The designer opens on the current design with the last answers filled in. Re-running `install-react.mjs` replaces the engine, types and config, and keeps a changed `AnimatedGlobe.tsx` unless you pass `--force`.

**Changing the tool itself** (the designer, the engine, this skill): use `/pdp:animate-globe-sustainment`.
