---
name: 3-2-1-on-focus
description: Receiving focus must not trigger a change of context. Level A.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# WCAG 2.2 — Success Criterion 3.2.1: On Focus (Level A)

## What This Criterion Requires

When a user interface component receives focus, it must **not** initiate a **change of context**. A change of context includes: launching a new window, submitting a form, redirecting the page, or shifting keyboard focus to another element — all without user activation.

| Trigger | Allowed on Focus? |
|---|---|
| Opening a dropdown list | Yes — content change, not context change |
| Submitting a form | **No** — requires explicit activation |
| Opening a new window / tab | **No** |
| Redirecting to another page | **No** |
| Moving focus to a different element | **No** |
| Expanding an accordion or sub-menu | Yes — content change only |

---

## Intent

Users navigating by keyboard (Tab, arrow keys) or switch access move focus frequently and predictably. Unexpected context changes caused by focus events disorient screen reader users who cannot see the visual side-effects, confuse motor-impaired users who cannot react fast enough, and break the spatial model that cognitive-disability users rely on.

---

## Benefits

| User Group | How They Benefit |
|---|---|
| Screen reader users | No surprise page redirects or window changes during navigation |
| Keyboard-only users | Focus traversal is safe and predictable |
| Motor-impaired users | Accidental focus doesn't trigger irreversible actions |
| Cognitive disability users | Spatial/mental model of the page stays intact |

---

## Pass / Fail Examples

### Failures

```html
<!-- FAIL — form auto-submits when last field receives focus -->
<input type="text" onfocus="document.forms[0].submit()" />

<!-- FAIL — new window launches on focus -->
<a href="/help" onfocus="window.open(this.href)">Help</a>

<!-- FAIL — script removes focus and redirects on focus event -->
<select onfocus="window.location = this.value">
  <option value="/page1">Page 1</option>
</select>
```

### Passes

```html
<!-- PASS — select only changes context on explicit activation (button click) -->
<label for="nav">Go to section:</label>
<select id="nav">
  <option value="/page1">Page 1</option>
  <option value="/page2">Page 2</option>
</select>
<button onclick="window.location = document.getElementById('nav').value">Go</button>

<!-- PASS — dropdown reveals options on focus, navigates only on Enter/click -->
<details>
  <summary>Menu</summary>
  <nav>...</nav>
</details>
```

---

## Applicable Techniques

**Sufficient:**
- **G107** — Use "activate" (click / Enter / Space) rather than "focus" as the trigger for context changes.

**Failures to avoid:**
- **F55** — Using script to remove focus when focus is received.

---

## How to Apply This Skill

### Quick Audit Checklist

- [ ] No `onfocus` / `focus` event handlers trigger form submissions, redirects, or new windows.
- [ ] `<select>` elements require a submit button or explicit user action to navigate.
- [ ] Auto-play or auto-advance behaviors are not triggered on focus.
- [ ] Focus indicators remain stable — focus does not jump to a different element on receipt.
- [ ] Test with Tab-only navigation: no unexpected page changes occur.

---

## Power Platform / React Specific Guidance

### React — Event Handler Discipline

```tsx
// FAIL — context change on focus
const DangerousSelect = () => (
  <select onFocus={(e) => { window.location.href = e.target.value; }}>
    <option value="/home">Home</option>
    <option value="/reports">Reports</option>
  </select>
);

// PASS — context change only on explicit submit
const SafeNav = () => {
  const [dest, setDest] = React.useState('/home');
  return (
    <>
      <label htmlFor="nav-select">Navigate to:</label>
      <select
        id="nav-select"
        value={dest}
        onChange={(e) => setDest(e.target.value)}
      >
        <option value="/home">Home</option>
        <option value="/reports">Reports</option>
      </select>
      <button onClick={() => { window.location.href = dest; }}>Go</button>
    </>
  );
};
```

### Fluent UI

Fluent UI components (Dropdown, ComboBox, SearchBox) fire `onFocus` and `onBlur` for styling; do not attach navigation or submission logic to these events. Attach actions to `onChange` only when they do not change context, or to an explicit button's `onClick`.

```tsx
// PASS — Fluent UI Dropdown: selection updates state, button triggers navigation
import { Dropdown, PrimaryButton } from '@fluentui/react';

const [selected, setSelected] = React.useState<string | undefined>();

<Dropdown
  label="Report"
  options={reportOptions}
  onChange={(_, opt) => setSelected(opt?.key as string)}
/>
<PrimaryButton text="Open Report" onClick={() => navigate(selected!)} disabled={!selected} />
```

### Power Apps Canvas Apps

Canvas Apps use `OnSelect` for activation — never attach navigation (`Navigate()`) or form submission (`SubmitForm()`) to `OnFocus`. Reserve those calls for button or icon `OnSelect` properties.

```
// FAIL — placed on a TextInput's OnFocus
Navigate(Screen2, ScreenTransition.Fade)

// PASS — placed on a Button's OnSelect
Navigate(Screen2, ScreenTransition.Fade)
```

---

## Related Criteria

- **3.2.2 On Input (A)** — Extends this rule to setting changes (not just focus events).
- **3.2.5 Change on Request (AAA)** — Strongest form: all context changes require explicit user request.
- **2.1.1 Keyboard (A)** — All functionality must be operable by keyboard alone.
