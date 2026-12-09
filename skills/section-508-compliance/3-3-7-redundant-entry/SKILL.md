---
name: 3-3-7-redundant-entry
description: Information previously entered by the user that is required again in the same process is auto-populated or available for selection, unless re-entry is essential or security requires it. Level A.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# WCAG 2.2 — Success Criterion 3.3.7: Redundant Entry (Level A)

## What This Criterion Requires

Within a **single process** (multi-step flow, multi-page wizard), information the user has already entered must **not be required again** unless one of the following exceptions applies:

| Exception | Example |
|---|---|
| Re-entry is essential to the function | Confirming a new password ("Type password again") |
| Security requires it | Requiring current password before changing it |
| Previously entered information is no longer valid | Shipping address changed between steps |

When the same information is needed again, it must be either:
1. **Auto-populated** — pre-filled by the system, or
2. **Selectable** — user can pick from their previously entered values rather than re-typing

> This criterion applies within a single session/process — it does **not** require storing information across separate sessions.

---

## Intent

Requiring users to re-enter information they have already provided imposes unnecessary cognitive and physical burden. Users with cognitive disabilities who struggle with working memory may not recall what they entered in a previous step. Users with motor impairments face additional physical effort for every field they must fill in. Redundant entry is a friction point that should be eliminated by design.

---

## Benefits

| User Group | How They Benefit |
|---|---|
| Cognitive / learning disabilities | Eliminates reliance on short-term memory recall across steps |
| Motor impairments | Reduces physical effort and time spent entering data |
| All users | Faster, less error-prone multi-step form completion |

---

## Sufficient Techniques

- **G221** — Provide data from previous steps in a process (auto-populate from prior step data)
- Not requesting the same information twice within the same process

---

## Pass / Fail Examples

```tsx
// Context: multi-step checkout — user entered email in Step 1

// FAIL — Step 3 asks for email again with no pre-fill
<label htmlFor="confirm-email">Confirm email address</label>
<input id="confirm-email" type="email" />  {/* blank, must re-type */}

// PASS — email confirmation field is auto-populated from Step 1 data
<label htmlFor="confirm-email">Confirm email address</label>
<input
  id="confirm-email"
  type="email"
  value={formState.email}  // pre-filled from earlier step
  onChange={e => updateField('confirmEmail', e.target.value)}
/>

// EXCEPTION — password confirmation is essential (identity check)
<label htmlFor="new-password">New password</label>
<input id="new-password" type="password" />
<label htmlFor="confirm-password">Confirm new password</label>
<input id="confirm-password" type="password" />  {/* re-entry is essential */}

// PASS — shipping address reused for billing (selectable)
<fieldset>
  <legend>Billing address</legend>
  <label>
    <input
      type="checkbox"
      checked={billingSameAsShipping}
      onChange={e => setBillingSameAsShipping(e.target.checked)}
    />
    Same as shipping address
  </label>
  {!billingSameAsShipping && <AddressForm />}
</fieldset>
```

---

## Quick Audit Checklist

- [ ] Any field in a multi-step process that duplicates a field from an earlier step is auto-populated.
- [ ] "Same as…" checkboxes are provided wherever address or contact information might be reused (billing = shipping, emergency contact = primary contact, etc.).
- [ ] The only fields intentionally left blank for re-entry are those where re-entry is explicitly essential (password confirmation, security verification).
- [ ] When auto-populating, the pre-filled value is editable — users should be able to change it if needed.
- [ ] Auto-populated values are visually distinguishable from empty fields so users notice they have been pre-filled.
- [ ] Previously entered data is carried across wizard steps (URL navigation, browser back/forward) — not lost on navigation.

---

## Power Platform / React Specific Guidance

### Multi-Step Form State (React)

```tsx
// Centralized form state persisted across wizard steps
const [formState, setFormState] = useState<CheckoutState>({
  email: '',
  shippingAddress: { line1: '', city: '', state: '', zip: '' },
  billingAddress: null,  // null = use shipping address
});

// Step 3 — billing defaults to shipping; user can override
function BillingStep() {
  const [sameAsShipping, setSameAsShipping] = useState(true);
  const billing = sameAsShipping ? formState.shippingAddress : formState.billingAddress;

  return (
    <>
      <label>
        <input
          type="checkbox"
          checked={sameAsShipping}
          onChange={e => setSameAsShipping(e.target.checked)}
        />
        Billing address same as shipping
      </label>
      {!sameAsShipping && (
        <AddressForm
          value={formState.billingAddress ?? {}}
          onChange={v => setFormState(s => ({ ...s, billingAddress: v }))}
        />
      )}
    </>
  );
}
```

### Power Pages Multi-Step Web Forms

In the Web Form Step configuration, enable **Prepopulate fields** and map fields from previous steps using the "Prepopulate field from previous step" attribute mapping. This satisfies the auto-populate requirement natively.

For repeated address fields across steps, use the "Copy from shipping" pattern by adding a JavaScript snippet to the form that copies the address section values from the session storage set in a prior step.

### Power Apps Canvas

Store multi-step form data in a collection (`ClearCollect`) or context variables that persist across screens. On any screen that requests data already collected, use the stored variable as the `Default` property of the input control.

```
// Screen 1 — store entered email
UpdateContext({userEmail: EmailInput.Text})

// Screen 3 — pre-fill confirmation field with stored value
Default: userEmail
```

### Power Apps Model-Driven

Model-driven Quick Create forms span single screens, but multi-step business process flows (BPF) can carry field values forward. Map BPF stage fields to the record's standard fields so data entered in Stage 1 is visible and editable in Stage 2 without re-entry.

---

## Related Criteria

- **3.3.2 Labels or Instructions (A)** — Clear labels reduce errors; 3.3.7 reduces effort by eliminating redundant input.
- **3.3.4 Error Prevention — Legal, Financial, Data (AA)** — Confirmation/review steps complement no-redundant-entry flows.
- **1.3.5 Identify Input Purpose (AA)** — Autocomplete attributes enable the browser to pre-populate fields the user has filled elsewhere, reducing redundant entry at a browser level.
