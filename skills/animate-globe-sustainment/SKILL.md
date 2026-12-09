---
name: animate-globe-sustainment
description: Set up a working copy of the Animated Globe designer and engine (the tool behind animate-globe) and make improvements to it safely — new globe features, designer panel changes, export or handoff changes, React component or skill updates — then test, rebuild and release them through the Phabric Development Plugin plugin. Use when the user wants to change, fix, extend or maintain the globe tool itself rather than add a globe to a project.
---

# Improving the Animated Globe tool

The tool's source of truth is the **Phabric Development Plugin plugin repo**, at `skills/animate-globe/tool/`. The installed plugin (`~/.claude/plugins/...`) is a read-only copy that every update replaces: never edit it. All changes go through a working clone of the repo.

## 1. Get a working copy

1. Find the clone. The usual place is `~/PROJECTS/phabric-development-plugin`; otherwise look for a folder whose `.claude-plugin/plugin.json` has `"name": "pdp"`. If there is none, ask where to put it and clone `https://github.com/phabric-OS/phabric-development-plugin`.
2. `git status`: if there are uncommitted changes that aren't the user's current work, stop and ask. Fetch, and create a branch from the user's base branch (`feature/globe-<topic>`).
3. `node --version` must be 18 or later. There is nothing to install: the tool has no dependencies.
4. Check the baseline: in `skills/animate-globe/tool/`, run `npm test`. Everything passes before you change anything; if not, report it first.

## 2. Orient

The map below is the whole tool. Read the parts your change touches before you edit them.

| Path (under `tool/`) | What it is |
|---|---|
| `index.html`, `styles.css` | The designer page: markup only, plus its CSS (8px rhythm, one UI font) |
| `src/engine/globe-engine.js` | The engine: config, `DEFAULT_CONFIG`, `RANGES`, `ENUMS`, `sanitize`, WebGL2 drawing, `create()` |
| `src/engine/globe-overlays.js`, `globe-timeline.js` | Optional engine modules. An export carries one only when the design uses it |
| `src/engine/animated-globe.d.ts` | Public types, kept in step with the engine by `tests/types.test.mjs` |
| `src/designer/globe-lib.js` | Designer logic with no DOM: links, templates, comment stripping, `serverDir` |
| `src/designer/globe-app.js` | The designer UI: panel, timeline drawer, templates, export, Add to Current Project |
| `src/export/kit.js` | Pure export generators (prompt, snippet, page, zip, `kitFiles`, the module rule) |
| `src/react/AnimatedGlobe.tsx` | The React component the skill installs into projects |
| `tools/serve.mjs` | Local server: static files, templates store (`/api/fs`), handoff (`/api/handoff`) |
| `tools/detect-project.mjs`, `tools/install-react.mjs` | Project scanner and component installer, used by the animate-globe skill |
| `tools/build.mjs`, `tools/sources.mjs` | Build `dist/animated-globe.html` (one file, works from file://) and the map of source files |
| `tests/*.test.mjs` | Node tests (`npm test`) |
| `tests/*.browser.mjs` | Browser suites, run inside the served designer (see step 4) |
| `docs/` | The feature spec and the phase plans: the reasons behind the design |

Also read `git log --oneline -15 -- skills/animate-globe` for recent work.

## 3. House rules

These keep the exports small, portable and round-trippable. Hold every change to them.

- The **engine and its modules have no dependencies** and never refer to the designer. Designer-only code goes in `src/designer/`.
- **Every setting is a config key** with a default in `DEFAULT_CONFIG` and a range in `RANGES` or values in `ENUMS`, so Copy config, Import, the share link, templates and every export keep round-tripping. Add the key to `animated-globe.d.ts` in the same change; the types test fails until you do.
- **Size budget:** the stripped engine of a simple design (no overlays, no timeline) must stay within the limit `tests/lib.test.mjs` asserts. New drawing code for an optional feature goes in a module file, and the module's `uses(config)` rule goes in `MODULE_BLOCKS` in `src/export/kit.js`. Raising the budget is the user's decision, not yours.
- **Libraries** only from cdnjs.cloudflare.com or cdn.jsdelivr.net/npm, and with pinned versions.
- **Never fail silently:** data, font and template failures each show a readable message.
- **Restraint** in the panel: rows appear only when they apply, the panel keeps the 8px spacing and one UI font, and the globe stays the hero.
- **Reduced motion** is respected by anything that moves.
- **The export is a contract:** to change an export, change it in `kit.js` and say what changed. When a change should not touch the export, prove it: compare SHA-256 hashes of each export tab before and after, for a plain design and for one with overlays and a timeline.

## 4. Develop and check

- Run `npm run serve` in `tool/`, in the background, and open the printed URL. Add `--project <some React app>` to work on the handoff.
- Run `npm test` after each step.
- Browser suites: in the served designer, run `const m = await import('/tests/overlays.browser.mjs'); await m.run()` through Playwright, and the same for `timeline.browser.mjs`. Some checks need a setup the run asks for: emulated reduced motion, a viewport under 760px, or a captured download. Compare the failures with a run on the base branch, and treat only new failures as yours.
- To change the React component or the skill, check them in a scratch Vite + React + TS app: install the component, then `tsc` and build, then confirm in a browser that there is one canvas after remounts.

## 5. Gate: all of this before you call the work done

1. `npm test` passes.
2. The browser suites show no new failures.
3. `npm run build` has refreshed `dist/animated-globe.html`. Commit it: `tests/build.test.mjs` fails when it is stale.
4. The size budget holds, and the export hashes are unchanged unless the change meant to change them.
5. `SKILL.md` of animate-globe still matches the tool, if a command, file or answer changed.

## 6. Release

1. Commit on the feature branch, with a message that says what changed and how it was checked.
2. Run `/pdp:update-plugin`. It registers the skills, updates the README rows and bumps the plugin version.
3. Push and open a pull request only when the user asks.
4. Teammates get the change when they update the plugin.
