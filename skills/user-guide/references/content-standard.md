# Content standard

## Voice

- **Second person, present tense, plain words.** "Click [[Edit]]. The form opens on the right."
- Short sentences. One idea per sentence. No marketing, no "simply", no "just".
- Lead with what the reader wants to know, then the detail: *"Production only ever uses APPLIED
  workflows. The Testbench also tries drafts, so…"*
- **Bold** a concept the first time it matters (*a **draft***), not for emphasis in general.
- Every on-screen word the reader must find is a `[[Label]]` — **exactly** as the source spells it
  (case included; CSS-uppercased headings are written in source case). Interpolated labels use
  `{n}`: `[[Showing {n} of {n}]]`.
- Quote messages verbatim in curly quotes in `terms`, or as `[[…]]` when the reader sees them as
  a heading/title (`[[ERROR — could not load …]]`).
- Say what happens **after** each action: saved as what, selected or not, live or not, reversible
  or not, confirmation or none.
- Document behaviour, not intention. When a hint on screen disagrees with the code, write the
  code's behaviour and add the item to the inventory's *Discrepancies*.

## Ids

- Page id = the app's route id. Topic id = `<page>.<topic-slug>`. The first topic of every page is
  `<page>.overview`, titled `<Page> at a glance`.
- The overview topic's sections use the **page id** as prefix (`home.where-it-fits`,
  `home.views`). Every feature topic's sections use **one short prefix** of their own (`vw.`, `rec.`…): `<prefix>.overview`,
  `<prefix>.key-ideas`, `<prefix>.page-tour`, `<prefix>.<component>`, `<prefix>.field-<field>`,
  `<prefix>.tasks[-<group>]`, `<prefix>.troubleshooting`.
- Add every id to `sectionIds.ts` in reading order.

## Block usage

| Need | Block | Rule |
|---|---|---|
| Explain | `p` | 1–3 sentences. |
| A sequence, or walking a diagram | `steps` | Each item opens with `((n))` when walking a diagram, then a **bold name**, then what it is/does. |
| Define words, rules or messages | `terms` | Term = the word or the quoted message; text = meaning + what to do. |
| Compare states, buttons by state, columns, errors | `table` | Headers are questions the reader asks: *When the workflow is… / You see*; *If you see / It means / Do this*. |
| A picture | `diagram` | Always followed by `steps` (or a table) citing **every** pin. |
| Aside | `note` | `tip` = a shortcut or reassurance · `info` = context that prevents a wrong assumption · `warning` = data loss, irreversible, or blocked. Title optional, one line. |

## The ladder, section by section

**Page overview topic (`<page>.overview`)**
1. *Where `<Page>` fits* — 2 sentences of purpose; a **concept flow** diagram (stages left → right:
   accent → surface → brand); `steps` walking each pin; a `tip` note promising the (?)s —
   "On every `<Page>` view, a (?) beside a heading opens this guide at the part that explains it"
   (only promise (?)s that exist — the `VIEWS` test enforces it).
2. *The views* — dissection of the tabs or a table *View / What it holds*. **Only when the page
   has two or more views**; a single-view page's overview topic is *Where it fits* alone, and its
   one feature topic follows it.

**Feature topic** (one per view)
1. *What this page is for* — purpose in one bold sentence; `terms` for the records it manages;
   a diagram of how the system uses them if non-obvious; an `info` note on what is safe.
2. *Key ideas* — `terms` for every status, badge and count name on screen. A **lifecycle**
   diagram when records have states (boxes per state, labelled arrows per action, exits).
3. *Page tour* — the whole-page dissection; `steps` for every pin top → bottom; then
   *What you may see instead of the page:* table (loading, empty, error, not-selected) with the
   exact strings.
4. *One section per component* (bar, table, panel, wizard, dialog) — its own dissection; buttons
   by state table; working labels ("Saving…"); confirmations; children per **field**: required?,
   limits, format, defaults, what it affects, exact validation messages.
5. *Tasks* — one per user goal, built with the `task(title, steps, note?)` helper: `**Title**`
   then numbered steps citing pins from the tour. Group (`tasks-<group>`) past ~6 tasks.
6. *Rules and troubleshooting* — `terms` for the rules people trip on; table
   *If you see / It means / Do this* covering **every** error title the inventory lists.

## Example (from the reference app)

```ts
{
  id: 'wb.overview',
  title: 'Where the Workbench fits',
  pins: 'workbenchFlow',
  blocks: [
    { kind: 'p', text: 'The Workbench is where you write the rules the sourcing engine follows when it chooses a mill for a purchase requisition. Nothing you write here reaches production until you make it live.' },
    { kind: 'diagram', diagram: 'workbenchFlow' },
    { kind: 'steps', items: [
      '((1)) Write or change a rule here. It starts as a **draft**.',
      '((2)) Try it on the Testbench. The sandbox runs the engine over real requisitions with your drafts included, and changes nothing.',
      '((3)) Make it live with [[Activate]] or [[Apply]]. Production runs, watched from Tech-Ops, read only APPLIED rules.',
    ] },
    { kind: 'note', tone: 'tip', text: 'On every Workbench view, a (?) beside a heading opens this guide at the part that explains it — in the page itself and in the panels that slide out from it.' },
  ],
}
```

`templates/src/guide/content/home.ts` is a complete topic on every rung of the ladder.
