---
name: 3-3-4-error-prevention-legal-financial-data-test-plan
description: Unit test plan for WCAG 2.2 SC 3.3.4 Error Prevention (Legal, Financial, Data) — verify that high-stakes submissions are reversible, checked for errors, or confirmed. Level AA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# Unit Test Plan — SC 3.3.4: Error Prevention (Legal, Financial, Data) (Level AA)

## Test Objective

Verify that for pages causing legal commitments, financial transactions, test responses, or modifications/deletion of user-controlled data, at least one error-prevention mechanism is in place: the submission is reversible, the user can check and correct input before finalizing, or a confirmation step is required before the action is completed.

## Skill Reference

→ [`skills/section-508-compliance/3-3-4-error-prevention-legal-financial-data/SKILL.md`](../section-508-compliance/3-3-4-error-prevention-legal-financial-data/SKILL.md)

## Prerequisites

| Item | Requirement |
|---|---|
| Application state | Deployed to test environment with financial, legal, or data-critical workflows active |
| Tools — Automated | axe-core 4.x (general scan on confirmation dialogs/pages) |
| Tools — Screen Reader | NVDA + Firefox or JAWS + Chrome (Windows); VoiceOver + Safari (macOS/iOS) |
| Tools — Visual | Browser DevTools; workflow process maps identifying irreversible steps |
| Test data | Test accounts with purchase/contract workflows; delete/modify scenarios for Dataverse records; form submission workflows |

---

## Test Cases

### TC-1: Financial Transaction Has a Review Step Before Finalization

**Method:** Manual / Workflow Review
**Platform:** Power Pages / Canvas App

**Steps:**
1. Initiate a financial transaction workflow (e.g., purchase, payment, invoice submission).
2. Complete all required fields and proceed.
3. Verify a review/summary page or panel is presented showing all entered information before final submission.
4. Confirm the review step allows the user to go back and make corrections.
5. Verify the review page is accessible (keyboard navigable, screen reader compatible).

**Pass Criteria:**
- A review step is present that summarizes all transaction details before finalization.
- The user can return to prior steps to correct information.
- The review step is fully keyboard and screen reader accessible.

**Fail Criteria:**
- No review step exists; first Submit button immediately completes the financial transaction.
- Review page exists but has no "Edit" or "Go Back" mechanism.

---

### TC-2: Contract/Legal Submission Has a Confirmation Dialog

**Method:** Manual / Keyboard
**Platform:** Canvas App / Power Pages / Model-Driven

**Steps:**
1. Complete a contract or legal commitment form.
2. Activate the final Submit/Sign button.
3. Verify a confirmation dialog appears asking the user to confirm they want to submit.
4. Confirm the dialog is modal, keyboard accessible, and focus is moved into it on open.
5. Verify "Cancel" and "Confirm" buttons are both keyboard accessible.
6. Confirm the dialog is announced by screen readers as a dialog with `role="dialog"` or `role="alertdialog"`.

**Pass Criteria:**
- Confirmation dialog appears before the legal commitment is finalized.
- Dialog has `role="alertdialog"` or `role="dialog"` with `aria-labelledby` and `aria-describedby`.
- Focus moves into the dialog on open; Escape key dismisses without confirming.

**Fail Criteria:**
- No confirmation step; Submit immediately creates the legal record.
- Confirmation dialog is not keyboard accessible or does not trap focus.

---

### TC-3: Data Deletion Requires Confirmation

**Method:** Manual / Keyboard
**Platform:** Canvas App / Model-Driven / Power Pages

**Steps:**
1. Attempt to delete a record (e.g., a Dataverse record, a user account, a document).
2. Verify a confirmation prompt appears (dialog or confirmation page).
3. Confirm the prompt clearly describes what will be deleted.
4. Verify the confirmation control is keyboard accessible and focus is managed correctly.
5. Test "Cancel" to ensure deletion does not proceed on dismissal.

**Pass Criteria:**
- Deletion requires an explicit confirmation step.
- The confirmation prompt describes the specific item(s) to be deleted.
- Canceling the prompt does not delete the record.

**Fail Criteria:**
- Delete action fires immediately on button click with no confirmation.
- Confirmation prompt exists but is a browser `confirm()` dialog (browser-native, may not be screen reader friendly depending on configuration).

---

### TC-4: Submission Is Reversible Within a Defined Window

**Method:** Manual / Workflow Review
**Platform:** Power Pages / Canvas App / Model-Driven

**Steps:**
1. Complete and submit a high-stakes form (purchase, registration, appointment booking).
2. Immediately after submission, look for a "Cancel", "Withdraw", or "Undo" option on the confirmation page.
3. Verify the reversibility window is clearly stated (e.g., "You can cancel this request within 24 hours").
4. Test the cancellation mechanism: confirm it successfully reverses the submission.
5. Verify the cancellation mechanism is keyboard accessible.

**Pass Criteria:**
- A reversibility mechanism exists with a clearly stated window.
- Cancellation successfully reverses the action.
- Cancellation mechanism is keyboard and screen reader accessible.

**Fail Criteria:**
- No reversal mechanism is offered post-submission.
- Reversal is possible but not communicated to the user on the confirmation page.

---

### TC-5: Accessible Confirmation Pages Pass Screen Reader and Axe Review

**Method:** Automated / Manual — Screen Reader
**Platform:** All

**Steps:**
1. Navigate to the confirmation or review page of a high-stakes workflow.
2. Run axe-core on the confirmation page.
3. With NVDA, verify the page heading announces that this is a review/confirmation step.
4. Confirm all action buttons (Confirm, Cancel, Edit) have descriptive accessible names.
5. Verify the summary of data to be submitted is readable by the screen reader in a logical order.

**Pass Criteria:**
- Confirmation page passes axe-core scan.
- Screen reader announces the page as a confirmation step via heading.
- All action buttons have descriptive accessible names (not just "OK" or "Yes").

**Fail Criteria:**
- Confirmation page has axe violations.
- Action buttons are labeled only "OK" and "Cancel" without describing what is being confirmed or canceled.

---

## Automated Test Pattern

```tsx
// jest — SC 3.3.4 Error Prevention — confirmation dialog accessibility
import { axe, toHaveNoViolations } from 'jest-axe';
import { render, screen, fireEvent } from '@testing-library/react';
import DeleteRecordButton from './DeleteRecordButton';

expect.extend(toHaveNoViolations);

describe('SC 3.3.4 — Error Prevention (Legal, Financial, Data)', () => {
  it('delete action shows confirmation dialog before proceeding', () => {
    const onDelete = jest.fn();
    render(<DeleteRecordButton recordName="Invoice #12345" onDelete={onDelete} />);
    fireEvent.click(screen.getByRole('button', { name: /delete/i }));

    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    expect(onDelete).not.toHaveBeenCalled();
  });

  it('confirmation dialog has descriptive action buttons', () => {
    render(<DeleteRecordButton recordName="Invoice #12345" onDelete={jest.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: /delete/i }));

    const confirmBtn = screen.getByRole('button', { name: /confirm delete|yes, delete/i });
    const cancelBtn = screen.getByRole('button', { name: /cancel|keep record/i });
    expect(confirmBtn).toBeInTheDocument();
    expect(cancelBtn).toBeInTheDocument();
  });

  it('confirmation dialog passes axe scan', async () => {
    const { container } = render(<DeleteRecordButton recordName="Invoice #12345" onDelete={jest.fn()} />);
    fireEvent.click(container.querySelector('button')!);
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it('cancel button prevents deletion', () => {
    const onDelete = jest.fn();
    render(<DeleteRecordButton recordName="Invoice #12345" onDelete={onDelete} />);
    fireEvent.click(screen.getByRole('button', { name: /delete/i }));
    fireEvent.click(screen.getByRole('button', { name: /cancel/i }));
    expect(onDelete).not.toHaveBeenCalled();
  });
});
```

---

## Acceptance Criteria Summary

| TC ID | Title | Method | Pass | Fail |
|---|---|---|---|---|
| TC-1 | Financial Transaction Has a Review Step | Manual/Workflow | [ ] | [ ] |
| TC-2 | Contract/Legal Submission Has a Confirmation Dialog | Manual/Keyboard | [ ] | [ ] |
| TC-3 | Data Deletion Requires Confirmation | Manual/Keyboard | [ ] | [ ] |
| TC-4 | Submission Is Reversible Within a Defined Window | Manual/Workflow | [ ] | [ ] |
| TC-5 | Confirmation Pages Pass Screen Reader and Axe Review | Automated/Manual | [ ] | [ ] |

---

## Common Failure Patterns — Power Platform

- **Canvas Apps:** Delete buttons on Canvas App galleries call `Remove()` or `RemoveIf()` directly in `OnSelect` without a confirmation step; add a variable-controlled confirmation overlay before executing the delete.
- **Model-Driven / Power Pages:** Model-Driven record deletion shows a browser-native `confirm()` dialog that is not keyboard accessible in all browsers; replace with a custom accessible dialog using `role="alertdialog"`.
- **PCF / React:** PCF action buttons that trigger Dataverse SDK calls (e.g., `deleteRecord`) in their click handler without a confirmation step violate SC 3.3.4 for record deletion actions.

---

## Remediation on Failure

- Implement a review/summary step in all financial and legal workflows as a dedicated screen or panel before the final submit action; include an "Edit" button that returns the user to the data entry step (Technique G98, G99).
- Replace browser `window.confirm()` dialogs with custom accessible dialogs using `role="alertdialog"`, `aria-labelledby`, `aria-describedby`, and focus management (Technique SCR18).
- For Canvas App delete actions, add a Boolean variable (`deleteConfirmVisible`) toggled by the Delete button, rendering a confirmation overlay; only call `Remove()` from the overlay's "Confirm Delete" button.
- Add a post-submission "Undo" or "Withdraw Submission" link on confirmation pages for workflows that support reversal; clearly state the reversal window duration.
