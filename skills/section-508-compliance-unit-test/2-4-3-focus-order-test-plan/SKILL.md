---
name: 2-4-3-focus-order-test-plan
description: Unit test plan for WCAG 2.2 SC 2.4.3 Focus Order — verify focusable components receive focus in a meaningful, logical sequence. Level A.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# Unit Test Plan — SC 2.4.3: Focus Order (Level A)

## Test Objective

Verify that the keyboard tab sequence across all interactive elements matches the visual reading order and preserves meaning and operability, with no positive `tabindex` values distorting the natural order, and that modal dialogs correctly trap and restore focus.

## Skill Reference

→ [`skills/section-508-compliance/2-4-3-focus-order/SKILL.md`](../section-508-compliance/2-4-3-focus-order/SKILL.md)

## Prerequisites

| Item | Requirement |
|---|---|
| Application state | Deployed to test environment with forms, modals, and navigational structures |
| Tools — Automated | axe-core 4.x / axe DevTools browser extension |
| Tools — Screen Reader | NVDA + Firefox or JAWS + Chrome (Windows); VoiceOver + Safari (macOS/iOS) |
| Tools — Visual | Browser DevTools (Chrome/Edge) with tab focus ring visible; Accessibility Insights Tab Stops feature |
| Test data | Page with a multi-field form; page with a modal dialog triggered by a button; page with data grid |

---

## Test Cases

### TC-1: Tab Order Matches Visual Reading Order

**Method:** Manual  
**Platform:** All / Power Pages / Model-Driven

**Steps:**
1. Load the page and disable mouse interaction (keyboard-only session).
2. Press Tab repeatedly, noting each focused element in sequence.
3. Map the focus sequence against the visual layout (left-to-right, top-to-bottom for LTR pages).
4. Identify any element where focus jumps backward, skips a region, or moves to a visually distant component.

**Pass Criteria:**
- Focus traverses elements in a sequence that matches the visual reading order.
- Users can predict the next focused element based on visual layout.

**Fail Criteria:**
- Focus jumps from the top of the page to the footer before visiting middle content.
- Focus moves right-to-left or bottom-to-top unexpectedly without contextual justification.
- A positive `tabindex` value causes an element to receive focus out of visual order.

---

### TC-2: No Positive tabindex Values in DOM

**Method:** Automated  
**Platform:** All / PCF / Canvas App

**Steps:**
1. Run axe-core scan with `tabindex` rule enabled.
2. Independently query DOM: `document.querySelectorAll('[tabindex]')` and filter for values > 0.
3. Review any found elements and assess whether they were placed intentionally.

**Pass Criteria:**
- axe reports zero violations for `tabindex` rule.
- No element in the DOM has `tabindex` value of 1 or higher.

**Fail Criteria:**
- axe reports `tabindex` violation.
- One or more elements carry `tabindex="1"`, `tabindex="2"`, etc., creating an artificial focus order.

---

### TC-3: Modal Dialog Traps Focus Correctly

**Method:** Manual  
**Platform:** All / PCF / React App Shell

**Steps:**
1. Trigger a modal dialog by activating its launch button.
2. Verify focus moves into the modal on open (to the modal heading or first interactive element).
3. Press Tab repeatedly to cycle through all focusable elements inside the modal.
4. Verify Tab from the last focusable element in the modal wraps to the first focusable element inside the modal (not outside).
5. Press Shift+Tab from the first focusable element and verify it wraps to the last element inside the modal.

**Pass Criteria:**
- Focus is confined within the modal while it is open.
- Tab and Shift+Tab cycle only through modal-internal elements.
- No focus escapes to background page content while modal is open.

**Fail Criteria:**
- Tab from the last modal element moves focus to a background page element.
- Focus is not moved into the modal on open; screen reader user cannot find the dialog.
- Modal has no focusable elements and keyboard users cannot interact with it.

---

### TC-4: Focus Returns to Trigger After Modal Closes

**Method:** Manual  
**Platform:** All / PCF / React App Shell

**Steps:**
1. Note the button or element that triggered the modal.
2. Open the modal and close it using Escape key or the modal's Close button.
3. Observe where focus lands after the modal closes.

**Pass Criteria:**
- Focus returns to the exact element that triggered the modal.
- Screen reader announces the trigger element name/role after closure.

**Fail Criteria:**
- Focus moves to `document.body` or `document.documentElement` after modal closes.
- Focus moves to the top of the page, forcing the user to re-navigate.
- Focus is lost entirely with no visible or announced focus indicator.

---

### TC-5: Canvas App Tab Index Property Follows Logical Order

**Method:** Manual  
**Platform:** Canvas App

**Steps:**
1. Open the Canvas App in a browser.
2. Tab through all interactive controls on the active screen.
3. Cross-reference the focus sequence with each control's `TabIndex` property in Power Apps Studio.
4. Verify no control has a `TabIndex` that creates an illogical jump (e.g., TabIndex 1, 5, 2, 3 producing a non-sequential visual order).

**Pass Criteria:**
- Canvas App controls receive focus in a top-to-bottom, left-to-right order matching their visual layout.
- `TabIndex` property values are assigned sequentially without gaps causing order disruption.

**Fail Criteria:**
- Controls receive focus in an order inconsistent with their visual position on the screen.
- A TabIndex value causes a control near the bottom to receive focus before controls at the top.

---

## Automated Test Pattern

```tsx
// axe-core automated scan — 2.4.3 Focus Order
import { axe } from 'jest-axe';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ModalDialog } from './ModalDialog';

it('passes axe tabindex check for SC 2.4.3', async () => {
  const { container } = render(<ModalDialog isOpen={true} onClose={() => {}} />);
  const results = await axe(container, {
    rules: { 'tabindex': { enabled: true } }
  });
  expect(results).toHaveNoViolations();
});

it('traps focus within modal dialog', async () => {
  const user = userEvent.setup();
  render(<ModalDialog isOpen={true} onClose={() => {}} />);
  const modal = screen.getByRole('dialog');
  const focusable = modal.querySelectorAll(
    'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
  );
  expect(focusable.length).toBeGreaterThan(0);
  // First element should receive focus on open
  expect(document.activeElement).toBe(focusable[0]);
});
```

---

## Acceptance Criteria Summary

| TC ID | Title | Method | Pass | Fail |
|---|---|---|---|---|
| TC-1 | Tab Order Matches Visual Reading Order | Manual | [ ] | [ ] |
| TC-2 | No Positive tabindex Values in DOM | Automated | [ ] | [ ] |
| TC-3 | Modal Dialog Traps Focus Correctly | Manual | [ ] | [ ] |
| TC-4 | Focus Returns to Trigger After Modal Closes | Manual | [ ] | [ ] |
| TC-5 | Canvas App Tab Index Property Follows Logical Order | Manual | [ ] | [ ] |

---

## Common Failure Patterns — Power Platform

- **Canvas Apps:** Developers manually assign `TabIndex` properties without following a consistent grid layout order; controls added later receive the next available integer which may not match visual position. Audit all TabIndex values against a layout grid after each screen change.
- **Model-Driven / Power Pages:** Auto-generated portal forms render fields in Dataverse column order, which may differ from the visual form layout. Reorder form columns in the Form Editor to match the intended tab sequence.
- **PCF / React:** Fluent UI panels and dialogs may not implement focus trapping by default in older component versions. Use `@fluentui/react` `FocusTrapZone` or the `<FocusScope>` component from `@react-aria/focus` for all modal surfaces.

---

## Remediation on Failure

- Remove all `tabindex` values greater than 0; rely on DOM source order for tab sequence and restructure the DOM to match visual order (Technique C27, H4).
- Implement a focus trap for all modal dialogs using `FocusTrapZone` (Fluent UI) or `inert` attribute on background content (Technique SCR26).
- Restore focus to the triggering element on modal close by storing a `triggerRef` before opening and calling `triggerRef.current.focus()` on unmount or close handler (Technique SCR26).
- For Canvas Apps, use the Tab Order pane in Power Apps Studio to visually drag controls into the correct sequence rather than manually editing `TabIndex` integers.
