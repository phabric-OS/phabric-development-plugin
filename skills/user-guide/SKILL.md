---
name: user-guide
model: opus
description: Use when a React/Vite app (including Power Apps code apps) needs an in-app User Guide, or an existing one needs extending, repairing or auditing — a "User Guide" button in the top navbar, (?) help icons beside headings, a half-width help slide-out, page "dissection" diagrams with numbered callouts, documenting a new page/view/feature/panel/field, or a renamed button that may have left the guide stale.
---

# User Guide — the organization standard

## Overview

Every app ships the same in-app User Guide: a **User Guide** button at the right of the top
navbar and **(?)** icons beside headings, both opening one half-width slide-out that explains
the page **zero → hero** — where it fits, what every element is (a numbered *dissection* of
the page), how to do each task, and what every error means.

The reference implementation is SCX_AER_USReqAndOrder (`Purchase Req and Order Engine/src/guide/`).
`templates/src/guide/` in this skill is that implementation, genericised, compiled and tested.

**Core principle: the guide is code, not prose about code.** Content is typed data; every id,
pin, (?) and quoted label is checked by tests, so the guide turns red instead of going stale.

## Step 0 — decide the mode (deterministic; never by eye)

```sh
node ~/.claude/skills/user-guide/scripts/detect.mjs <projectRoot>
```

Read the JSON, then act on the final `MODE:` line and on nothing else:

| MODE | Meaning | Do |
|---|---|---|
| `NO_APP` | No `package.json` with `react` | Stop. Tell the user the standard targets React apps. |
| `NEW` | No guide, no other help | **Build** — Workflow A |
| `MIGRATE` | No guide, but other help exists (`legacyHelp`) | **Build** (A), harvest the old help's facts into inventories, then remove the old entry points |
| `REPAIR` | Some CORE files exist (`coreMissing` lists the rest) | Restore the missing files from `templates/`, then continue as UPDATE |
| `UPDATE` | All CORE files exist | **Extend / audit** — Workflow B |

In any mode, every entry in `guide.violations` and `guardsMissing` is a defect: fix it.
Several apps in one repo → handle each by its own `mode`.

## The standard (preserve exactly)

Full list with the reason for each: [references/requirements.md](references/requirements.md).
The load-bearing ones:

- **Access:** topbar button labelled exactly `User Guide`, secondary variant, `book-open` icon,
  far right, `aria-haspopup="dialog"` + `aria-expanded`. A `(?)` (`circle-help`, 16px, named
  `Help: <section title>`) beside headings opens the guide **at that section**, scrolled, focused
  and briefly highlighted. The (?) is the heading's **sibling, never inside** an `h1–h6`/`label`.
- **Panel:** modal right slide-out, `width="half"` (min 560px), title `User Guide`, subtitle
  `<Page> · <Topic>`, `book-open` icon chip, **search box in the header** beside ✕. Opens on the
  page and view on screen. Stacks over other slide-outs (Escape closes only the top one).
- **Layout, top → bottom:** page tabs (bold, brand underline) → topic tabs → topic title (h2)
  + summary → collapsible **On this page** contents → sections (h3, children h4, ruled apart)
  → **Next Section / Next Page** at the foot.
- **Content blocks only:** `p`, `steps`, `diagram`, `note` (tip/info/warning, hairline border
  all round), `table`, `terms`. Inline markup only: `[[UI label]]` chip, `((n))` callout badge,
  `**bold**`.
- **Diagrams are drawn in code** — JSX schematic replicas from `diagrams/shapes.tsx`, colours
  from design tokens, numbered pins + a linked legend. **No image files**: no `.svg`/`.png`
  assets, no image imports, no screenshots.
- **Tokens only** (`var(--…)`), `ug-` class prefix, so light and dark themes both work.
- **Ships in the main bundle** (no lazy chunk). Every consumer is a no-op without the provider.

## Zero → hero (the content ladder)

Every page, and every topic in it, climbs the same ladder. Never start at the bottom rung.

| Rung | Page level (`<page>.overview` topic) | Topic level (one per view/feature) |
|---|---|---|
| 1 Why | **Where it fits** — concept flow diagram + numbered steps | **What this page is for** — plain purpose, `terms` for its records |
| 2 Words | **The views** — table of tabs and what each holds | **Key ideas** — `terms` for every status/word on screen; lifecycle diagram if it has states |
| 3 Anatomy | | **Page tour** — whole-page dissection, `steps` citing every pin, then a *What you may see instead* table (loading / empty / error) |
| 4 Parts | | One section per component (bar, table, panel, wizard): its own dissection, a *buttons by state* table, children for each **field** (rules, limits, exact messages) |
| 5 Do | | **Tasks** — bold lead-in + numbered steps citing pins, one per user goal |
| 6 Fix | | **Rules and troubleshooting** — `terms` for rules people trip on + an *If you see / It means / Do this* table of every error |

Writing rules, block usage and examples: [references/content-standard.md](references/content-standard.md).

## Anatomy before words — the inventory

**No content is written from memory or from screenshots.** For each feature, read its code and
write an inventory first — where the repo already keeps them (detector `facts.inventories`),
otherwise `<repo root>/.claude/docs/user-guide/<feature>-inventory.md` (template and method:
[references/anatomy-inventory.md](references/anatomy-inventory.md)). It records, with `file:line`:
purpose, how it is reached, the page anatomy top → bottom, every control and its states, every
exact string and message, task flows, rules users trip on, and **discrepancies** between on-screen
hints and actual behaviour (the guide documents behaviour; discrepancies go to the owner).

The dissection diagram and the page tour are drawn **from** the anatomy section, in the same order.

## Workflow A — build (NEW / MIGRATE)

1. Confirm the facts in the detector JSON: shell (`shellCandidates`), topbar (`topbarCandidates`),
   routes (`routeFiles`), existing slide-out (`slidePanelCandidates`), icon registry, `@ds` alias.
   The JSON is what is on disk; if it contradicts what the user described, trust the disk and
   ask before building on the description.
2. Copy `templates/src/guide/` to `src/guide/`. Wire it into the app:
   [references/wiring.md](references/wiring.md) (provider, panel, button, page ids, view topics,
   slide-out stacking, icons, design-system fallback).
3. Replace the example ids/content: `pageIds.ts` = the app's routes in nav order; one page
   entry per route, every page gets at least an `overview` topic (`status: 'coming'` until
   written — writing every page in the first pass is not required).
4. For each feature, highest traffic first: inventory → diagrams ([references/diagrams.md](references/diagrams.md))
   → content (ladder above) → `status: 'ready'` → add it to `READY_TOPICS` → place its (?)s and
   add its row to `VIEWS` in `guideContent.test.ts`.
5. MIGRATE only: once its facts are in inventories, delete the old help entry points (ask first
   if the old help is user-authored content rather than code).
6. Verify (below).

## Workflow B — extend or audit (UPDATE)

1. **Coverage:** compare `guide.pages` with the app's routes and `guide.topicsComing` with what
   ships. A route without a page entry, a view without a topic, or a `coming` topic for a
   finished feature is work.
2. **Drift:** run the guide's tests. A failing label-drift test means the UI changed: re-read the
   code (update the inventory) and fix the guide — never "fix" it by deleting the `[[ ]]`.
3. **Renamed label:** the drift test only proves a label exists *somewhere*, so a short label
   that survives elsewhere ("Retry", "Edit") stays green while stale. Search the guide for the
   old label — `[[Old label]]` in `content/`, plus diagram `label=`/text in `diagrams/` — and
   rewrite each occurrence that refers to the renamed control. Land it in the **same change**
   as the UI rename, never before. If the code has several controls matching the request, ask
   which one.
4. **Changed feature:** update its inventory first, then redraw affected diagrams (keep pin
   numbers in reading order, renumber the text's `((n))`), then the sections.
5. **New feature:** only once its code exists (an inventory is read from code; a topic for an
   unbuilt feature documents nothing users can see). Then Workflow A step 4 for that feature
   only; add ids to `sectionIds.ts`; register its topic with `useGuideLocation` from whatever
   state selects it — tab, route level or sub-route all count as a "view".
6. **Older guides** may hold the test configuration as literals (page list, ready list, a `(?)`
   floor) instead of the template's `PAGE_ORDER`/`READY_TOPICS`/`MIN_HELP_TIPS`/`VIEWS` block —
   edit the literal in place.
7. **Do not restyle or restructure** the existing guide to suit taste: it *is* the standard.
   Bring a deviating guide back to the templates.

## Verification (both workflows)

- [ ] Detector re-run: expected `MODE: UPDATE`, `violations: []`, `guardsMissing: []`.
- [ ] Typecheck, lint, and the guide's six test files pass — `guideContent`, `guideSearch`,
      `inline`, `helpTip`, `userGuidePanel`, `diagrams/dissection` — including **label drift**
      (every `[[label]]` exists in source) and **(?) coverage** (`VIEWS` rows).
- [ ] App-level tests: button on every page; guide opens on the page and view in use.
- [ ] Browser, both themes and a narrow window: button, panel, search, contents, Next, every
      diagram legible; a (?) inside another slide-out opens over it and Escape closes only the guide.
- [ ] The project's own gate (e.g. `scripts/verify.sh`, contrast checks) is green.

## Red flags — stop and correct

| Thought | Reality |
|---|---|
| "I'll take a screenshot / export an SVG file for the diagram" | Diagrams are drawn in code from `shapes.tsx`; image files go stale and break dark mode. |
| "I'll put the (?) inside the `<h3>`" | It joins the heading's accessible name and renames controls labelled by it. Sibling, in a `*-heading-help` row. |
| "I know what this page does, skip the inventory" | The guide quotes exact strings and states; memory gets them wrong and the drift test can't catch prose. |
| "The hint on screen says X, so the guide says X" | The guide documents **behaviour**. Log the discrepancy. |
| "Lazy-load the guide to save bundle size" | One more hashed chunk to verify per deploy, unproven in the Power Apps player. Main bundle. |
| "Use a nicer layout / a modal / a full page" | The look, layout and access points ARE the standard users learned. Preserve. |
| "Start with tasks, that's what users want" | Zero → hero: why → words → anatomy → parts → do → fix. Tasks cite pins the tour introduced. |
| "Delete the failing `[[label]]` to get green" | The label changed in the app. Re-inventory and rewrite the sentence. |
