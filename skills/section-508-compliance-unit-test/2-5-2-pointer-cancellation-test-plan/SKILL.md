---
name: 2-5-2-pointer-cancellation-test-plan
description: Unit test plan for WCAG 2.2 SC 2.5.2 Pointer Cancellation — verify single-pointer functionality does not activate on down-event without an abort or up-reversal mechanism. Level A.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# Unit Test Plan — SC 2.5.2: Pointer Cancellation (Level A)

## Test Objective

Verify that all single-pointer functionality activates on the up-event (mouseup/touchend) rather than the down-event, or where down-event activation is used, an abort/undo mechanism exists so users who click/tap accidentally can cancel the action before releasing the pointer.

## Skill Reference

→ [`skills/section-508-compliance/2-5-2-pointer-cancellation/SKILL.md`](../section-508-compliance/2-5-2-pointer-cancellation/SKILL.md)

## Prerequisites

| Item | Requirement |
|---|---|
| Application state | Deployed with all interactive controls active: buttons, links, form submit, delete actions, drag-and-drop |
| Tools — Automated | None direct — interaction-level event testing required |
| Tools — Screen Reader | Not primary for this criterion |
| Tools — Visual | Browser DevTools Event Listeners panel; mouse/touch interaction testing; keyboard-only backup verification |
| Test data | Page with a destructive delete button; form with a submit button; page with a drag-and-drop component; page with a custom mousedown-triggered action |

---

## Test Cases

### TC-1: Buttons and Links Activate on Pointer Up, Not Pointer Down

**Method:** Manual — Interaction Test  
**Platform:** All / PCF / Power Pages

**Steps:**
1. Click and hold a standard button or link without releasing.
2. While holding the pointer down, drag the pointer off the element.
3. Release the pointer outside the element's bounding box.
4. Observe whether the action triggered during the down-event (before release) or not at all.

**Pass Criteria:**
- No action occurs on pointer-down alone.
- Dragging off the element and releasing outside cancels the action entirely.
- Action only triggers if the pointer is released (up-event) while still over the element.

**Fail Criteria:**
- Action fires immediately on mousedown/touchstart before the pointer is released.
- Dragging off the element does not cancel the pending action — it fires on any up-event.

---

### TC-2: Destructive Actions Do Not Fire on Down-Event

**Method:** Manual  
**Platform:** All / PCF / Power Pages / Model-Driven

**Steps:**
1. Locate a destructive action button: "Delete", "Remove", "Cancel Subscription", "Discard Changes".
2. Click and hold the button without releasing.
3. Move the pointer off the button while still holding.
4. Release the pointer outside the button.
5. Verify no delete/destructive action was initiated.

**Pass Criteria:**
- Destructive action is not triggered by pointer-down alone.
- Releasing outside the button cancels any potential trigger.

**Fail Criteria:**
- Delete action initiates on mousedown with no cancellation possible.
- A confirmation dialog appears on mousedown (before up-event) — even confirmation does not satisfy this criterion if triggered by down-event.

---

### TC-3: Custom Down-Event Handlers Provide Abort Mechanism

**Method:** Manual + DevTools  
**Platform:** PCF / React App Shell

**Steps:**
1. Open DevTools → Elements panel → Event Listeners tab.
2. Inspect interactive elements for `mousedown`, `pointerdown`, or `touchstart` event listeners.
3. For any element with a down-event listener that triggers functionality:
   - Verify an abort mechanism exists (drag-off cancellation, Escape key, or undo action).
   - Test the abort mechanism: initiate the down-event action, then abort it using the provided mechanism.

**Pass Criteria:**
- Down-event actions have a documented and functional abort path.
- Undo is available within a reasonable timeframe (e.g., immediately after action completes, or within the same interaction session).

**Fail Criteria:**
- Down-event handler triggers an irreversible action with no abort or undo mechanism.
- DevTools shows `mousedown` listener executing destructive code with no corresponding abort logic.

---

### TC-4: Form Submit Buttons Use Click (Up-Event), Not mousedown

**Method:** Manual + Code Review  
**Platform:** All / Power Pages / PCF

**Steps:**
1. Load a form with a Submit button.
2. Inspect the Submit button's event listener in DevTools.
3. Verify the form submission is bound to `click` or `mouseup` / `keyup`, not `mousedown` / `pointerdown`.
4. Test by pressing and holding Submit, dragging off, and releasing outside — form must NOT submit.

**Pass Criteria:**
- Form submission is triggered by `click` or `submit` event (which fires on up-event in browsers).
- No form submission occurs when pointer is pressed and dragged off without releasing over the button.

**Fail Criteria:**
- Form submits on `mousedown` event.
- Custom JavaScript intercepts `mousedown` on the submit button and programmatically submits the form.

---

### TC-5: Touch Device Cancellation Works on Mobile Browsers

**Method:** Manual — Touch Device  
**Platform:** Canvas App / Power Pages Mobile / PCF Mobile

**Steps:**
1. Open the application on a physical touch device or in browser touch emulation (DevTools → Device Mode).
2. Touch and hold a button, then slide the finger off the button before lifting.
3. Lift the finger outside the button's bounding area.
4. Verify the button action did not trigger.

**Pass Criteria:**
- Sliding the touch off the button before lifting cancels the tap action.
- `touchend` fires outside the element and no action is triggered.

**Fail Criteria:**
- `touchstart` triggers the action immediately on touch, before `touchend`.
- Sliding off and lifting still triggers the action because a global `touchend` listener fires regardless of position.

---

## Automated Test Pattern

```tsx
// SC 2.5.2 — Pointer cancellation: verify action fires on click, not mousedown
import { render, screen, fireEvent } from '@testing-library/react';
import { DeleteButton } from './DeleteButton';

const onDelete = jest.fn();

beforeEach(() => onDelete.mockClear());

it('delete action does not fire on mousedown alone', () => {
  render(<DeleteButton onDelete={onDelete} />);
  const button = screen.getByRole('button', { name: /delete/i });

  fireEvent.mouseDown(button);
  expect(onDelete).not.toHaveBeenCalled();
});

it('delete action fires on click (up-event)', () => {
  render(<DeleteButton onDelete={onDelete} />);
  const button = screen.getByRole('button', { name: /delete/i });

  fireEvent.click(button);
  expect(onDelete).toHaveBeenCalledTimes(1);
});
```

---

## Acceptance Criteria Summary

| TC ID | Title | Method | Pass | Fail |
|---|---|---|---|---|
| TC-1 | Buttons Activate on Pointer Up, Not Down | Manual | [ ] | [ ] |
| TC-2 | Destructive Actions Do Not Fire on Down-Event | Manual | [ ] | [ ] |
| TC-3 | Custom Down-Event Handlers Provide Abort Mechanism | Manual + DevTools | [ ] | [ ] |
| TC-4 | Form Submit Uses Click, Not mousedown | Manual + Code Review | [ ] | [ ] |
| TC-5 | Touch Cancellation Works on Mobile Browsers | Manual (Touch) | [ ] | [ ] |

---

## Common Failure Patterns — Power Platform

- **Canvas Apps:** Power Apps Canvas controls use `OnSelect` which fires on the up-event by default — this is compliant. However, custom HTML controls embedded in Canvas Apps via PCF may override this with `onmousedown`. Audit all PCF components used within Canvas Apps.
- **Model-Driven / Power Pages:** Custom JavaScript web resources sometimes bind form submission or navigation to `mousedown` for perceived performance gains. Audit all custom JS web resources for `addEventListener('mousedown', ...)` patterns on interactive elements.
- **PCF / React:** React `onMouseDown` handlers in PCF components may trigger API calls (e.g., record delete) without waiting for `onClick`. Replace all destructive API calls in `onMouseDown` with equivalent `onClick` handlers, keeping only non-destructive "active" visual styling in `onMouseDown`.

---

## Remediation on Failure

- Replace all `onMouseDown` / `onPointerDown` / `ontouchstart` event handlers that trigger functionality with `onClick` / `onPointerUp` equivalents (Technique G210).
- For drag-and-drop interactions that must use down-events, implement a clear visual abort state when the pointer leaves the element, and trigger the action only when released inside a valid drop target (Technique G212).
- Add an undo mechanism for any action that must use down-event activation (e.g., a toast notification with "Undo" for any action triggered on pointer-down) (Technique G212).
- Conduct a code search for `mousedown`, `pointerdown`, and `touchstart` in all custom JS web resources and PCF component source files; audit each for functionality triggers vs. purely visual state changes (Technique G210).
