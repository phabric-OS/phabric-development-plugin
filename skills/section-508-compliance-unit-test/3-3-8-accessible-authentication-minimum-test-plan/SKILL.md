---
name: 3-3-8-accessible-authentication-minimum-test-plan
description: Unit test plan for WCAG 2.2 SC 3.3.8 Accessible Authentication (Minimum) — verify authentication does not require cognitive function tests without an accessible alternative. Level AA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# Unit Test Plan — SC 3.3.8: Accessible Authentication (Minimum) (Level AA)

## Test Objective

Verify that no authentication step requires a cognitive function test — such as solving a puzzle, transcribing distorted characters (CAPTCHA), or memorizing a code — without providing an accessible alternative mechanism, and that password managers and browser autofill are not blocked on authentication fields.

## Skill Reference

→ [`skills/section-508-compliance/3-3-8-accessible-authentication-minimum/SKILL.md`](../section-508-compliance/3-3-8-accessible-authentication-minimum/SKILL.md)

## Prerequisites

| Item | Requirement |
|---|---|
| Application state | Deployed to test environment with all authentication flows accessible (login, MFA, password reset, account creation) |
| Tools — Automated | axe-core 4.x (general scan); browser DevTools to inspect autocomplete attributes |
| Tools — Screen Reader | NVDA + Firefox or JAWS + Chrome (Windows); VoiceOver + Safari (macOS/iOS) |
| Tools — Visual | Browser DevTools — Network panel; password manager (Bitwarden/1Password) test |
| Test data | Test user accounts; MFA configurations; CAPTCHA-enabled and CAPTCHA-disabled environments |

---

## Test Cases

### TC-1: CAPTCHA Provides an Audio or Alternative Mechanism

**Method:** Manual / Visual Inspection
**Platform:** Power Pages (Azure AD B2C) / Canvas App auth screens

**Steps:**
1. Navigate to the login or account creation page.
2. If a visual CAPTCHA is present, verify at least one alternative is provided:
   a. An audio CAPTCHA button that plays a distorted audio challenge.
   b. An object-recognition alternative (e.g., "Select all images containing traffic lights").
   c. A human-operator contact option for assistance.
3. Activate the audio alternative using keyboard only; verify it is operable.
4. Confirm the CAPTCHA alternative is clearly labeled and keyboard accessible.

**Pass Criteria:**
- Visual CAPTCHA has at least one accessible alternative (audio or object-recognition).
- The alternative is keyboard accessible and fully operable without a mouse.

**Fail Criteria:**
- Visual text CAPTCHA is the only authentication mechanism with no alternative.
- Audio CAPTCHA button is present but not keyboard accessible.

---

### TC-2: Password Fields Allow Password Manager Autofill

**Method:** Manual / Automated
**Platform:** Power Pages / Canvas App / Azure AD B2C

**Steps:**
1. Inspect all password input fields: `input[type="password"]`.
2. Verify `autocomplete` is set to `"current-password"` for login fields and `"new-password"` for registration/change fields.
3. Confirm `autocomplete="off"` is NOT set on password fields.
4. Test with a password manager (Bitwarden, 1Password, or browser built-in): verify the password manager detects and fills the password field.
5. Confirm the password field does not block paste operations.

**Pass Criteria:**
- Password fields have `autocomplete="current-password"` (login) or `autocomplete="new-password"` (registration).
- Password manager successfully fills the field.
- Paste is permitted on password fields.

**Fail Criteria:**
- `autocomplete="off"` is set on password fields, preventing password manager autofill.
- JavaScript `onpaste` handler prevents paste operations on the password field.
- Password field does not accept autofill from password managers.

---

### TC-3: Copy-Paste Is Not Blocked on Authentication Fields

**Method:** Manual / Keyboard
**Platform:** All

**Steps:**
1. Navigate to the login, MFA code entry, or password reset field.
2. Copy a test value to the clipboard.
3. Attempt to paste it into the authentication field (Ctrl+V / Cmd+V).
4. Verify the paste action succeeds and the field accepts the pasted value.
5. Verify no JavaScript event listener prevents the paste.

**Pass Criteria:**
- Paste works without restriction on all authentication input fields.
- Pasted values are accepted and processed correctly.

**Fail Criteria:**
- Paste is blocked by a JavaScript `onpaste` or `paste` event listener returning `false` or calling `preventDefault()`.
- A visual CAPTCHA or security message says "You must type this manually".

---

### TC-4: MFA Code Entry Does Not Require Memorization

**Method:** Manual / Workflow Review
**Platform:** Power Pages (Azure AD B2C) / Canvas App MFA screens

**Steps:**
1. Trigger an MFA challenge (e.g., send an OTP to email or SMS).
2. Verify the OTP code entry field accepts paste (to allow copy from email/SMS).
3. Confirm the OTP code is delivered via a separate channel (email, SMS app) and the user can refer to it or paste it — memorization is not required.
4. Verify `autocomplete="one-time-code"` is set on OTP input fields to allow browser/OS autocomplete from SMS/email.

**Pass Criteria:**
- OTP field accepts paste.
- `autocomplete="one-time-code"` is set on OTP fields.
- On mobile, the OS suggests the OTP code from SMS.

**Fail Criteria:**
- OTP code entry field blocks paste.
- `autocomplete="off"` is set on OTP fields.
- The system requires the user to memorize a code displayed on a previous screen.

---

### TC-5: Authentication Pages Pass Screen Reader and Axe Accessibility Review

**Method:** Automated / Manual — Screen Reader
**Platform:** All

**Steps:**
1. Run axe-core on each authentication page (login, registration, password reset, MFA).
2. Verify all form labels are associated with their inputs.
3. With NVDA, navigate through the login form; confirm all fields and their purpose are announced.
4. Verify error messages on failed login are announced via live regions.
5. Confirm focus management: on page load, focus moves to the first form field or the page heading.

**Pass Criteria:**
- axe-core reports no violations on all auth pages.
- Screen reader announces all form fields with correct labels and descriptions.
- Authentication error messages are announced via live regions.

**Fail Criteria:**
- axe reports label or ARIA violations on auth pages.
- Login error ("Invalid credentials") is not announced by the screen reader.
- Focus is left on the browser chrome after page load rather than on the form.

---

## Automated Test Pattern

```tsx
// jest-dom — SC 3.3.8 Accessible Authentication (Minimum)
import { render, screen } from '@testing-library/react';
import { axe, toHaveNoViolations } from 'jest-axe';
import LoginForm from './LoginForm';

expect.extend(toHaveNoViolations);

describe('SC 3.3.8 — Accessible Authentication (Minimum)', () => {
  it('password field has autocomplete="current-password"', () => {
    const { container } = render(<LoginForm />);
    const passwordInput = container.querySelector('input[type="password"]');
    expect(passwordInput?.getAttribute('autocomplete')).toBe('current-password');
  });

  it('password field does not have autocomplete="off"', () => {
    const { container } = render(<LoginForm />);
    const passwordInput = container.querySelector('input[type="password"]');
    expect(passwordInput?.getAttribute('autocomplete')).not.toBe('off');
  });

  it('OTP field has autocomplete="one-time-code"', () => {
    const { container } = render(<LoginForm showMfa />);
    const otpInput = container.querySelector('input[name*="otp"], input[name*="code"]');
    expect(otpInput?.getAttribute('autocomplete')).toBe('one-time-code');
  });

  it('login form passes axe scan', async () => {
    const { container } = render(<LoginForm />);
    const results = await axe(container, {
      rules: {
        label: { enabled: true },
        'autocomplete-valid': { enabled: true },
      },
    });
    expect(results).toHaveNoViolations();
  });

  it('authentication error is in a live region', async () => {
    render(<LoginForm />);
    const errorRegion = screen.queryByRole('alert') ?? screen.queryByRole('status');
    // Live region should exist (may be empty until error)
    // This test verifies the markup is present in the DOM for dynamic population
    const liveRegion = document.querySelector('[aria-live]');
    expect(liveRegion).toBeInTheDocument();
  });
});
```

---

## Acceptance Criteria Summary

| TC ID | Title | Method | Pass | Fail |
|---|---|---|---|---|
| TC-1 | CAPTCHA Provides an Audio or Alternative Mechanism | Manual/Visual | [ ] | [ ] |
| TC-2 | Password Fields Allow Password Manager Autofill | Manual/Automated | [ ] | [ ] |
| TC-3 | Copy-Paste Not Blocked on Authentication Fields | Manual/Keyboard | [ ] | [ ] |
| TC-4 | MFA Code Entry Accepts Paste and Has Correct autocomplete | Manual/Automated | [ ] | [ ] |
| TC-5 | Authentication Pages Pass Screen Reader and Axe Review | Automated/Manual | [ ] | [ ] |

---

## Common Failure Patterns — Power Platform

- **Canvas Apps:** Canvas App login screens using custom HTML auth forms sometimes add `onpaste="return false"` to the password field as a misguided security measure, which blocks password manager autofill and SC 3.3.8 compliance.
- **Model-Driven / Power Pages:** Azure AD B2C custom policies may render a visual reCAPTCHA on the registration page without configuring the audio alternative; the audio CAPTCHA must be explicitly enabled in the B2C policy configuration.
- **PCF / React:** Custom PCF login components sometimes set `autocomplete="off"` on username and password fields, preventing password manager autofill; remove this attribute and set the correct `autocomplete` token.

---

## Remediation on Failure

- Remove all `onpaste` event handlers and `autocomplete="off"` attributes from authentication input fields; set `autocomplete="current-password"` on login password fields and `autocomplete="new-password"` on registration password fields (Technique H91, G202).
- For Azure AD B2C CAPTCHA configurations, enable the audio CAPTCHA alternative in the B2C policy XML by including the `CaptchaDisplayControl` with both visual and audio modes enabled.
- Set `autocomplete="one-time-code"` on all OTP/MFA code entry fields to allow OS-level SMS code suggestions on mobile devices.
- Implement a `role="alert"` or `aria-live="assertive"` live region on all authentication pages to announce authentication errors and MFA prompts without requiring manual navigation.
