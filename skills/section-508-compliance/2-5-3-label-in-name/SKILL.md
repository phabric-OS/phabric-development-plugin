---
name: 2-5-3-label-in-name
description: UI components with visible text labels must have an accessible name that contains that visible text, enabling speech input users to activate controls by speaking what they see. Level A.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# WCAG 2.2 — Success Criterion 2.5.3: Label in Name (Level A)

## What This Criterion Requires

For any UI component that has a **visible text label** or **image-of-text label**, the component's **accessible name** (the name announced by screen readers and matched by speech recognition) must **contain** that visible text.

Best practice: the visible label text should appear **at the start** of the accessible name.

| Visible Label | Accessible Name | Result |
|---|---|---|
| "Search" | "Search" | ✅ Pass |
| "Search" | "Search for a value" | ✅ Pass (starts with visible text) |
| "Search" | "Find content" | ❌ Fail (visible text absent) |
| "Search" | "Enter search query" | ❌ Fail (visible text absent) |
| "Submit" | "submit" | ✅ Pass (case difference is acceptable) |

---

## Intent

Speech recognition users navigate by speaking the visible label they see on screen. If the accessible name differs from the visible label, the spoken command does not match, the control is not activated, and the user is left confused. Screen reader users also benefit when what they hear matches what sighted users see.

---

## Benefits

| User Group | How They Benefit |
|---|---|
| Speech input users (Dragon NaturallySpeaking, etc.) | Can activate controls by speaking visible text |
| Screen reader users | Consistent experience — heard label matches visible label |
| Cognitive disabilities | Predictable, consistent control identification |

---

## Pass / Fail Examples

### Failures

**F96 — Accessible name omits visible label text**

```tsx
// FAIL — aria-label replaces rather than contains the visible text
<button aria-label="Initiate global search">Search</button>

// FAIL — icon button with tooltip but no accessible name containing the icon text
<button aria-label="Find">🔍 Search</button>
// "Find" does not contain "Search"
```

**F111 — Visible label exists but no accessible name**

```tsx
// FAIL — custom button with no role/label
<div onClick={handleSubmit}>Submit</div>
```

**Wrong word order**

```tsx
// FAIL — label text present but order broken
<button aria-label="results Show all">Show all results</button>
```

### Passes

```tsx
// PASS — aria-label starts with visible text
<button aria-label="Search this site">Search</button>

// PASS — aria-label matches exactly
<button aria-label="Delete">Delete</button>

// PASS — aria-labelledby references element containing visible text
<button aria-labelledby="btn-label btn-suffix">
  <span id="btn-label">Download</span>
  <span id="btn-suffix"> report (PDF)</span>
</button>
// Accessible name: "Download report (PDF)" — contains "Download"

// PASS — no aria override; button text IS the accessible name
<button onClick={save}>Save changes</button>
```

---

## Applicable Techniques

**Sufficient:**
- **G208** — Including the visible label text as part of the accessible name.
- **G211** — Matching the accessible name to the visible label exactly.

**Advisory:**
- **G162** — Positioning labels predictably relative to controls.
- Ensuring icon-only buttons have a tooltip whose text matches the accessible name.

**Failures:**
- **F96** — Accessible name does not contain the visible label text.
- **F111** — A visible label is present but the control has no accessible name.

---

## How to Apply This Skill

### Quick Audit Checklist

- [ ] Every `aria-label` on a control with visible text **starts with** that visible text.
- [ ] No `aria-label` silently replaces visible text with a completely different phrase.
- [ ] `aria-labelledby` chains include the element(s) containing visible label text.
- [ ] Icon buttons with visible text labels (even icon + text combos) have accessible names containing the text portion.
- [ ] Placeholder text is not the sole label for an input (placeholder disappears on input, violating this criterion).
- [ ] Mathematical symbols and abbreviations are handled carefully — speech users must be able to speak them.
- [ ] Capitalization differences are acceptable; word-order differences are **not**.

---

## Power Platform / React Specific Guidance

### Fluent UI Buttons

```tsx
// PASS — text is the accessible name by default
<Button>Save</Button>

// PASS — aria-label extends visible text
<Button aria-label="Save document">Save</Button>

// FAIL — aria-label replaces visible text
<Button aria-label="Persist changes">Save</Button>
```

### Fluent UI Icon Buttons

```tsx
// FAIL — no visible text, aria-label is the only name (acceptable for icon-only)
// but if there IS visible text, name must contain it
<Button icon={<SaveIcon />} aria-label="Persist">Save</Button>
// "Persist" does not contain "Save" → FAIL

// PASS
<Button icon={<SaveIcon />} aria-label="Save document">Save</Button>
```

### Input Fields

```tsx
// FAIL — placeholder used as sole label
<Input placeholder="Search" />

// PASS — visible label associated via htmlFor / aria-labelledby
<Label htmlFor="search-input">Search</Label>
<Input id="search-input" placeholder="Enter keywords" />
```

### Custom Controls (PCF / React)

```tsx
// FAIL — custom toggle with mismatched aria-label
<div
  role="checkbox"
  aria-checked={checked}
  aria-label="Toggle notifications on"
  onClick={toggle}
>
  Notifications
</div>
// Accessible name "Toggle notifications on" does not start with "Notifications"

// PASS
<div
  role="checkbox"
  aria-checked={checked}
  aria-label="Notifications enabled"
  onClick={toggle}
>
  Notifications
</div>
```

### Power Pages Forms

Ensure form field labels set via Liquid templates or the portal form designer match the `aria-label` or `aria-labelledby` values on the generated inputs. CMS-driven label changes must propagate to accessible names automatically.

---

## Related Criteria

- **1.1.1 Non-text Content (A)** — Images of text used as labels need text alternatives.
- **1.3.1 Info and Relationships (A)** — Labels must be programmatically associated with controls.
- **4.1.2 Name, Role, Value (A)** — All UI components must have accessible names, roles, and values.
