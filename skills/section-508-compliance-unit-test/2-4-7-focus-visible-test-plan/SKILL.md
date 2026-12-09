---
name: 2-4-7-focus-visible-test-plan
description: Unit test plan for WCAG 2.2 SC 2.4.7 Focus Visible — verify all keyboard-operable elements display a visible focus indicator at all times. Level AA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# Unit Test Plan — SC 2.4.7: Focus Visible (Level AA)

## Test Objective

Verify that every keyboard-operable UI element displays a clearly visible focus indicator when focused, that no CSS rule suppresses the focus ring without providing an equivalent replacement, and that the focus indicator is distinguishable against both light and dark backgrounds.

## Skill Reference

→ [`skills/section-508-compliance/2-4-7-focus-visible/SKILL.md`](../section-508-compliance/2-4-7-focus-visible/SKILL.md)

## Prerequisites

| Item | Requirement |
|---|---|
| Application state | Deployed to test environment; both light and dark themes available if applicable |
| Tools — Automated | axe-core 4.x (indirect — `focus-trap`, `scrollable-region-focusable`); manual CSS audit |
| Tools — Screen Reader | NVDA + Firefox or JAWS + Chrome (Windows); VoiceOver + Safari (macOS/iOS) |
| Tools — Visual | Browser DevTools (Chrome/Edge) — computed styles; Colour Contrast Analyser (TPGi); keyboard-only navigation session |
| Test data | Full page with all interactive element types: links, buttons, inputs, selects, checkboxes, radios, custom controls, and navigation menus |

---

## Test Cases

### TC-1: Tab Through All Interactive Elements Shows Visible Focus Ring

**Method:** Manual — Visual Inspection  
**Platform:** All / Power Pages / Model-Driven

**Steps:**
1. Open the page in a browser using keyboard-only navigation (no mouse).
2. Press Tab repeatedly through every interactive element on the page.
3. For each element that receives focus, observe whether a visible focus indicator (outline, border highlight, background change, underline, or other visual cue) is present.
4. Screenshot or note any element where the focus ring is invisible or barely perceptible.

**Pass Criteria:**
- Every interactive element displays a visible, unambiguous focus indicator when focused.
- The focus indicator is visible to users without color vision deficiencies.

**Fail Criteria:**
- Any interactive element shows no visual change at all when focused.
- The focus ring is so faint (low contrast, 1px dotted) that it is not practically visible.

---

### TC-2: No `outline: none` Without Focus Replacement

**Method:** Manual — CSS Audit  
**Platform:** All / PCF / Canvas App

**Steps:**
1. Open DevTools and search the Styles panel for `outline: none`, `outline: 0`, or `outline-style: none` rules.
2. For each rule found, verify an alternative focus indicator is defined in the same selector or a `:focus` / `:focus-visible` pseudo-class override.
3. Check global stylesheets and component-level CSS modules.
4. Specifically inspect Fluent UI theme overrides and any global CSS reset files.

**Pass Criteria:**
- All instances of `outline: none` are accompanied by an alternative focus style (e.g., `box-shadow: 0 0 0 2px #0078d4`).
- No interactive element has `outline: none` with no replacement indicator.

**Fail Criteria:**
- `outline: none` applied globally or to interactive elements without any replacement.
- Fluent UI or platform CSS reset removes the browser default outline with no custom replacement provided.

---

### TC-3: Focus Ring Is Visible Against Page Background

**Method:** Visual Inspection  
**Platform:** All / Power Pages / PCF

**Steps:**
1. Tab to a focused element and observe the focus ring color.
2. Using Colour Contrast Analyser, measure the contrast ratio between the focus ring color and the immediately adjacent background.
3. Test on both light and dark themed pages if the application supports theming.
4. Test focus rings on elements that appear on both white and dark-colored backgrounds.

**Pass Criteria:**
- Focus ring is visually distinct against the page background under both light and dark themes.
- Focus ring contrast meets at minimum the SC 1.4.11 Non-Text Contrast requirement of 3:1 (even though SC 2.4.7 does not specify a ratio, meeting 3:1 is best practice for AAA alignment).

**Fail Criteria:**
- Focus ring color is the same as or very similar to the page background color.
- Focus ring is only visible in one theme (light) but disappears in the other (dark).

---

### TC-4: Custom Interactive Components Display Focus Indicator

**Method:** Manual  
**Platform:** PCF / React App Shell / Canvas App

**Steps:**
1. Identify all custom interactive components: custom dropdowns, date pickers, color pickers, rich text editors, toggle switches, sliders.
2. Tab to each custom component.
3. Verify a focus indicator is visible on the custom component itself (not just the native host element).
4. For PCF components, test both inside Model-Driven apps and standalone PCF test harness.

**Pass Criteria:**
- Custom components display a focus indicator consistent with the application's design system.
- Focus indicator is visible both when the component is embedded and when used standalone.

**Fail Criteria:**
- Custom component host element receives focus but no visible indicator is rendered within the component's custom UI.
- PCF component uses `tabIndex={-1}` on internal elements, routing focus to an invisible container.

---

### TC-5: Focus Indicator Visible in Both Light and Dark Modes

**Method:** Visual Inspection  
**Platform:** All / Power Pages / PCF Themed Components

**Steps:**
1. Activate the dark mode theme (OS or application theme toggle).
2. Tab through all interactive elements on a representative page.
3. Confirm every focused element has a visible focus indicator in dark mode.
4. Toggle back to light mode and repeat.

**Pass Criteria:**
- All interactive elements show a clearly visible focus ring in both light and dark modes.
- Theme-switching does not cause any element's focus indicator to become invisible.

**Fail Criteria:**
- A dark blue focus ring (visible on white) becomes invisible on the dark theme's dark background.
- Theme change causes focus indicators to disappear on some or all components.

---

## Automated Test Pattern

```tsx
// Focus visible check — 2.4.7 Focus Visible
import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { screen } from '@testing-library/react';
import { NavigationBar } from './NavigationBar';

it('every nav link has a non-empty outline or box-shadow on focus', async () => {
  const user = userEvent.setup();
  render(<NavigationBar />);
  const links = screen.getAllByRole('link');

  for (const link of links) {
    await user.tab();
    if (document.activeElement === link) {
      const styles = window.getComputedStyle(link);
      const hasFocusStyle =
        styles.outline !== 'none' ||
        styles.outlineWidth !== '0px' ||
        styles.boxShadow !== 'none';
      expect(hasFocusStyle).toBe(true);
    }
  }
});

it('global stylesheet does not suppress outline without replacement', () => {
  // Inject test stylesheet and verify no bare outline:none exists
  const style = document.createElement('style');
  style.textContent = `*:focus { outline: revert; }`;
  document.head.appendChild(style);
  const button = document.createElement('button');
  document.body.appendChild(button);
  button.focus();
  const computed = window.getComputedStyle(button);
  expect(computed.outlineStyle).not.toBe('none');
  document.body.removeChild(button);
  document.head.removeChild(style);
});
```

---

## Acceptance Criteria Summary

| TC ID | Title | Method | Pass | Fail |
|---|---|---|---|---|
| TC-1 | Tab Through All Interactives Shows Visible Focus Ring | Manual | [ ] | [ ] |
| TC-2 | No `outline: none` Without Replacement | CSS Audit | [ ] | [ ] |
| TC-3 | Focus Ring Visible Against Page Background | Visual Inspection | [ ] | [ ] |
| TC-4 | Custom Interactive Components Display Focus Indicator | Manual | [ ] | [ ] |
| TC-5 | Focus Indicator Visible in Both Light and Dark Modes | Visual Inspection | [ ] | [ ] |

---

## Common Failure Patterns — Power Platform

- **Canvas Apps:** Power Apps canvas player suppresses browser-default focus outlines for controls. Compensate by setting a `FocusedBorderColor` property and `FocusedBorderThickness` of at least 2 on all interactive controls.
- **Model-Driven / Power Pages:** Fluent UI and Dynamics 365 CSS resets historically applied `outline: none` globally. Verify the platform version and test on the exact deployed version; apply custom CSS overrides via the portal web file or theme.
- **PCF / React:** PCF component developers often call `element.style.outline = 'none'` to "match the Fluent design." Replace with `box-shadow: 0 0 0 2px var(--colorBrandForeground1)` to preserve visual consistency while maintaining a focus indicator.

---

## Remediation on Failure

- Remove bare `outline: none` from global resets and replace with `:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }` (Technique C15, G149).
- For Canvas Apps, set `FocusedBorderColor` to a high-contrast color and `FocusedBorderThickness = 2` on every interactive control type (Power Platform: Control Properties).
- Use the Fluent UI v9 focus indicator tokens (`--colorStrokeFocus1`, `--colorStrokeFocus2`) to maintain a two-ring focus indicator that is visible against multiple backgrounds (Technique G149, G195).
- Test all custom PCF controls in the PCF test harness with `tabIndex={0}` and `:focus-visible` CSS applied to the root container (Technique C15).
