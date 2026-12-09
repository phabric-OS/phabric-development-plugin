---
name: 1-4-12-text-spacing-test-plan
description: Unit test plan for WCAG 2.2 SC 1.4.12 Text Spacing — verify no loss of content or functionality when text spacing overrides are applied. Level AA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# Unit Test Plan — SC 1.4.12: Text Spacing (Level AA)

## Test Objective

No loss of content or functionality must occur when the following text spacing properties are overridden by the user: line height ≥ 1.5em, letter spacing ≥ 0.12em, word spacing ≥ 0.16em, and spacing after paragraphs ≥ 2em. The application must not use fixed-height containers or overflow suppression that would clip or hide text when these spacing values are applied simultaneously.

## Skill Reference

→ [`skills/section-508-compliance/1-4-12-text-spacing/SKILL.md`](../section-508-compliance/1-4-12-text-spacing/SKILL.md)

## Prerequisites

| Item | Requirement |
|---|---|
| Application state | Deployed to test environment; all major page templates accessible |
| Tools — Automated | axe-core 4.x (no direct rule — apply text spacing override then run axe) |
| Tools — Screen Reader | Not required for this criterion |
| Tools — Visual | Steve Faulkner's Text Spacing Bookmarklet (tinyurl.com/wcag21textspacing) or a custom CSS override stylesheet |
| Test data | All major page templates with text content; specifically: forms, cards, navigation, dialogs, data tables, notification banners |

---

## Test Cases

### TC-1: Line Height Override Does Not Clip Text

**Method:** Manual — Text Spacing Bookmarklet
**Platform:** All / Power Pages / PCF

**Steps:**
1. Install and activate the Text Spacing bookmarklet on the target page (bookmarklet injects: `line-height: 1.5em; letter-spacing: 0.12em; word-spacing: 0.16em` and `p { margin-bottom: 2em }`).
2. Alternatively, inject the override via DevTools: add a `<style>` tag to the document with the four spacing overrides.
3. Scroll through the entire page; observe for clipped, hidden, or overlapping text.
4. Focus specifically on fixed-height containers: notification banners, table cells, card components, button labels, badge text.
5. Verify all text is still fully visible after applying overrides.

**Pass Criteria:**
- All text remains fully visible and legible after applying all four text spacing overrides simultaneously.
- No text is clipped, hidden, or overlapping after the overrides.

**Fail Criteria:**
- A notification banner with `height: 40px; overflow: hidden` clips the second line of text when line height increases to 1.5em.
- A card component's description text overflows and is hidden by `overflow: hidden` after word spacing is increased.

---

### TC-2: Letter Spacing Override Does Not Break Layouts or Truncate Text

**Method:** Manual — Text Spacing Bookmarklet
**Platform:** All / Power Pages / PCF

**Steps:**
1. Apply text spacing overrides (same as TC-1).
2. Review navigation menus, button labels, and tab labels for text truncation with ellipsis or hidden overflow.
3. Verify navigation menu items do not truncate after letter spacing increase.
4. Check all single-line text containers (badges, tags, chips) for overflow truncation.
5. Verify button text does not overflow outside button boundaries in a way that obscures it.

**Pass Criteria:**
- Navigation items, button labels, and single-line text containers display fully without truncation after letter spacing override.
- Button containers expand to accommodate wider text, or text wraps gracefully without being hidden.

**Fail Criteria:**
- Navigation item "Dashboard" becomes "Dashboar…" after letter spacing override because the nav item has a fixed max-width with overflow ellipsis.

---

### TC-3: Word Spacing Override Does Not Disrupt Form Field Labels

**Method:** Manual — Text Spacing Bookmarklet
**Platform:** All / Power Pages / PCF

**Steps:**
1. Apply text spacing overrides.
2. Navigate to all forms; inspect field labels, placeholder text, inline help text, and error messages.
3. Verify all label text is fully visible and has not been truncated or clipped.
4. Confirm that labels have not overlapped with their associated input fields due to increased spacing.
5. Verify select dropdown options remain readable when opened after word spacing override.

**Pass Criteria:**
- All form labels and associated elements display correctly with word spacing override applied.
- No label or help text is hidden or clipped.

**Fail Criteria:**
- A two-line label in a fixed-height label container clips the second line after word spacing increase.
- Error message text overflows its container after the word spacing override.

---

### TC-4: Paragraph Spacing Override Does Not Break Section Structure

**Method:** Manual — Text Spacing Bookmarklet
**Platform:** All / Power Pages

**Steps:**
1. Apply text spacing overrides, focusing on the paragraph spacing (`margin-bottom: 2em` on `<p>` elements).
2. Review all long-form content pages, help text sections, and instructional content blocks.
3. Verify that increased paragraph spacing does not push section headings or other elements out of view.
4. Check that accordion panels and collapsible sections do not clip content when paragraphs inside them increase in spacing.
5. Verify modal dialog body content is scrollable rather than clipped when paragraph spacing increases.

**Pass Criteria:**
- Section structure remains intact and all paragraph content is accessible after paragraph spacing override.
- Accordion/dialog content scrolls if it overflows rather than being hidden.

**Fail Criteria:**
- An accordion panel has `max-height: 150px; overflow: hidden` on its content area; after paragraph spacing override, only the first paragraph is visible and the rest is hidden.

---

### TC-5: Text Spacing Override Does Not Break Functional Controls

**Method:** Manual — Functional Test
**Platform:** All / PCF / Power Pages

**Steps:**
1. Apply text spacing overrides.
2. Activate all interactive controls: dropdowns, date pickers, combo boxes, custom select menus.
3. Verify dropdown option lists display correctly with increased spacing.
4. Confirm date picker calendar cells show dates without overlap after line height increase.
5. Test the full form submission flow with text spacing active; confirm no functionality is lost.

**Pass Criteria:**
- All interactive controls remain fully functional with text spacing overrides active.
- Date picker, dropdown, and combo box options are readable and selectable.

**Fail Criteria:**
- Date picker day cells overlap each other when line height increases to 1.5em.
- Dropdown option list items are clipped due to fixed `line-height: 1` on option elements.

---

## Automated Test Pattern

```tsx
// jest — 1.4.12 Text Spacing: inject spacing overrides and check for overflow
import { render } from '@testing-library/react';
import { FormPage } from './FormPage';

it('no elements have inline overflow:hidden combined with fixed height (1.4.12)', () => {
  const { container } = render(<FormPage />);
  const allElements = container.querySelectorAll('*');
  const potentialClippers: Element[] = [];

  allElements.forEach((el) => {
    const style = el.getAttribute('style') || '';
    // Detect inline styles that combine fixed height with overflow:hidden — a text spacing failure pattern
    if (style.includes('overflow: hidden') || style.includes('overflow:hidden')) {
      if (style.match(/(?<![min-|max-])height:\s*\d+px/)) {
        potentialClippers.push(el);
      }
    }
  });

  // Text-bearing elements should not have this combination inline
  expect(potentialClippers.length).toBe(0);
});

it('notification/banner components use min-height not fixed height', () => {
  const { container } = render(<FormPage />);
  const banners = container.querySelectorAll(
    '[role="alert"], [role="status"], .notification, [class*="banner"], [class*="toast"]'
  );
  banners.forEach((banner) => {
    const inlineStyle = banner.getAttribute('style') || '';
    expect(inlineStyle).not.toMatch(/(?<![min-|max-])height:\s*\d+px/);
  });
});
```

---

## Acceptance Criteria Summary

| TC ID | Title | Method | Pass | Fail |
|---|---|---|---|---|
| TC-1 | Line Height Override Does Not Clip Text | Manual — Bookmarklet | [ ] | [ ] |
| TC-2 | Letter Spacing Override Does Not Truncate Labels | Manual — Bookmarklet | [ ] | [ ] |
| TC-3 | Word Spacing Override Does Not Disrupt Form Labels | Manual — Bookmarklet | [ ] | [ ] |
| TC-4 | Paragraph Spacing Override Does Not Break Sections | Manual — Bookmarklet | [ ] | [ ] |
| TC-5 | Text Spacing Override Does Not Break Functional Controls | Manual — Functional | [ ] | [ ] |

---

## Common Failure Patterns — Power Platform

- **Canvas Apps:** Canvas App Label controls use fixed-height layout containers that do not expand when text spacing is increased. This is an inherent platform limitation; the Canvas App rendering engine does not respond to browser CSS overrides for text spacing. Document as a platform limitation.
- **Model-Driven / Power Pages:** Fluent UI components generally handle text spacing overrides well, but third-party portal theme CSS often uses fixed `height` with `overflow: hidden` on notification bars, hero sections, and card descriptions — audit all custom theme CSS for this pattern.
- **PCF / React:** PCF components with fixed-height cell containers (e.g., a list view with `height: 36px` on list rows) will clip text when line height increases; replace with `min-height: 36px` and `height: auto`.

---

## Remediation on Failure

- Replace all `height: Npx; overflow: hidden` combinations on text-bearing elements with `min-height: Npx; overflow: visible` (or `overflow: auto` for scroll containers) (technique C36).
- Replace fixed `line-height` values with unitless or `em`-based values that scale with text spacing overrides (technique C35).
- For badge, chip, and tag components with fixed widths, switch to `min-width` so the element expands when letter or word spacing increases (technique C36).
- Add the Text Spacing bookmarklet test to the pre-release accessibility checklist; run it on every new component and page template before release.
