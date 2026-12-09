---
name: 3-3-8-accessible-authentication-minimum
description: Authentication does not rely on a cognitive function test unless an alternative method, a mechanism to assist completion, object recognition, or user-provided content identification is available. Level AA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# WCAG 2.2 — Success Criterion 3.3.8: Accessible Authentication (Minimum) (Level AA)

## What This Criterion Requires

A **cognitive function test** must **not** be required for any step of an authentication process **unless** at least one of the following is true:

| Alternative Provided | Description |
|---|---|
| **Alternative method** | Another authentication path exists that does not require a cognitive function test |
| **Mechanism to assist** | The user or user agent can assist — e.g., password manager autofill, copy/paste enabled |
| **Object recognition** | The test involves identifying objects in images (e.g., "click all images with traffic lights") |
| **Personal content** | The test involves identifying non-text content the user themselves provided (e.g., personal photo selection) |

**Cognitive function test** — a task that requires the user to remember, manipulate, or transcribe information: passwords from memory, solving puzzles, reading distorted text (traditional CAPTCHA), performing arithmetic, or transcribing a code shown in an image.

---

## Intent

Authentication is a necessary but cognitively demanding step. Users with cognitive disabilities affecting memory, reading (dyslexia), numeracy (dyscalculia), or perception-processing may be unable to complete traditional login flows. This criterion ensures at least one path to authentication is available that does not impose an unreasonable cognitive barrier.

---

## Benefits

| User Group | How They Benefit |
|---|---|
| Cognitive disabilities | Can use password manager, email link, or WebAuthn without memorizing credentials |
| Dyslexia | Copy/paste and autofill remove manual transcription of codes/passwords |
| Dyscalculia | No arithmetic challenges required |
| Motor impairments | Autofill and passkey reduce keyboard entry |

---

## Sufficient Techniques

- **G218** — Email link authentication (magic link — no password to remember)
- **H100** — Provide properly marked up email/password inputs that support password manager autofill (`autocomplete="email"`, `autocomplete="current-password"`)
- WebAuthn / Passkeys — biometric or device-based authentication
- OAuth / third-party login (e.g., "Sign in with Microsoft") — delegates to a trusted provider
- Multi-factor authentication with multiple modality options (SMS, authenticator app, biometric)

---

## Failures

- **F109** — Preventing re-entry of a password or code in the same text format it was provided (blocking paste)
- Disabling `autocomplete` on password fields (`autocomplete="off"` on login forms blocks password manager autofill)
- Requiring manual transcription of a one-time code displayed only as an image
- Blocking copy/paste on any authentication field (PIN, verification code, password)
- CAPTCHA with no alternative — requiring completion of a cognitive puzzle with no accessible alternative path

---

## Pass / Fail Examples

```tsx
// FAIL — autocomplete disabled, blocks password manager
<input type="password" autoComplete="off" />

// FAIL — blocks paste on verification code field
<input
  type="text"
  onPaste={e => e.preventDefault()}
  placeholder="Enter verification code"
/>

// PASS — correctly marked inputs enable autofill
<input
  id="email"
  type="email"
  autoComplete="email"
  name="email"
/>
<input
  id="password"
  type="password"
  autoComplete="current-password"
  name="password"
/>

// PASS — magic link as alternative path
<p>
  Alternatively, <button type="button" onClick={sendMagicLink}>
    send a sign-in link to your email
  </button>
</p>

// PASS — OTP field allows paste
<input
  type="text"
  inputMode="numeric"
  autoComplete="one-time-code"
  maxLength={6}
  // no onPaste suppression
/>
```

---

## Quick Audit Checklist

- [ ] Login forms use `autocomplete="email"` and `autocomplete="current-password"` (or `new-password` for registration).
- [ ] Paste is **not** blocked on any authentication field (password, OTP, PIN, verification code).
- [ ] No `autocomplete="off"` on email or password fields in authentication forms.
- [ ] If CAPTCHA is present, at least one of the following is also present: audio alternative, object recognition variant, or a non-CAPTCHA authentication path.
- [ ] OTP / verification code inputs use `autocomplete="one-time-code"` to enable SMS autofill.
- [ ] WebAuthn / passkey or a third-party OAuth option is offered as an alternative where feasible.
- [ ] Verification codes sent by SMS or email are delivered in a format that allows the user to copy and paste.

---

## Power Platform / React Specific Guidance

### Azure AD / Entra ID Authentication (Recommended)

Power Platform apps authenticated via Azure Active Directory / Microsoft Entra ID inherit compliant authentication from Microsoft Identity Platform, which:
- Supports passkeys and Windows Hello (WebAuthn)
- Enables password manager autofill
- Supports "Sign in with Microsoft" OAuth flow
- Offers SMS and authenticator app MFA options

No custom authentication code is required. Ensure the Entra ID tenant does not override the default `autocomplete` behavior via custom login page CSS or JavaScript.

### Custom Login Forms (Power Pages)

```html
<!-- PASS — correct autocomplete attributes -->
<form method="post">
  <label for="email">Email</label>
  <input id="email" type="email" name="email" autocomplete="email" />

  <label for="password">Password</label>
  <input id="password" type="password" name="password" autocomplete="current-password" />

  <button type="submit">Sign in</button>
</form>

<!-- Add a magic-link / email OTP alternative link near the submit button -->
<p><a href="/identity/login-with-email-link">Sign in with an email link instead</a></p>
```

Do not add `autocomplete="off"` to login forms in Power Pages custom CSS or JavaScript.

### OTP / Verification Code Input

```tsx
// PASS — single consolidated OTP input with autocomplete
<input
  id="otp"
  type="text"
  inputMode="numeric"
  autoComplete="one-time-code"
  maxLength={6}
  aria-label="One-time verification code"
  pattern="\d{6}"
/>

// AVOID — split OTP inputs (multiple 1-digit fields) break autocomplete="one-time-code"
// If split inputs are used, handle paste to auto-distribute digits across fields
```

### Canvas Apps

Canvas Apps use Azure AD authentication managed by Power Platform — no custom login form. Ensure that any PIN or verification entry within the app (not the login itself) allows copy/paste and does not impose a cognitive challenge without an alternative.

---

## Related Criteria

- **3.3.9 Accessible Authentication — Enhanced (AAA)** — Removes the object recognition and personal content exceptions from 3.3.8, requiring a cleaner path.
- **1.1.1 Non-text Content (A)** — Image-based CAPTCHAs must have a text alternative; audio alternative is one approach.
- **3.3.2 Labels or Instructions (A)** — Authentication fields must be properly labeled.
- **1.3.5 Identify Input Purpose (AA)** — `autocomplete` attributes on authentication inputs support password manager integration.
