# Drawing dissections — in code, never as image files

A diagram is a **schematic replica**: a simplified drawing of the real UI made from eight shape
components, with numbered pins and a legend. It is code — a `.tsx` component plus a `.pins.ts`
spec — rendered inline by `Dissection`. **Never** add `.svg`/`.png`/`.jpg` files, image imports,
or screenshots: they cannot be captured outside the Power Apps player, go stale silently, and
ignore the dark theme. (The detector's `violations` flags image files and image imports in the
guide folder; `diagrams/dissection.test.tsx` proves every diagram is named, scalable and legended.)

## The four kinds

| Kind | Use for | Look |
|---|---|---|
| **Concept flow** | *Where it fits* | 2–4 boxes left → right joined by `Arrow`s: `accent` (here) → `surface` → `brand` (production/live). Title 14 bold, subtitle 11. |
| **Lifecycle** | States of a record | One box per state with a `Chip`; labelled arrows per action (`Arrow d="M… C…"` curves for return paths); exits to `sunken` boxes. |
| **Page dissection** | *Page tour* | The whole page, top → bottom, in its real order and real labels: tabs, bars, toolbars, tables (3 rows), panels. Long text → `Bar`. |
| **Component dissection** | A bar, table, panel, wizard | Just that component, larger, showing its states (e.g. both badges). |

## The vocabulary (`diagrams/shapes.tsx`)

| Shape | Draws | Notes |
|---|---|---|
| `Box x y w h tone r` | Panels, cards, regions | tones `surface` (default), `sunken`, `accent`, `brand`, `scrim` |
| `Text x y size weight tone anchor caps` | Words | size 11 default, 9–10 for small print; tone `text`/`muted`/`onBrand`/`onAccent`/`warning`; `muted` only on surface grounds |
| `Bar x y w` | A line of text too unimportant to spell out | |
| `Btn x y w label primary h` | A button | `primary` = brand fill, white text |
| `Chip x y w label amber` | A status badge | `amber` for in-progress/attention badges |
| `Input x y w text h` | Text box / select | end the text with `  ▾` for a select |
| `Arrow d` | Flow | SVG path syntax; arrowhead added automatically |
| `Line x1 y1 x2 y2` | Rules and dividers | |
| `<rect className="ug-d-current">` | Active-tab underline | 2px high under the active tab |

Need a new look? Add a `ug-d-*` class in `guide.css` bound to a token — never a literal colour.

## Coordinates and pins

- Canvas is **640 wide**; height to fit (`viewBox: '0 0 640 <h>'`). Margins 20–40.
- Pins live in `<name>.pins.ts` as a `DiagramSpec`: `id`, `title` (the accessible name — a
  sentence describing the picture), `viewBox`, `pins[]`.
- Pin `{ n, x, y, label, target?, to? }`: number **1..N in reading order**; place the badge on a
  corner or edge of its element, never over its label; when it must sit off the element, add
  `to` for a dashed leader. `label` = how the legend reads (*"Picker — choose which workflow to
  work in"*). `target` = the section that explains it (makes the legend entry a link).
- Every pin is cited by the section's text as `((n))`, and the section (or an ancestor) sets
  `pins: '<diagramId>'`.

## Adding a diagram

1. Add the id to `diagrams/ids.ts`.
2. Write `diagrams/<Name>.tsx` (shapes only — export one component) and `diagrams/<name>.pins.ts`.
3. Register `{ spec, Shapes }` in `diagrams/index.ts`.
4. Use it: `{ kind: 'diagram', diagram: '<id>' }` in a section whose `pins` is that id; walk every
   pin in `steps`.
5. Look at it in the browser in **both** themes and at the panel's minimum width (560px).

Example: `templates/src/guide/diagrams/HomePage.tsx` + `homePage.pins.ts` (page dissection) and
`AppFlow.tsx` + `appFlow.pins.ts` (concept flow — the "Workbench → Testbench → Tech-Ops" picture).
