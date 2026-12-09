---
name: 1-3-1-info-and-relationships
description: Information, structure, and relationships conveyed through visual presentation are also programmatically determinable or available in text, so assistive technologies can convey the same meaning. Level A.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# WCAG 2.2 — Success Criterion 1.3.1: Info and Relationships (Level A)

## What This Criterion Requires

Any information or relationship that is **conveyed through visual presentation** must also be **programmatically determinable** — or, when technology does not support programmatic means, available in text.

If disabling CSS or switching to a screen reader would cause a user to lose meaning that a sighted user had, this criterion fails.

| Visually Conveyed | Must Be Programmatically Expressed As |
|---|---|
| Heading hierarchy (large bold text) | `<h1>`–`<h6>` or `role="heading" aria-level` |
| Bulleted or numbered list | `<ul>`, `<ol>`, `<dl>` |
| Table relationships (header → cell) | `<th scope>`, `id`/`headers`, `<caption>` |
| Form field label | `<label for>`, `aria-labelledby`, `aria-label` |
| Required field indicator | `aria-required="true"` |
| Grouped form controls | `<fieldset>`/`<legend>` or `role="group"` |
| Page regions (nav, main, footer) | HTML5 landmarks or ARIA landmark roles |
| Emphasized or special-status text | `<strong>`, `<em>`, `<mark>`, or equivalent role |
| Invalid field state | `aria-invalid="true"` |
| Current item in a set | `aria-current` |

---

## Intent

Visual styling — indentation, color, bold text, spacing, borders — communicates structure to sighted users. Screen readers and braille displays ignore CSS. If structure is conveyed only through presentation, users relying on assistive technology receive flat, unstructured content with no hierarchy, no grouped relationships, and no understanding of which labels belong to which fields.

This is the foundational criterion for all of Principle 1 (Perceivable). Many other criteria — 1.3.2, 1.3.5, 1.3.6, 3.3.1, 3.3.2, 4.1.2 — depend on 1.3.1 being satisfied first.

---

## Benefits

| User Group | How They Benefit |
|---|---|
| Blind users (screen readers) | Heading navigation, list traversal, table row/column relationships, landmark jumping |
| Deaf-blind users (braille displays) | Structural markup translates directly to braille output |
| Cognitive / learning disabilities | Programmatic structure enables adaptive re-presentation (simplified layouts, symbol overlays) |
| Low vision users | Custom stylesheets can reformat content without losing meaning |
| All AT users | Relationships are never lost when visual presentation is overridden |

---

## What Must Be Programmatically Determinable

### Headings and Page Structure

```html
<!-- FAIL — styled div, not a heading -->
<div class="section-title">Account Settings</div>

<!-- PASS — semantic heading -->
<h2>Account Settings</h2>

<!-- PASS — ARIA heading when native element not available -->
<div role="heading" aria-level="2">Account Settings</div>
```

### Lists

```html
<!-- FAIL — visual bullets via CSS, no list markup -->
<div class="list-item">• Item one</div>
<div class="list-item">• Item two</div>

<!-- PASS -->
<ul>
  <li>Item one</li>
  <li>Item two</li>
</ul>
```

### Data Tables

```html
<!-- FAIL — no headers, cells not associated -->
<table>
  <tr><td>Name</td><td>Role</td><td>Department</td></tr>
  <tr><td>Alice</td><td>Developer</td><td>Engineering</td></tr>
</table>

<!-- PASS — scope attribute associates headers to columns -->
<table>
  <caption>Team roster</caption>
  <thead>
    <tr>
      <th scope="col">Name</th>
      <th scope="col">Role</th>
      <th scope="col">Department</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>Alice</td>
      <td>Developer</td>
      <td>Engineering</td>
    </tr>
  </tbody>
</table>

<!-- PASS — complex table with id/headers association -->
<table>
  <tr>
    <th id="name-h">Name</th>
    <th id="q1-h">Q1</th>
    <th id="q2-h">Q2</th>
  </tr>
  <tr>
    <td headers="name-h">Alice</td>
    <td headers="q1-h">42</td>
    <td headers="q2-h">58</td>
  </tr>
</table>
```

### Form Labels and Groups

```html
<!-- FAIL — placeholder only, no label -->
<input type="email" placeholder="Email address" />

<!-- FAIL — visual label, not associated -->
<span>Email address</span>
<input type="email" />

<!-- PASS — associated label -->
<label for="email">Email address</label>
<input id="email" type="email" />

<!-- PASS — aria-labelledby when label cannot be a <label> element -->
<span id="email-lbl">Email address</span>
<input type="email" aria-labelledby="email-lbl" />

<!-- FAIL — related inputs with no group label -->
<input type="radio" name="size" value="s" /> Small
<input type="radio" name="size" value="m" /> Medium

<!-- PASS — fieldset/legend groups the set -->
<fieldset>
  <legend>T-shirt size</legend>
  <label><input type="radio" name="size" value="s" /> Small</label>
  <label><input type="radio" name="size" value="m" /> Medium</label>
</fieldset>
```

### Required Fields and Validation State

```html
<!-- FAIL — asterisk only, no programmatic required indicator -->
<label for="name">Full name <span style="color:red">*</span></label>
<input id="name" type="text" />

<!-- PASS — required exposed programmatically -->
<label for="name">Full name <span aria-hidden="true">*</span></label>
<input id="name" type="text" aria-required="true" />

<!-- FAIL — red border only, no error state -->
<input type="email" style="border-color: red" />

<!-- PASS — error state and description exposed -->
<input
  type="email"
  aria-invalid="true"
  aria-describedby="email-error"
/>
<span id="email-error" role="alert">Enter a valid email address.</span>
```

### Page Regions / Landmarks

```html
<!-- FAIL — generic divs with class names only -->
<div class="site-header">...</div>
<div class="main-nav">...</div>
<div class="page-body">...</div>
<div class="site-footer">...</div>

<!-- PASS — HTML5 landmark elements -->
<header>...</header>
<nav aria-label="Primary navigation">...</nav>
<main>...</main>
<footer>...</footer>

<!-- PASS — ARIA landmark roles where HTML elements cannot be used -->
<div role="banner">...</div>
<div role="navigation" aria-label="Primary navigation">...</div>
<div role="main">...</div>
<div role="contentinfo">...</div>
```

### Emphasis and Special Status

```html
<!-- FAIL — bold via CSS only, no semantic meaning -->
<span style="font-weight: bold">Warning:</span>

<!-- PASS — semantic strong -->
<strong>Warning:</strong>

<!-- FAIL — italic via CSS, no semantic emphasis -->
<span style="font-style: italic">Note:</span>

<!-- PASS — semantic em -->
<em>Note:</em>
```

---

## Sufficient Techniques

**ARIA:**
- **ARIA11** — Use ARIA landmark roles to identify page regions
- **ARIA12** — Use `role="heading"` to identify headings
- **ARIA13** — Use `aria-labelledby` to name regions
- **ARIA16** — Use `aria-labelledby` to provide a name for UI controls
- **ARIA17** — Use grouping roles (`role="group"`) to identify related form controls
- **ARIA20** — Use `role="region"` for significant sections
- **ARIA24** — Use `role="img"` with label for semantic font icons
- **ARIA26** — Use `aria-current` for the current item in a navigation or set

**HTML:**
- **H42** — Use `<h1>`–`<h6>` to identify headings
- **H43** — Use `id` and `headers` attributes to associate data cells with header cells in complex tables
- **H44** — Use `<label>` elements to associate text labels with form controls
- **H48** — Use `<ol>`, `<ul>`, or `<dl>` for lists
- **H49** — Use semantic markup to mark emphasized or special text
- **H51** — Use table markup to present tabular data
- **H63** — Use the `scope` attribute to associate header cells and data cells
- **H65** — Use `title` attribute to identify form controls when `<label>` cannot be used
- **H71** — Use `<fieldset>` and `<legend>` to group related form controls
- **H85** — Use `<optgroup>` to group `<option>` elements inside a `<select>`
- **H97** — Use `<nav>` to group related links

**General:**
- **G115** — Use semantic elements to mark up structure
- **G117** — Use text to convey information that is conveyed by variations in text presentation
- **G138** — Use semantic markup whenever color cues are used
- **G140** — Separating information and structure from presentation

---

## Failures

- **F2** — Using CSS to change text presentation (bold, italic) without using semantic markup to convey the meaning
- **F33** — Using white space characters to create multiple columns in plain text
- **F34** — Using white space characters to format tables in plain text
- **F42** — Using scripted event handlers on non-interactive elements to emulate links
- **F43** — Using structural markup in a way that does not represent relationships in the content
- **F46** — Using `<th>` elements, `summary` attribute, or `<caption>` on a layout table
- **F48** — Using the `<pre>` element to mark up tabular data
- **F90** — Incorrect association of table headers and content via `headers` and `id` attributes
- **F91** — Not marking up table headers with `<th>` elements
- **F92** — Using `role="presentation"` on an element whose child content requires a semantic role
- **F111** — Using a visible label that does not match the accessible name

---

## Advisory Techniques

- **C22** — Using CSS to control visual text presentation (while maintaining semantic markup)
- **G162** — Positioning labels to maximize the predictability of the relationship between label and control
- **ARIA1** — Using `aria-describedby` to provide a descriptive label for UI controls
- **ARIA2** — Identifying required fields with `aria-required`
- **G141** — Organizing a page using headings

---

## Quick Audit Checklist

**Headings:**
- [ ] All visual headings use `<h1>`–`<h6>` (or `role="heading" aria-level`).
- [ ] Heading levels are not skipped (no jumping from `<h1>` to `<h3>`).
- [ ] Heading markup is not used for non-heading text styled to look large.

**Lists:**
- [ ] All visually bulleted or numbered content uses `<ul>`, `<ol>`, or `<dl>`.
- [ ] No CSS-only bullets or manual numbering without list markup.

**Tables:**
- [ ] All data tables have `<th>` headers with `scope` or `id`/`headers` associations.
- [ ] Tables used for layout do not contain `<th>`, `<caption>`, or `summary`.
- [ ] Complex tables (multi-level headers) use `id` + `headers` association.
- [ ] All data tables have a `<caption>` or `aria-labelledby`.

**Forms:**
- [ ] Every form control has a programmatically associated label (`<label for>`, `aria-labelledby`, or `aria-label`).
- [ ] Placeholder text is not the only source of labeling.
- [ ] Required fields are marked with `aria-required="true"`.
- [ ] Invalid fields are marked with `aria-invalid="true"` and linked to error text via `aria-describedby`.
- [ ] Related controls (radio groups, checkboxes) are grouped with `<fieldset>`/`<legend>` or `role="group"`.

**Landmarks:**
- [ ] Page has exactly one `<main>` landmark.
- [ ] Navigation regions use `<nav>`; multiple `<nav>` elements each have a unique `aria-label`.
- [ ] Page header and footer use `<header>` and `<footer>` at the document level (not nested inside `<main>`).
- [ ] No major page section is a bare `<div>` with no landmark role.

**Emphasis and Status:**
- [ ] Bold text conveying importance uses `<strong>`, not only `font-weight: bold`.
- [ ] Italic text conveying emphasis uses `<em>`, not only `font-style: italic`.
- [ ] Status indicators (badges, tags) convey their state in text or via ARIA — not color alone.

**Structural Integrity:**
- [ ] No white-space-only column or table formatting.
- [ ] No `role="presentation"` applied to elements that carry meaningful structure.
- [ ] No clickable `<div>`/`<span>` without an appropriate `role`.

---

## Power Platform / React Specific Guidance

### React / PCF — Semantic Structure

```tsx
// FAIL — all divs, no structure
<div className="card-title">Quarterly Report</div>
<div className="card-body">...</div>

// PASS — semantic heading inside a region
<section aria-labelledby="report-title">
  <h2 id="report-title">Quarterly Report</h2>
  <div>...</div>
</section>
```

### Fluent UI — Forms

```tsx
import { TextField, Checkbox, ChoiceGroup } from '@fluentui/react';

// PASS — TextField renders an associated <label> automatically
<TextField label="Full name" required />

// PASS — ChoiceGroup uses fieldset/legend internally
<ChoiceGroup
  label="Preferred contact method"
  options={[
    { key: 'email', text: 'Email' },
    { key: 'phone', text: 'Phone' },
  ]}
/>
```

Fluent UI's native components satisfy 1.3.1 for labels and grouping. Violations appear when developers override the rendered HTML, suppress labels, or build custom components with generic `<div>` elements.

### Fluent UI — Data Grid / DetailsList

```tsx
import { DetailsList, IColumn } from '@fluentui/react';

// PASS — DetailsList renders <th> with scope="col" for column headers
// WATCH — custom cell renderers that replace header cells with styled divs lose the <th>

const columns: IColumn[] = [
  { key: 'name', name: 'Name', fieldName: 'name', minWidth: 100 },
  { key: 'role', name: 'Role', fieldName: 'role', minWidth: 100 },
];
<DetailsList items={items} columns={columns} />
```

When using custom column header renders (`onRenderHeader`), ensure the rendered element still functions as a column header.

### Power Pages (Liquid Templates)

```html
<!-- Ensure page template includes all landmark regions -->
<header role="banner">
  <nav role="navigation" aria-label="Site navigation">
    {% include 'site-navigation' %}
  </nav>
</header>

<main role="main" id="mainContent">
  <h1>{{ page.title }}</h1>
  {% block content %}{% endblock %}
</main>

<footer role="contentinfo">
  {% include 'footer' %}
</footer>
```

For Web Forms on Power Pages, verify that Dataverse-generated field markup includes `<label>` elements with `for` attributes matching input `id` values. Power Pages generates these by default — validate they are not stripped by custom CSS that hides labels.

### Power Apps Model-Driven — Form Fields

Model-Driven form fields render their own label markup. 1.3.1 violations most commonly occur in:
- **Custom PCF controls** that use `<div>` containers without ARIA roles.
- **Sub-grids** rendered as visual tables without proper `<th>` markup.
- **Business process flow** step indicators that use color/position to convey current step without programmatic `aria-current`.

For PCF controls, always render the root container with a meaningful landmark or region role:

```tsx
// PASS — PCF root declares its region purpose
<div role="region" aria-label="Customer risk score">
  <h3>Risk Assessment</h3>
  {/* ... */}
</div>
```

### Power Apps Canvas Apps

Canvas Apps render via WebView with limited HTML control. Structure is not conveyed through semantic HTML — every control is absolutely positioned. Mitigations:

- Set `AccessibleLabel` on every control. This is the closest equivalent to a programmatic label.
- Use screen-level `Heading` controls (not styled `Label` controls) for section titles — the heading type is exposed to screen readers in some Canvas App runtime versions.
- For data tables inside Canvas Apps, the built-in `DataTable` control renders basic table structure; custom gallery-based tables do not — document this as a platform limitation.

### React Tables

```tsx
// FAIL — no headers, divs only
<div className="table">
  <div className="row header">
    <div>Name</div><div>Role</div>
  </div>
</div>

// PASS — semantic table with scoped headers
<table>
  <caption>Team roster</caption>
  <thead>
    <tr>
      <th scope="col">Name</th>
      <th scope="col">Role</th>
    </tr>
  </thead>
  <tbody>
    {rows.map(r => (
      <tr key={r.id}>
        <td>{r.name}</td>
        <td>{r.role}</td>
      </tr>
    ))}
  </tbody>
</table>
```

---

## Related Criteria

- **1.3.2 Meaningful Sequence (A)** — 1.3.1 establishes what structure exists; 1.3.2 requires that structure is presented in the correct order.
- **1.3.5 Identify Input Purpose (AA)** — Builds on 1.3.1 form labeling by requiring `autocomplete` tokens to identify the *purpose* of personal-data inputs.
- **1.3.6 Identify Purpose (AAA)** — Extends 1.3.1 to require programmatic purpose for UI components, icons, and regions beyond just structural relationships.
- **3.3.1 Error Identification (A)** — Requires error text; 1.3.1 requires `aria-invalid` and `aria-describedby` so the association is programmatically determinable.
- **3.3.2 Labels or Instructions (A)** — Requires labels exist; 1.3.1 requires those labels are *programmatically associated*, not just visually adjacent.
- **4.1.2 Name, Role, Value (A)** — 1.3.1 covers structural relationships; 4.1.2 covers the name, role, and state of individual UI components.
- **1.4.1 Use of Color (A)** — If color conveys information, 1.3.1 requires a non-color programmatic or text alternative.
