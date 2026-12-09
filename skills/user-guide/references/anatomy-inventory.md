# The anatomy inventory — dissect before you write

One inventory per feature (view, page or major panel), saved as
`.claude/docs/user-guide/<feature>-inventory.md` and committed. It is the guide's source of truth:
every label, state and message the guide quotes comes from here, and here from the code.

## Method

1. **Read the code only** — the view, its components, panels, dialogs, validation, service-layer
   error messages, and any spec it implements. Not the running app, not memory.
2. Walk the screen **top → bottom, left → right**, the order a reader's eye takes. That order
   becomes the dissection's pin order and the page tour's step order.
3. For each element: what it is, its **exact** visible text (source case; note CSS
   `text-transform`), every state it can be in, what each state shows, and `file:line`.
4. Record every user-visible string: headings, buttons, placeholders, empty states, loading
   text, working labels ("Saving…"), confirmations, tooltips, toasts, validation and error
   messages — verbatim.
5. Write down **behaviour** (what the code does), and list every place the on-screen wording
   disagrees with it under *Discrepancies* — re-verify each before the guide relies on it.
6. Large app? Inventory features in parallel (one subagent per feature, read-only, each given
   this template) — the reference app did 12.

## Template

```markdown
# <Feature> — user-facing inventory (source for the User Guide)

Taken <YYYY-MM-DD> by reading the code only. Paths relative to `<dir>` unless noted.
CSS-uppercased headings: <list, in source case>.

## 1. Purpose
- What the feature is for, in the user's words. The records it manages (terms + one-line meaning).
- How it fits the larger process (upstream/downstream; what is live vs draft).

## 2. How it is reached
- Route / tab / button / deep link; default selection; what the guide topic id will be.

## 3. Page anatomy (top → bottom)
### 3.1 <Element> (`File.tsx:120-160`)
Exact text, control type, states (loading / empty / disabled / selected / error), what each shows.
### 3.2 …

## 4. Controls and rules
- Buttons by state (table). Working labels. Confirmations (title, body, buttons, verbatim).
- Fields: required?, limits, format, defaults, dependencies, validation messages (verbatim).
- Locks, permissions, eligibility (when a control appears or is disabled, and why).

## 5. States and messages (exact)
| Where | Text | When |

## 6. Task flows
One per user goal: numbered clicks, citing the §3 elements; the outcome after each.

## 7. Rules users trip on
The things that block people, and the way out.

## 8. Discrepancies — verify before writing
Numbered: on-screen hint vs actual behaviour, with both `file:line`s. Not fixed by the guide.
```

## From inventory to guide

| Inventory section | Becomes |
|---|---|
| §1 Purpose | *What this page is for* (+ concept/flow diagram) and *Key ideas* |
| §3 Anatomy | The page dissection diagram (pins in §3 order) and the *Page tour* steps |
| §3/§4 per component | One section per component with its own dissection and *buttons by state* table |
| §4 fields | Field child sections |
| §5 | *What you may see instead* table; troubleshooting table |
| §6 | *Tasks* |
| §7 | *Rules and troubleshooting* terms |
| §8 | Reported to the owner in the final summary |
