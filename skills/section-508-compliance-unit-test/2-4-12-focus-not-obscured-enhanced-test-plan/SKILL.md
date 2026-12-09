---
name: 2-4-12-focus-not-obscured-enhanced-test-plan
description: Unit test plan for WCAG 2.2 SC 2.4.12 Focus Not Obscured (Enhanced) — verify no part of a focused component is hidden by author-created content. Level AAA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# Unit Test Plan — SC 2.4.12: Focus Not Obscured (Enhanced) (Level AAA)

## Test Objective

Verify that when any keyboard-focusable UI component receives focus, it is entirely visible — no portion of it is covered by author-created sticky or fixed-position content. This is a stricter extension of SC 2.4.11 where even partial obscuring constitutes a failure.

## Skill Reference

→ [`skills/section-508-compliance/2-4-12-focus-not-obscured-enhanced/SKILL.md`](../section-508-compliance/2-4-12-focus-not-obscured-enhanced/SKILL.md)

## Prerequisites

| Item | Requirement |
|---|---|
| Application state | Deployed with all sticky/fixed-position elements active; no browser extensions suppressing overlays |
| Tools — Automated | None direct — manual visual measurement required |
| Tools — Screen Reader | NVDA + Firefox or JAWS + Chrome (Windows) |
| Tools — Visual | Browser DevTools (Chrome/Edge) with element bounding rect measurement; keyboard-only navigation session; screen recording for audit trail |
| Test data | Pages with sticky header, sticky footer, cookie consent banner, chat widget; forms with sticky action bar; long scrollable content pages |

---

## Test Cases

### TC-1: Focused Element Is 100% Visible With Sticky Header Present

**Method:** Manual — Visual Measurement  
**Platform:** All / Power Pages / React App Shell

**Steps:**
1. Load a page with a sticky/fixed top navigation bar.
2. Tab through all interactive elements including those that appear immediately below the sticky header.
3. For each focused element, verify its entire bounding rectangle is within the visible viewport area below the sticky header.
4. Use DevTools console: compare `element.getBoundingClientRect().top` with the sticky header's `bottom` value — the focused element's `top` must be ≥ sticky header's `bottom`.

**Pass Criteria:**
- Focused element's `getBoundingClientRect().top` ≥ sticky header's `getBoundingClientRect().bottom` for every focused element.
- No pixel of the focused element (including the focus ring) overlaps the sticky header.

**Fail Criteria:**
- Any portion of the focused element — including just the top border or focus ring — is covered by the sticky header.
- `scroll-padding-top` is set but is 1px or more less than the sticky header height, allowing partial overlap.

---

### TC-2: Focused Element Is 100% Visible With Sticky Footer Present

**Method:** Manual — Visual Measurement  
**Platform:** Power Pages / React App Shell / Model-Driven

**Steps:**
1. Load a page with a sticky/fixed bottom bar or floating action bar.
2. Tab to elements near the bottom of the viewport where the sticky footer may overlap.
3. Verify the focused element's entire bounding rect is above the sticky footer's top edge.
4. Use DevTools: `element.getBoundingClientRect().bottom` must be ≤ `stickyFooter.getBoundingClientRect().top`.

**Pass Criteria:**
- No focused element has any portion covered by the sticky footer.
- `scroll-padding-bottom` equals the full sticky footer height.

**Fail Criteria:**
- Focused element's bottom edge is partially under the sticky footer.
- Even 1px of the focused element or its focus ring is obscured by the footer.

---

### TC-3: Focus Ring Itself Is Fully Visible (Not Partially Clipped)

**Method:** Manual — Visual Inspection  
**Platform:** All

**Steps:**
1. Tab to elements adjacent to sticky content boundaries.
2. Specifically observe the focus ring — not just the element body — for any clipping.
3. In DevTools, verify the focus ring (which may extend beyond the element via `outline-offset`) is also fully unobscured.
4. Check elements at the edge of scrollable containers (not just sticky page-level elements).

**Pass Criteria:**
- The focus ring is fully visible with no portion clipped by any sticky or fixed element.
- `scroll-padding` accounts for the element height plus the `outline-offset` value.

**Fail Criteria:**
- The element body is fully visible but the focus ring at the top edge is clipped by the sticky header.
- `outline-offset` is not factored into `scroll-padding` calculations.

---

### TC-4: No Overlap by Any Fixed-Position Author-Created Content

**Method:** Manual — Comprehensive Audit  
**Platform:** All

**Steps:**
1. Identify all `position: fixed` and `position: sticky` elements on each page: header, footer, sidebar, cookie banner, live chat bubble, help tooltip, notification toast.
2. For each fixed/sticky element, test Tab navigation to elements in the overlap zone.
3. Verify zero pixel overlap between any fixed element and any currently focused element.

**Pass Criteria:**
- All fixed/sticky elements are accounted for with corresponding `scroll-padding` values.
- No focusable element in the page is fully or partially covered by any fixed-position author content when focused.

**Fail Criteria:**
- Any fixed-position element (even a small floating badge) partially obscures a focused element.
- `scroll-padding` accounts for the header but not the cookie banner when both are visible simultaneously.

---

### TC-5: scroll-padding Equals Full Height of All Stacked Sticky Elements

**Method:** Manual — CSS Measurement  
**Platform:** All / Power Pages / React App Shell

**Steps:**
1. Identify all stacked sticky/fixed elements at the top (e.g., system notification bar + site nav bar + secondary subnav bar).
2. Sum the heights of all stacked top elements.
3. Verify `scroll-padding-top` on `html` equals the sum of all stacked top element heights.
4. Repeat for bottom-stacked elements.

**Pass Criteria:**
- `scroll-padding-top` equals the total combined height of all top sticky elements.
- When notification bars appear/disappear, `scroll-padding-top` updates dynamically to match.

**Fail Criteria:**
- `scroll-padding-top` is hardcoded to a single bar's height and does not account for stacked bars.
- `scroll-padding-top` is static and does not update when a notification banner opens.

---

## Automated Test Pattern

```tsx
// SC 2.4.12 — Enhanced obscuring check via bounding rect comparison
import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PageLayout } from './PageLayout';

it('focused element is not overlapped by sticky header', async () => {
  const user = userEvent.setup();
  const { container } = render(<PageLayout />);
  const stickyHeader = container.querySelector('[data-testid="sticky-header"]');
  const interactiveElements = container.querySelectorAll(
    'a[href], button:not([disabled]), input, select, textarea'
  );

  for (const el of Array.from(interactiveElements)) {
    el.focus();
    if (stickyHeader) {
      const headerBottom = stickyHeader.getBoundingClientRect().bottom;
      const elTop = el.getBoundingClientRect().top;
      // Enhanced: zero overlap allowed
      expect(elTop).toBeGreaterThanOrEqual(headerBottom);
    }
  }
});
```

---

## Acceptance Criteria Summary

| TC ID | Title | Method | Pass | Fail |
|---|---|---|---|---|
| TC-1 | Focused Element 100% Visible With Sticky Header | Manual | [ ] | [ ] |
| TC-2 | Focused Element 100% Visible With Sticky Footer | Manual | [ ] | [ ] |
| TC-3 | Focus Ring Itself Is Fully Visible | Manual | [ ] | [ ] |
| TC-4 | No Overlap by Any Fixed-Position Content | Manual (Audit) | [ ] | [ ] |
| TC-5 | scroll-padding Equals Full Stacked Sticky Height | CSS Measurement | [ ] | [ ] |

---

## Common Failure Patterns — Power Platform

- **Canvas Apps:** Overlapping canvas controls can be set to `Z-Index` above interactive controls with no scroll compensation possible in the Canvas model. Redesign screen layouts to prevent any decorative or header control from overlapping interactive controls in the same focus zone.
- **Model-Driven / Power Pages:** Portal sticky navbars combined with an active system message bar (e.g., "Preview mode" or "Cookie consent") create stacked fixed elements. `scroll-padding-top` must be computed as the sum of all active sticky tops, ideally via a JavaScript observer that recalculates on DOM changes.
- **PCF / React:** React toast notification libraries (e.g., react-hot-toast) often appear in `position: fixed` at page corners. Verify toasts do not overlap the currently focused element; if they do, adjust the toast container's position offset.

---

## Remediation on Failure

- Set `scroll-padding-top` dynamically using `ResizeObserver` on the sticky header to always match its current rendered height, including when secondary bars open (Technique C43, enhanced version).
- For stacked sticky elements, use a CSS custom property updated by JavaScript: `document.documentElement.style.setProperty('--scroll-pad-top', totalHeight + 'px')` (Technique C43).
- Add `outline-offset` to the `scroll-padding` calculation: `scroll-padding-top = headerHeight + outlineWidth + outlineOffset` to ensure the focus ring is fully unclipped (Technique C43).
- Treat SC 2.4.12 as the target even when only claiming SC 2.4.11 conformance — the implementation cost difference is minimal and reduces maintenance burden when sticky element heights change.
