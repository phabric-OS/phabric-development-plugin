---
name: 3-3-9-accessible-authentication-enhanced
description: Authentication does not require a cognitive function test unless an alternative method or mechanism to assist is available. Removes the object recognition and personal content exceptions from 3.3.8. Level AAA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# WCAG 2.2 — Success Criterion 3.3.9: Accessible Authentication (Enhanced) (Level AAA)

## What This Criterion Requires

No step of an authentication process may rely on a **cognitive function test** unless at least **one** of the following is provided:

| Alternative Provided | Description |
|---|---|
| **Alternative method** | Another authentication path that does not require any cognitive function test |
| **Mechanism to assist** | The user or user agent can complete the test automatically — e.g., password manager autofill, copy/paste permitted |

> SC 3.3.9 is a **stricter superset of SC 3.3.8 (AA)**. The two exceptions permitted at Level AA — **object recognition** (e.g., "click all traffic lights") and **user-provided content identification** (e.g., "select your photo") — are **NOT permitted** at Level AAA. Those approaches still require cognitive matching ability that some users lack.

---

## Intent

SC 3.3.8 allowed object recognition and personal content identification as "safer" cognitive tests because they leverage visual recognition rather than memory. SC 3.3.9 removes these exceptions because users with cognitive disabilities affecting perception, attention, or pattern recognition may still be unable to complete them. The AAA level reflects the highest accessibility standard: authentication must be completable without any meaningful cognitive challenge.

---

## What Is Prohibited at AAA That Is Allowed at AA

| Technique | SC 3.3.8 (AA) | SC 3.3.9 (AAA) |
|---|---|---|
| Password manager autofill | Permitted (satisfies AA) | Permitted (satisfies AAA) |
| Email / magic link | Permitted | Permitted |
| WebAuthn / passkey | Permitted | Permitted |
| OAuth / third-party login | Permitted | Permitted |
| **Object recognition CAPTCHA** | Permitted as exception | **NOT permitted as standalone** |
| **Personal image selection** | Permitted as exception | **NOT permitted as standalone** |
| Traditional text CAPTCHA | Not permitted | Not permitted |
| Manual code transcription | Not permitted | Not permitted |

---

## Benefits

| User Group | How They Benefit |
|---|---|
| Cognitive disabilities | No visual matching challenges — authentication never depends on recognizing images |
| Users with ADHD | No attention-demanding puzzle completion |
| Users with visual processing disorders | No image grid identification required |
| All accessibility users | Authentication is always completable via autofill, link, or passkey |

---

## Sufficient Techniques

- **G218** — Email link authentication (magic link)
- **H100** — Properly marked email and password inputs enabling password manager autofill (`autocomplete="email"`, `autocomplete="current-password"`)
- WebAuthn / Passkeys — biometric or device PIN via platform authenticator
- OAuth third-party login (e.g., "Sign in with Microsoft") — delegates to compliant provider
- MFA with multiple modality options where at least one option has no cognitive test

---

## Failures

- **F109** — Preventing re-entry of a password or code in the same text format (blocking copy/paste)
- Presenting object recognition CAPTCHA (image grid challenges) **without** a non-cognitive alternative such as email link or passkey
- Presenting personal image selection without a non-cognitive alternative
- Disabling password manager autofill (`autocomplete="off"` on login fields)
- Blocking paste on any authentication field

---

## Pass / Fail Examples

```tsx
// FAIL at AAA — image CAPTCHA with object recognition, no non-cognitive path
<ReCAPTCHA sitekey={key} />
// ^ Only option. Even if it uses image clicks rather than text transcription,
//   it requires cognitive pattern matching — FAILS 3.3.9.

// PASS at AAA — image CAPTCHA present but a non-cognitive path is always available
<>
  <ReCAPTCHA sitekey={key} />
  <p>
    Or{' '}
    <button type="button" onClick={sendMagicLink}>
      sign in with an email link (no CAPTCHA required)
    </button>
  </p>
</>

// PASS at AAA — passkey authentication (no cognitive test at all)
<button type="button" onClick={authenticateWithPasskey}>
  Sign in with passkey
</button>

// PASS at AAA — OAuth removes cognitive burden entirely
<button type="button" onClick={signInWithMicrosoft}>
  Sign in with Microsoft
</button>
```

---

## Quick Audit Checklist

- [ ] No authentication step requires completing an image grid or object recognition challenge as the **only** path.
- [ ] No authentication step requires identifying personal images/photos as the **only** path.
- [ ] Paste is not blocked on any authentication field.
- [ ] `autocomplete` is correctly set on all authentication inputs.
- [ ] At least one of these is always available: magic link, passkey/WebAuthn, or OAuth.
- [ ] Any CAPTCHA present has a fully non-cognitive bypass path clearly offered to users.
- [ ] Multi-factor flows offer at least one factor with no cognitive matching requirement.

---

## Power Platform / React Specific Guidance

### Recommended Architecture for AAA Compliance

| Approach | Notes |
|---|---|
| **Azure AD / Entra ID (OAuth)** | Fully compliant — no CAPTCHA, supports passkeys and MFA with biometric options |
| **Power Pages email OTP** | Compliant — user can copy/paste the code; no memorization required |
| **Magic link** | Compliant — no cognitive task |
| **Passkey via WebAuthn** | Compliant — device biometric or PIN |

If a CAPTCHA must be used (bot mitigation), ensure a non-cognitive login alternative is offered at the same prominence:

```tsx
<>
  <h2>Sign in</h2>
  
  {/* Primary path — no cognitive test */}
  <button onClick={signInWithMicrosoft} className="btn-primary">
    Sign in with Microsoft
  </button>

  <p className="divider">or</p>

  {/* Alternate path with CAPTCHA — cognitively demanding */}
  <form onSubmit={handleEmailPasswordLogin}>
    <input type="email" autoComplete="email" />
    <input type="password" autoComplete="current-password" />
    <ReCAPTCHA sitekey={key} />  {/* Acceptable because primary path above has no test */}
    <button type="submit">Sign in with email</button>
  </form>
</>
```

### Power Pages — Email OTP

Power Pages supports email OTP as a built-in login provider. Ensure:
- The OTP input has `autocomplete="one-time-code"` (enables SMS/email autofill on mobile).
- Paste is not blocked on the OTP field.
- The OTP is delivered as plain text (not an image) so the user can copy it.

```html
<input
  type="text"
  inputmode="numeric"
  autocomplete="one-time-code"
  maxlength="6"
  aria-label="One-time sign-in code"
/>
```

### Difference from 3.3.8 in Practice

For most Power Platform applications authenticated via Microsoft Entra ID, both 3.3.8 and 3.3.9 are automatically satisfied because Entra ID supports passkeys, OAuth, and email OTP with no image-based cognitive tests. The distinction matters when:
- A custom login screen adds an image CAPTCHA for bot protection.
- A "verify it's you" step uses photo identification or object recognition.
- A third-party authentication widget introduces image challenges.

In each case, ensure a non-cognitive alternative path is clearly available and equally prominent.

---

## Related Criteria

- **3.3.8 Accessible Authentication — Minimum (AA)** — Level AA version; same requirements but permits object recognition and personal content exceptions.
- **1.1.1 Non-text Content (A)** — CAPTCHA must have a text alternative (audio) — but even audio CAPTCHA involves cognitive effort.
- **1.3.5 Identify Input Purpose (AA)** — `autocomplete` attributes on authentication fields support password manager integration.
- **3.3.2 Labels or Instructions (A)** — Authentication fields must be clearly labeled.
