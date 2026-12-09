---
name: 1-3-6-identify-purpose
description: The purpose of user interface components, icons, and regions can be programmatically determined so assistive technologies and user agents can present them in alternative formats.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# WCAG 2.2 — Success Criterion 1.3.6: Identify Purpose (Level AAA)

## What This Criterion Requires

In content implemented using markup languages, the **purpose of user interface components, icons, and page regions** must be **programmatically determinable** — meaning machines (browsers, AT, personalization tools) can read and re-present that purpose in an alternative format suited to the user.

This goes beyond labeling: it enables full semantic mapping so a user agent can replace default icons with a user's preferred symbol set, hide irrelevant regions, or surface shortcuts.

---

## Intent

Users with cognitive disabilities often rely on familiar symbols, terminology, and layouts. When component and region purposes are machine-readable, personalization tools can:

- Substitute default icons with a user's familiar symbol set (e.g., AAC symbols).
- Hide non-essential page regions (ads, sidebars) to reduce cognitive load.
- Expose keyboard shortcuts for frequently used components.
- Remap labels to vocabulary the user understands.

This criterion targets **author-level semantic markup**, not the visual design layer.

---

## Benefits

| User Group | How They Benefit |
|---|---|
| Memory impairments | Familiar symbols reduce recall burden |
| Attention / focus difficulties | Non-essential regions can be hidden by AT |
| Language-related disabilities | Labels can be remapped to known vocabulary or symbols |
| Executive function difficulties | Keyboard shortcuts surfaced from semantic markup reduce navigation steps |
| AAC / augmentative communication users | Icons replaced with their personal symbol set |

---

## What Needs Programmatic Purpose

Three categories of content must have determinable purpose:

### 1. Page Regions
Major sections of a page must use ARIA landmark roles or HTML5 sectioning elements:

| Region | HTML Element | ARIA Role |
|---|---|---|
| Main content | `<main>` | `role="main"` |
| Primary navigation | `<nav>` | `role="navigation"` |
| Page header | `<header>` | `role="banner"` |
| Page footer | `<footer>` | `role="contentinfo"` |
| Search | `<search>` | `role="search"` |
| Complementary content | `<aside>` | `role="complementary"` |
| Form | `<form>` | `role="form"` (when labeled) |

### 2. User Interface Components
Interactive controls must expose their purpose programmatically beyond just a visible label:

- Use semantic HTML elements (`<button>`, `<a>`, `<input>`) rather than generic `<div>`/`<span>`.
- Apply `aria-label`, `aria-labelledby`, or `aria-describedby` when the visible label is insufficient.
- Use `role` attributes when custom components replace native elements.
- Mark required fields and validation errors programmatically (`aria-required`, `aria-invalid`).

### 3. Icons
Icons used to convey meaning must have their purpose exposed to AT:

- Decorative icons: `aria-hidden="true"` (hidden from AT).
- Functional icons (standalone, no adjacent text): `aria-label` or `<title>` inside SVG.
- Icons adjacent to visible text: `aria-hidden="true"` on the icon, text carries the meaning.

---

## Pass / Fail Examples

### Page Regions

```html
<!-- FAIL — generic divs with no landmark roles -->
<div class="header">...</div>
<div class="nav">...</div>
<div class="content">...</div>
<div class="footer">...</div>

<!-- PASS — semantic landmarks -->
<header>...</header>
<nav aria-label="Primary navigation">...</nav>
<main>...</main>
<footer>...</footer>
```

### UI Components

```html
<!-- FAIL — div acting as button, no role or label -->
<div class="btn" onclick="submit()">Submit</div>

<!-- PASS — semantic button -->
<button type="submit">Submit</button>

<!-- FAIL — custom toggle, purpose unknown to AT -->
<div class="toggle active" onclick="toggle()"></div>

<!-- PASS — purpose exposed via role and state -->
<button role="switch" aria-checked="true" aria-label="Enable notifications">
  Enable notifications
</button>
```

### Icons

```html
<!-- FAIL — icon with no accessible name, used standalone -->
<span class="icon-delete" onclick="deleteItem()"></span>

<!-- PASS — functional icon with aria-label -->
<button aria-label="Delete item">
  <span class="icon-delete" aria-hidden="true"></span>
</button>

<!-- FAIL — decorative icon exposed to AT -->
<img src="star.svg" alt="star" />

<!-- PASS — decorative icon hidden from AT -->
<img src="star.svg" alt="" aria-hidden="true" />

<!-- PASS — SVG icon with title -->
<svg aria-labelledby="delete-title" role="img">
  <title id="delete-title">Delete</title>
  <use href="#icon-delete" />
</svg>
```

### Required Fields and Validation

```html
<!-- FAIL — required indicated only visually -->
<input type="email" name="email" />
<span style="color:red">*</span>

<!-- PASS — required exposed programmatically -->
<input type="email" name="email" aria-required="true" />

<!-- FAIL — error indicated only by red border -->
<input type="email" name="email" style="border-color:red" />

<!-- PASS — error state exposed programmatically -->
<input
  type="email"
  name="email"
  aria-invalid="true"
  aria-describedby="email-error"
/>
<span id="email-error" role="alert">Enter a valid email address.</span>
```

---

## Applicable Techniques

**Sufficient:**
- Using ARIA landmark roles to identify page regions.
- Using semantic HTML5 sectioning elements (`<main>`, `<nav>`, `<header>`, `<footer>`, `<aside>`).
- Using `role`, `aria-label`, `aria-labelledby` to expose component purpose.
- Using microdata to mark up UI component purposes.
- Using `aria-required="true"` and `aria-invalid="true"` on form fields.

**Advisory:**
- Supporting content version selection per user needs (e.g., simplified language toggle).
- Using consistent semantics across the application for equivalent features.
- Programmatically marking all validation errors with `role="alert"` or `aria-live`.

**Implied Failures (no explicit F-codes defined):**
- Generic `<div>`/`<span>` containers used for interactive controls without `role`.
- Page sections with no landmark roles.
- Icons conveying meaning with no text alternative and no `aria-label`.
- Required fields indicated solely through color or visual symbols.
- Validation errors communicated only visually.

---

## How to Apply This Skill

When reviewing a Power Platform app, PCF component, or React web app:

1. **Audit page regions** — verify `<main>`, `<nav>`, `<header>`, `<footer>`, `<aside>` or equivalent ARIA landmarks are present and correctly scoped.
2. **Audit interactive components** — every clickable/focusable element must use semantic HTML or have an explicit `role` + accessible name.
3. **Audit icons** — classify each as decorative or functional; apply `aria-hidden="true"` or `aria-label` accordingly.
4. **Audit required fields** — `aria-required="true"` must accompany any visual required indicator.
5. **Audit validation errors** — `aria-invalid="true"` and `aria-describedby` linking to error text must be present on invalid fields.
6. **Run an AT test** — use NVDA/JAWS/VoiceOver landmark navigation to verify regions are announced correctly.

### Quick Audit Checklist

- [ ] `<main>` landmark exists and wraps primary content.
- [ ] `<nav>` is present for navigation; multiple `<nav>` elements each have a unique `aria-label`.
- [ ] `<header>` and `<footer>` are used at the page level (not nested inside `<main>`).
- [ ] No interactive `<div>` or `<span>` without a `role` attribute.
- [ ] All standalone icons have `aria-label` or an adjacent text alternative.
- [ ] Decorative icons have `aria-hidden="true"`.
- [ ] Required fields use `aria-required="true"`.
- [ ] Invalid fields use `aria-invalid="true"` and `aria-describedby` pointing to the error message.
- [ ] Error messages use `role="alert"` or an `aria-live` region.

---

## Power Platform / React Specific Guidance

### React / PCF Layout Structure

```tsx
// FAIL — no landmarks
<div className="app">
  <div className="nav">...</div>
  <div className="content">...</div>
</div>

// PASS — semantic landmarks
const App = () => (
  <>
    <header><nav aria-label="Primary">...</nav></header>
    <main>
      <h1>Page Title</h1>
      {/* content */}
    </main>
    <footer>...</footer>
  </>
);
```

### Fluent UI Components

```tsx
import { Icon, DefaultButton } from '@fluentui/react';

// FAIL — icon-only button, no accessible name
<DefaultButton><Icon iconName="Delete" /></DefaultButton>

// PASS — aria-label names the action
<DefaultButton aria-label="Delete item">
  <Icon iconName="Delete" aria-hidden={true} />
</DefaultButton>
```

### PCF Components

```tsx
// PASS — expose region purpose via role on the PCF root container
<div role="region" aria-label="Customer Summary">
  {/* PCF content */}
</div>
```

### Power Apps Canvas Apps

Canvas Apps have limited landmark support due to WebView rendering. Mitigations:

- Structure screens with clearly named containers and use `AccessibleLabel` on every control.
- Use the **Screen reader** property panel in Power Apps Studio to set accessible names on containers.
- For PCF controls embedded in Canvas Apps, apply full ARIA landmark and role markup inside the PCF HTML.

### Model-Driven Apps / Power Pages

```html
<!-- Power Pages — ensure page template includes landmarks -->
<header role="banner">
  <nav role="navigation" aria-label="Site navigation">...</nav>
</header>
<main role="main" id="mainContent">
  {% block content %}{% endblock %}
</main>
<footer role="contentinfo">...</footer>
```

---

## Related Criteria

- **1.3.1 Info and Relationships** — Structure and relationships must be programmatically determinable; 1.3.6 extends this to component and icon purpose.
- **1.3.5 Identify Input Purpose** — Input fields specifically; 1.3.6 covers the broader UI beyond forms.
- **4.1.2 Name, Role, Value** — All UI components must have an accessible name, role, and state/value — the foundation that 1.3.6 builds on.
- **2.4.1 Bypass Blocks** — Landmarks created for 1.3.6 directly enable skip-navigation for keyboard users.
