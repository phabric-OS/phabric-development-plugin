---
name: 3-3-7-redundant-entry-test-plan
description: Unit test plan for WCAG 2.2 SC 3.3.7 Redundant Entry — verify information previously entered is not requested again in the same process unless essential, security-required, or no longer valid. Level A.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# Unit Test Plan — SC 3.3.7: Redundant Entry (Level A)

## Test Objective

Verify that within a single process, information previously entered by or provided to the user is not requested again — either by being auto-populated in subsequent steps or by offering a "same as previously entered" option — unless re-entry is essential (security verification), required for security (password confirmation), or the information is no longer valid.

## Skill Reference

→ [`skills/section-508-compliance/3-3-7-redundant-entry/SKILL.md`](../section-508-compliance/3-3-7-redundant-entry/SKILL.md)

## Prerequisites

| Item | Requirement |
|---|---|
| Application state | Deployed to test environment; multi-step forms and processes functional |
| Tools — Automated | axe-core 4.x (`autocomplete-valid` rule); Playwright for multi-step form automation |
| Tools — Screen Reader | NVDA + Firefox or JAWS + Chrome (Windows); VoiceOver + Safari (macOS/iOS) |
| Tools — Visual | Browser DevTools; process map of all multi-step workflows identifying shared data fields |
| Test data | Multi-step registration, checkout, application, and onboarding processes; shipping/billing address forms |

---

## Test Cases

### TC-1: Multi-Step Form Does Not Re-Ask for Name or Contact Info

**Method:** Manual / Workflow Review
**Platform:** Power Pages / Canvas App

**Steps:**
1. Begin a multi-step form or wizard process.
2. Enter name, email, phone number, or other contact information on step 1.
3. Advance through all subsequent steps.
4. Verify these fields are not presented again as empty inputs requiring re-entry in later steps.
5. If the same data is needed on a later step, verify it is either pre-populated or carried forward automatically.

**Pass Criteria:**
- Data entered in step 1 is not requested again as an empty field in any subsequent step of the same process.
- If shown again, the field is pre-populated with the previously entered value.

**Fail Criteria:**
- Name or contact information fields appear empty again on a later step of the same process, requiring the user to re-enter identical data.

---

### TC-2: Billing Address Offers "Same as Shipping" Option

**Method:** Manual / Keyboard
**Platform:** Power Pages / Canvas App

**Steps:**
1. Enter a shipping address in a checkout or profile form.
2. Navigate to the billing address step.
3. Verify a clearly labeled "Same as shipping address" checkbox or toggle is available.
4. Activate the option using keyboard (Space to check).
5. Confirm billing address fields are auto-populated with the shipping address data.
6. Verify the auto-population is accessible — screen reader announces the fields are populated.

**Pass Criteria:**
- "Same as shipping" option is present, keyboard accessible, and auto-populates billing fields when activated.

**Fail Criteria:**
- No "Same as shipping" option; billing address must be typed again in full even if identical to shipping.
- Option exists but is not keyboard accessible.

---

### TC-3: autocomplete Attributes Enable Browser Autofill for Appropriate Fields

**Method:** Automated / Manual
**Platform:** All / Power Pages / PCF

**Steps:**
1. Run axe-core with `autocomplete-valid` rule enabled on all forms.
2. Inspect input elements for appropriate `autocomplete` attribute values (e.g., `autocomplete="name"`, `autocomplete="email"`, `autocomplete="street-address"`, `autocomplete="tel"`).
3. Verify that personal information fields have standardized `autocomplete` values from the HTML spec.
4. Confirm `autocomplete` is NOT set to `"off"` on fields where browser autofill would reduce redundant entry.

**Pass Criteria:**
- All personal information fields have appropriate `autocomplete` attribute values.
- axe `autocomplete-valid` rule reports no violations.
- `autocomplete="off"` is not used on non-security fields.

**Fail Criteria:**
- Personal information fields have no `autocomplete` attribute or have `autocomplete="off"`.
- axe reports `autocomplete-valid` violations.

---

### TC-4: Previously Entered Values Are Auto-Populated on Return to a Step

**Method:** Manual / Keyboard
**Platform:** Canvas App / Power Pages / Model-Driven

**Steps:**
1. In a multi-step process, complete steps 1 and 2 with data.
2. Navigate back to step 1 using a "Previous" or "Back" button.
3. Verify all previously entered values are still present in the form fields.
4. Navigate forward again; confirm values persist through the entire process.

**Pass Criteria:**
- Navigating back to a previous step preserves all previously entered values.
- Values persist when the user navigates forward again.

**Fail Criteria:**
- Going back to a previous step clears all entered data, requiring the user to re-enter everything.
- Values are preserved going back but cleared when navigating forward again.

---

### TC-5: Security-Required Re-Entry Is Clearly Justified to the User

**Method:** Manual / Content Review
**Platform:** All

**Steps:**
1. Identify any instance where users must re-enter information that was previously provided (e.g., password confirmation, email confirmation, re-enter PIN).
2. Verify each instance provides a clear, accessible explanation of why re-entry is required (e.g., "Re-enter your new password to confirm it matches").
3. Confirm the justification text is programmatically associated with the re-entry field (via label or `aria-describedby`).
4. Verify this pattern is only used for genuinely security-critical fields.

**Pass Criteria:**
- Re-entry is required only for security-justified fields.
- Each re-entry field has an accessible explanation of why re-entry is needed.

**Fail Criteria:**
- Re-entry of non-security data is required without explanation (e.g., re-enter email address on a standard contact form with no security justification).
- Re-entry justification text is not programmatically associated with the re-entry field.

---

## Automated Test Pattern

```tsx
// axe-core + Playwright — SC 3.3.7 Redundant Entry
import { axe, toHaveNoViolations } from 'jest-axe';
import { render, screen, fireEvent } from '@testing-library/react';
import CheckoutForm from './CheckoutForm';

expect.extend(toHaveNoViolations);

describe('SC 3.3.7 — Redundant Entry', () => {
  it('passes axe autocomplete-valid rule on checkout form', async () => {
    const { container } = render(<CheckoutForm step="shipping" />);
    const results = await axe(container, {
      rules: { 'autocomplete-valid': { enabled: true } },
    });
    expect(results).toHaveNoViolations();
  });

  it('"same as shipping" checkbox populates billing fields', () => {
    render(<CheckoutForm step="billing" shippingAddress={{ street: '123 Main St', city: 'Springfield', zip: '62701' }} />);
    const sameAsShipping = screen.getByRole('checkbox', { name: /same as shipping/i });
    fireEvent.click(sameAsShipping);

    expect(screen.getByRole('textbox', { name: /billing street/i })).toHaveValue('123 Main St');
    expect(screen.getByRole('textbox', { name: /billing city/i })).toHaveValue('Springfield');
  });

  it('personal info fields have autocomplete attributes', () => {
    const { container } = render(<CheckoutForm step="contact" />);
    const emailInput = container.querySelector('input[type="email"]');
    const nameInput = container.querySelector('input[name*="name"], input[autocomplete*="name"]');
    expect(emailInput?.getAttribute('autocomplete')).toMatch(/email/);
    expect(nameInput?.getAttribute('autocomplete')).toMatch(/name/);
  });
});
```

---

## Acceptance Criteria Summary

| TC ID | Title | Method | Pass | Fail |
|---|---|---|---|---|
| TC-1 | Multi-Step Form Does Not Re-Ask for Name/Contact Info | Manual/Workflow | [ ] | [ ] |
| TC-2 | Billing Address Offers "Same as Shipping" Option | Manual/Keyboard | [ ] | [ ] |
| TC-3 | autocomplete Attributes Enable Browser Autofill | Automated | [ ] | [ ] |
| TC-4 | Previously Entered Values Auto-Populated on Back Navigation | Manual/Keyboard | [ ] | [ ] |
| TC-5 | Security Re-Entry Is Clearly Justified to the User | Manual/Content Review | [ ] | [ ] |

---

## Common Failure Patterns — Power Platform

- **Canvas Apps:** Canvas App multi-screen forms do not persist field values when navigating back to a previous screen; use a global `varFormData` record variable to store and re-bind entered values to controls on each screen.
- **Model-Driven / Power Pages:** Power Pages multi-step forms (form wizard) clear previous step data when the user navigates back because each step is a separate form load; configure the portal form to persist session state between steps.
- **PCF / React:** PCF components within multi-step forms do not share state across steps; the parent form orchestrator must store field values in a shared state object and pass them back as initial values when re-rendering previous steps.

---

## Remediation on Failure

- Store all entered form values in a shared context or global variable and pre-populate fields when the user re-visits earlier steps (Technique G98); in Canvas Apps, use a `varFormData` record updated by each field's `OnChange`.
- Add a "Same as [previous address]" checkbox for address fields in checkout and registration flows; when checked, copy values from the source address object into billing fields automatically.
- Apply standardized HTML `autocomplete` attribute values to all personal information inputs using the HTML spec token list (e.g., `name`, `email`, `tel`, `street-address`, `postal-code`); do not disable autofill on non-security fields.
- For Power Pages multi-step form wizards, enable session state persistence in the portal configuration so previously entered values are retained when users navigate between steps.
