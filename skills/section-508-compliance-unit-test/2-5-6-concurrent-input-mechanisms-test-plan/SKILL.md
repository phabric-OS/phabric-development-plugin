---
name: 2-5-6-concurrent-input-mechanisms-test-plan
description: Unit test plan for WCAG 2.2 SC 2.5.6 Concurrent Input Mechanisms — verify web content does not restrict available input modalities on the platform. Level AAA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# Unit Test Plan — SC 2.5.6: Concurrent Input Mechanisms (Level AAA)

## Test Objective

Verify that the application does not restrict users to a single input modality and allows seamless switching between mouse, keyboard, touch, stylus, and voice control at any point during a session, except where a restriction is essential to the functionality (e.g., a handwriting recognition field that requires stylus input).

## Skill Reference

→ [`skills/section-508-compliance/2-5-6-concurrent-input-mechanisms/SKILL.md`](../section-508-compliance/2-5-6-concurrent-input-mechanisms/SKILL.md)

## Prerequisites

| Item | Requirement |
|---|---|
| Application state | Deployed on a device that supports multiple input methods: keyboard, mouse, touch (hybrid laptop or tablet with external keyboard) |
| Tools — Automated | None direct — multi-modal interaction testing required |
| Tools — Screen Reader | Not primary for this criterion |
| Tools — Visual | Browser DevTools Event Listeners panel; DevTools console to monitor `pointerType` values |
| Test data | All interactive components on at least one representative page; a session that deliberately switches between mouse and keyboard mid-interaction |

---

## Test Cases

### TC-1: Mouse and Keyboard Both Fully Functional

**Method:** Manual  
**Platform:** All

**Steps:**
1. Open the application and interact exclusively with the mouse for 2 minutes (navigate, click, fill forms, open dialogs).
2. Without page reload, switch to keyboard-only interaction and perform the same tasks.
3. Verify all functionality accessible via mouse is equally accessible via keyboard.
4. Specifically test: menus, dropdowns, date pickers, modal dialogs, and table interactions.

**Pass Criteria:**
- All functionality is accessible with either mouse or keyboard.
- No feature is exclusively mouse-operated or exclusively keyboard-operated.

**Fail Criteria:**
- A menu only opens on mouse hover; keyboard cannot open it.
- A drag-and-drop reorder is keyboard-operable but then requires mouse to confirm.
- Switching from mouse to keyboard mid-form causes focus loss.

---

### TC-2: Touch and Mouse Can Be Used Interchangeably

**Method:** Manual — Hybrid Device  
**Platform:** All / Canvas App / Power Pages

**Steps:**
1. On a hybrid device (tablet with attached keyboard/mouse), start a task using touch.
2. Mid-task, switch to mouse input.
3. Continue the task using mouse without restarting.
4. Verify the application state is preserved and both input methods work on the same interface.

**Pass Criteria:**
- Switching between touch and mouse does not break the current task flow.
- No input type lock is applied that rejects mouse events after touch input is detected.

**Fail Criteria:**
- Application detects touch input and switches to a "mobile mode" that hides mouse-friendly hover controls.
- After a touch interaction, the application stops responding to mouse hover events.

---

### TC-3: No pointer-type CSS Locking to Single Input Type

**Method:** Manual — CSS and Code Audit  
**Platform:** All / PCF / Power Pages

**Steps:**
1. Search the application's stylesheets for `@media (pointer: coarse)`, `@media (pointer: fine)`, and `@media (hover: none)`.
2. For each found media query, review what CSS rules are applied.
3. Verify the media query only enhances (adds spacing, adjusts target sizes) rather than hides or removes features for one input type.
4. Verify no CSS hides keyboard-focused styles for `pointer: coarse` users or hides touch targets for `pointer: fine` users.

**Pass Criteria:**
- CSS pointer-type media queries only adjust sizing/spacing; no feature is hidden based on pointer type.
- All interactive elements remain visible and operable regardless of pointer-type media query matches.

**Fail Criteria:**
- `@media (pointer: coarse) { .desktop-menu { display: none; } }` hides the menu for touch-primary users.
- `@media (hover: none) { .tooltip-trigger:hover { display: none; } }` hides tooltip access for touch users.

---

### TC-4: No JavaScript Blocking of Input Modality Switches

**Method:** Manual + Code Audit  
**Platform:** PCF / React App Shell / Power Pages

**Steps:**
1. Review JavaScript for `pointerType` checks that gate functionality (e.g., `if (e.pointerType === 'touch') return;`).
2. Test in browser: use DevTools console to monitor pointer events and look for event handlers that explicitly reject non-expected input types.
3. Verify no `event.preventDefault()` is called for a specific pointer type in a way that disables that input method.

**Pass Criteria:**
- No JavaScript conditionally blocks input events based on `pointerType`.
- `event.preventDefault()` is not used to suppress one input modality's events.

**Fail Criteria:**
- Code contains `if (e.pointerType !== 'mouse') e.preventDefault()` — blocks touch input.
- Touch events are explicitly removed via `removeEventListener` after mouse input is detected.

---

### TC-5: Mid-Session Input Switching Preserves Application State

**Method:** Manual  
**Platform:** All

**Steps:**
1. Begin filling a multi-field form using keyboard input.
2. Mid-form, switch to mouse and click on a different field.
3. Continue filling the form using mouse.
4. Verify all previously entered data is preserved.
5. Submit the form and verify successful submission without errors caused by input modality switching.

**Pass Criteria:**
- All form data entered via keyboard remains intact after switching to mouse.
- Form submission succeeds with data entered via mixed input methods.

**Fail Criteria:**
- Switching to mouse causes a previously focused keyboard-entered field to clear its value.
- A JavaScript focus management script re-initializes the form when an unexpected pointer type is detected.

---

## Automated Test Pattern

```tsx
// SC 2.5.6 — Concurrent Input: verify all input types handled by component
import { render, screen, fireEvent } from '@testing-library/react';
import { InteractiveMenu } from './InteractiveMenu';

it('menu opens via both mouse click and keyboard Enter', async () => {
  render(<InteractiveMenu />);
  const trigger = screen.getByRole('button', { name: /open menu/i });

  // Mouse interaction
  fireEvent.click(trigger);
  expect(screen.getByRole('menu')).toBeInTheDocument();

  // Close
  fireEvent.keyDown(trigger, { key: 'Escape' });

  // Keyboard interaction
  trigger.focus();
  fireEvent.keyDown(trigger, { key: 'Enter' });
  expect(screen.getByRole('menu')).toBeInTheDocument();
});

it('pointer type does not gate functionality', () => {
  render(<InteractiveMenu />);
  const trigger = screen.getByRole('button', { name: /open menu/i });

  // Touch pointer type
  fireEvent.pointerDown(trigger, { pointerType: 'touch' });
  fireEvent.pointerUp(trigger, { pointerType: 'touch' });
  fireEvent.click(trigger, { pointerType: 'touch' });

  expect(screen.getByRole('menu')).toBeInTheDocument();
});
```

---

## Acceptance Criteria Summary

| TC ID | Title | Method | Pass | Fail |
|---|---|---|---|---|
| TC-1 | Mouse and Keyboard Both Fully Functional | Manual | [ ] | [ ] |
| TC-2 | Touch and Mouse Interchangeable | Manual (Hybrid Device) | [ ] | [ ] |
| TC-3 | No pointer-type CSS Locking | CSS + Code Audit | [ ] | [ ] |
| TC-4 | No JavaScript Blocking Input Modality Switches | Manual + Code Audit | [ ] | [ ] |
| TC-5 | Mid-Session Input Switching Preserves State | Manual | [ ] | [ ] |

---

## Common Failure Patterns — Power Platform

- **Canvas Apps:** Canvas Apps render differently in browser vs. mobile player and may detect the container context to show/hide controls. Test in both browser (desktop) and mobile player (iOS/Android) to verify parity of functionality across input types.
- **Model-Driven / Power Pages:** Power Pages portal responsive themes may use `@media (pointer: coarse)` to switch to a mobile-only layout that removes desktop navigation. Verify all navigation and functionality remains available regardless of the detected pointer type.
- **PCF / React:** PCF components that integrate touch gesture libraries (Hammer.js, react-swipeable) may set `touchAction: 'none'` on the container, which also prevents mouse-based scroll interactions. Scope `touchAction: 'none'` only to the gesture-active element, not the entire component container.

---

## Remediation on Failure

- Remove all JavaScript checks that gate functionality based on `event.pointerType` and handle all pointer events uniformly (Technique G214).
- Refactor `@media (pointer: coarse)` CSS to only add enhancements (larger targets, more spacing) rather than conditionally removing elements or features (Technique G214).
- For hybrid input scenarios, test the complete user journey on a Surface Pro or iPad with external keyboard to catch modality-switching failures before production deployment (Technique G214).
- Use the Pointer Events API (`pointerdown`, `pointermove`, `pointerup`) instead of separate mouse/touch event handlers; the unified API handles all input types without requiring type-checking gating logic (Technique G214).
