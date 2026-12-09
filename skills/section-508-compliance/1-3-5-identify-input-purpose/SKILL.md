---
name: 1-3-5-identify-input-purpose
description: The purpose of each input field collecting personal user information can be programmatically determined using autocomplete attributes or equivalent tokens.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# WCAG 2.2 — Success Criterion 1.3.5: Identify Input Purpose (Level AA)

## What This Criterion Requires

For every input field that collects **personal user information**, its purpose must be **programmatically determinable** — meaning the field's intent can be read by browsers, assistive technologies, and user agents without relying solely on visible labels.

In HTML, this is achieved via the `autocomplete` attribute with values from the [WHATWG autocomplete token list](https://html.spec.whatwg.org/multipage/form-elements.html#autofill-field).

---

## Intent

Visible labels help, but they cannot be reliably interpreted by machines. Programmatic purpose identification allows:

- **Browsers** to autofill fields, reducing manual typing.
- **Assistive technologies** to display familiar icons or symbols instead of text (e.g., a house icon for "address").
- **Password managers and form-filling tools** to accurately map stored data to the correct fields.

This is especially critical for users with **cognitive disabilities** who benefit from reduced data-entry burden and familiar icon-based cues.

---

## Benefits

| User Group | How They Benefit |
|---|---|
| Cognitive / memory disabilities | Autofill eliminates the need to recall and type personal data |
| Motor impairments | Fewer keystrokes required when browsers autofill fields |
| Low vision / screen reader users | AT can render purpose via icons or audio cues beyond the label text |
| All users | Faster, more accurate form completion |

---

## Authoritative Autocomplete Token List

Only use values from the WHATWG-defined list. Common tokens:

### Name
| Token | Purpose |
|---|---|
| `name` | Full name |
| `given-name` | First name |
| `additional-name` | Middle name |
| `family-name` | Last name |
| `nickname` | Nickname / display name |
| `honorific-prefix` | Prefix (Mr., Dr.) |
| `honorific-suffix` | Suffix (Jr., MD) |

### Contact
| Token | Purpose |
|---|---|
| `email` | Email address |
| `tel` | Full phone number |
| `tel-national` | Phone without country code |
| `tel-extension` | Extension |

### Address
| Token | Purpose |
|---|---|
| `street-address` | Full street address |
| `address-line1` | Address line 1 |
| `address-line2` | Address line 2 |
| `address-level1` | State / province |
| `address-level2` | City |
| `postal-code` | ZIP / postal code |
| `country` | Country code |
| `country-name` | Country name |

### Address Section Prefixes
Prepend `billing` or `shipping` to distinguish address types:
- `billing street-address`
- `shipping address-line1`
- `shipping postal-code`

### Credentials
| Token | Purpose |
|---|---|
| `username` | Account username |
| `current-password` | Current password |
| `new-password` | New password |
| `one-time-code` | OTP / MFA code |

### Financial
| Token | Purpose |
|---|---|
| `cc-name` | Name on card |
| `cc-number` | Card number |
| `cc-exp` | Expiration (MM/YY) |
| `cc-exp-month` | Expiration month |
| `cc-exp-year` | Expiration year |
| `cc-csc` | Security code (CVV) |
| `cc-type` | Card type (Visa, etc.) |
| `transaction-currency` | Currency |

### Personal
| Token | Purpose |
|---|---|
| `bday` | Full birthdate |
| `bday-day` | Birth day |
| `bday-month` | Birth month |
| `bday-year` | Birth year |
| `sex` | Gender identity |
| `language` | Preferred language |
| `organization` | Company / org name |
| `organization-title` | Job title |
| `url` | Personal website |
| `photo` | Profile photo URL |

---

## Pass / Fail Examples

### Failures

```html
<!-- FAIL F107 — invalid/made-up autocomplete value -->
<input type="text" autocomplete="fname" />
<input type="email" autocomplete="user-email" />
<input type="text" autocomplete="zip" />

<!-- FAIL — missing autocomplete on a personal data field -->
<input type="text" name="first_name" placeholder="First Name" />
```

### Passes

```html
<!-- PASS — correct tokens -->
<input type="text" autocomplete="given-name" />
<input type="email" autocomplete="email" />
<input type="tel" autocomplete="tel" />
<input type="text" autocomplete="postal-code" />

<!-- PASS — section prefix for billing vs shipping -->
<input type="text" autocomplete="billing address-line1" />
<input type="text" autocomplete="shipping postal-code" />
```

---

## Applicable Techniques

**Sufficient:**
- **H98** — Use the HTML `autocomplete` attribute with valid WHATWG tokens on all personal-data input fields.

**Failures:**
- **F107** — Using incorrect, invented, or misspelled `autocomplete` attribute values.

---

## How to Apply This Skill

When reviewing forms that collect personal user data:

1. **Identify all input fields** that collect personal information (name, address, phone, email, credentials, payment, DOB, etc.).
2. **Check for `autocomplete` attributes** on each field.
3. **Validate the token value** against the WHATWG list — invented values like `fname`, `zip`, `user-email` are failures (F107).
4. **Check section prefixes** for forms with multiple address blocks (billing vs. shipping).
5. **Verify `autocomplete="off"`** is not applied to fields that could benefit from autofill (only appropriate for OTPs, CAPTCHAs, or genuinely unique data).

### Quick Audit Checklist

- [ ] Every personal-data input has an `autocomplete` attribute.
- [ ] All `autocomplete` values are from the official WHATWG token list.
- [ ] No invented or misspelled autocomplete values (e.g., `fname`, `zip`, `phone-num`).
- [ ] Multi-address forms use `billing` / `shipping` section prefixes.
- [ ] Password fields use `current-password` or `new-password` (not `password`).
- [ ] OTP fields use `one-time-code`.
- [ ] `autocomplete="off"` is only used where autofill would be genuinely harmful.

---

## Power Platform / React Specific Guidance

### React / PCF Input Components

```tsx
// FAIL — missing autocomplete
<input type="text" name="firstName" />

// FAIL — invalid token
<input type="text" name="firstName" autoComplete="fname" />

// PASS — valid token
<input type="text" name="firstName" autoComplete="given-name" />
```

Note: React uses camelCase `autoComplete` (not `autocomplete`), but renders the correct HTML attribute.

### Fluent UI / Microsoft Components

```tsx
import { TextField } from '@fluentui/react';

// PASS — pass autocomplete via inputProps
<TextField
  label="Email"
  inputProps={{ autoComplete: 'email' }}
/>

// PASS — native input inside a custom PCF
<input
  type="email"
  autoComplete="email"
  aria-label="Email address"
/>
```

### Power Apps Canvas Apps

Canvas Apps render in a WebView and generate their own HTML. Native `autocomplete` attribute control is limited. Mitigations:

- Use the **Text Input** control's `HintText` to clearly label the field purpose so browser heuristics can infer autocomplete.
- For Model-Driven Apps and Power Pages, use standard HTML form fields with explicit `autocomplete` attributes in custom web resources or PCF controls.
- Power Pages (Portal) forms support `autocomplete` attributes via custom CSS/JS injection on form fields.

### Model-Driven Apps / Power Pages

```html
<!-- Power Pages custom form field override -->
<input
  id="emailaddress1"
  type="email"
  name="emailaddress1"
  autocomplete="email"
/>
```

For Dataverse-backed forms, apply `autocomplete` via JavaScript on `formContext`:

```js
// Xrm form onload — set autocomplete on fields
formContext.getControl("emailaddress1").getControlType(); // verify it's a standard control
document.querySelector('[id$="emailaddress1"]')?.setAttribute('autocomplete', 'email');
```

---

## Related Criteria

- **1.3.1 Info and Relationships** — Form fields must have programmatically associated labels (not just visual ones).
- **3.3.2 Labels or Instructions** — Fields must have descriptive labels; `autocomplete` supplements but does not replace labels.
- **3.3.7 Redundant Entry (WCAG 2.2)** — Previously entered information must be auto-populated or available for selection; `autocomplete` directly supports this.
