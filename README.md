# Phabric Development Plugin

<!-- Badges: two rows, each written on ONE line so it always renders as one row; keep the blank line between the rows. VERSION must match "version" in .claude-plugin/plugin.json; SKILLS and AGENTS are counts. pdp:update-plugin changes only those three numbers, in place. -->

<!-- First row: keep in the same row -->
![Claude Code plugin](https://img.shields.io/badge/CLAUDE_CODE-PLUGIN-D97757?style=for-the-badge&logo=claude&labelColor=black) [![Version](https://img.shields.io/badge/VERSION-0.14.1-green?style=for-the-badge&logo=claude&labelColor=black)](.claude-plugin/plugin.json) ![Agents](https://img.shields.io/badge/AGENTS-7-blue?style=for-the-badge&labelColor=black) ![Skills](https://img.shields.io/badge/SKILLS-155-blue?style=for-the-badge&labelColor=black)

<!-- Second row: keep in the same row -->
![React + Vite](https://img.shields.io/badge/REACT_%2B_VITE-TYPESCRIPT-61DAFB?style=for-the-badge&logo=react&labelColor=black) ![Power Apps code apps](https://img.shields.io/badge/POWER_APPS-CODE_APPS-742774?style=for-the-badge&labelColor=black) ![Section 508 / WCAG 2.2](https://img.shields.io/badge/SECTION_508-WCAG_2.2-005EA2?style=for-the-badge&labelColor=black)

Claude Code plugin with the Phabric team's skills for React/Vite and Power Apps code apps.

## Install

In Claude Code:

```
/plugin marketplace add https://github.com/phabric-OS/phabric-development-plugin
/plugin install pdp@phabric-development-plugin
```

Or from a terminal:

```
claude plugin marketplace add "https://github.com/phabric-OS/phabric-development-plugin"
claude plugin install pdp@phabric-development-plugin
```

You need git access to this repo. Claude Code clones it with your existing git credentials.

To get updates: `/plugin marketplace update phabric-development-plugin`. Bump `version` in `.claude-plugin/plugin.json` when you publish a change, or installed copies will not update.

# New Project - Skills

| Skill | Use it for |
|---|---|
| `pdp:design-brief` | Interview you about goals, users, screens and data, then write `.plans/DESIGN_BRIEF.md`, usable in-repo by Claude Code or as a hand-off briefing for Claude Design |
| `pdp:prototype-erd` | Turn prototype DDL, a Snowflake schema, Dataverse tables or a saved diagram id into an ERD Visualizer URL, or read a link back and explain what it shows. Works from any project |
| `pdp:deploy-dev` | Deploy the app to Dev, first deploy or update: pre-deploy checklist (build, roles, gate, packages), build, push into the solution, capture the app URL and verify |
| `pdp:compliance-review` | Check the code against CLAUDE.md, the `pdp:pathway` rules, the design-system rules and `.plans/DATA_MODEL.md`, then propose an ordered action plan and fix only what you pick |

# General - Skills

| Skill | Use it for |
|---|---|
| `pdp:user-guide` | Adding, extending or auditing an in-app User Guide in a React/Vite or Power Apps code app |
| `pdp:threejs-fundamentals`, `-geometry`, `-materials`, `-lighting`, `-textures`, `-animation`, `-loaders`, `-interaction`, `-shaders`, `-postprocessing` (10 skills) | Three.js: scene setup, geometry, materials, lighting, textures, animation, asset loading, interaction, shaders and post-processing |
| `pdp:webgpu-threejs-tsl` | WebGPU Three.js with TSL (Three.js Shading Language): node materials, compute shaders, post-processing |
| `pdp:codeapp-hidenavbar` | Hide the Power Apps player navigation bar on launch in a code app |
| `pdp:codeapp-lazy-router` | Lazy-load each routed page in a code app (React.lazy and one Suspense boundary) to shrink the entry bundle |
| `pdp:animate`, `pdp:animate-expo` | Build web (`animate`) or React Native/Expo (`animate-expo`) animations, deciding purpose, properties, curve and interruption first |
| `pdp:review-animations`, `pdp:improve-animations`, `pdp:find-animation-opportunities` | Review motion code against a craft bar, audit a codebase's motion into implementation plans, or find places that should animate (the last two are read-only) |
| `pdp:animate-globe` | Design an animated WebGL globe in the Animated Globe designer, then build it into the current React/TS project (new hero page or an existing page) and verify it |
| `pdp:animate-globe-sustainment` | Improve the Animated Globe tool itself (engine, designer, exports, React component): working copy, house rules, test gate, release. Source lives in `skills/animate-globe/tool/` |
| `pdp:animation-vocabulary` | Turn a vague description of a motion effect into its exact name |
| `pdp:emil-design-eng` | Emil Kowalski's design-engineering philosophy: UI polish, component design and animation decisions |
| `pdp:impeccable` | Design, critique, audit and polish frontend interfaces (typography, layout, color, motion, UX copy, accessibility) |
| `pdp:grill-me` | Stress-test a plan or design by being interviewed on every branch of it |
| `pdp:pathway` | Pathway support tickets in Power Apps code apps: the shared `tmx_SCXPathwayTicketsGeneral` connection reference, data-source wiring with `sharedConnectionId`, per-stage solution ids, CreateTicket and error codes, the support dialog, key-handling rules and migration off per-app references |
| `pdp:update-plugin` | Update this plugin after you add skills or agents: register them, add README rows, bump the version, validate, publish, refresh the installed copy, report what is new, then have you run `/reload-plugins` and `/reload-skills` |
| `pdp:<criterion>` (62 skills, e.g. `pdp:1-4-3-contrast-minimum`) | Section 508 / WCAG 2.2 guidance for one success criterion, with Power Platform patterns. In `skills/section-508-compliance/` |
| `pdp:<criterion>-test-plan` (62 skills) | The unit test plan for that criterion, used by `pdp:section-508-unit-test`. In `skills/section-508-compliance-unit-test/` |

# Agents

| Agent | Use it for |
|---|---|
| `pdp:user-guide-auditor` | Read-only audit of an existing User Guide: coverage, label drift, (?) placement, standard violations, failing guide tests |
| `pdp:section-508-coordinator` | Runs a Section 508 / WCAG 2.2 pass on a Power Platform app: the four guideline agents below, then the unit-test agent |
| `pdp:section-508-unit-test` | Runs the 508 test plans, records findings, appends a before/after report to the project README |
| `pdp:1-3-adaptable` | WCAG 1.3 Adaptable: reading order, sensory-only instructions, orientation, input purpose |
| `pdp:1-4-distinguishable` | WCAG 1.4 Distinguishable: colour, contrast, resize, reflow, text spacing, hover/focus content |
| `pdp:2-4-navigable` | WCAG 2.4 Navigable: skip links, titles, focus order and visibility, link purpose, headings |
| `pdp:2-5-input-modalities` | WCAG 2.5 Input Modalities: gestures, pointer cancellation, label in name, target size, dragging |

## Adding a skill or agent

Put a skill at `skills/<name>/SKILL.md` and an agent at `agents/<name>/<name>.md`. Each loads as `pdp:<name>`. Agents in subfolders are not found automatically: add each one's path to the `agents` list in `.claude-plugin/plugin.json`. The same goes for a folder of skills: add the folder to the `skills` list. Run `claude plugin validate .` before pushing.
