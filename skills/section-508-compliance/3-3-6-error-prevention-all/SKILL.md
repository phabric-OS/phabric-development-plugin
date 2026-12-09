---
name: 3-3-6-error-prevention-all
description: For all pages requiring user submission of information, at least one safeguard (reversible, checked, or confirmed) must be implemented. Level AAA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# WCAG 2.2 — Success Criterion 3.3.6: Error Prevention (All) (Level AAA)

## What This Criterion Requires

For **any** web page where a user submits information, at least **one** of the following safeguards must be in place:

| Safeguard | Description |
|---|---|
| **Reversible** | Submissions can be undone after the fact |
| **Checked** | Input is validated and the user has an opportunity to correct errors |
| **Confirmed** | A mechanism lets the user review and confirm information before finalizing |

> This criterion extends **SC 3.3.4 (Level AA)** — which requires these safeguards only for legal, financial, data-modification, and test submissions — to **all form submissions** without exception.

---

## Intent

SC 3.3.4 covers high-stakes submissions. SC 3.3.6 acknowledges that **any** submission can be problematic for users with disabilities. A contact form, a preference update, or a newsletter signup can be just as disorienting to correct as a financial transaction for a user with a motor or cognitive disability. The AAA level reflects the higher implementation cost, but the safety net it provides is universal.

---

## Benefits

| User Group | How They Benefit |
|---|---|
| Motor disabilities | Confirmation step or undo catches accidental trigger of submit |
| Cognitive disabilities | Review step allows verification before data is sent |
| Reading disabilities | Checked validation catches transposition errors before submission |
| All users | Consistent experience — errors anywhere can be corrected |

---

## Sufficient Techniques

The same three techniques from SC 3.3.4 apply:

**Reversible:**
- **G164** — Provide a cancellation/reversal window after submission
- **G99** — Provide ability to recover deleted or submitted data
- **G168** — Request confirmation with ability to cancel

**Checked:**
- **G166** — Provide summary of submitted data before final confirmation
- **SCR18** — Client-side validation before submission with correction opportunity

**Confirmed:**
- **G98** — Provide a review page before finalizing submission
- **G155** — Provide a confirmation checkbox in addition to a submit button
- **G168** — Explicit confirmation dialogs for any submission action

---

## Pass / Fail Examples

```tsx
// FAIL — immediate single-click submission with no check, confirmation, or undo
<form onSubmit={submitContactForm}>
  <input name="email" />
  <button type="submit">Subscribe</button>
</form>

// PASS — checked approach: validate before submission
<form onSubmit={e => { e.preventDefault(); if (validate()) submitContactForm(); }}>
  <input name="email" aria-describedby={emailError ? 'email-err' : undefined} />
  {emailError && <span id="email-err" role="alert">{emailError}</span>}
  <button type="submit">Subscribe</button>
</form>

// PASS — confirmed approach: review before submit
{!reviewing ? (
  <form onSubmit={e => { e.preventDefault(); setReviewing(true); }}>
    <input name="email" />
    <button type="submit">Continue</button>
  </form>
) : (
  <div>
    <p>You are subscribing with: <strong>{email}</strong></p>
    <button onClick={submitContactForm}>Confirm Subscription</button>
    <button onClick={() => setReviewing(false)}>Go Back and Edit</button>
  </div>
)}

// PASS — reversible approach: undo after submission
{submitted && (
  <div role="status">
    Subscription confirmed.{' '}
    <button onClick={undoSubscription}>Undo (available for 30 seconds)</button>
  </div>
)}
```

---

## Quick Audit Checklist

- [ ] Every form submission (regardless of stakes) has at least one of: validation with correction opportunity, review/confirmation step, or post-submission undo.
- [ ] Confirmation dialogs or review steps are keyboard-accessible and screen-reader-announced.
- [ ] Undo mechanisms have a clearly communicated time window.
- [ ] "Back" navigation preserves previously entered data so users do not have to re-enter information.
- [ ] Confirmation states (review pages, dialogs) include all submitted data rendered readably, not only field names.

---

## Power Platform / React Specific Guidance

### Lightweight Checked Pattern (All Forms)

```tsx
function useFormValidation<T>(schema: ValidationSchema<T>) {
  const [errors, setErrors] = useState<Partial<Record<keyof T, string>>>({});

  function validate(data: T): boolean {
    const next = schema.validate(data);
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  return { errors, validate };
}

// All form submissions route through validate() before proceeding
function handleSubmit(data: FormData) {
  if (!validate(data)) return;  // errors rendered inline
  submitForm(data);
}
```

### Review Step Wizard (Confirmed Pattern)

For multi-field forms, a two-step flow (data entry → review → confirm) satisfies the confirmed safeguard and simultaneously satisfies SC 3.3.4 for any fields that happen to involve financial or legal data.

### Power Pages

Enable the "Multi-Step Web Form" feature. Add a **Summary** step before the final **Submit** step. The summary step auto-renders all entered values with edit links per section.

### Power Apps Model-Driven

Model-driven forms auto-save drafts by default, which satisfies the reversible safeguard for record creation and updates. Verify that autosave is not disabled in the form XML. For explicit delete actions, add a confirmation dialog:

```
// Power Fx
If(
  ConfirmDeleteVisible,
  Remove(TableName, BrowseGallery.Selected);
   Notify("Record deleted.", NotificationType.Success);
   UpdateContext({ConfirmDeleteVisible: false}),
  UpdateContext({ConfirmDeleteVisible: true})
)
```

---

## Related Criteria

- **3.3.4 Error Prevention — Legal, Financial, Data (AA)** — Level AA subset that applies to high-stakes submissions; 3.3.6 extends coverage to all submissions.
- **3.3.1 Error Identification (A)** — Prerequisite: errors must be identifiable before the "checked" safeguard can work.
- **3.3.3 Error Suggestion (AA)** — Correction suggestions complement the "checked" safeguard.
