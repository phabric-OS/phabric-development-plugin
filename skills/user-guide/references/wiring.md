# Wiring the guide into a host app

Paths assume the template lands at `src/guide/`. Use the detector's `facts` to find each file.

## 1. Prerequisites

| Need | If missing |
|---|---|
| React 18+/19, TypeScript strict, Vite | The standard targets this stack; stop and tell the user otherwise. |
| `@ds` alias → the org's vendored design system (`Button`, `Icon`, `IconChip`, `EmptyState`, `afterNextPaint`, `useTransition`, and `portal.css` for `.drawer*`) | **Preferred:** vendor the tk accelis design system the same way the reference app does — copy the reference repo's `.claude/design-system/` (with its `VERSIONS*.json`) to the target repo's `.claude/design-system/`, alias `@ds` in **both** `vite.config.ts` and `tsconfig.app.json`, and name it in `server.fs.allow`. Point `DS_SOURCES` in `guideContent.test.ts` at its `components/`. **Only if the user declines:** create `src/guide/ds.tsx` re-exporting the app's own equivalents under those six names (same props: `Button {variant, icon, onClick, children, aria-*}`, `Icon {name, size}`, `IconChip {name}`, `EmptyState {icon, title, children}`, `afterNextPaint(cb) → cancel`, `useTransition(open, {scope, onExited}) → {mounted, active}`), import from it instead of `@ds`, and define the tokens `guide.css` uses with the reference values. The look must still match. |
| Icon registry (e.g. `tk-icons.ts`) | Register `BookOpen` and `CircleHelp` (plus `X` for the close button) if icons are tree-shaken through one. |
| vitest + Testing Library + jsdom | Add them; the guards are not optional. |

## 2. Page ids

`src/guide/pageIds.ts`: if the app has a route-id union, re-export it
(`export type { SurfaceId as GuidePageId } from '../routes'`); otherwise list the route ids in nav
order. `content/index.ts`'s `GUIDE` lists one `GuidePage` per id, same order.

## 3. Provider and panel — once, in the app shell

```tsx
// AppShell.tsx — `active` is the current route id
<UserGuideProvider page={active}>
  <div className="shell">
    <Sidebar active={active} />
    <Topbar active={active} />
    <main className="canvas"><Surface /></main>
  </div>
  <UserGuidePanel />
</UserGuideProvider>
```

## 4. The button — right end of the top navbar

```tsx
// Topbar.tsx
<header className="topbar">
  {/* breadcrumbs / title … */}
  <UserGuideButton />   {/* last child; `.ug-topbar-action` pushes it right */}
</header>
```

The topbar must be a flex row. If the app has no top navbar, add one rather than moving the
button elsewhere — the location is part of the standard.

## 5. Views register their topic

A surface with sub-views (tabs) tells the guide which one is showing:

```tsx
const VIEW_TOPIC: Record<View, GuideTopicId> = { records: 'home.records', archive: 'home.archive' }
useGuideLocation(VIEW_TOPIC[view])   // cleared on unmount automatically
```

A surface with one view needs nothing — the guide opens on the page's first topic.

## 6. (?) placements

Beside the heading of every documented region, field group, panel section and wizard step:

```tsx
<div className="ug-heading-help">   {/* or a surface-prefixed class with the same rules */}
  <h2 className="section-title">Workflow Profiles</h2>
  <HelpTip section="vw.profile-table" />
</div>
```

- Never inside the `h*` or a `<label>`; never inside a centred modal dialog.

Where each (?) goes — one rule per case:

| Region | (?) placement | Target |
|---|---|---|
| Page/view title or a region with a heading | Sibling of that heading in a `*-heading-help` row | the region's section |
| Region with no heading (toolbar, header bar) | Last item at the end of the region's own row (reference: `TechOpsHeader.tsx`) | the region's section |
| Slide-out panel | Beside each **body** section heading — never in the panel header | the panel's / field's section |
| Fields | One per **field group** heading (a `PanelSection`), not per input label | `<prefix>.field-<field>` |
| Wizard | Beside each step heading | the wizard section |
| Centred modal dialog | None | — |
- Shared section components take an optional `help?: GuideSectionId` prop and render the row
  only when given (reference: `PanelSection.tsx`).
- If the app's lint/tests require every class in a surface stylesheet to exist (the reference
  app's `workbenchClasses.test.ts`), use a surface-prefixed class (`wb-heading-help`) and add
  its rule there.
- Add each view's row to `VIEWS` in `guideContent.test.ts` and set `MIN_HELP_TIPS` to the total
  you have placed (the detector's `guide.helpTipTotal`), so removing one turns the test red.

## 7. The slide-out

If the app has a slide-out (`slidePanelCandidates`) with **all** of: focus trap, inert
background, Escape, focus restore, header `actions` slot, half width, and an open-panel
**stack** — point `UserGuidePanel` at it and delete `guide/SlidePanel.tsx`. If it lacks only the
stack, add the stack to it (see `openStack` in the template) — otherwise one Escape closes the
guide and the panel under it. If it lacks more, keep the template's `SlidePanel` for the guide.

## 8. Build and platform rules

- **Main bundle, no lazy loading** — in a Power Apps code app a split chunk is one more hashed
  asset to verify per deploy and is unproven in the player.
- `.tsx` files export components only (react-refresh); hooks/contexts/data live in `.ts`.
- If the app has a contrast gate, add `guide.css`'s text/ground pairs to it and a dump of the open
  guide to any rendered-state accessibility check.
- After `pac code push`, verify by the content-hashed asset name, then click a (?) in the player.
