---
name: 1-4-4-resize-text-test-plan
description: Unit test plan for WCAG 2.2 SC 1.4.4 Resize Text — verify text can be resized up to 200% without assistive technology and without loss of content or functionality. Level AA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# Unit Test Plan — SC 1.4.4: Resize Text (Level AA)

## Test Objective

Users must be able to resize all text up to 200% using browser zoom or text-only zoom without any content being hidden, clipped, or overlapped, and without any functionality being lost. Fixed-pixel containers, `overflow:hidden`, and absolute-positioned elements are the primary causes of failure.

## Skill Reference

→ [`skills/section-508-compliance/1-4-4-resize-text/SKILL.md`](../section-508-compliance/1-4-4-resize-text/SKILL.md)

## Prerequisites

| Item | Requirement |
|---|---|
| Application state | Deployed to test environment with representative pages including forms, data tables, navigation menus, and content pages |
| Tools — Automated | axe-core 4.x (no direct rule — used for baseline scan) |
| Tools — Screen Reader | Not required for this criterion |
| Tools — Visual | Browser zoom (Ctrl/Cmd + = to 200%); Chrome DevTools Device Toolbar for viewport verification |
| Test data | All major page templates: dashboard, form page, data grid, content/article page, dialog/modal |

---

## Test Cases

### TC-1: All Text Remains Visible and Readable at 200% Browser Zoom

**Method:** Manual — Visual Inspection
**Platform:** All / Power Pages / PCF

**Steps:**
1. Open each major page template at 100% zoom.
2. Use Ctrl+= (Windows) or Cmd+= (macOS) to zoom to 200%.
3. Scroll through the entire page; verify all text content is fully visible — no text is clipped, hidden, or truncated.
4. Check specifically: navigation labels, button text, form field labels, table cell content, modal/dialog text, and footer content.
5. Verify no text overlaps other text or overlaps UI controls.

**Pass Criteria:**
- All text is fully visible and legible at 200% zoom with no clipping or truncation.
- No text overlaps other content.

**Fail Criteria:**
- Navigation items are cut off at 200% zoom because the nav bar has a fixed pixel height.
- Card component text overflows its container and is hidden by `overflow:hidden`.

---

### TC-2: Horizontal Scrollbar Does Not Appear on Full-Width Content at 200% Zoom

**Method:** Manual — Visual Inspection
**Platform:** All / Power Pages / PCF

**Steps:**
1. Zoom to 200% on each major page template.
2. Verify that body content does not require horizontal scrolling to read (vertical scrolling is acceptable).
3. Note: data tables are exempt from the no-horizontal-scroll requirement when table content inherently requires width.
4. Sidebar navigation may collapse or convert to a hamburger menu at 200% zoom — verify this collapse is graceful and the menu remains accessible.

**Pass Criteria:**
- Page body text content is readable without horizontal scrolling at 200% zoom.
- Any horizontal scroll is limited to exempt content types (data tables, maps, complex diagrams).

**Fail Criteria:**
- Sentences of body text extend beyond the viewport horizontally at 200%, forcing the user to scroll right to read each line.
- Navigation menu overflows horizontally at 200% zoom.

---

### TC-3: Fixed-Height Containers Do Not Clip Text at 200% Zoom

**Method:** Manual + Code Review
**Platform:** All / PCF / Canvas App

**Steps:**
1. At 200% zoom, inspect all card components, table cells, notification banners, and button containers for text clipping.
2. Use DevTools to identify elements with `height: [fixed-px]` and `overflow: hidden` combined — this pattern reliably clips text at high zoom.
3. For each identified element, change the height in DevTools to `min-height` (same value) and `overflow: visible`; verify text becomes fully readable.
4. Document all instances where fixed height + hidden overflow clips content.

**Pass Criteria:**
- No text is clipped by fixed-height containers when zoomed to 200%.
- Containers expand to accommodate larger text, or `overflow: auto` is used so a scroll bar appears rather than hiding content.

**Fail Criteria:**
- A notification banner with `height: 48px; overflow: hidden` clips the second line of text at 200% zoom.
- Table cells truncate content with ellipsis (acceptable only if the full content is accessible via expand or tooltip).

---

### TC-4: Form Inputs and Labels Remain Usable at 200% Zoom

**Method:** Manual — Functional Test
**Platform:** All / Power Pages / PCF

**Steps:**
1. Navigate to a complex form at 200% zoom.
2. Verify all field labels are fully visible and not overlapping their associated inputs.
3. Confirm all input fields are tall enough to display the text being entered — character input is not clipped.
4. Verify submit and cancel buttons are fully visible with all label text; no button text is truncated.
5. Tab through the form at 200% zoom; confirm focus indicators are visible and that focused elements are scrolled into view.

**Pass Criteria:**
- All form labels, inputs, and buttons display full text at 200% zoom.
- Form is fully operable (can be filled out and submitted) at 200% zoom.

**Fail Criteria:**
- Label text wraps behind an adjacent input field at 200% zoom.
- "Submit" button truncates to "Sub..." because the button has a fixed width that cannot expand.

---

### TC-5: Modal Dialogs and Overlays Remain Fully Usable at 200% Zoom

**Method:** Manual — Functional Test
**Platform:** All / Power Pages / PCF

**Steps:**
1. Trigger all modal dialogs and overlay panels in the application.
2. At 200% zoom, verify: dialog title is fully visible, dialog body content is scrollable if tall, action buttons are fully visible, and the dialog close button is reachable.
3. Confirm the dialog does not overflow the viewport entirely, making the close button unreachable.
4. Verify a keyboard user can close the dialog via Escape key even if the close button scrolls out of view.

**Pass Criteria:**
- All modal dialogs are fully usable at 200% zoom; content is scrollable and buttons are reachable.
- Escape key always closes dialogs regardless of scroll position.

**Fail Criteria:**
- Dialog close button renders outside the viewport at 200% zoom and cannot be reached by keyboard or mouse.
- Dialog body overflows the viewport with no scroll bar, hiding content.

---

## Automated Test Pattern

```tsx
// jest — 1.4.4 Resize Text: verify no hard-coded pixel font sizes prevent scaling
import { render } from '@testing-library/react';
import { ArticlePage } from './ArticlePage';

it('does not use px font sizes that override user browser font settings (1.4.4)', () => {
  const { container } = render(<ArticlePage />);
  const bodyText = container.querySelector('p, .body-text, [class*="content"]');
  if (bodyText) {
    const styles = window.getComputedStyle(bodyText);
    // Font size should be in relative units (rem/em) — px overrides user preferences
    // This test checks computed font-size is not set via inline style in px
    expect(bodyText.getAttribute('style')).not.toMatch(/font-size:\s*\d+px/);
  }
});

it('card containers use min-height not fixed height', () => {
  const { container } = render(<ArticlePage />);
  const cards = container.querySelectorAll('.card, [class*="card"], [class*="tile"]');
  cards.forEach((card) => {
    const inlineStyle = card.getAttribute('style') || '';
    // Inline fixed heights are a common text resize failure pattern
    expect(inlineStyle).not.toMatch(/(?<![min-|max-])height:\s*\d+px/);
  });
});
```

---

## Acceptance Criteria Summary

| TC ID | Title | Method | Pass | Fail |
|---|---|---|---|---|
| TC-1 | All Text Visible and Readable at 200% Zoom | Manual | [ ] | [ ] |
| TC-2 | No Horizontal Scrollbar on Full-Width Content at 200% | Manual | [ ] | [ ] |
| TC-3 | Fixed-Height Containers Do Not Clip Text | Manual + Code Review | [ ] | [ ] |
| TC-4 | Form Inputs and Labels Usable at 200% Zoom | Manual — Functional | [ ] | [ ] |
| TC-5 | Modal Dialogs Fully Usable at 200% Zoom | Manual — Functional | [ ] | [ ] |

---

## Common Failure Patterns — Power Platform

- **Canvas Apps:** Canvas Apps use a fixed-pixel canvas layout engine that does not respond to browser text zoom — the entire canvas scales as an image. This means Canvas Apps inherently fail SC 1.4.4 for text-only zoom but may pass for full-page zoom if the app uses responsive layout settings. Document this platform limitation and provide a browser-based alternative where possible.
- **Model-Driven / Power Pages:** Fluent UI components generally handle zoom well, but custom PCF controls or third-party portal themes often use fixed `height` on containers; audit all custom CSS for `height: Npx; overflow: hidden` patterns.
- **PCF / React:** Icon fonts (e.g., Fabric Icons) often have fixed `font-size` in pixels on their container; ensure icon containers use `em` or `rem` units or scale correctly when the user's base font size increases.

---

## Remediation on Failure

- Replace fixed `height` on text containers with `min-height` to allow the container to grow with text (technique C28).
- Use relative font size units (`rem` or `em`) for all text to respect the user's browser default font size setting (technique C14).
- Replace `overflow: hidden` on containers that hold text with `overflow: auto` or remove the overflow constraint entirely (technique C28).
- For Canvas Apps, enable the "Scale to fit" responsive setting and document the browser zoom path as the supported accessibility mechanism; consider migrating critical forms to Power Pages or Model-Driven apps.
