---
name: 3-3-9-accessible-authentication-enhanced-test-plan
description: Unit test plan for WCAG 2.2 SC 3.3.9 Accessible Authentication (Enhanced) — verify authentication steps do not rely on cognitive function tests at all, even with alternatives. Level AAA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# Unit Test Plan — SC 3.3.9: Accessible Authentication (Enhanced) (Level AAA)

## Test Objective

Verify that no authentication step requires any cognitive function test — including transcription of characters, solving puzzles, matching patterns, or recalling memorized information — even if an alternative is theoretically available; and that fully cognitive-test-free authentication paths (passkey, biometric, object recognition using user's own photos) are the sole or primary mechanisms.

## Skill Reference

→ [`skills/section-508-compliance/3-3-9-accessible-authentication-enhanced/SKILL.md`](../section-508-compliance/3-3-9-accessible-authentication-enhanced/SKILL.md)

## Prerequisites

| Item | Requirement |
|---|---|
| Application state | Deployed to test environment with all authentication methods configured including passkeys/biometrics where supported |
| Tools — Automated | axe-core 4.x (general scan); DevTools for autocomplete inspection |
| Tools — Screen Reader | NVDA + Firefox or JAWS + Chrome (Windows); VoiceOver + Safari (macOS/iOS) |
| Tools — Visual | Browser DevTools; authentication flow process maps |
| Test data | Test accounts with passkey enrollment; Azure AD with passwordless auth configured; documentation of all auth paths |

---

## Test Cases

### TC-1: No CAPTCHA of Any Kind in Any Authentication Step

**Method:** Manual / Workflow Review
**Platform:** Power Pages / Azure AD B2C / Canvas App

**Steps:**
1. Walk through every authentication flow: login, registration, password reset, account recovery, MFA enrollment.
2. Verify that no CAPTCHA (visual, audio, image-selection, math puzzle, or any cognitive test) appears at any step.
3. Document each authentication flow and confirm none involves transcribing text, solving a puzzle, or identifying objects.
4. Verify bot-protection (if required) is implemented via non-cognitive means (e.g., rate limiting, behavioral analysis, server-side heuristics) without presenting a user-visible test.

**Pass Criteria:**
- No CAPTCHA or cognitive challenge appears at any point in any authentication flow.
- Bot protection, if present, is transparent to the user.

**Fail Criteria:**
- Any CAPTCHA (visual or audio) appears during any authentication step, even if it is labeled "accessible".
- Image-selection CAPTCHA (e.g., "click all traffic lights") appears — this is still a cognitive function test under SC 3.3.9.

---

### TC-2: Passkey or Biometric Authentication Is Available

**Method:** Manual / Feature Verification
**Platform:** Power Pages / Azure AD / Canvas App

**Steps:**
1. Verify the application supports passkey (FIDO2 WebAuthn) or biometric authentication (Touch ID, Face ID, Windows Hello).
2. If passkey is supported, test the enrollment flow with NVDA: confirm all registration steps are screen reader accessible.
3. Test passkey login: confirm the WebAuthn browser prompt is accessible (browser-native accessibility).
4. Verify the passkey/biometric option is offered as a primary or equivalent option alongside any password option.

**Pass Criteria:**
- At least one cognitive-test-free authentication method (passkey, biometric, SSO) is available as a primary login option.
- Passkey enrollment flow is accessible to screen reader users.

**Fail Criteria:**
- No passkey, biometric, or SSO option exists; only password (which requires recall) or CAPTCHA-protected auth is available.
- Passkey enrollment is present but inaccessible (login button not keyboard reachable, no screen reader announcement).

---

### TC-3: Password Fields Support Full Password Manager Integration

**Method:** Manual / Automated
**Platform:** All

**Steps:**
1. Verify `autocomplete="current-password"` is set on login password fields.
2. Verify `autocomplete="new-password"` is set on registration and change-password fields.
3. Confirm paste is enabled on all authentication fields.
4. Test that a third-party password manager (Bitwarden, 1Password) can auto-fill credentials without user intervention beyond selecting the entry.
5. Confirm no JavaScript intercepts or modifies pasted values.

**Pass Criteria:**
- Password manager can fill credentials in one action (no manual typing required).
- `autocomplete` attributes are correct; paste is unrestricted.
- No JavaScript sanitizes or clears pasted values.

**Fail Criteria:**
- Password manager fills are blocked, cleared, or rejected.
- Paste triggers a `change` event that clears the field, preventing autofill.

---

### TC-4: No Recall or Transcription in Any MFA Step

**Method:** Manual / Workflow Review
**Platform:** Power Pages (Azure AD B2C) / Canvas App

**Steps:**
1. Test all MFA methods available in the application (SMS OTP, email OTP, authenticator app TOTP, hardware key, push notification).
2. For each method, verify the user is not required to memorize a code from one screen and transcribe it on another.
3. Verify OTP codes can be copy-pasted from the delivery source (email/SMS) directly into the OTP field.
4. Verify `autocomplete="one-time-code"` is present on OTP fields for OS-level autofill.
5. Confirm push notification MFA (approve/deny on a second device) requires no transcription.

**Pass Criteria:**
- No MFA method requires memorization or transcription; OTP delivery allows direct copy-paste or OS autofill.
- Push notification / hardware security key MFA is available as a no-transcription option.

**Fail Criteria:**
- MFA requires the user to memorize a code shown on a screen and type it from memory on the next screen.
- OTP fields block paste, forcing the user to manually transcribe the code.

---

### TC-5: Object Recognition Using User's Own Photos Is Acceptable — Verify If Used

**Method:** Manual / Workflow Review
**Platform:** Power Pages / Azure AD custom policies

**Steps:**
1. If the application uses object recognition for authentication (e.g., "identify your own uploaded photo" pattern), verify only the user's own previously provided images are used — not generic AI-generated images.
2. Confirm no image grid containing unfamiliar objects requires identification (this would be a cognitive test).
3. If this mechanism is not used, document its absence as compliant by default.
4. If present, verify the mechanism is keyboard accessible and screen reader compatible with appropriate instructions.

**Pass Criteria:**
- If object recognition is used, it uses only images the user themselves provided/selected previously.
- No grid of generic images requiring new cognitive pattern-matching is presented.
- Object recognition UI is keyboard and screen reader accessible.

**Fail Criteria:**
- A third-party image-recognition challenge (e.g., reCAPTCHA v2 image grid) is used in any authentication step.
- Object recognition presents images the user has never seen before, requiring new cognitive identification.

---

## Automated Test Pattern

```tsx
// jest-dom — SC 3.3.9 Accessible Authentication (Enhanced)
import { render, screen } from '@testing-library/react';
import { axe, toHaveNoViolations } from 'jest-axe';
import LoginPage from './LoginPage';

expect.extend(toHaveNoViolations);

describe('SC 3.3.9 — Accessible Authentication (Enhanced)', () => {
  it('no CAPTCHA element is present in the login form', () => {
    const { container } = render(<LoginPage />);
    // Check for common CAPTCHA markers
    const captcha = container.querySelector(
      '.g-recaptcha, [data-sitekey], iframe[src*="recaptcha"], iframe[src*="hcaptcha"], [class*="captcha"]'
    );
    expect(captcha).toBeNull();
  });

  it('passkey / passwordless option is available', () => {
    render(<LoginPage />);
    const passkeyBtn = screen.queryByRole('button', { name: /passkey|sign in with.*biometric|use.*fingerprint|windows hello/i });
    const ssoBtn = screen.queryByRole('button', { name: /sign in with.*microsoft|sign in with.*google|sso/i });
    expect(passkeyBtn ?? ssoBtn).toBeTruthy();
  });

  it('password field has correct autocomplete attribute', () => {
    const { container } = render(<LoginPage />);
    const pwd = container.querySelector('input[type="password"]');
    expect(pwd?.getAttribute('autocomplete')).toBe('current-password');
  });

  it('OTP field has autocomplete="one-time-code" if MFA is present', () => {
    const { container } = render(<LoginPage showMfa />);
    const otpField = container.querySelector('input[inputmode="numeric"], input[name*="otp"], input[name*="code"]');
    if (otpField) {
      expect(otpField.getAttribute('autocomplete')).toBe('one-time-code');
    }
  });

  it('login page passes axe scan', async () => {
    const { container } = render(<LoginPage />);
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
```

---

## Acceptance Criteria Summary

| TC ID | Title | Method | Pass | Fail |
|---|---|---|---|---|
| TC-1 | No CAPTCHA of Any Kind in Any Authentication Step | Manual/Workflow | [ ] | [ ] |
| TC-2 | Passkey or Biometric Authentication Is Available | Manual/Feature | [ ] | [ ] |
| TC-3 | Password Fields Support Full Password Manager Integration | Manual/Automated | [ ] | [ ] |
| TC-4 | No Recall or Transcription in Any MFA Step | Manual/Workflow | [ ] | [ ] |
| TC-5 | Object Recognition Uses Only User's Own Photos If Present | Manual/Workflow | [ ] | [ ] |

---

## Common Failure Patterns — Power Platform

- **Canvas Apps:** Canvas Apps using embedded custom auth screens may implement custom PIN entry that requires the user to remember a pattern from registration — this constitutes a recall cognitive test; replace with Azure AD passkey-backed authentication.
- **Model-Driven / Power Pages:** Azure AD B2C custom policies with Google reCAPTCHA v2 or v3 on registration pages fail SC 3.3.9 (even v3 which is invisible to users is disallowed because it may occasionally challenge users); configure bot protection via rate limiting and Azure AD Smart Lockout instead.
- **PCF / React:** PCF custom login components sometimes implement a "security image" or "knowledge-based question" step from legacy auth systems — both are cognitive tests that must be removed to achieve SC 3.3.9 compliance.

---

## Remediation on Failure

- Remove all CAPTCHA implementations (visual, audio, image-selection) from authentication flows; replace bot protection with server-side rate limiting, IP reputation checks, and Azure AD Smart Lockout or Conditional Access policies (no user-visible cognitive test).
- Implement FIDO2 passkey support via Azure AD's passwordless authentication features; expose the passkey option as a first-class login method in Power Pages and Canvas App authentication screens.
- Enable push notification MFA (Microsoft Authenticator app) and hardware security key (FIDO2) as MFA options, allowing users to authenticate without transcribing any code.
- For all OTP fields, set `autocomplete="one-time-code"` and `inputmode="numeric"` to enable OS-level code autofill from SMS messages, reducing the need for manual transcription on mobile devices.
