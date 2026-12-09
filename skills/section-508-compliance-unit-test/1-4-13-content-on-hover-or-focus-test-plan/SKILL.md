---
name: 1-4-13-content-on-hover-or-focus-test-plan
description: Unit test plan for WCAG 2.2 SC 1.4.13 Content on Hover or Focus — verify that tooltip and popup content is dismissable, hoverable, and persistent. Level AA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# Unit Test Plan — SC 1.4.13: Content on Hover or Focus (Level AA)

## Test Objective

Content that appears on pointer hover or keyboard focus must satisfy three conditions: (1) Dismissable — the user can dismiss the additional content without moving pointer or focus (Escape key), unless the content is an error message or does not obscure other content; (2) Hoverable — the pointer can be moved onto the additional content without it disappearing; (3) Persistent — the additional content remains visible until the hover/focus trigger is removed, the user dismisses it, or the information is no longer valid.

## Skill Reference

→ [`skills/section-508-compliance/1-4-13-content-on-hover-or-focus/SKILL.md`](../section-508-compliance/1-4-13-content-on-hover-or-focus/SKILL.md)

## Prerequisites

| Item | Requirement |
|---|---|
| Application state | Deployed to test environment with representative tooltips, popovers, dropdown menus, and help text overlays |
| Tools — Automated | axe-core 4.x (no direct rule — manual interaction test required) |
| Tools — Screen Reader | NVDA + Firefox to verify focus-triggered content is also accessible to keyboard users |
| Tools — Visual | Mouse and keyboard required; Chrome DevTools for inspecting tooltip DOM persistence |
| Test data | All pages with: Fluent UI `Tooltip` components, hover-triggered help text, popover cards, hover-triggered mega menus, focus-triggered info panels |

---

## Test Cases

### TC-1: Hover/Focus-Triggered Content Is Dismissable via Escape Key

**Method:** Manual — Keyboard Interaction
**Platform:** All / Power Pages / PCF

**Steps:**
1. Identify all tooltips, popovers, and hover-triggered content panels in the application.
2. Trigger each tooltip via mouse hover; with the tooltip visible, press the Escape key.
3. Verify the tooltip dismisses without requiring the user to move the mouse pointer away.
4. Trigger each tooltip via keyboard focus (Tab to the trigger element); with the tooltip visible, press Escape.
5. Confirm the tooltip dismisses and keyboard focus remains on the trigger element (focus is not lost or moved).

**Pass Criteria:**
- All hover/focus-triggered content can be dismissed by pressing the Escape key while the content is visible.
- Keyboard focus remains on the trigger element after Escape dismisses the tooltip.

**Fail Criteria:**
- Tooltip only disappears when the mouse moves away; Escape key has no effect on the tooltip.
- After Escape dismisses a tooltip, keyboard focus jumps to the page top or is lost entirely.

---

### TC-2: Pointer Can Move From Trigger to Tooltip Without Tooltip Disappearing

**Method:** Manual — Mouse Interaction
**Platform:** All / Power Pages / PCF

**Steps:**
1. Identify all tooltips and hover-triggered popovers.
2. Hover over a trigger element to display the tooltip.
3. Slowly move the mouse pointer from the trigger element onto the tooltip content itself.
4. Verify the tooltip remains visible as the pointer moves from trigger to tooltip.
5. Once the pointer is on the tooltip, verify the tooltip content is readable and any links or controls within the tooltip are interactive.

**Pass Criteria:**
- Tooltip remains visible when the pointer moves from the trigger to the tooltip without an interruption.
- Interactive elements within the tooltip (links, buttons, additional controls) can be activated by moving the pointer to them.

**Fail Criteria:**
- Tooltip disappears as soon as the pointer leaves the trigger element, making it impossible to reach interactive content within the tooltip.
- A tiny gap between the trigger element and the tooltip popup causes the tooltip to flicker or close when traversing the gap.

---

### TC-3: Tooltip Content Remains Visible Until Explicitly Dismissed

**Method:** Manual — Mouse and Keyboard
**Platform:** All / Power Pages / PCF

**Steps:**
1. Trigger a tooltip via mouse hover; keep the pointer stationary over the trigger.
2. Wait 10 seconds; verify the tooltip has not auto-dismissed due to a timeout.
3. Trigger the same tooltip via keyboard focus (Tab to trigger).
4. Wait 10 seconds without pressing any key; verify the tooltip remains visible.
5. Move the pointer off the trigger (or Tab away from the trigger); confirm the tooltip closes at this point.

**Pass Criteria:**
- Tooltip remains visible indefinitely while the trigger retains hover/focus.
- Tooltip does not auto-dismiss on a timeout while the user is reading it.

**Fail Criteria:**
- Tooltip auto-dismisses after 3 seconds regardless of hover/focus state.
- Tooltip closes when the user pauses movement, before they have finished reading.

---

### TC-4: Keyboard Focus-Triggered Content Is Accessible to Screen Reader Users

**Method:** Screen Reader — Keyboard
**Platform:** All / Power Pages / PCF

**Steps:**
1. Activate NVDA + Firefox.
2. Tab to a trigger element that displays a tooltip on focus.
3. Verify NVDA announces the tooltip content (either as part of the trigger's accessible description or as a live region announcement).
4. Navigate the tooltip content with arrow keys if it contains links or interactive elements.
5. Confirm the screen reader can access all tooltip content without requiring mouse interaction.

**Pass Criteria:**
- Screen reader announces tooltip content when the trigger receives keyboard focus.
- Interactive elements within the tooltip are reachable via keyboard.

**Fail Criteria:**
- Tooltip is visible visually on focus but NVDA does not announce its content.
- Tooltip content is announced but its interactive elements are not keyboard-focusable.

---

### TC-5: Tooltip Does Not Obscure Other Content Needed to Read It

**Method:** Manual — Visual Inspection
**Platform:** All / Power Pages / PCF

**Steps:**
1. Identify all tooltips and popovers.
2. Trigger each tooltip; verify the tooltip does not obscure the trigger label or any other content that is needed to understand the tooltip in context.
3. Check that tooltips near the bottom or right edge of the viewport reposition to remain within the viewport (do not get clipped by the window edge).
4. Verify that tooltips triggered near form field labels do not cover the label text they are associated with.

**Pass Criteria:**
- Tooltip content is positioned so that it does not obscure the trigger or any contextually needed adjacent content.
- Tooltips reposition within the viewport when triggered near edges.

**Fail Criteria:**
- A tooltip triggered on a form field help icon covers the form field label, making it impossible to read both simultaneously.
- A tooltip at the bottom of the page is clipped by the viewport bottom edge with no repositioning.

---

## Automated Test Pattern

```tsx
// jest — 1.4.13 Content on Hover or Focus: verify Escape key closes tooltip
import { render, fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { InfoTooltip } from './InfoTooltip';

it('tooltip is visible on hover and dismisses on Escape (1.4.13)', async () => {
  const user = userEvent.setup();
  render(<InfoTooltip content="This field accepts ISO 8601 date format" />);

  const trigger = screen.getByRole('button', { name: /more information|info|help/i });

  // Hover to show tooltip
  await user.hover(trigger);
  const tooltip = await screen.findByRole('tooltip');
  expect(tooltip).toBeVisible();

  // Escape should dismiss the tooltip
  await user.keyboard('{Escape}');
  await waitFor(() => {
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });
});

it('tooltip remains visible when pointer moves onto it (1.4.13)', async () => {
  const user = userEvent.setup();
  render(<InfoTooltip content="Tooltip content with a link" />);

  const trigger = screen.getByRole('button');
  await user.hover(trigger);
  const tooltip = await screen.findByRole('tooltip');

  // Moving pointer to tooltip should not dismiss it
  await user.hover(tooltip);
  expect(tooltip).toBeVisible();
});

it('tooltip content is accessible via aria-describedby on trigger (1.4.13)', () => {
  const { container } = render(
    <InfoTooltip content="ISO 8601 date format required" />
  );
  const trigger = container.querySelector('[aria-describedby]');
  expect(trigger).not.toBeNull();
  const tooltipId = trigger?.getAttribute('aria-describedby');
  const tooltipEl = container.querySelector(`#${tooltipId}`);
  expect(tooltipEl).not.toBeNull();
});
```

---

## Acceptance Criteria Summary

| TC ID | Title | Method | Pass | Fail |
|---|---|---|---|---|
| TC-1 | Hover/Focus Content Dismissable via Escape Key | Manual — Keyboard | [ ] | [ ] |
| TC-2 | Pointer Can Move From Trigger to Tooltip | Manual — Mouse | [ ] | [ ] |
| TC-3 | Tooltip Remains Visible Until Explicitly Dismissed | Manual — Mouse + Keyboard | [ ] | [ ] |
| TC-4 | Focus-Triggered Content Accessible to Screen Readers | Screen Reader | [ ] | [ ] |
| TC-5 | Tooltip Does Not Obscure Contextually Needed Content | Manual — Visual | [ ] | [ ] |

---

## Common Failure Patterns — Power Platform

- **Canvas Apps:** Canvas App popup and hover card controls do not natively support the Escape key for dismissal or the hover-to-content pointer behavior. Custom PCF tooltip implementations are required to meet this criterion within Canvas Apps.
- **Model-Driven / Power Pages:** The Fluent UI `Tooltip` component supports `calloutProps.dismissOnTargetClick` and responds to Escape key by default — verify this default behavior is not overridden in custom implementations. Custom `TooltipHost` wrappers that intercept keyboard events may inadvertently block Escape propagation.
- **PCF / React:** Custom tooltip implementations built without Fluent UI frequently only dismiss on `mouseleave` with no Escape handler and no `mouseenter` delay buffer to allow pointer movement from trigger to tooltip. Implement using Fluent UI's `Tooltip` or add an explicit `onKeyDown` Escape handler and a small CSS gap bridge between trigger and tooltip.

---

## Remediation on Failure

- Add an `onKeyDown` event listener on the tooltip trigger that calls the dismiss function when `event.key === 'Escape'`; ensure focus is returned to the trigger after dismissal (technique SCR27).
- Add a CSS or layout "bridge" between the trigger element and the tooltip popup to ensure the pointer does not leave a hover-sensitive area when moving from trigger to tooltip — or use a short `mouseLeave` delay (100–200ms) before closing (technique F95 avoidance).
- Remove any auto-dismiss timeouts from tooltips; tooltips should only close on explicit user action (pointer leaving trigger+tooltip area, focus leaving trigger, or Escape key) (technique G214).
- Associate tooltip content with its trigger element via `aria-describedby` so screen readers announce the tooltip content when the trigger receives focus (technique ARIA1).
