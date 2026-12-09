---
name: 3-3-5-help-test-plan
description: Unit test plan for WCAG 2.2 SC 3.3.5 Help — verify context-sensitive help is available for form inputs and application processes where applicable. Level AAA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# Unit Test Plan — SC 3.3.5: Help (Level AAA)

## Test Objective

Verify that context-sensitive help is available for form fields and multi-step processes where users may need guidance — and that this help is programmatically associated with its corresponding input or process step, accessible by keyboard, and announced by screen readers at the appropriate moment.

## Skill Reference

→ [`skills/section-508-compliance/3-3-5-help/SKILL.md`](../section-508-compliance/3-3-5-help/SKILL.md)

## Prerequisites

| Item | Requirement |
|---|---|
| Application state | Deployed to test environment; complex forms and multi-step processes accessible |
| Tools — Automated | axe-core 4.x (general scan); jest-dom for help text association checks |
| Tools — Screen Reader | NVDA + Firefox or JAWS + Chrome (Windows); VoiceOver + Safari (macOS/iOS) |
| Tools — Visual | Browser DevTools — Accessibility panel; inspect `aria-describedby` chains |
| Test data | Forms with complex fields (tax ID, IBAN, government ID number); multi-step processes (application, onboarding, checkout) |

---

## Test Cases

### TC-1: Complex Form Fields Have Persistent Help Text

**Method:** Manual / Automated
**Platform:** Power Pages / Canvas App / PCF

**Steps:**
1. Identify form fields that are complex or non-obvious (e.g., "Employer Identification Number (EIN)", "SWIFT Code", "Authorization Code").
2. For each, verify that help text (hint text) is permanently visible adjacent to the field — not just on hover or focus.
3. Confirm help text is programmatically associated with the field via `aria-describedby`.
4. Verify help text remains visible alongside any error messages (not replaced by error messages).

**Pass Criteria:**
- Help text is visible on screen adjacent to complex fields without requiring user action.
- Help text is linked via `aria-describedby` and announced by screen readers on field focus.
- Error messages are shown in addition to help text, not instead of it.

**Fail Criteria:**
- No help text is provided for complex fields.
- Help text disappears when an error message is displayed because they share the same `aria-describedby` slot without proper ID chaining.

---

### TC-2: Help Text Is Announced by Screen Readers on Field Focus

**Method:** Manual — Screen Reader
**Platform:** All

**Steps:**
1. Open a form with complex fields using NVDA + Firefox.
2. Tab to each field that has associated help text.
3. Verify NVDA announces the field label followed by the help text (or announce the help text shortly after label).
4. Confirm the help text is not announced multiple times in a way that would be disruptive.
5. Repeat with JAWS + Chrome.

**Pass Criteria:**
- Screen reader announces help text when focus enters the associated field.
- Announcement occurs without requiring additional keystrokes.

**Fail Criteria:**
- Help text is visible but not announced by the screen reader.
- Help text is announced multiple times (duplicate `aria-describedby` references) causing confusion.

---

### TC-3: Multi-Step Process Has Contextual Help Per Step

**Method:** Manual / Workflow Review
**Platform:** Power Pages / Canvas App

**Steps:**
1. Identify multi-step processes (e.g., application wizard, checkout flow, onboarding).
2. For each step, verify a contextual help mechanism is available specific to that step's content.
3. Confirm the help is not generic site-wide help but addresses the specific requirements of the current step.
4. Verify the help mechanism is keyboard accessible on each step.
5. Test that navigating between steps updates the contextual help content.

**Pass Criteria:**
- Each step in the process has help content relevant to that step's specific fields and decisions.
- Help content updates or changes when the user advances to the next step.
- Help mechanism is keyboard accessible on every step.

**Fail Criteria:**
- Only a generic "Help" link to a top-level FAQ page is provided; no step-specific guidance.
- Help exists on step 1 but is absent from steps 2–5.

---

### TC-4: Help Tooltips/Popovers Are Keyboard Accessible and Dismissible

**Method:** Manual / Keyboard
**Platform:** PCF / Power Pages / Canvas App

**Steps:**
1. Identify any "?" icon help buttons or expandable help popovers on forms.
2. Tab to each help trigger; confirm focus lands on it with a visible focus indicator.
3. Activate with Enter or Space; confirm popover/tooltip opens with help content.
4. Verify the tooltip/popover has `role="tooltip"` or `role="dialog"` as appropriate.
5. Press Escape; confirm popover closes and focus returns to the trigger button.

**Pass Criteria:**
- Help trigger is keyboard reachable and activatable.
- Help popover opens on activation and closes on Escape.
- Focus is managed correctly: moved into popover if it is a dialog, returned to trigger on close.

**Fail Criteria:**
- Help tooltip only appears on hover; keyboard users cannot access it.
- Help popover opens but focus is not moved into it, and Escape does not close it.

---

### TC-5: Help Resources Are Linked from Process Step Instructions

**Method:** Manual / Visual Inspection
**Platform:** Power Pages / Canvas App

**Steps:**
1. On each step of a complex process, look for inline links to relevant documentation, video tutorials, or help articles.
2. Verify these links open in the expected manner (new tab with `target="_blank"` warning, or inline panel).
3. Confirm links have descriptive accessible names that identify the help resource (not just "click here" or "learn more").
4. Verify any new-tab links notify users via accessible name or adjacent text (e.g., "(opens in new tab)").

**Pass Criteria:**
- Inline help links have descriptive accessible names.
- New-tab links notify users via accessible name text or adjacent visually visible text.

**Fail Criteria:**
- Help links are labeled only "Click here" or "More info" without describing the destination.
- Links open new tabs/windows without any notification to the user.

---

## Automated Test Pattern

```tsx
// jest-dom — SC 3.3.5 Help — help text association
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe, toHaveNoViolations } from 'jest-axe';
import ComplexFormField from './ComplexFormField';

expect.extend(toHaveNoViolations);

describe('SC 3.3.5 — Help', () => {
  it('complex field has visible help text', () => {
    render(
      <ComplexFormField
        label="EIN"
        helpText="Your 9-digit Employer Identification Number, formatted as XX-XXXXXXX."
      />
    );
    expect(screen.getByText(/9-digit Employer Identification Number/i)).toBeVisible();
  });

  it('help text is linked to field via aria-describedby', () => {
    render(
      <ComplexFormField
        label="EIN"
        helpText="Your 9-digit Employer Identification Number."
      />
    );
    const input = screen.getByRole('textbox', { name: /EIN/i });
    const describedById = input.getAttribute('aria-describedby');
    expect(describedById).toBeTruthy();
    const helpEl = document.getElementById(describedById!);
    expect(helpEl?.textContent).toMatch(/9-digit/i);
  });

  it('help popover button has accessible name and is keyboard activatable', async () => {
    render(<ComplexFormField label="SWIFT Code" helpText="8-11 character bank identifier." showHelpButton />);
    const helpBtn = screen.getByRole('button', { name: /help.*SWIFT|SWIFT.*help/i });
    expect(helpBtn).toBeInTheDocument();
    await userEvent.click(helpBtn);
    expect(screen.getByRole('tooltip')).toBeVisible();
  });

  it('passes axe scan with help text present', async () => {
    const { container } = render(
      <ComplexFormField label="IBAN" helpText="International Bank Account Number, up to 34 characters." />
    );
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
```

---

## Acceptance Criteria Summary

| TC ID | Title | Method | Pass | Fail |
|---|---|---|---|---|
| TC-1 | Complex Form Fields Have Persistent Help Text | Manual/Automated | [ ] | [ ] |
| TC-2 | Help Text Announced by Screen Readers on Focus | Manual — Screen Reader | [ ] | [ ] |
| TC-3 | Multi-Step Process Has Contextual Help Per Step | Manual/Workflow | [ ] | [ ] |
| TC-4 | Help Tooltips/Popovers Are Keyboard Accessible | Manual/Keyboard | [ ] | [ ] |
| TC-5 | Help Resources Linked with Descriptive Accessible Names | Manual/Visual | [ ] | [ ] |

---

## Common Failure Patterns — Power Platform

- **Canvas Apps:** Canvas App `HintText` property is only rendered as placeholder-style text that disappears on input; use a separate Label control for persistent help text and set its `AccessibleLabel` to reference the field it describes.
- **Model-Driven / Power Pages:** Power Pages field descriptions are not exposed in the rendered HTML `aria-describedby` by default; they require a Liquid template or JavaScript customization to surface as visible help text linked to the input.
- **PCF / React:** PCF components often receive a `description` prop from the field definition metadata but do not render it anywhere in the component output; wire the description to an `aria-describedby` span in the PCF render output.

---

## Remediation on Failure

- Add a persistent help text `<span id="field-X-help">` element adjacent to complex fields and reference it in the input's `aria-describedby`; ensure the help text is not replaced when error messages are shown — instead, chain both IDs: `aria-describedby="field-X-help field-X-error"` (Technique G184).
- For Power Pages field descriptions, update the Dataverse form Liquid template to output the field's description as `<small id="[field]-hint" class="form-text">[description]</small>` and add the ID to the input's `aria-describedby`.
- Build a reusable `HelpTooltip` PCF component implementing the ARIA Tooltip pattern (`role="tooltip"`, keyboard activation, Escape to close) that can be placed next to any complex field in model-driven forms.
- Provide step-specific help panels in Canvas App multi-screen workflows by storing step-specific help text in a collection and displaying the current step's entry in a sidebar Help label control.
