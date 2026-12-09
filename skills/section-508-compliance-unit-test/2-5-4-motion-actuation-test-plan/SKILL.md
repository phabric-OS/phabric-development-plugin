---
name: 2-5-4-motion-actuation-test-plan
description: Unit test plan for WCAG 2.2 SC 2.5.4 Motion Actuation — verify functionality triggered by device motion has a UI alternative and can be disabled. Level A.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# Unit Test Plan — SC 2.5.4: Motion Actuation (Level A)

## Test Objective

Verify that any functionality triggered by device motion (shake, tilt, orientation change, gyroscope input) also has an equivalent UI control alternative, and that motion-triggered functionality can be disabled so users who mount devices in holders or have motor impairments causing inadvertent device movement are not affected.

## Skill Reference

→ [`skills/section-508-compliance/2-5-4-motion-actuation/SKILL.md`](../section-508-compliance/2-5-4-motion-actuation/SKILL.md)

## Prerequisites

| Item | Requirement |
|---|---|
| Application state | Deployed with all motion-sensor features active; tested on a physical mobile device or with DevTools sensor simulation |
| Tools — Automated | None direct — feature inventory and interaction testing required |
| Tools — Screen Reader | Not primary for this criterion |
| Tools — Visual | Browser DevTools Sensors panel (for motion simulation); physical mobile device; application settings page |
| Test data | Application with any of: shake-to-undo, tilt navigation, device-orientation-based panning, gyroscope-controlled view; application settings panel |

---

## Test Cases

### TC-1: Motion Feature Inventory — Identify All Motion-Actuated Functionality

**Method:** Manual — Feature Audit  
**Platform:** Canvas App / PCF / Power Pages Mobile

**Steps:**
1. Review the application's source code for use of: `DeviceMotionEvent`, `DeviceOrientationEvent`, `Accelerometer`, `Gyroscope`, `window.ondevicemotion`, `window.ondeviceorientation`.
2. Document all motion-triggered features found.
3. In Canvas Apps, check for `Acceleration()` and `Compass()` function usage in formulas.
4. Test each identified feature on a physical device by performing the motion gesture.

**Pass Criteria:**
- A complete inventory of motion-actuated features is documented.
- Each identified feature is covered by TC-2 through TC-5.

**Fail Criteria:**
- Motion features are used without documentation or testing coverage.
- Hidden motion features discovered only on physical device testing without prior audit.

---

### TC-2: Shake-to-Undo Has a UI Undo Button Alternative

**Method:** Manual  
**Platform:** Canvas App / PCF Mobile

**Steps:**
1. Load an application feature that supports shake-to-undo or shake-to-refresh.
2. Identify whether a visible Undo button or Refresh button is present in the UI.
3. Perform the undo/refresh action using only the UI button (no device shake).
4. Verify the UI button produces the same result as the motion gesture.

**Pass Criteria:**
- A UI button provides the same undo/refresh functionality as the shake gesture.
- The UI button is keyboard accessible and visible without relying on device motion.

**Fail Criteria:**
- Shake-to-undo is the only undo mechanism; no UI Undo button exists.
- Shake-to-refresh is the only refresh mechanism in a mobile list view; no pull-down indicator or Refresh button exists.

---

### TC-3: Tilt / Orientation Navigation Has Button or Scroll Alternative

**Method:** Manual  
**Platform:** Canvas App / PCF / Power Pages Mobile

**Steps:**
1. Load a feature that uses device tilt to navigate content (e.g., tilt to scroll, tilt to pan an image, tilt to steer a map view).
2. Using DevTools Sensors panel, simulate tilt (alpha/beta/gamma changes).
3. Identify whether standard scroll, pan buttons, or direction controls provide equivalent navigation.
4. Test the standard controls without any device orientation input.

**Pass Criteria:**
- All content navigable by tilt is also navigable by standard scrolling, pan buttons, or equivalent UI controls.
- No content is exclusively accessible via device orientation.

**Fail Criteria:**
- Device tilt is required to reveal off-screen content with no standard scroll alternative.
- Map view cannot be panned without tilting the device.

---

### TC-4: Motion Features Can Be Disabled by the User

**Method:** Manual  
**Platform:** Canvas App / PCF / Power Pages Mobile

**Steps:**
1. Locate the application's settings, preferences, or accessibility settings screen.
2. Identify a setting to disable motion-actuated functionality (e.g., "Disable shake gestures", "Motion controls: Off").
3. Toggle the setting to disabled.
4. Perform the motion gesture (or simulate via DevTools Sensors).
5. Verify no action is triggered after disabling.

**Pass Criteria:**
- A user-accessible setting exists to disable all motion-actuated functionality.
- After disabling, motion gestures produce no application-level response.

**Fail Criteria:**
- No way exists for users to disable motion-triggered features.
- Disabling requires OS-level intervention not accessible within the application.

---

### TC-5: Motion Features Do Not Interfere With Screen Reader or Switch Access

**Method:** Manual  
**Platform:** Canvas App / PCF Mobile

**Steps:**
1. Enable a screen reader (VoiceOver on iOS, TalkBack on Android).
2. Navigate the application using screen reader gestures.
3. Verify that application-level motion listeners do not conflict with screen reader's own motion gestures.
4. Test switch access navigation; confirm device orientation changes made during switch access do not trigger unintended app actions.

**Pass Criteria:**
- Screen reader and switch access navigation is unaffected by application motion event handlers.
- Application motion handlers do not intercept or consume motion events needed by assistive technology.

**Fail Criteria:**
- Screen reader swipe gestures accidentally trigger application shake/tilt handlers.
- Motion features activate during assistive technology use when the device is repositioned.

---

## Automated Test Pattern

```tsx
// SC 2.5.4 — Motion Actuation: verify UI alternatives exist
import { render, screen } from '@testing-library/react';
import { MobileListView } from './MobileListView';

it('list view renders a refresh button as alternative to pull-to-refresh gesture', () => {
  render(<MobileListView items={[]} />);
  expect(screen.getByRole('button', { name: /refresh/i })).toBeInTheDocument();
});

it('motion actuation can be toggled off via settings', () => {
  const { rerender } = render(<MobileListView items={[]} motionEnabled={true} />);
  // Simulate DeviceMotionEvent with motionEnabled
  const motionHandlerEnabled = jest.fn();
  window.addEventListener('devicemotion', motionHandlerEnabled);

  rerender(<MobileListView items={[]} motionEnabled={false} />);
  // After disabling, motion handler should not be registered
  const handlers = (window as any)._eventHandlers?.devicemotion;
  expect(handlers?.length ?? 0).toBe(0);
  window.removeEventListener('devicemotion', motionHandlerEnabled);
});
```

---

## Acceptance Criteria Summary

| TC ID | Title | Method | Pass | Fail |
|---|---|---|---|---|
| TC-1 | Motion Feature Inventory Completed | Manual (Audit) | [ ] | [ ] |
| TC-2 | Shake-to-Undo Has UI Undo Button Alternative | Manual | [ ] | [ ] |
| TC-3 | Tilt Navigation Has Button/Scroll Alternative | Manual | [ ] | [ ] |
| TC-4 | Motion Features Can Be Disabled | Manual | [ ] | [ ] |
| TC-5 | Motion Does Not Interfere With Screen Reader | Manual | [ ] | [ ] |

---

## Common Failure Patterns — Power Platform

- **Canvas Apps:** The `Acceleration()` function in Power Apps Canvas formulas can be used to detect device motion. Any formula using `Acceleration()` to trigger navigation or actions must have a button-based equivalent on the same screen. Audit all Canvas App formulas for `Acceleration()` usage.
- **Model-Driven / Power Pages:** Motion features are uncommon in Model-Driven apps; if custom JS web resources or PCF components use `DeviceOrientationEvent`, they must follow the same alternative and disable-ability requirements.
- **PCF / React:** Custom PCF controls built for mobile use cases (field service, inspections) may use `DeviceMotionEvent` for signature detection or measurement tools. Add a settings toggle to the PCF component's property bag to allow disabling via the app configuration in Power Apps.

---

## Remediation on Failure

- Add an equivalent UI button or control for every motion-actuated action; place it visibly near the content it affects (Technique G213).
- Implement a settings toggle (stored in user preferences or `localStorage`) that removes the `DeviceMotionEvent` / `DeviceOrientationEvent` listener when set to disabled (Technique G213).
- In Canvas Apps, remove `Acceleration()`-based navigation and replace with explicit button controls; use `Acceleration()` only for supplementary enhancements, not as the sole trigger for any action (Power Platform: Canvas App motion sensors).
- Add `removeEventListener` for all motion event handlers during component unmount and when user preference is set to "no motion" to prevent ghost listeners (Technique G213).
