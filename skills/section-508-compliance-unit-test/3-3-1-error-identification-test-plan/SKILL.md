---
name: 3-3-1-error-identification-test-plan
description: Unit test plan for WCAG 2.2 SC 3.3.1 Error Identification — verify that input errors are identified and described to the user in text, with aria-invalid and programmatic association. Level A.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# Unit Test Plan — SC 3.3.1: Error Identification (Level A)

## Test Objective

Verify that when a form input error is automatically detected, the field in error is identified programmatically and the error is described in text — not only by color, icon, or other non-text means — and that the error text is programmatically associated with the erroneous field so screen reader users receive the error description.

## Skill Reference

→ [`skills/section-508-compliance/3-3-1-error-identification/SKILL.md`](../section-508-compliance/3-3-1-error-identification/SKILL.md)

## Prerequisites

| Item | Requirement |
|---|---|
| Application state | Deployed to test environment; form controls rendered and validation logic active |
| Tools — Automated | axe-core 4.x with `aria-input-field-name` and `color-contrast` rules enabled |
| Tools — Screen Reader | NVDA + Firefox or JAWS + Chrome (Windows); VoiceOver + Safari (macOS/iOS) |
| Tools — Visual | Browser DevTools — Accessibility panel; Colour Contrast Analyser (TPGi) |
| Test data | Forms with required fields, email inputs, date fields, numeric range fields, and file upload controls |

---

## Test Cases

### TC-1: Submitting Invalid Form Shows Text Error Messages

**Method:** Manual / Automated
**Platform:** All / Canvas App / Power Pages / PCF

**Steps:**
1. Load a form page and submit it without filling in any required fields.
2. Verify that text error messages appear for each invalid field (not only visual indicators such as red borders or icons).
3. Confirm each error message text describes the specific issue (e.g., "Email address is required" not just "Required").
4. Run axe-core scan immediately after submission attempt.

**Pass Criteria:**
- A text error message appears for every field in error.
- Error text specifically identifies the field and the nature of the error.
- axe-core reports no new violations post-submission.

**Fail Criteria:**
- Only a red border or warning icon appears without accompanying text.
- Error message text is generic (e.g., "Error" or "Invalid") without identifying the field or the problem.

---

### TC-2: aria-invalid Is Set to true on Fields in Error

**Method:** Automated / Manual
**Platform:** All / PCF

**Steps:**
1. Submit the form with invalid data.
2. For each field with an error, inspect the DOM: `input.getAttribute('aria-invalid')`.
3. Confirm `aria-invalid="true"` is set on all erroneous fields.
4. Verify `aria-invalid` is reset to `false` or removed when the field value is corrected.

**Pass Criteria:**
- All fields with validation errors have `aria-invalid="true"` set after submission.
- Correcting a field's value removes or resets `aria-invalid` to `false`.

**Fail Criteria:**
- `aria-invalid` is absent on error fields; screen readers cannot programmatically detect invalid state.
- `aria-invalid` remains `true` after the user corrects the field value.

---

### TC-3: Error Messages Are Linked to Fields via aria-describedby

**Method:** Automated / Manual
**Platform:** All

**Steps:**
1. After triggering validation errors, inspect each error message element.
2. Verify each error message element has a unique `id` attribute.
3. Verify the corresponding input field has `aria-describedby` referencing the error message element's `id`.
4. With NVDA, navigate to each invalid field; confirm the screen reader announces both the field label and the associated error message.

**Pass Criteria:**
- Each error message has a unique `id`.
- The erroneous input's `aria-describedby` references the error message `id`.
- NVDA announces the error message text when focus moves to the invalid input.

**Fail Criteria:**
- Error messages appear visually but are not programmatically linked to their fields.
- `aria-describedby` is absent; screen reader only reads the field label, not the error.

---

### TC-4: Focus Moves to First Error or Error Summary on Form Submission

**Method:** Manual / Keyboard
**Platform:** All / Power Pages / Canvas App

**Steps:**
1. Complete a form with at least one invalid field and submit.
2. Verify that keyboard focus moves to either:
   a. The first invalid field, or
   b. An error summary region at the top of the form that lists all errors.
3. Confirm the error summary (if used) is a live region (`aria-live="assertive"` or `role="alert"`) so screen readers announce it automatically.
4. From the error summary, verify each error links to the corresponding field.

**Pass Criteria:**
- Focus moves to the first error or an error summary on submission failure.
- Error summary is announced by screen readers via a live region.
- Error summary links navigate directly to the corresponding invalid fields.

**Fail Criteria:**
- Focus remains on the submit button after a failed submission.
- Errors appear visually but focus is not managed; screen reader users cannot find errors without manual search.

---

### TC-5: Color Is Not the Only Error Indicator

**Method:** Visual Inspection / Manual
**Platform:** All

**Steps:**
1. View the form with validation errors displayed.
2. Use the Colour Contrast Analyser or browser DevTools to simulate different color vision deficiencies (Deuteranopia, Protanopia, Achromatopsia).
3. Confirm that error indicators remain distinguishable from valid fields when color vision is impaired.
4. Verify each error field has at least one non-color indicator: error text, `aria-invalid` state, border weight change, icon, or asterisk.

**Pass Criteria:**
- Error state is distinguishable even in grayscale or with color vision deficiency simulation.
- At least one non-color indicator (text, border, icon, state) distinguishes error fields from valid fields.

**Fail Criteria:**
- Only a color change (e.g., red border) distinguishes error fields; no text, icon, or other non-color indicator is present.
- Error indicators fail to meet 3:1 contrast ratio against non-error state (for graphical elements).

---

## Automated Test Pattern

```tsx
// axe-core + Testing Library — SC 3.3.1 Error Identification
import { axe, toHaveNoViolations } from 'jest-axe';
import { render, screen, fireEvent } from '@testing-library/react';
import ContactForm from './ContactForm';

expect.extend(toHaveNoViolations);

describe('SC 3.3.1 — Error Identification', () => {
  it('shows text error messages after invalid submission', () => {
    render(<ContactForm />);
    fireEvent.click(screen.getByRole('button', { name: /submit/i }));
    expect(screen.getByText(/email.*required|required.*email/i)).toBeInTheDocument();
  });

  it('sets aria-invalid="true" on error fields', () => {
    render(<ContactForm />);
    fireEvent.click(screen.getByRole('button', { name: /submit/i }));
    const emailInput = screen.getByRole('textbox', { name: /email/i });
    expect(emailInput).toHaveAttribute('aria-invalid', 'true');
  });

  it('error message is linked to field via aria-describedby', () => {
    render(<ContactForm />);
    fireEvent.click(screen.getByRole('button', { name: /submit/i }));
    const emailInput = screen.getByRole('textbox', { name: /email/i });
    const describedById = emailInput.getAttribute('aria-describedby');
    expect(describedById).toBeTruthy();
    const errorMsg = document.getElementById(describedById!);
    expect(errorMsg?.textContent).toMatch(/required|invalid/i);
  });

  it('passes axe scan after form submission with errors', async () => {
    const { container } = render(<ContactForm />);
    fireEvent.click(container.querySelector('button[type="submit"]')!);
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
```

---

## Acceptance Criteria Summary

| TC ID | Title | Method | Pass | Fail |
|---|---|---|---|---|
| TC-1 | Submitting Invalid Form Shows Text Error Messages | Manual/Automated | [ ] | [ ] |
| TC-2 | aria-invalid Set to true on Error Fields | Automated | [ ] | [ ] |
| TC-3 | Error Messages Linked via aria-describedby | Automated/Manual | [ ] | [ ] |
| TC-4 | Focus Moves to First Error or Error Summary | Manual/Keyboard | [ ] | [ ] |
| TC-5 | Color Is Not the Only Error Indicator | Visual Inspection | [ ] | [ ] |

---

## Common Failure Patterns — Power Platform

- **Canvas Apps:** Canvas App validation uses `Notify()` banners that appear at the top of the screen without programmatic association to specific form fields; `aria-invalid` is not set by default on Canvas input controls.
- **Model-Driven / Power Pages:** Power Pages Dataverse form validation highlights fields with a red border on server-side validation failure but does not consistently set `aria-invalid` or associate error text via `aria-describedby` in older portal themes.
- **PCF / React:** Custom PCF input components that show error states via CSS class changes only (no text, no `aria-invalid`) violate SC 3.3.1; ensure the PCF component's error state renders accessible text and sets `aria-invalid` via the component's ARIA property interface.

---

## Remediation on Failure

- Add `aria-invalid="true"` to all input elements with validation errors and set it back to `false` on successful correction; use the `aria-invalid` attribute directly on the input, not on a wrapper (Technique ARIA21).
- Render error message text in a `<span id="field-error-X">` element and reference it from the input via `aria-describedby="field-error-X"` (Technique ARIA18).
- On form submission failure, programmatically focus the first invalid field or an error summary heading using `element.focus()` (Technique G83, G85).
- Ensure error indicators include both color change AND at least one of: border weight change, error icon with text label, or descriptive error message text visible on screen.
