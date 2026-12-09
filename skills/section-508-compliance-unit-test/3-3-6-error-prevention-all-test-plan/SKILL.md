---
name: 3-3-6-error-prevention-all-test-plan
description: Unit test plan for WCAG 2.2 SC 3.3.6 Error Prevention (All) — verify all pages where users submit information have at least one error-prevention mechanism. Level AAA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# Unit Test Plan — SC 3.3.6: Error Prevention (All) (Level AAA)

## Test Objective

Verify that for all pages where a user submits any information — not just high-stakes legal or financial transactions — at least one error-prevention mechanism is in place: the submission is reversible, the input can be reviewed and corrected before finalizing, or an explicit confirmation is required before the data is processed.

## Skill Reference

→ [`skills/section-508-compliance/3-3-6-error-prevention-all/SKILL.md`](../section-508-compliance/3-3-6-error-prevention-all/SKILL.md)

## Prerequisites

| Item | Requirement |
|---|---|
| Application state | Deployed to test environment; all form types rendered including contact, registration, and profile update forms |
| Tools — Automated | axe-core 4.x (general scan on confirmation dialogs); Playwright for workflow coverage |
| Tools — Screen Reader | NVDA + Firefox or JAWS + Chrome (Windows); VoiceOver + Safari (macOS/iOS) |
| Tools — Visual | Browser DevTools; full inventory of all form submission workflows |
| Test data | Contact forms, registration forms, profile update forms, feedback forms, search forms (excluded), preference settings |

---

## Test Cases

### TC-1: Contact Forms Have a Review or Confirmation Step

**Method:** Manual / Workflow Review
**Platform:** Power Pages / Canvas App

**Steps:**
1. Locate all contact or inquiry forms in the application.
2. Complete each form with representative data.
3. Submit and verify that at least one of the following occurs:
   a. A review panel or page shows entered data before final send.
   b. A confirmation dialog asks "Are you sure you want to send this message?"
   c. A post-submission page with an "Undo" or "Withdraw" option appears within a defined time window.

**Pass Criteria:**
- At least one error-prevention mechanism is present for each contact form.
- The mechanism is accessible (keyboard and screen reader).

**Fail Criteria:**
- Contact form submits immediately on first Submit press with no review, confirmation, or undo mechanism.

---

### TC-2: Registration and Account Creation Have Review or Confirmation

**Method:** Manual / Workflow Review
**Platform:** Power Pages / Canvas App / Model-Driven

**Steps:**
1. Complete a registration or account creation form.
2. Before final submission, verify a review step or confirmation is presented.
3. Confirm the user can return to the form to correct data before finalizing.
4. On the confirmation page, verify all submitted data is displayed for final review.

**Pass Criteria:**
- Registration workflow includes a review page or confirmation dialog before the account is created.
- User can return to the form from the review step to correct errors.

**Fail Criteria:**
- Registration form creates the account immediately on first Submit with no review.
- Review page displays data but provides no "Edit" mechanism.

---

### TC-3: Profile Update Forms Require Confirmation or Are Reversible

**Method:** Manual / Keyboard
**Platform:** Canvas App / Model-Driven / Power Pages

**Steps:**
1. Update user profile information in the application.
2. Save the changes.
3. Verify that either:
   a. A confirmation dialog appears before saving.
   b. The saved state can be reverted (e.g., cancel before navigating away, or a "Revert Changes" option).
4. Confirm confirmation dialog is keyboard accessible with descriptive button labels.

**Pass Criteria:**
- Profile updates trigger a confirmation or have a revert mechanism.
- Mechanism is keyboard accessible.

**Fail Criteria:**
- Profile changes are saved immediately on pressing Save/Enter with no opportunity to review or cancel.
- Auto-save functionality persists data without any confirmation or undo option.

---

### TC-4: Search and Filtering Forms Are Correctly Excluded

**Method:** Manual / Content Review
**Platform:** All

**Steps:**
1. Identify all search and filter forms in the application.
2. Verify these forms do NOT require a confirmation or review step (search results are not a form of "submitting information" in the SC 3.3.6 sense).
3. Confirm the absence of a confirmation step on search forms does not represent a failure.
4. Document the rationale for exclusion to support audit evidence.

**Pass Criteria:**
- Search and filter forms do not have unnecessary confirmation steps.
- The test plan documentation correctly excludes search forms from SC 3.3.6 scope.

**Fail Criteria:**
- Search forms are incorrectly flagged as SC 3.3.6 violations.
- A non-search form (e.g., a form that saves data to a database) is incorrectly categorized as a search form to avoid the requirement.

---

### TC-5: Feedback and Preference Submission Have at Least One Prevention Mechanism

**Method:** Manual / Workflow Review
**Platform:** Power Pages / Canvas App

**Steps:**
1. Locate feedback forms, survey submissions, and preference/settings pages.
2. For each, test submission and verify at least one prevention mechanism:
   a. Summary/review before submit.
   b. Confirmation dialog.
   c. Post-submit undo/withdraw option.
3. Verify the mechanism is accessible (keyboard, screen reader).

**Pass Criteria:**
- All feedback and preference forms have at least one prevention mechanism.
- Prevention mechanism is keyboard and screen reader accessible.

**Fail Criteria:**
- Feedback or preference submission fires instantly without any prevention mechanism.
- The only prevention mechanism is a browser `window.confirm()` dialog without ARIA roles.

---

## Automated Test Pattern

```tsx
// jest — SC 3.3.6 Error Prevention (All)
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { axe, toHaveNoViolations } from 'jest-axe';
import ContactForm from './ContactForm';
import RegistrationForm from './RegistrationForm';

expect.extend(toHaveNoViolations);

describe('SC 3.3.6 — Error Prevention (All)', () => {
  describe('ContactForm', () => {
    it('shows a confirmation step before final send', async () => {
      render(<ContactForm />);
      fireEvent.change(screen.getByRole('textbox', { name: /name/i }), { target: { value: 'Jane Doe' } });
      fireEvent.change(screen.getByRole('textbox', { name: /message/i }), { target: { value: 'Hello' } });
      fireEvent.click(screen.getByRole('button', { name: /send|submit/i }));

      await waitFor(() => {
        // A review step or confirmation dialog should be visible
        const confirmation = screen.queryByRole('dialog') ?? screen.queryByRole('region', { name: /review|confirm/i });
        expect(confirmation).toBeInTheDocument();
      });
    });
  });

  describe('RegistrationForm', () => {
    it('review page is shown before account creation', async () => {
      render(<RegistrationForm />);
      // Fill required fields
      fireEvent.change(screen.getByRole('textbox', { name: /email/i }), { target: { value: 'test@example.com' } });
      fireEvent.click(screen.getByRole('button', { name: /next|continue|review/i }));

      await waitFor(() => {
        expect(screen.getByRole('heading', { name: /review|confirm/i })).toBeInTheDocument();
      });
    });

    it('review page passes axe scan', async () => {
      const { container } = render(<RegistrationForm showReview />);
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });
  });
});
```

---

## Acceptance Criteria Summary

| TC ID | Title | Method | Pass | Fail |
|---|---|---|---|---|
| TC-1 | Contact Forms Have Review or Confirmation Step | Manual/Workflow | [ ] | [ ] |
| TC-2 | Registration Has Review or Confirmation | Manual/Workflow | [ ] | [ ] |
| TC-3 | Profile Update Forms Require Confirmation or Are Reversible | Manual/Keyboard | [ ] | [ ] |
| TC-4 | Search and Filtering Forms Are Correctly Excluded | Manual/Content Review | [ ] | [ ] |
| TC-5 | Feedback and Preference Submission Have a Prevention Mechanism | Manual/Workflow | [ ] | [ ] |

---

## Common Failure Patterns — Power Platform

- **Canvas Apps:** Simple Canvas App "Submit" buttons directly call `SubmitForm()` or `Patch()` in their `OnSelect` without any preceding review step or confirmation; add a review screen or confirmation variable before finalizing submission.
- **Model-Driven / Power Pages:** Power Pages basic forms submit immediately on the Submit button press without a review step; add a multi-step form with a review step as the final step before submission.
- **PCF / React:** PCF form components pass `onSave` callbacks that immediately persist data; wrapping the save in a confirmation dialog is a consumer-level responsibility that is often overlooked.

---

## Remediation on Failure

- Add a review/summary step as the final step in all multi-step Canvas App form flows; for single-screen forms, add a confirmation overlay triggered by the Submit button before calling `Patch()` or `SubmitForm()` (Technique G98).
- For Power Pages basic forms, use the multi-step form (form wizard) configuration to add a "Confirm Your Submission" step that displays entered values before the final submit action.
- Implement a global confirmation dialog pattern in the application's component library that can be reused across all form submissions, ensuring consistent behavior and accessibility.
- For auto-save features in Model-Driven apps, provide a visible "Revert changes" or "Discard changes" mechanism that allows users to cancel unsaved modifications before they are persisted.
