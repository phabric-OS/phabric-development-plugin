---
name: 3-3-2-labels-or-instructions
description: Labels or instructions are provided when content requires user input, so users understand what information is expected. Level A.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# WCAG 2.2 — Success Criterion 3.3.2: Labels or Instructions (Level A)

## What This Criterion Requires

When a page requires user input, **labels or instructions must be provided** that tell users:

- What information is expected in each field
- Required data formats (e.g., MM/DD/YYYY)
- Which fields are required vs. optional (when not all fields are required)

| Need | Requirement |
|---|---|
| Form field purpose | Visible label identifying what to enter |
| Required format | Text instruction describing the format (e.g., "Phone: 555-123-4567") |
| Required field indicator | Text or label indicating the field is mandatory |

> This criterion does **not** mandate specific markup (that is covered by SC 1.3.1). It requires that the instructions be **presented to all users**, not only through assistive technology.

---

## Intent

Without labels or instructions, users — especially those with cognitive, language, and learning disabilities — may not know what input is expected. Submitting incorrectly formatted data leads to errors that could have been prevented. The goal is to prevent errors upstream rather than correct them downstream.

---

## Benefits

| User Group | How They Benefit |
|---|---|
| Cognitive / learning disabilities | Clear labels and format examples remove ambiguity |
| Screen reader users | Programmatically associated labels are announced when the field receives focus |
| All users | Reduces incomplete or incorrectly formatted submissions |

---

## Sufficient Techniques

**Providing labels:**
- **G131** — Provide descriptive labels
- **H44** — Use `<label>` elements associated with form controls
- **H71** — Provide a description for a group of controls using `<fieldset>` and `<legend>`
- **ARIA1** — Use `aria-describedby` to provide a text description for form controls
- **ARIA9** — Use `aria-labelledby` to concatenate a label from several text nodes
- **ARIA17** — Use grouping roles to identify related form controls

**Providing format instructions:**
- **G89** — Provide expected data format and example (e.g., "Date: MM/DD/YYYY")
- **G184** — Provide text instructions at the beginning of a form describing required input formats
- **G162** — Position labels to maximize predictability of relationships

---

## Failures

- **F82** — Failure to visually indicate which fields are required where not all fields are required — using only a visual formatting difference (e.g., asterisk color) without a text explanation
- Providing format examples only as placeholder text — placeholders disappear on input and are not read consistently by all screen readers

---

## Pass / Fail Examples

```tsx
// FAIL — placeholder only, no visible label
<input placeholder="Enter your email" />

// FAIL — format implied by field grouping, no text label
<div className="phone-field">
  <input maxLength={3} /> - <input maxLength={3} /> - <input maxLength={4} />
</div>

// PASS — visible label with format instruction
<label htmlFor="dob">
  Date of birth <span className="hint">(MM/DD/YYYY)</span>
</label>
<input id="dob" type="text" aria-describedby="dob-hint" />
<span id="dob-hint">Example: 01/15/1990</span>

// PASS — required indicator with legend explanation
<fieldset>
  <legend>Contact information <span aria-hidden="true">*</span> Required fields marked with asterisk</legend>
  <label htmlFor="email">Email address <span aria-hidden="true">*</span></label>
  <input id="email" required />
</fieldset>
```

---

## Quick Audit Checklist

- [ ] Every form control has a visible label that describes its purpose.
- [ ] Required format or constraints are stated in text (not only in placeholder text).
- [ ] Where not all fields are required, required fields are distinguished using text (not only color or asterisk without explanation).
- [ ] Grouped controls (radio buttons, checkboxes) use `<fieldset>`/`<legend>` or an ARIA group label.
- [ ] Placeholder text is not the only source of labeling — it must be supplemented by a visible label.
- [ ] Format hints remain visible while the user is typing (not only shown before input).

---

## Power Platform / React Specific Guidance

### Fluent UI

```tsx
import { TextField, Checkbox } from '@fluentui/react';

// PASS — label prop renders a visible <label> element
<TextField
  label="Date of birth"
  description="Enter as MM/DD/YYYY"
  required
/>

// PASS — required field group with explanation
<p>Fields marked with <abbr title="required">*</abbr> are required.</p>
<TextField label="Full name *" required />
```

Do not rely solely on the `placeholder` prop of `TextField` — always provide `label`.

### React Hook Form

```tsx
// PASS — label + format instruction adjacent to input
<div>
  <label htmlFor="phone">
    Phone number
    <span className="field-hint"> (format: 555-123-4567)</span>
  </label>
  <input
    id="phone"
    type="tel"
    {...register('phone')}
    aria-describedby="phone-hint"
  />
  <span id="phone-hint" className="hint-text">Example: 555-123-4567</span>
</div>
```

### Power Pages Web Forms

- Ensure every field has a visible `<label>` rendered in the page HTML.
- Do not hide labels via `display: none` or `visibility: hidden` — use off-screen CSS (`.sr-only`) only if a visible label is genuinely redundant.
- For custom web resources, validate that format instructions are included as visible text next to each field.

### Power Apps Canvas Apps

Every `TextInput` control should have a corresponding `Label` control positioned above or to the left of the input. Set the `Text` property of the label to describe both the field purpose and any required format. Use the `Required` property on form cards, which renders a visible asterisk, and include a visible note such as "* = Required" in the form header.

---

## Related Criteria

- **1.3.1 Info and Relationships (A)** — Requires that labels are programmatically associated, not just visually present.
- **3.3.1 Error Identification (A)** — Handles post-submission error descriptions; 3.3.2 prevents errors with upfront instructions.
- **3.3.3 Error Suggestion (AA)** — Provides correction suggestions when errors occur despite instructions.
- **2.4.6 Headings and Labels (AA)** — Requires labels to be descriptive.
