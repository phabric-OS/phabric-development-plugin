# Preservation requirements

Extracted from the reference implementation (SCX_AER_USReqAndOrder, `src/guide/`, Nov–Dec 2026).
Each line is a requirement; the *why* is what makes it non-negotiable. `templates/src/guide/`
already satisfies all of them — copying it is the default way to comply.

## 1. Access points

| # | Requirement | Why |
|---|---|---|
| A1 | Topbar button, label exactly **User Guide**, DS `Button variant="secondary" icon="book-open"` | The same words and icon in every app — users recognise it across apps. |
| A2 | At the **far right** of the top navbar (`.ug-topbar-action { margin-left: auto }` on a wrapper) | Fixed place. The wrapper carries the placement because the DS Button replaces its own classes when given a `className`. |
| A3 | `aria-haspopup="dialog"`, `aria-expanded={isOpen}`; a plain open clears any earlier deep link | The button opens the page in view, never replays the last (?). |
| A4 | Present on **every** page | The guide documents every page; the button is the way in. |
| A5 | (?) = `<button class="ug-help">` with `circle-help` icon at 16px, 24×24 hit area, muted colour, sunken hover, `aria-label` and `title` = `Help: <section title>` | Same glyph, same name pattern everywhere; the name says where it leads. |
| A6 | (?) sits **beside** a heading, as its sibling in a `*-heading-help` flex row — never inside an `h1–h6` or `<label>` | Inside, it joins the heading's accessible name and renames every control labelled by that heading (`aria-labelledby`). |
| A7 | (?) on every documented view **and inside slide-out panels**, but **not** inside centred modal dialogs | A modal that listens for Escape on `window` would close with the guide. |
| A8 | (?) opens the guide **at its section**: switches page/topic, scrolls the heading to the top, focuses it (`tabIndex=-1`), flashes `.ug-flash` ~1.6 s | Lands the reader on the answer, not on the page top. |
| A9 | Section ids are a literal `as const` list; `HelpTip`'s prop is typed by it | A renamed/removed section breaks the build at every (?) that pointed to it. |

## 2. The panel

| # | Requirement | Why |
|---|---|---|
| P1 | Right-edge **modal** slide-out: scrim, focus trap, inert background, Escape closes, focus returns to the opener | Same behaviour as the app's other slide-outs. |
| P2 | `width="half"`: 50vw, `min-width: min(560px, 100vw)` | Room for tables and diagrams without a horizontal scrollbar. |
| P3 | Header: `book-open` icon chip · title **User Guide** · subtitle `<Page> · <Topic>` · search box · ✕ | The subtitle tells the reader where they are. |
| P4 | Search box **in the header** (`type="search"`, label *Search the User Guide*, placeholder *Search the guide…*), cleared on every open; Escape in a non-empty box clears it first, then the next Escape closes | Search is always in reach without scrolling. |
| P5 | Search: every word must match, any order, partial words, case-insensitive; title matches first, then reading order; result = title · *Page › Topic* · snippet (~120 chars, markup stripped); *No matches for "…"* | One search rule users already know from the app's tables. |
| P6 | Opens on the page in view and on the topic that view registered (`useGuideLocation`) | The guide follows the reader. |
| P7 | Panel stacking: only the **top** open panel answers Escape/Tab | The guide opened from a (?) inside another slide-out must not close it too. |
| P8 | Body unmounts after the exit animation, so each open starts fresh | No stale scroll or search. |

## 3. Reading layout (top → bottom)

| # | Requirement |
|---|---|
| L1 | **Page tabs** (`nav "Guide pages"`): bold, muted, active = text colour + 2px brand underline, `aria-current`. One per app page, in nav order. |
| L2 | **Topic tabs** (`nav "Topics"`) when a page has >1 topic: medium weight, a *Coming* pill on unwritten topics. |
| L3 | Topic title `h2` (`--fs-h3`) + summary line (`--text-secondary`). |
| L4 | `coming` topic → `EmptyState` *Documentation coming* with the page summary, then its outline. |
| L5 | **On this page**: a `<details>` on the sunken ground, nested ordered list of section links (closed by default). |
| L6 | Sections: `h3` top level (`--fs-h4`), `h4` children; top-level sections separated by a rule and `--space-7`. Heading id = `ug-<sectionId>`. |
| L7 | **Next Section** (next topic of the page) / **Next Page** (first topic of the next page) card at the foot, right-aligned, label + `→`, target title muted; focus moves to the new title and the body scrolls to top. Nothing after the last topic of the last page. |

## 4. Content model

| # | Requirement | Why |
|---|---|---|
| C1 | Content is **data** (`GuidePage → GuideTopic → GuideSection → GuideBlock[]`), not JSX | Search indexes it, tests walk it, writers don't touch markup. |
| C2 | Blocks: `p`, `steps`, `diagram` (+caption), `note` (`tip`/`info`/`warning`, optional title), `table`, `terms` — nothing else | Six blocks read the same everywhere. |
| C3 | Inline markup: `[[Label]]` (UI label chip), `((n))` (callout badge, read as "callout n"), `**bold**` — nothing else | Chips and badges are the guide's visual grammar. |
| C4 | A section's `pins` names the diagram its `((n))` refer to; children inherit it | Every number in text resolves to one pin. |
| C5 | `topic.status: 'ready' \| 'coming'` | Pages are outlined before they are written. |
| C6 | The guide documents **actual behaviour**; disagreements with on-screen hints are listed for the owner, not silently "fixed" in prose | The guide is trusted because it is right. |

## 5. Diagrams

| # | Requirement | Why |
|---|---|---|
| D1 | Drawn **in code**: a `Shapes` component of `Box`/`Text`/`Bar`/`Btn`/`Chip`/`Input`/`Arrow`/`Line` inside `Dissection`'s inline canvas. **No image files** (`.svg`, `.png`, …), no image imports, no screenshots | Screenshots can't be captured outside the player, go stale, and ignore the theme. |
| D2 | Every colour from a `ug-d-*` class → a token. Tones: `surface`, `sunken`, `accent` (text `onAccent` = brand), `brand` (text `onBrand` = white), `scrim`, `amber` | Light and dark both work. |
| D3 | Pins: brand circle r=10, surface ring, white number; optional dashed brand leader (`to`); numbered **1..N in reading order** | Same badge as `((n))` in text. |
| D4 | Legend: an ordered list under the picture; entries with a `target` are buttons that jump to that section. The picture is one `role="img"` with an `aria-label`; the legend is the accessible content, numbers **not** `aria-hidden` | Screen readers walk the legend. |
| D5 | Canvas has a `viewBox`, no width/height (scales with the panel); 640 units wide by convention | No horizontal scroll at half width. |
| D6 | Shapes in `<Name>.tsx`, pins/spec in `<name>.pins.ts`, registered in `diagrams/index.ts`, id in `diagrams/ids.ts` | `.tsx` exports components only (react-refresh lint). |

## 6. Style

`guide.css` from the template, unchanged except additions with the `ug-` prefix. Tokens only.
Key looks: UI-label chip = sunken ground, strong border, `--radius-xs`, semibold, no-wrap ·
callout badge = brand pill, white text, 18px · notes = soft tone ground, **1px border all round**
in the tone colour (not a left stripe), ink text · tables = sunken header, ruled rows, `--fs-body-sm`
· diagram frame = surface, border, `--radius-md`.

## 7. Guards (tests that must exist and pass)

| Test | Proves |
|---|---|
| `guideContent.test.ts` | ids unique and equal to `sectionIds.ts`; pins 1..N; pin targets resolve; every `((n))` resolves; every diagram registered; every (?) in the app names a real section; each documented view has (?)s pointing into its own topic; **label drift**: every `[[label]]` in a ready topic exists in app or DS source |
| `guideSearch.test.ts` | word order, partial, all-words, ranking, path, snippet |
| `inline.test.ts` | markup parsing and plain text |
| `helpTip.test.tsx` | no-op without provider; name; opens focused on its section; opens over a slide-out and Escape leaves it open |
| `userGuidePanel.test.tsx` | opens on page/topic; Escape restores focus; switchers; contents; deep link twice; header search; Next |
| `diagrams/dissection.test.tsx` | every diagram: named, scalable, legend = pins, legend links report sections |

Plus, app-level: the button is present on every page (shell test).
