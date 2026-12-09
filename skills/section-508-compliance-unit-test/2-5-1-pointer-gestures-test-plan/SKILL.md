---
name: 2-5-1-pointer-gestures-test-plan
description: Unit test plan for WCAG 2.2 SC 2.5.1 Pointer Gestures — verify all multipoint or path-based gesture functionality has a single-pointer alternative. Level A.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# Unit Test Plan — SC 2.5.1: Pointer Gestures (Level A)

## Test Objective

Verify that every feature requiring a multipoint gesture (pinch, two-finger tap) or a path-based gesture (swipe, drag along a specific path) also offers an equivalent single-pointer alternative (click, tap, or button press) so users with motor impairments who cannot perform complex gestures can access all functionality.

## Skill Reference

→ [`skills/section-508-compliance/2-5-1-pointer-gestures/SKILL.md`](../section-508-compliance/2-5-1-pointer-gestures/SKILL.md)

## Prerequisites

| Item | Requirement |
|---|---|
| Application state | Deployed with all gesture-dependent features active: maps, carousels, swipeable galleries, drag-to-sort lists, pinch-to-zoom media viewers |
| Tools — Automated | None direct — gesture inventory audit required |
| Tools — Screen Reader | Not primary for this criterion; keyboard test verifies single-pointer alternative |
| Tools — Visual | Browser DevTools Device Mode for touch simulation; keyboard-only navigation session |
| Test data | Page with interactive map; page with swipeable image carousel; page with drag-to-reorder list; page with pinch-zoom media viewer |

---

## Test Cases

### TC-1: Pinch-to-Zoom Map Has Zoom Button Alternative

**Method:** Manual  
**Platform:** Power Pages / PCF Map Component / Canvas App

**Steps:**
1. Load a page containing an interactive map component.
2. Verify visible zoom-in (+) and zoom-out (-) button controls are present on the map.
3. Click the + button with a single pointer; confirm the map zooms in.
4. Click the - button with a single pointer; confirm the map zooms out.
5. Verify the zoom buttons are keyboard accessible (Tab, Enter/Space activatable).

**Pass Criteria:**
- Single-pointer zoom controls (+/-) are present and functional.
- Map zoom is fully achievable without pinch gesture.

**Fail Criteria:**
- No zoom buttons present; pinch is the only way to zoom the map.
- Zoom buttons exist but are disabled or non-functional for keyboard users.

---

### TC-2: Swipe Gesture in Carousel Has Prev/Next Button Alternative

**Method:** Manual  
**Platform:** Power Pages / PCF Carousel / Canvas App Gallery

**Steps:**
1. Load a page containing a swipeable image carousel or card slider.
2. Verify visible Previous and Next navigation buttons are rendered.
3. Click/tap each button with a single pointer; confirm carousel advances/retreats by one item.
4. Verify buttons are keyboard accessible.

**Pass Criteria:**
- Previous and Next buttons are present and operable with a single click/tap.
- Carousel navigation is achievable without any swipe path-based gesture.

**Fail Criteria:**
- No Previous/Next buttons; swipe is the only navigation method.
- Buttons are hidden by CSS and only appear on mouse hover — inaccessible to touch-only users.

---

### TC-3: Drag-to-Sort List Has Single-Pointer Reorder Alternative

**Method:** Manual  
**Platform:** PCF Drag-and-Drop Component / Canvas App

**Steps:**
1. Load a page with a sortable/reorderable list that supports drag-and-drop.
2. Identify whether a single-pointer alternative exists: up/down buttons, a dropdown to assign position, or a cut/paste-style move interface.
3. Using only single click/tap and keyboard (no drag), reorder at least two list items using the alternative mechanism.
4. Verify the reorder is persisted/applied.

**Pass Criteria:**
- A single-pointer alternative (buttons, menu, or equivalent) allows full reordering without drag.

**Fail Criteria:**
- Drag-and-drop is the only reorder mechanism with no single-pointer alternative.
- "Move up/down" buttons are present but disabled when an item is at the top/bottom (still a partial failure if no other alternative exists at boundaries).

---

### TC-4: Path-Based Gestures (Slide, Draw) Have Button Alternatives

**Method:** Manual — Feature Inventory  
**Platform:** PCF / Canvas App / Power Pages

**Steps:**
1. Audit the application for any feature using path-based gestures: slider thumb dragging, signature/draw input, shape drawing, gesture passwords.
2. For each path-based gesture feature, identify whether a single-pointer alternative exists: a numeric input replacing a slider drag, a typed-name field alongside a signature pad, button-based shape tools.
3. Test each alternative using only click/tap.

**Pass Criteria:**
- Each path-based gesture feature has a functional single-pointer alternative.
- The alternative provides equivalent functionality (same outcome achievable).

**Fail Criteria:**
- Slider can only be adjusted by dragging; no numeric input or +/- buttons available.
- Signature field accepts only drawn input with no typed alternative for the signature.

---

### TC-5: Gesture Features Work Without Touch-Specific APIs

**Method:** Manual — Browser DevMode  
**Platform:** PCF / Canvas App / Power Pages

**Steps:**
1. Open the application in a browser in Desktop (non-touch) mode (DevTools → Toggle device toolbar → disable touch simulation).
2. Attempt to use every feature identified in TC-1 through TC-4 using only mouse click (single pointer, no touch events).
3. Verify every feature remains fully functional with mouse single-pointer interaction.

**Pass Criteria:**
- All gesture-dependent features work fully with mouse single-pointer interactions.
- No feature is exclusively gated behind a touchstart/touchmove event with no mousedown/click equivalent.

**Fail Criteria:**
- A feature only responds to touch events (`touchstart`) and has no `mousedown`/`click` equivalent handler.
- Carousel arrows or map zoom buttons are rendered in touch mode only.

---

## Automated Test Pattern

```tsx
// SC 2.5.1 — Verify single-pointer controls exist alongside gesture components
import { render, screen } from '@testing-library/react';
import { ImageCarousel } from './ImageCarousel';

it('carousel renders both previous and next navigation buttons', () => {
  render(<ImageCarousel images={['/img1.jpg', '/img2.jpg', '/img3.jpg']} />);
  expect(screen.getByRole('button', { name: /previous/i })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /next/i })).toBeInTheDocument();
});

it('sortable list renders move-up and move-down controls', () => {
  render(<SortableList items={['Item A', 'Item B', 'Item C']} />);
  const moveUpButtons = screen.getAllByRole('button', { name: /move up/i });
  const moveDownButtons = screen.getAllByRole('button', { name: /move down/i });
  expect(moveUpButtons.length).toBeGreaterThan(0);
  expect(moveDownButtons.length).toBeGreaterThan(0);
});
```

---

## Acceptance Criteria Summary

| TC ID | Title | Method | Pass | Fail |
|---|---|---|---|---|
| TC-1 | Pinch-to-Zoom Map Has Zoom Button Alternative | Manual | [ ] | [ ] |
| TC-2 | Swipe Carousel Has Prev/Next Button Alternative | Manual | [ ] | [ ] |
| TC-3 | Drag-to-Sort List Has Single-Pointer Alternative | Manual | [ ] | [ ] |
| TC-4 | Path-Based Gestures Have Button Alternatives | Manual (Audit) | [ ] | [ ] |
| TC-5 | Gesture Features Work Without Touch-Specific APIs | Manual | [ ] | [ ] |

---

## Common Failure Patterns — Power Platform

- **Canvas Apps:** Canvas App swipe gestures implemented via `OnSwipeLeft` / `OnSwipeRight` properties on a Gallery control with no alternative navigation buttons. Always pair swipe-enabled galleries with visible Previous/Next buttons using `Navigate()` actions.
- **Model-Driven / Power Pages:** Third-party Power Pages web part components (e.g., image sliders, maps) may not include single-pointer alternatives. Review and replace or augment third-party components that lack pointer alternatives.
- **PCF / React:** PCF components using `react-beautiful-dnd` or `@dnd-kit` for drag-and-drop without implementing the keyboard and click-based alternative APIs. Implement `onDragEnd` accessible alternatives using the library's keyboard sensor or custom button controls.

---

## Remediation on Failure

- Add explicit Previous/Next controls to all carousel/slider components; ensure controls are always visible (not hover-dependent) and keyboard accessible (Technique G215).
- Implement up/down move buttons alongside all drag-to-sort interfaces; also add a "Move to position" input field for long lists (Technique G215).
- For map components, verify the map library (e.g., Leaflet, Azure Maps) has zoom control buttons enabled (`zoomControl: true`) and those controls are rendered in the DOM (Technique G215).
- Audit Canvas App gesture properties (`OnSwipeLeft`, `OnSwipeRight`, `OnPinchIn`, `OnPinchOut`) and pair each with a single-pointer button alternative on the same screen (Power Platform: Canvas App accessibility best practices).
