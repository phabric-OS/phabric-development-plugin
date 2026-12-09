---
name: 1-3-5-identify-input-purpose-test-plan
description: Unit test plan for WCAG 2.2 SC 1.3.5 Identify Input Purpose — verify that personal data input fields expose their purpose via valid HTML autocomplete tokens. Level AA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# Unit Test Plan — SC 1.3.5: Identify Input Purpose (Level AA)

## Test Objective

Every input field that collects personal information about the user must have a valid `autocomplete` attribute using a token from the WHATWG HTML autocomplete token list. This allows browsers and assistive technology to identify the field's purpose, enabling autofill for users with cognitive disabilities and personalised symbol/icon display for AAC users.

## Skill Reference

→ [`skills/section-508-compliance/1-3-5-identify-input-purpose/SKILL.md`](../section-508-compliance/1-3-5-identify-input-purpose/SKILL.md)

## Prerequisites

| Item | Requirement |
|---|---|
| Application state | Deployed to test environment with login, registration, profile, checkout, and contact forms containing personal data fields |
| Tools — Automated | axe-core 4.x with `autocomplete-valid` rule; browser DevTools |
| Tools — Screen Reader | NVDA + Firefox or JAWS + Chrome (Windows) |
| Tools — Visual | Browser DevTools Elements panel; Chrome autocomplete behavior testing |
| Test data | Forms collecting: name, email, phone, address, postal code, country, credit card number, birth date, username, password |

---

## Test Cases

### TC-1: Name Fields Use Valid Autocomplete Tokens

**Method:** Automated + Manual
**Platform:** All / Power Pages / PCF

**Steps:**
1. Run axe-core with `autocomplete-valid` rule enabled on all forms containing name fields.
2. Inspect each name-related input in DevTools; verify the `autocomplete` attribute uses a valid WHATWG token: `name`, `given-name`, `family-name`, `additional-name`, `honorific-prefix`, `honorific-suffix`, or `nickname`.
3. In Chrome, place focus in a name field and verify the browser's native autofill suggests saved names.
4. Confirm no name field uses `autocomplete="off"` or an invalid/custom token.

**Pass Criteria:**
- All first name fields have `autocomplete="given-name"` (or `name` for a combined field).
- All last name fields have `autocomplete="family-name"`.
- No name field disables autocomplete without a security justification.

**Fail Criteria:**
- Name field has `autocomplete="off"`, a non-standard token (e.g., `autocomplete="firstname"`), or the attribute is missing.
- axe reports an `autocomplete-valid` violation.

---

### TC-2: Email and Phone Fields Use Valid Autocomplete Tokens

**Method:** Automated + Manual
**Platform:** All / Power Pages / PCF

**Steps:**
1. Run axe-core `autocomplete-valid` scan on all forms with email and phone fields.
2. Inspect each field: email inputs should have `autocomplete="email"`; phone inputs should have `autocomplete="tel"` (or `tel-national`, `tel-local`, etc. as appropriate).
3. Verify that `type="email"` and `type="tel"` are also set on the respective inputs.
4. Confirm browser autofill works as expected for these fields.

**Pass Criteria:**
- Email fields: `autocomplete="email"` and `type="email"`.
- Phone fields: `autocomplete="tel"` and `type="tel"`.

**Fail Criteria:**
- Phone field uses `autocomplete="phone"` (not a valid WHATWG token; the correct token is `tel`).
- Email field uses `autocomplete="username"` when the field's purpose is an email address, not a login identifier.

---

### TC-3: Address Fields Use Valid Autocomplete Tokens

**Method:** Automated + Manual
**Platform:** All / Power Pages / PCF

**Steps:**
1. Identify all address forms (billing, shipping, contact address).
2. Inspect each field for the correct autocomplete token per the WHATWG spec:
   - Street address line 1: `autocomplete="address-line1"`
   - Street address line 2: `autocomplete="address-line2"`
   - City: `autocomplete="address-level2"`
   - State/Province: `autocomplete="address-level1"`
   - Postal code: `autocomplete="postal-code"`
   - Country: `autocomplete="country"` or `autocomplete="country-name"`
3. Run axe-core scan; verify no `autocomplete-valid` violations on address fields.
4. Test browser autofill on the address form to confirm all fields populate correctly.

**Pass Criteria:**
- All address component fields have the correct WHATWG autocomplete token.
- Browser autofill successfully populates all address fields from saved data.

**Fail Criteria:**
- `autocomplete="zip"` used instead of `autocomplete="postal-code"`.
- `autocomplete="state"` used instead of `autocomplete="address-level1"`.
- Any address field with `autocomplete="off"`.

---

### TC-4: Password and Username Fields Use Correct Tokens

**Method:** Automated + Manual
**Platform:** Power Pages / PCF

**Steps:**
1. Navigate to login and account creation forms.
2. Inspect the username/email login field: should have `autocomplete="username"` or `autocomplete="email"` as appropriate.
3. Inspect the password field: login password should have `autocomplete="current-password"`; new password creation fields should have `autocomplete="new-password"`.
4. Verify password managers can auto-fill the login form using the correct tokens.
5. Confirm `autocomplete="off"` is not used on password fields unless there is a documented security policy exception that has been reviewed by the security team.

**Pass Criteria:**
- Login username: `autocomplete="username"` or `autocomplete="email"`.
- Login password: `autocomplete="current-password"`.
- New password: `autocomplete="new-password"`.
- Password managers successfully auto-fill credentials.

**Fail Criteria:**
- Password field uses `autocomplete="off"`, breaking password manager integration without a security policy exception.
- Both the old and new password fields use `autocomplete="current-password"`.

---

### TC-5: Autocomplete Tokens Are Not Fabricated or Non-Standard

**Method:** Automated
**Platform:** All / Power Pages / PCF

**Steps:**
1. Run axe-core with `autocomplete-valid` enabled across all application forms.
2. Review any flagged violations; for each violation, confirm the attribute value is not a custom string, a framework-generated token, or a misspelling.
3. Cross-reference all `autocomplete` attribute values against the official WHATWG autocomplete token list.
4. For fields where no appropriate WHATWG token exists (e.g., a government ID number field), verify the field either uses `autocomplete="on"` (generic) or omits the attribute — not a fabricated token.

**Pass Criteria:**
- All `autocomplete` attribute values match valid WHATWG tokens.
- No custom or fabricated autocomplete tokens are present.

**Fail Criteria:**
- axe reports one or more `autocomplete-valid` violations.
- `autocomplete="employee-id"` or similar non-standard value is present.

---

## Automated Test Pattern

```tsx
// axe-core automated scan — 1.3.5 Identify Input Purpose
import { axe, toHaveNoViolations } from 'jest-axe';
import { render } from '@testing-library/react';
import { RegistrationForm } from './RegistrationForm';

expect.extend(toHaveNoViolations);

it('passes axe autocomplete-valid check for all personal data fields (1.3.5)', async () => {
  const { container } = render(<RegistrationForm />);
  const results = await axe(container, {
    rules: {
      'autocomplete-valid': { enabled: true },
    },
  });
  expect(results).toHaveNoViolations();
});

it('applies correct autocomplete tokens to personal data inputs', () => {
  const { container } = render(<RegistrationForm />);
  expect(container.querySelector('input[name="firstName"]'))
    .toHaveAttribute('autocomplete', 'given-name');
  expect(container.querySelector('input[name="lastName"]'))
    .toHaveAttribute('autocomplete', 'family-name');
  expect(container.querySelector('input[type="email"]'))
    .toHaveAttribute('autocomplete', 'email');
  expect(container.querySelector('input[type="tel"]'))
    .toHaveAttribute('autocomplete', 'tel');
  expect(container.querySelector('input[autocomplete="postal-code"]'))
    .not.toBeNull();
});
```

---

## Acceptance Criteria Summary

| TC ID | Title | Method | Pass | Fail |
|---|---|---|---|---|
| TC-1 | Name Fields Use Valid Autocomplete Tokens | Automated + Manual | [ ] | [ ] |
| TC-2 | Email and Phone Fields Use Valid Autocomplete Tokens | Automated + Manual | [ ] | [ ] |
| TC-3 | Address Fields Use Valid Autocomplete Tokens | Automated + Manual | [ ] | [ ] |
| TC-4 | Password and Username Fields Use Correct Tokens | Automated + Manual | [ ] | [ ] |
| TC-5 | Autocomplete Tokens Are Not Fabricated or Non-Standard | Automated | [ ] | [ ] |

---

## Common Failure Patterns — Power Platform

- **Canvas Apps:** Canvas Apps do not render native HTML inputs; they use canvas-drawn controls that do not support HTML `autocomplete`. This means Canvas Apps cannot meet SC 1.3.5 for user-facing data collection forms. Prefer Power Pages or Model-Driven forms for personal data collection where this criterion applies.
- **Model-Driven / Power Pages:** Dataverse-generated form fields often omit the `autocomplete` attribute entirely. Use JavaScript web resources or PCF controls to inject `autocomplete` attributes onto Dataverse form inputs at runtime.
- **PCF / React:** Custom input PCF components must pass `autoComplete` as a prop to the underlying `<input>` element. Fluent UI `TextField` supports the `autoComplete` prop and passes it to the native input; verify the prop is set in all usages that collect personal data.

---

## Remediation on Failure

- Add valid WHATWG `autocomplete` tokens to all personal data inputs using technique H98; consult the WHATWG full token list at https://html.spec.whatwg.org/multipage/form-control-infrastructure.html#autofill.
- For Power Pages Dataverse forms, add a JavaScript web resource that queries personal data inputs by name and sets `autocomplete` attributes after form load.
- Replace `autocomplete="off"` on non-security-sensitive personal data fields with the correct WHATWG token; coordinate with the security team to document any legitimate exceptions.
- In PCF React components, pass `autoComplete="[token]"` to all `<input>` elements collecting personal information; add a prop-types or TypeScript type constraint to enforce this at the component API level.
