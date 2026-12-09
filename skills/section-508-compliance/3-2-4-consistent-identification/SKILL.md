---
name: 3-2-4-consistent-identification
description: Components with the same functionality across pages must be identified consistently (same label, name, or text alternative). Level AA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# WCAG 2.2 — Success Criterion 3.2.4: Consistent Identification (Level AA)

## What This Criterion Requires

Components that have **the same functionality** across a set of web pages must be **identified consistently**. Identification includes: visible labels, accessible names (`aria-label`, `aria-labelledby`), button text, icon text alternatives, and form field labels.

| Component | Consistent Identification Rule |
|---|---|
| Search field used on multiple pages | Same label (e.g., always "Search") on every page |
| Print button across report pages | Same text / icon alt text (e.g., always "Print") |
| Close button in modals | Same accessible name across all dialogs |
| Pagination "Next" / "Previous" | Same label pattern on all paginated views |
| Icons with functions | Same `alt`, `aria-label`, or tooltip text for the same action |

Contextual variation is allowed when it aids comprehension: "Go to page 4" and "Go to page 5" are consistently identified even though the numbers differ — the pattern is consistent.

---

## Intent

Screen reader users navigate by landmarks, headings, and control names. When the same button is called "Search" on one page and "Find" on another, users cannot transfer learned patterns across pages. Consistent identification reduces cognitive load and allows users to build reliable mental models of a site's functionality.

---

## Benefits

| User Group | How They Benefit |
|---|---|
| Screen reader users | Consistent accessible names enable efficient navigation by control name |
| Cognitive disability users | Reduced relearning; same function = same label everywhere |
| Low-vision / reading disability users | Consistent non-text visual identifiers reinforce recognition |
| All users | Faster task completion through predictable interface patterns |

---

## Pass / Fail Examples

### Failures

```html
<!-- FAIL (F31) — same search function, different labels across pages -->

<!-- Page A -->
<label for="search-a">Search</label>
<input id="search-a" type="search" />

<!-- Page B — same function, different label -->
<label for="search-b">Find</label>
<input id="search-b" type="search" />

<!-- FAIL — same icon button, different aria-label on different pages -->
<!-- Page A -->
<button aria-label="Close dialog">✕</button>
<!-- Page B -->
<button aria-label="Dismiss">✕</button>

<!-- FAIL — print button inconsistently labeled -->
<!-- Page A: "Print" / Page B: "Print Page" / Page C: "Print Report" (different functions) -->
```

### Passes

```html
<!-- PASS — same label on every page -->
<label for="site-search">Search</label>
<input id="site-search" type="search" />

<!-- PASS — contextual variation within a consistent pattern -->
<button aria-label="Go to page 3">3</button>
<button aria-label="Go to page 4">4</button>

<!-- PASS — different labels for genuinely different functions -->
<!-- "Print receipt" and "Print invoice" are different functions; different labels are correct -->
<button>Print receipt</button>
<button>Print invoice</button>

<!-- PASS — icon with consistent accessible name -->
<button aria-label="Close">
  <svg aria-hidden="true" focusable="false">...</svg>
</button>
```

---

## Applicable Techniques

**Sufficient:**
- **G197** — Use labels, names, and text alternatives consistently for content that has the same functionality.
- Combined with techniques for **1.1.1** (non-text content text alternatives) and **4.1.2** (accessible names and roles).

**Failures to avoid:**
- **F31** — Using two different labels for the same function on different web pages.

---

## How to Apply This Skill

### Quick Audit Checklist

- [ ] Search inputs use the same label text on every page where they appear.
- [ ] Icon-only buttons carry the same `aria-label` for the same action across all pages.
- [ ] Navigation "Home", "Back", "Next", "Close" labels are identical in all locations.
- [ ] Text alternatives for functional images (logos that link, action icons) are consistent site-wide.
- [ ] A component library / design system enforces label strings — labels are not free-text per page.
- [ ] Audit using a screen reader: announce each interactive control and verify the name matches the pattern.

---

## Power Platform / React Specific Guidance

### Centralize Label Constants

```tsx
// labels.ts — single source of truth for reusable control labels
export const LABELS = {
  search: 'Search',
  close: 'Close',
  print: 'Print',
  next: 'Next page',
  previous: 'Previous page',
  submit: 'Submit',
} as const;

// Usage in any component
<button aria-label={LABELS.close} onClick={onClose}>
  <CloseIcon aria-hidden />
</button>

<input type="search" aria-label={LABELS.search} />
```

### Fluent UI — Icon Buttons

Fluent UI `IconButton` accepts a `title` and `ariaLabel`. Define these in shared constants, not inline strings.

```tsx
import { IconButton } from '@fluentui/react';
import { LABELS } from '../labels';

// PASS — consistent across all dialogs
<IconButton
  iconProps={{ iconName: 'Cancel' }}
  title={LABELS.close}
  ariaLabel={LABELS.close}
  onClick={onClose}
/>
```

### React — Pagination Pattern

```tsx
// PASS — consistent pattern, contextual detail varies correctly
const Pagination = ({ currentPage, totalPages, onNavigate }) => (
  <nav aria-label="Pagination">
    <button
      aria-label="Previous page"
      onClick={() => onNavigate(currentPage - 1)}
      disabled={currentPage === 1}
    >
      Previous
    </button>
    {Array.from({ length: totalPages }, (_, i) => (
      <button
        key={i + 1}
        aria-label={`Go to page ${i + 1}`}
        aria-current={i + 1 === currentPage ? 'page' : undefined}
        onClick={() => onNavigate(i + 1)}
      >
        {i + 1}
      </button>
    ))}
    <button
      aria-label="Next page"
      onClick={() => onNavigate(currentPage + 1)}
      disabled={currentPage === totalPages}
    >
      Next
    </button>
  </nav>
);
```

### Power Pages / Power Apps

- In Power Pages: define button and field labels in site settings or content snippets — do not hard-code per-page.
- In Canvas Apps: define a global named formula or app-level variable for repeated control labels so they stay in sync.

```
// Canvas App — App.OnStart
Set(gbl_LabelSearch, "Search");
Set(gbl_LabelClose, "Close");

// Each screen's SearchBox AccessibleLabel property
gbl_LabelSearch
```

---

## Related Criteria

- **3.2.3 Consistent Navigation (AA)** — Covers ordering; this criterion covers naming/identification.
- **1.1.1 Non-text Content (A)** — Text alternatives for images must also be consistent.
- **4.1.2 Name, Role, Value (A)** — Accessible names must be programmatically determinable.
- **2.4.6 Headings and Labels (AA)** — Labels must be descriptive; this criterion adds the consistency requirement.
