---
name: 1-3-4-orientation-test-plan
description: Unit test plan for WCAG 2.2 SC 1.3.4 Orientation — verify that content does not restrict its view and operation to a single display orientation unless essential. Level AA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# Unit Test Plan — SC 1.3.4: Orientation (Level AA)

## Test Objective

Content must display and remain fully operable in both portrait and landscape orientations. The application must not use CSS media queries, JavaScript orientation locks, or platform settings to restrict the user to a single orientation unless that restriction is essential to the function of the content.

## Skill Reference

→ [`skills/section-508-compliance/1-3-4-orientation/SKILL.md`](../section-508-compliance/1-3-4-orientation/SKILL.md)

## Prerequisites

| Item | Requirement |
|---|---|
| Application state | Deployed to test environment; accessible on a physical mobile device or emulator |
| Tools — Automated | axe-core 4.x (no direct rule — used for general scan during orientation tests) |
| Tools — Screen Reader | VoiceOver + Safari (iOS); TalkBack + Chrome (Android) |
| Tools — Visual | Chrome DevTools Device Toolbar (toggle portrait/landscape); physical iOS and Android devices |
| Test data | All application screens — with focus on forms, dashboards, data tables, and media-rich pages |

---

## Test Cases

### TC-1: CSS Does Not Lock Orientation via `orientation` Media Query

**Method:** Manual — Code Review + Visual Test
**Platform:** All / Power Pages / PCF

**Steps:**
1. Search the application stylesheet(s) for `@media (orientation: portrait)` or `@media (orientation: landscape)` rules that hide content, set `display:none`, or render the UI unusable in one orientation.
2. Open the target page in Chrome DevTools; activate Device Toolbar; toggle between portrait (360×640) and landscape (640×360).
3. Confirm all content is visible and operable in both orientations — no content disappears, no "please rotate your device" messages appear (unless the screen is for a function that is genuinely essential in one orientation, such as a piano keyboard).
4. Repeat with Safari on iOS (real device or simulator); toggle orientation using device rotation or simulator menu.

**Pass Criteria:**
- All content and functionality is available in both portrait and landscape orientations.
- No CSS rule hides essential content or disables interaction based solely on orientation.

**Fail Criteria:**
- A "Please rotate your device" splash screen or overlay blocks content in one orientation.
- Critical form fields, buttons, or navigation are hidden or clipped exclusively in one orientation.

---

### TC-2: JavaScript Does Not Lock Screen Orientation via Screen Orientation API

**Method:** Manual — Code Review
**Platform:** All / PCF / Power Pages

**Steps:**
1. Search JavaScript/TypeScript source for calls to `screen.orientation.lock()`, `window.screen.lockOrientation()`, or the deprecated `window.orientation` event combined with a redirect or block.
2. Verify that any `screen.orientation.lock()` call is restricted to genuinely essential use cases (e.g., a video call application during an active call) and not applied globally.
3. If a lock is found, confirm it is released (`screen.orientation.unlock()`) when the essential context ends.
4. Test the application on a physical mobile device; rotate the device through both orientations on every major screen.

**Pass Criteria:**
- No unconditional orientation lock is applied via the Screen Orientation API.
- Any conditional lock is scoped to essential functionality and released afterward.

**Fail Criteria:**
- Application globally calls `screen.orientation.lock('portrait')` or `lock('landscape')` on page load.
- Orientation lock is applied and never released, even when navigating away from the screen that justified it.

---

### TC-3: Canvas App Orientation Setting Supports Both Orientations

**Method:** Manual — App Settings Review + Device Test
**Platform:** Canvas App

**Steps:**
1. Open the Canvas App in Power Apps Studio; navigate to Settings > Screen size + orientation.
2. Verify "Lock orientation" is set to Off (or that the orientation setting matches a documented essential-use justification).
3. If orientation is locked, document the business justification and confirm it meets the "essential" exception threshold.
4. Publish the app; open it in the Power Apps mobile player on a physical device; rotate the device and confirm content adapts and remains operable.

**Pass Criteria:**
- "Lock orientation" is disabled in Canvas App settings, or a documented essential-use exception is on record.
- The app layout adapts gracefully in both orientations on a physical device.

**Fail Criteria:**
- Orientation is locked in app settings without an essential-use justification.
- Layout breaks or content is cut off in the non-locked orientation even after disabling the lock.

---

### TC-4: Layout Reflows Correctly at Both Orientations Without Content Loss

**Method:** Visual Inspection
**Platform:** All / Power Pages / PCF

**Steps:**
1. Open the application in Chrome DevTools with Device Toolbar at 360×640 (portrait).
2. Switch to 640×360 (landscape) and verify: no horizontal scrollbar appears on content areas, all text remains fully visible, form inputs are reachable without requiring rotation.
3. Check that fixed-height containers do not clip text or hide controls when the viewport height shrinks in landscape.
4. Verify navigation menus remain accessible (they may condense into a hamburger menu) but are not entirely hidden.

**Pass Criteria:**
- Content visible and operable in both orientations.
- No content clipped by fixed-height containers.
- Navigation remains reachable in both orientations.

**Fail Criteria:**
- Submit button scrolls off screen in landscape orientation and cannot be reached without rotating back to portrait.
- A fixed-height hero section in portrait hides below-the-fold content that becomes unreachable in landscape.

---

### TC-5: Screen Reader Interaction Remains Functional in Both Orientations

**Method:** Screen Reader + Device Test
**Platform:** All / Power Pages / Canvas App

**Steps:**
1. Activate VoiceOver on iOS; open the application in Safari.
2. Navigate through a key user flow (e.g., completing a form) in portrait orientation using VoiceOver swipe gestures.
3. Rotate the device to landscape orientation mid-flow without closing VoiceOver.
4. Confirm VoiceOver focus is retained on the current element or moves to a logical position; confirm the same user flow can be completed in landscape.

**Pass Criteria:**
- VoiceOver retains or logically resets focus on orientation change.
- The full user flow is completable in both orientations using a screen reader.

**Fail Criteria:**
- VoiceOver focus is lost or trapped after orientation change.
- A form step becomes unreachable via VoiceOver in one orientation.

---

## Automated Test Pattern

```tsx
// jest — 1.3.4 Orientation: verify no orientation-lock JavaScript is present
// This test checks the rendered component does not attach orientation locks

import { render } from '@testing-library/react';
import { App } from './App';

it('does not call screen.orientation.lock on mount (1.3.4)', () => {
  const lockMock = jest.fn();
  Object.defineProperty(window, 'screen', {
    value: { orientation: { lock: lockMock, unlock: jest.fn() } },
    writable: true,
  });

  render(<App />);

  // Orientation lock must not be called unconditionally on mount
  expect(lockMock).not.toHaveBeenCalled();
});

it('renders without orientation-restricted CSS classes', () => {
  const { container } = render(<App />);
  // Check no element has a class that implies orientation restriction
  const orientationLocked = container.querySelector('.portrait-only, .landscape-only, .rotate-notice');
  expect(orientationLocked).toBeNull();
});
```

---

## Acceptance Criteria Summary

| TC ID | Title | Method | Pass | Fail |
|---|---|---|---|---|
| TC-1 | CSS Does Not Lock Orientation via Media Query | Manual — Code + Visual | [ ] | [ ] |
| TC-2 | JavaScript Does Not Lock Screen Orientation API | Manual — Code Review | [ ] | [ ] |
| TC-3 | Canvas App Orientation Setting Supports Both | Manual — Studio + Device | [ ] | [ ] |
| TC-4 | Layout Reflows Correctly Without Content Loss | Visual Inspection | [ ] | [ ] |
| TC-5 | Screen Reader Interaction Functional in Both Orientations | Screen Reader + Device | [ ] | [ ] |

---

## Common Failure Patterns — Power Platform

- **Canvas Apps:** The "Lock orientation" setting in Power Apps Studio is a common misconfiguration; many apps are set to portrait-only without an essential-use justification. Audit all published Canvas Apps for this setting.
- **Model-Driven / Power Pages:** Third-party portal themes or embedded iframes may include CSS `@media (orientation: portrait)` that hides navigation or sidebars entirely, rather than adapting them responsively.
- **PCF / React:** PCF components with fixed-width containers set in pixels (not percentages or `max-width`) fail to reflow when device orientation changes viewport width; use responsive units and CSS Grid/Flexbox for layout.

---

## Remediation on Failure

- Remove or scope `screen.orientation.lock()` calls; for Canvas Apps, disable the orientation lock in Studio settings (technique G214).
- Replace fixed-pixel layout containers with responsive CSS (`width: 100%`, `max-width`, Flexbox, or CSS Grid) so content reflows at any viewport size (technique C32).
- If an orientation restriction is genuinely essential (e.g., a digital signature pad that requires landscape for adequate writing space), document the exception and provide a link to an alternative access method for users who cannot change orientation.
- For Power Pages themes, replace orientation-specific `display:none` rules with responsive layouts that adapt content for both orientations.
