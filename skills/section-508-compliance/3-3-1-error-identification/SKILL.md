---
name: 3-3-1-error-identification
description: When an input error is automatically detected, the item in error is identified and the error is described in text to the user. Level A.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# WCAG 2.2 — Success Criterion 3.3.1: Error Identification (Level A)

## What This Criterion Requires

When an input error is **automatically detected**, the system must:

1. **Identify** which field or item contains the error
2. **Describe the error in text** — visual indicators alone (color, icon) are not sufficient

| Scenario | Requirement |
|---|---|
| Required field left empty | Identify the field and state it is required |
| Value outside allowed format/range | Identify the field and describe the format violation |
| Multiple errors | Identify and describe each error individually |

---

## Intent

Users must be aware that an error has occurred **and** understand what went wrong. Without a text description, users who are blind, have low vision, or have color vision deficiency cannot determine which fields failed or why. Cognitive and learning disability users also depend on explicit text explanations rather than implied visual cues.

---

## Benefits

| User Group | How They Benefit |
|---|---|
| Blind / low vision | Screen readers announce error text; color alone is not perceivable |
| Color vision deficiency | Red highlight is invisible without accompanying text |
| Cognitive / learning disabilities | Explicit error descriptions clarify what went wrong and how to fix it |
| All users | Reduces resubmission loops and frustration |

---

## Sufficient Techniques

**For required fields (omission errors):**
- **G83** — Provide text descriptions to identify required fields not completed
- **ARIA21** — Use `aria-invalid` and associated error message element
- **SCR18** — Client-side validation with alerts that identify the errored control

**For format/value errors:**
- **G84** — Text description when user enters information not in the allowed list
- **G85** — Text description when user provides information outside the required format or values
- **ARIA18** — Use `role="alertdialog"` to identify errors
- **ARIA19** — Use ARIA live region (`role="alert"`) to identify errors
- **SCR32** — Provide client-side validation and add error text to the DOM near the control

---

## Failures

- **F77** — Failure due to reusing `id` attributes — multiple elements with the same `id` cause `aria-describedby` associations to break
- Displaying only a color change (e.g., red border) without any text message
- Displaying a generic "Form has errors" alert without identifying which fields failed

---

## Pass / Fail Examples

```tsx
// FAIL — color-only error, no text description
<input className={hasError ? 'input-error' : ''} />

// FAIL — generic alert with no field identification
{hasError && <div role="alert">Please correct the errors above.</div>}

// PASS — field identified, error described in text, aria-invalid set
<label htmlFor="email">Email address</label>
<input
  id="email"
  aria-invalid={emailError ? 'true' : 'false'}
  aria-describedby={emailError ? 'email-error' : undefined}
/>
{emailError && (
  <span id="email-error" role="alert">
    Email address is required.
  </span>
)}
```

---

## Quick Audit Checklist

- [ ] Every form validation error is communicated in text (not color or icon alone).
- [ ] Each error message specifically names the field that failed.
- [ ] Each error message describes what went wrong (missing, wrong format, out of range).
- [ ] `aria-invalid="true"` is set on the erroneous control.
- [ ] Error text is programmatically associated with the control via `aria-describedby` or adjacent labeling.
- [ ] No duplicate `id` values exist on the page (`id` uniqueness is required for ARIA associations).
- [ ] Errors are announced to screen readers (live region or focus management).

---

## Power Platform / React Specific Guidance

### Fluent UI Form Validation

```tsx
import { TextField, MessageBar, MessageBarType } from '@fluentui/react';

// PASS — Fluent TextField surfaces error text natively
<TextField
  label="Email address"
  errorMessage={emailError}   // renders as aria-describedby text
  value={email}
  onChange={(_, v) => setEmail(v ?? '')}
/>
```

Fluent UI's `errorMessage` prop sets `aria-describedby` and renders a visible text description automatically. Do not suppress it.

### Custom React Forms

```tsx
// PASS — explicit error region with aria-live
const [errors, setErrors] = useState<Record<string, string>>({});

function validate() {
  const next: Record<string, string> = {};
  if (!email) next.email = 'Email address is required.';
  if (!name)  next.name  = 'Full name is required.';
  setErrors(next);
}

return (
  <>
    <label htmlFor="email">Email address</label>
    <input
      id="email"
      aria-invalid={!!errors.email}
      aria-describedby={errors.email ? 'email-err' : undefined}
    />
    {errors.email && <span id="email-err" role="alert">{errors.email}</span>}
  </>
);
```

### Power Pages (Liquid / Web Forms)

Power Pages Web Forms surface validation messages through `data-val-required` and related attributes. Ensure:
- The generated error `<span>` is visible and not hidden by CSS.
- Custom CSS does not set `display: none` or `visibility: hidden` on `.field-validation-error`.
- Error text appears adjacent to — not only at the top of — each affected field.

### Power Apps Canvas Apps

Canvas Apps do not use HTML form validation. Implement error text using visible `Label` controls placed next to each input, toggled by a boolean variable set during form submission logic. Screen readers in the Canvas WebView will read visible label text.

```
// Power Fx — show error label
If(IsBlank(EmailInput.Text), UpdateContext({showEmailError: true}))
```

---

## Related Criteria

- **3.3.2 Labels or Instructions (A)** — Prevents errors by providing instructions before submission.
- **3.3.3 Error Suggestion (AA)** — Builds on 3.3.1 by requiring correction suggestions when known.
- **3.3.4 Error Prevention — Legal, Financial, Data (AA)** — Adds reversibility / confirmation for high-stakes submissions.
- **1.4.1 Use of Color (A)** — Errors cannot be communicated by color alone.
