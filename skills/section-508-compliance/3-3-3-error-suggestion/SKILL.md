---
name: 3-3-3-error-suggestion
description: When an input error is automatically detected and correction suggestions are known, the suggestion is provided to the user unless it would jeopardize security or purpose. Level AA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# WCAG 2.2 — Success Criterion 3.3.3: Error Suggestion (Level AA)

## What This Criterion Requires

When an input error is **automatically detected** and correction suggestions are **known**, the user must receive those suggestions — unless doing so would compromise security or defeat the purpose of the content.

| Situation | What to Provide |
|---|---|
| Format violation (wrong date format, invalid characters) | Describe the required format and show a corrected example |
| Value outside an allowed set | List the allowed values or indicate the closest valid option |
| Required field empty | State what is required |

> "Known" means the system has enough information to suggest a fix. If the system cannot determine a valid correction (e.g., free-text semantic validation), this criterion does not require guessing.

---

## Intent

SC 3.3.1 requires identifying that an error occurred and naming the field. SC 3.3.3 goes further: it requires telling the user **how to fix it**. Users with cognitive and learning disabilities may understand that something went wrong but be unable to determine the correct fix without guidance. Users with visual impairments cannot see visual format cues that sighted users may rely on.

---

## Benefits

| User Group | How They Benefit |
|---|---|
| Learning / cognitive disabilities | Explicit correction guidance removes guesswork |
| Blind / low vision | Screen-reader-announced suggestions reduce trial-and-error resubmission |
| Motor impairments | Fewer re-entry attempts reduce physical effort |

---

## Sufficient Techniques

**Situation A — Specific data format required:**
- **G84** — Text description when user provides invalid value from a list
- **G85** — Text description when value is outside required format or range
- **ARIA2** — Identify required fields and describe suggested input using `aria-required` and `aria-describedby`
- **ARIA18** — Use `role="alertdialog"` to provide correction suggestions
- **SCR18** — Client-side validation with suggestion text injected into the DOM

**Situation B — Limited set of allowed values:**
- **G84** — Describe which values are permitted
- **G85** — Describe what format is expected
- **ARIA18** — Alert dialog naming the correct value(s)

---

## Pass / Fail Examples

```tsx
// FAIL — identifies the error but provides no suggestion
{dateError && <span role="alert">Invalid date.</span>}

// PASS — identifies the error AND provides a suggestion
{dateError && (
  <span id="dob-error" role="alert">
    Date of birth must be in MM/DD/YYYY format. Example: 01/15/1990.
  </span>
)}

// FAIL — dropdown selection error with no suggestion
{stateError && <span role="alert">Invalid selection.</span>}

// PASS — suggests the correct approach
{stateError && (
  <span id="state-error" role="alert">
    Please select a state from the dropdown list.
  </span>
)}
```

---

## Quick Audit Checklist

- [ ] Every automatically detected error includes not just identification but also a correction suggestion.
- [ ] Format errors show the expected format and a concrete example.
- [ ] Value errors name the allowed values or direct users to where they can find them.
- [ ] Suggestions are in text (not only icon or color).
- [ ] Suggestions are programmatically associated with the erroneous field via `aria-describedby`.
- [ ] Security-sensitive fields (passwords, CAPTCHAs) are exempt — do not expose the correct value.
- [ ] Suggestions are persistent — they remain visible until the error is corrected, not only shown momentarily.

---

## Power Platform / React Specific Guidance

### Fluent UI

```tsx
import { TextField } from '@fluentui/react';

// PASS — errorMessage can include format suggestion
<TextField
  label="Date of birth"
  errorMessage={
    dateError
      ? 'Invalid date. Enter as MM/DD/YYYY — for example, 01/15/1990.'
      : undefined
  }
  value={dob}
  onChange={(_, v) => setDob(v ?? '')}
/>
```

Fluent UI's `errorMessage` is rendered as a visible `<p>` element and associated via `aria-describedby` automatically.

### React + Custom Validation

```tsx
function getEmailError(value: string): string | null {
  if (!value) return 'Email address is required.';
  if (!value.includes('@')) return 'Enter a valid email address — for example, name@example.com.';
  return null;
}

const emailError = getEmailError(email);

return (
  <div>
    <label htmlFor="email">Email address</label>
    <input
      id="email"
      type="email"
      value={email}
      aria-invalid={!!emailError}
      aria-describedby={emailError ? 'email-error' : undefined}
      onChange={e => setEmail(e.target.value)}
    />
    {emailError && (
      <span id="email-error" role="alert">
        {emailError}
      </span>
    )}
  </div>
);
```

### Power Pages Web Forms

Add descriptive validation messages to the portal Web Form step configuration. The default "This field is required" messages satisfy 3.3.1 but may not satisfy 3.3.3 for format fields. For custom format fields, add a `data-val-regex-message` that includes an example of the correct format.

### Security Exception

Do **not** suggest corrections for:
- Password fields — never hint at what the correct password is.
- CAPTCHA responses — revealing answers defeats the purpose.
- Security question answers — suggestions could expose the answer.

---

## Related Criteria

- **3.3.1 Error Identification (A)** — Prerequisite: the error must first be identified before suggestions can be offered.
- **3.3.2 Labels or Instructions (A)** — Prevents errors with upfront format instructions; 3.3.3 handles post-detection correction.
- **3.3.4 Error Prevention — Legal, Financial, Data (AA)** — For high-stakes forms, adds reversibility and confirmation mechanisms on top of suggestions.
