---
name: 3-3-3-error-suggestion-test-plan
description: Unit test plan for WCAG 2.2 SC 3.3.3 Error Suggestion — verify that when an input error is detected and suggestions are known, the suggestion is provided to the user. Level AA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# Unit Test Plan — SC 3.3.3: Error Suggestion (Level AA)

## Test Objective

Verify that when a form input error is detected and a correction suggestion is known — such as expected format, allowed values, or a required field message — the suggestion is provided to the user in text and is programmatically associated with the erroneous field, enabling screen reader users to receive actionable correction guidance.

## Skill Reference

→ [`skills/section-508-compliance/3-3-3-error-suggestion/SKILL.md`](../section-508-compliance/3-3-3-error-suggestion/SKILL.md)

## Prerequisites

| Item | Requirement |
|---|---|
| Application state | Deployed to test environment; form validation logic active |
| Tools — Automated | axe-core 4.x (general post-submission scan); jest-dom for error message content assertions |
| Tools — Screen Reader | NVDA + Firefox or JAWS + Chrome (Windows); VoiceOver + Safari (macOS/iOS) |
| Tools — Visual | Browser DevTools — Accessibility panel; inspect `aria-describedby` links |
| Test data | Forms with email, date, phone, numeric range, select/dropdown, and file upload fields; intentionally invalid input values |

---

## Test Cases

### TC-1: Email Format Error Provides Corrective Suggestion

**Method:** Manual / Automated
**Platform:** All / Power Pages / PCF

**Steps:**
1. Enter an invalid email address (e.g., "notanemail", "user@", "@domain.com") in an email field.
2. Tab out of the field or submit the form.
3. Verify the error message text includes a corrective suggestion, e.g., "Enter a valid email address, for example user@domain.com".
4. Confirm the suggestion message is linked to the email input via `aria-describedby`.

**Pass Criteria:**
- Error message includes both the identification of the problem AND a corrective suggestion or example.
- Message is programmatically associated with the field via `aria-describedby`.

**Fail Criteria:**
- Error message only says "Invalid email" without any suggestion or example format.
- Error message appears visually but is not linked to the field programmatically.

---

### TC-2: Date Format Error Shows Expected Format

**Method:** Manual / Automated
**Platform:** All / Power Pages / Canvas App

**Steps:**
1. Enter an invalid date string (e.g., "31/13/2024", "Jan 5 2024") in a date text input.
2. Trigger validation (Tab out or submit).
3. Verify the error message specifies the expected format explicitly (e.g., "Please enter the date in MM/DD/YYYY format, for example 01/15/2024").

**Pass Criteria:**
- Error message states the exact expected format.
- The expected format example uses realistic values, not placeholder syntax alone.

**Fail Criteria:**
- Error message says only "Invalid date" without specifying the expected format.
- Expected format is shown only in the placeholder, which has already disappeared.

---

### TC-3: Required Field Error Names the Specific Field

**Method:** Manual / Automated
**Platform:** All

**Steps:**
1. Submit a form with empty required fields.
2. For each required field error, verify the error text names the specific field (e.g., "Last name is required" not just "This field is required" or "Required").
3. In an error summary, verify each error item names the field and links to it.

**Pass Criteria:**
- Each required field error message names the specific field.
- Error summary items are links that move focus to the corresponding field.

**Fail Criteria:**
- Generic "Required" or "This field is required" message with no field identification.
- Error summary exists but items are not clickable/focusable links to the erroneous fields.

---

### TC-4: Select/Dropdown Errors List or Describe Valid Options

**Method:** Manual / Automated
**Platform:** All / PCF / Power Pages

**Steps:**
1. Trigger a validation error on a select or combobox where the selected value is invalid or no option is selected.
2. Verify the error message either:
   a. Instructs the user to select from the available list, or
   b. Names the valid option categories if the list is long.
3. Confirm the error message is linked via `aria-describedby` to the select element.

**Pass Criteria:**
- Error message guides the user to make a valid selection.
- For small option sets, the error may enumerate valid choices.
- Message is programmatically linked to the control.

**Fail Criteria:**
- Error says only "Invalid selection" with no guidance on what constitutes a valid selection.
- No error message appears when a required select is left unselected.

---

### TC-5: Screen Reader Announces Error Suggestions on Field Focus

**Method:** Manual — Screen Reader
**Platform:** All

**Steps:**
1. Trigger validation errors on a form with NVDA + Firefox active.
2. Navigate to each invalid field by pressing Tab or clicking.
3. Verify NVDA announces both the field label AND the error suggestion text (via `aria-describedby`) when focus enters the field.
4. Repeat with JAWS + Chrome and VoiceOver + Safari.

**Pass Criteria:**
- Screen reader announces the error suggestion when focus moves to an invalid field.
- Error suggestion is read immediately after the field label without requiring additional navigation.

**Fail Criteria:**
- Screen reader reads only the field label; error suggestion is not announced.
- User must navigate to a separate error message region to find the suggestion.

---

## Automated Test Pattern

```tsx
// jest-dom — SC 3.3.3 Error Suggestion content assertions
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { axe, toHaveNoViolations } from 'jest-axe';
import RegistrationForm from './RegistrationForm';

expect.extend(toHaveNoViolations);

describe('SC 3.3.3 — Error Suggestion', () => {
  it('email error provides a format suggestion', async () => {
    render(<RegistrationForm />);
    const emailInput = screen.getByRole('textbox', { name: /email/i });
    fireEvent.change(emailInput, { target: { value: 'notvalid' } });
    fireEvent.blur(emailInput);

    await waitFor(() => {
      const errorMsg = screen.getByRole('alert');
      expect(errorMsg.textContent).toMatch(/example|format|@/i);
    });
  });

  it('required field error names the specific field', async () => {
    render(<RegistrationForm />);
    fireEvent.click(screen.getByRole('button', { name: /submit/i }));

    await waitFor(() => {
      const errors = screen.getAllByRole('alert');
      errors.forEach((err) => {
        // Generic "Required" alone is not sufficient
        expect(err.textContent?.length).toBeGreaterThan(10);
      });
    });
  });

  it('error suggestion is linked to field via aria-describedby', async () => {
    render(<RegistrationForm />);
    const emailInput = screen.getByRole('textbox', { name: /email/i });
    fireEvent.change(emailInput, { target: { value: 'bad' } });
    fireEvent.blur(emailInput);

    await waitFor(() => {
      const describedById = emailInput.getAttribute('aria-describedby');
      expect(describedById).toBeTruthy();
      const suggestion = document.getElementById(describedById!);
      expect(suggestion?.textContent).toMatch(/example|format|valid email/i);
    });
  });

  it('passes axe scan after validation errors are shown', async () => {
    const { container } = render(<RegistrationForm />);
    fireEvent.click(container.querySelector('button[type="submit"]')!);
    await waitFor(() => screen.getAllByRole('alert'));
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
```

---

## Acceptance Criteria Summary

| TC ID | Title | Method | Pass | Fail |
|---|---|---|---|---|
| TC-1 | Email Format Error Provides Corrective Suggestion | Manual/Automated | [ ] | [ ] |
| TC-2 | Date Format Error Shows Expected Format | Manual/Automated | [ ] | [ ] |
| TC-3 | Required Field Error Names the Specific Field | Manual/Automated | [ ] | [ ] |
| TC-4 | Select/Dropdown Errors Describe Valid Options | Manual/Automated | [ ] | [ ] |
| TC-5 | Screen Reader Announces Error Suggestions on Focus | Manual — Screen Reader | [ ] | [ ] |

---

## Common Failure Patterns — Power Platform

- **Canvas Apps:** Canvas App `Notify()` or Label control error messages use generic text like "Error in form" without field-specific suggestions; customize validation formulas to produce field-specific suggestion text stored in error state variables.
- **Model-Driven / Power Pages:** Power Pages Dataverse form server-side validation returns generic "The field [field name] is required" messages that satisfy SC 3.3.1 but not SC 3.3.3 because no corrective suggestion or format example is included.
- **PCF / React:** PCF components with custom validation render error spans with a class but rely on developers to populate the text; many implementations use the field's display name only without format guidance or examples.

---

## Remediation on Failure

- Update all error message templates to follow the pattern: "[Field Name] is invalid. [Reason]. [Suggestion or example]." — e.g., "Email address is invalid. Use the format user@domain.com." (Technique G85, G177).
- For Power Pages Dataverse form validation, use the `customValidation` JavaScript API to override default error messages with suggestion-enriched versions per field.
- In Canvas App validation formulas, store error messages in variables using the pattern `"First Name is required. Please enter your first name as it appears on your ID."` and render from the variable in a dedicated error Label control associated with the input.
- Ensure error messages are added to the `aria-describedby` chain of their corresponding input rather than rendered in a standalone error block, so screen readers announce the suggestion at the point of field interaction.
