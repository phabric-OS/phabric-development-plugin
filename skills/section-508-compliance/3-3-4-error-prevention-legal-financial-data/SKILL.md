---
name: 3-3-4-error-prevention-legal-financial-data
description: For submissions causing legal commitments, financial transactions, data modification/deletion, or test responses, at least one safeguard (reversible, checked, or confirmed) is required. Level AA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# WCAG 2.2 — Success Criterion 3.3.4: Error Prevention (Legal, Financial, Data) (Level AA)

## What This Criterion Requires

For any web page where a submission can cause **serious consequences**, at least **one** of the following safeguards must be implemented:

| Safeguard | Description |
|---|---|
| **Reversible** | Submissions can be reversed / undone after the fact |
| **Checked** | User input is validated and the user has an opportunity to correct errors before finalizing |
| **Confirmed** | A mechanism exists for the user to review, confirm, and correct information before submission is finalized |

**Applies to submissions that:**
- Create legal commitments (contracts, agreements, consent forms)
- Initiate financial transactions (purchases, payments, transfers)
- Modify or delete user-controllable data in a data storage system
- Submit test responses (exams, assessments)

---

## Intent

People with disabilities are more prone to input errors. Irreversible mistakes on high-stakes forms — a mis-entered bank account number, an accidental contract acceptance — can have serious real-world consequences. This criterion builds safety nets so that a single error during input does not immediately produce an unrecoverable outcome.

---

## Benefits

| User Group | How They Benefit |
|---|---|
| Reading disabilities | Opportunity to review before finalizing catches transpositions |
| Motor disabilities | Confirmation step catches accidental keystrokes or clicks |
| Cognitive disabilities | Review/confirmation pages provide a second chance to verify |
| All users | Reduced anxiety about making irreversible mistakes |

---

## Sufficient Techniques

**Reversible:**
- **G164** — Provide a time period at the start of a transaction during which the user can rescind/cancel
- **G99** — Provide ability to recover deleted information (e.g., Trash / Recycle Bin pattern)
- **G168** — Requesting confirmation to continue with selected action (undo dialog)

**Checked:**
- **G166** — Provide summary information before submission that allows review and correction
- **SCR18** — Client-side validation with error identification and opportunity to correct

**Confirmed:**
- **G98** — Provide the user with a review page before finalizing submission
- **G155** — Provide a checkbox in addition to a submit button (opt-in confirmation)
- **G168** — Request explicit confirmation before destructive actions

---

## Pass / Fail Examples

```tsx
// FAIL — direct destructive action with no confirmation
<button onClick={() => deleteAccount()}>Delete Account</button>

// PASS — confirmation dialog before destructive action (Checked / Confirmed)
<button onClick={() => setShowConfirm(true)}>Delete Account</button>
{showConfirm && (
  <dialog open aria-labelledby="confirm-title">
    <h2 id="confirm-title">Confirm account deletion</h2>
    <p>This action is permanent and cannot be undone. Are you sure?</p>
    <button onClick={deleteAccount}>Yes, delete my account</button>
    <button onClick={() => setShowConfirm(false)}>Cancel</button>
  </dialog>
)}

// PASS — multi-step form with review step (Confirmed)
// Step 1: Enter payment details
// Step 2: Review order summary with edit links
// Step 3: Confirm & Submit

// PASS — cancellation window after submission (Reversible)
<p>Your order has been placed. You may cancel within 15 minutes.</p>
<button onClick={cancelOrder}>Cancel Order</button>
```

---

## Quick Audit Checklist

- [ ] All financial transaction forms include at least one of: reversibility, pre-submission validation, or confirmation review.
- [ ] Legal agreement / consent forms present a review step or require an explicit affirmative checkbox before submission.
- [ ] Delete / data-destruction actions require explicit confirmation (dialog, confirmation checkbox, or undo window).
- [ ] Test / assessment submissions have a "Review your answers" step before final submission.
- [ ] Confirmation pages include all submitted data and a clearly labeled edit / back option.
- [ ] Reversibility windows (cancel periods) are communicated to users with their duration.
- [ ] Autofill-assisted submissions still route through the same confirmation safeguards.

---

## Power Platform / React Specific Guidance

### Confirmation Dialog Pattern (Fluent UI)

```tsx
import { Dialog, DialogType, DialogFooter, PrimaryButton, DefaultButton } from '@fluentui/react';

const [isConfirmOpen, setIsConfirmOpen] = useState(false);

function handleSubmit() {
  setIsConfirmOpen(true);
}

function handleConfirm() {
  setIsConfirmOpen(false);
  submitPayment();
}

return (
  <>
    <PrimaryButton onClick={handleSubmit}>Submit Payment</PrimaryButton>
    <Dialog
      hidden={!isConfirmOpen}
      dialogContentProps={{
        type: DialogType.normal,
        title: 'Confirm payment',
        subText: `You are about to submit a payment of $${amount}. This action cannot be undone.`,
      }}
    >
      <DialogFooter>
        <PrimaryButton onClick={handleConfirm}>Confirm</PrimaryButton>
        <DefaultButton onClick={() => setIsConfirmOpen(false)}>Cancel</DefaultButton>
      </DialogFooter>
    </Dialog>
  </>
);
```

### Multi-Step Review Pattern

```tsx
// Step indicator drives a wizard
const STEPS = ['Enter Details', 'Review', 'Submit'];
// On the Review step, render all user-entered data with Edit buttons
// Final Submit only appears on the Confirm step
```

### Power Pages

Use the Web Form multi-step configuration to add a summary step before the final submission step. Enable "Allow Back" on the summary step so users can return and correct entries.

### Power Apps Model-Driven / Canvas

For destructive operations (record deletion), use a confirmation dialog built with an overlay `Screen` or a `Popup` component. Do not route a delete action directly through a button `OnSelect` without a confirmation gate.

```
// Power Fx — confirmation before delete
If(ConfirmationVisible,
   Remove(Accounts, SelectedRecord);
   UpdateContext({ConfirmationVisible: false}),
   UpdateContext({ConfirmationVisible: true})
)
```

---

## Related Criteria

- **3.3.1 Error Identification (A)** — Identifies errors; 3.3.4 prevents serious consequences from those errors.
- **3.3.3 Error Suggestion (AA)** — Provides correction guidance; 3.3.4 adds safeguards for high-stakes submissions.
- **3.3.6 Error Prevention — All (AAA)** — Extends the same three safeguards to all form submissions, not just high-stakes ones.
