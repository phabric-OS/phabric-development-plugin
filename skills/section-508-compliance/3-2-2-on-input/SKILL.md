---
name: 3-2-2-on-input
description: Changing a UI component's setting must not auto-trigger a context change unless users are forewarned. Level A.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# WCAG 2.2 — Success Criterion 3.2.2: On Input (Level A)

## What This Criterion Requires

Changing the **setting** of a user interface component must not automatically cause a **change of context** unless the user has been advised of that behavior before using the component.

| Action Type | Covered by 3.2.2? | Rule |
|---|---|---|
| Typing in a text field | Yes | Must not auto-submit or redirect |
| Selecting a radio button | Yes | Must not auto-navigate |
| Checking a checkbox | Yes | Must not open new window without warning |
| Choosing from a `<select>` | Yes | Must not redirect without explicit action |
| Clicking a link | No | Links are activations, not settings |
| Pressing a submit button | No | Buttons are activations |

A **change of context** means: a new window, a page redirect, a focus shift to another element, or any change that meaningfully alters the user's context without their explicit command.

---

## Intent

Many users — particularly those using screen readers, keyboard navigation, or switch access — change control settings as part of browsing, not as a deliberate command to navigate. Auto-submitting a form when a radio button changes, or opening a new tab when a checkbox is checked, breaks the user's mental model and prevents them from reviewing or correcting their choices before committing.

---

## Benefits

| User Group | How They Benefit |
|---|---|
| Screen reader users | Cannot see visual side-effects; forewarning or explicit action is critical |
| Cognitive disability users | Can make selections without fear of accidental navigation |
| Motor-impaired users | Accidental setting changes don't trigger irreversible context shifts |
| Low-vision users | Have time to review choices before committing |

---

## Pass / Fail Examples

### Failures

```html
<!-- FAIL (F36) — form auto-submits when select value changes -->
<select onchange="this.form.submit()">
  <option value="report1">Q1 Report</option>
  <option value="report2">Q2 Report</option>
</select>

<!-- FAIL (F37) — new window opens when radio button changes -->
<input type="radio" name="lang" value="fr" onchange="window.open('/fr')" />
<label>French</label>

<!-- FAIL — checkbox change redirects page -->
<input type="checkbox" onchange="window.location='/settings'" /> Enable feature
```

### Passes

```html
<!-- PASS — select + explicit submit button -->
<label for="report-select">Choose report:</label>
<select id="report-select" name="report">
  <option value="q1">Q1 Report</option>
  <option value="q2">Q2 Report</option>
</select>
<button type="submit">View Report</button>

<!-- PASS — informed in advance that selection triggers navigation -->
<p>Selecting a language below will immediately navigate to that version of the site.</p>
<select onchange="window.location = this.value">
  <option value="/en">English</option>
  <option value="/fr">Français</option>
</select>

<!-- PASS — checkbox updates state, no context change -->
<input type="checkbox" id="notify" onchange="toggleNotifications(this.checked)" />
<label for="notify">Enable notifications</label>
```

---

## Applicable Techniques

**Sufficient:**
- **G80 / H32** — Provide a submit button to initiate context change.
- **H84** — Pair `<select>` with an action button instead of using `onchange` to navigate.
- **G13** — Describe the behavior before the control (warn the user that selecting will trigger navigation).
- **SCR19** — Use `onchange` on `<select>` only for content updates that do not change context.

**Failures to avoid:**
- **F36** — Auto-submitting forms when input values change.
- **F37** — Launching new windows when radio, checkbox, or select values change.

---

## How to Apply This Skill

### Quick Audit Checklist

- [ ] No `onChange` / `onchange` handler triggers a form submission, page redirect, or new window.
- [ ] All `<select>` elements that drive navigation are paired with a submit/go button.
- [ ] If context change on input is intentional, a visible description precedes the control.
- [ ] Dynamic content changes (filtering a list, showing/hiding fields) do not move focus or navigate away.
- [ ] Test by tabbing through form controls and changing values without pressing Enter or clicking buttons.

---

## Power Platform / React Specific Guidance

### React — Safe onChange Patterns

```tsx
// FAIL — context change on select change
const BadNav = () => (
  <select onChange={(e) => { window.location.href = e.target.value; }}>
    <option value="/home">Home</option>
    <option value="/reports">Reports</option>
  </select>
);

// PASS — state update only; navigation via explicit button
const SafeNav = () => {
  const [dest, setDest] = React.useState('');
  return (
    <form>
      <label htmlFor="dest-select">Navigate to:</label>
      <select id="dest-select" value={dest} onChange={(e) => setDest(e.target.value)}>
        <option value="">-- Select --</option>
        <option value="/home">Home</option>
        <option value="/reports">Reports</option>
      </select>
      <button type="button" onClick={() => { if (dest) window.location.href = dest; }}>
        Go
      </button>
    </form>
  );
};
```

### Fluent UI — Dropdown & ChoiceGroup

```tsx
// FAIL — ChoiceGroup navigates on selection change
<ChoiceGroup
  options={pageOptions}
  onChange={(_, opt) => navigate(opt!.key)}
/>

// PASS — selection stored; PrimaryButton triggers navigation
const [page, setPage] = React.useState<string | undefined>();
<ChoiceGroup options={pageOptions} onChange={(_, opt) => setPage(opt?.key)} />
<PrimaryButton text="Go" onClick={() => page && navigate(page)} disabled={!page} />
```

### Power Apps Canvas Apps

Do not use `OnChange` on a ComboBox, DropDown, or Toggle control to call `Navigate()` or `SubmitForm()`. These belong on an explicit button's `OnSelect`.

```
// FAIL — DropDown OnChange
Navigate(Screen2, ScreenTransition.None)

// PASS — Button OnSelect after DropDown selection
If(!IsBlank(DropDown1.Selected.Value), Navigate(Screen2, ScreenTransition.None))
```

### Power Automate / Power Pages Forms

In Power Pages, avoid JavaScript that wires a form field's `change` event to `form.submit()`. Use the built-in submit button or add an explicit action button in the Liquid/HTML template.

---

## Related Criteria

- **3.2.1 On Focus (A)** — Same family: focus events must not trigger context changes.
- **3.2.5 Change on Request (AAA)** — Strongest restriction: all context changes require explicit user request.
- **1.3.1 Info and Relationships (A)** — Instructions describing behavior must be programmatically associated with the control.
