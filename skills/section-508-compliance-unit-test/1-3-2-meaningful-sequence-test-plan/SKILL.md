---
name: 1-3-2-meaningful-sequence-test-plan
description: Unit test plan for WCAG 2.2 SC 1.3.2 Meaningful Sequence — verify that reading order in the DOM matches the intended visual sequence. Level A.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# Unit Test Plan — SC 1.3.2: Meaningful Sequence (Level A)

## Test Objective

When the sequence in which content is presented affects its meaning, the correct reading sequence must be determinable from the DOM order alone, independent of CSS layout. CSS properties such as `order`, `flex-direction: row-reverse`, and absolute/grid positioning must not create a discrepancy between visual and programmatic reading order.

## Skill Reference

→ [`skills/section-508-compliance/1-3-2-meaningful-sequence/SKILL.md`](../section-508-compliance/1-3-2-meaningful-sequence/SKILL.md)

## Prerequisites

| Item | Requirement |
|---|---|
| Application state | Deployed to test environment with representative multi-column layouts, wizard/stepper flows, and card grids |
| Tools — Automated | axe-core 4.x (limited coverage — primarily manual) |
| Tools — Screen Reader | NVDA + Firefox or JAWS + Chrome (Windows); VoiceOver + Safari (macOS/iOS) |
| Tools — Visual | Browser DevTools (Chrome/Edge) — disable CSS and review linearized DOM order |
| Test data | Pages with: multi-column layouts, CSS Grid or Flexbox with `order` property, wizard/stepper with numbered steps, sidebar + main content layout |

---

## Test Cases

### TC-1: DOM Order Matches Visual Reading Order on Multi-Column Pages

**Method:** Manual
**Platform:** All / Power Pages / PCF

**Steps:**
1. Open the target multi-column page in Chrome DevTools.
2. In the Elements panel, disable all CSS (Rendering tab > Emulate CSS media: print, or use the DevTools CSS override to set `display:block` on flex/grid containers).
3. Observe the linearized text flow; confirm the sequence (left column → right column or top → bottom) matches the intended reading order established by the visual design.
4. Activate NVDA in browse mode; arrow through all content and confirm the spoken sequence aligns with the intended meaning (e.g., a step-by-step article reads step 1 → 2 → 3, not step 1 → step 3 → step 2).

**Pass Criteria:**
- DOM source order produces a logical and meaningful reading sequence when CSS is removed.
- Screen reader navigation order matches the intended content sequence.

**Fail Criteria:**
- After disabling CSS, content appears in an order that changes its meaning (e.g., an answer appears before its question, a form label appears after its input).
- Screen reader reads content in a sequence that contradicts the design intent.

---

### TC-2: CSS `order` Property Does Not Create Meaningful Reordering

**Method:** Manual
**Platform:** PCF / Power Pages

**Steps:**
1. In DevTools, search the computed styles for any element using the `order` CSS property (non-zero value).
2. For each such element, determine whether its visual position differs from its DOM source position.
3. Evaluate whether the reordering affects meaning (e.g., a price appearing before a product name is meaningful; a decorative badge reordered within a visual group may not be).
4. Tab through the page with keyboard only; verify focus order follows the visual order, not the DOM order when they diverge.

**Pass Criteria:**
- CSS `order` is not used to reposition content that has a meaningful sequence relationship with adjacent content.
- If `order` is used purely for visual decoration, the programmatic sequence remains unaffected.

**Fail Criteria:**
- CSS `order` places a heading after the body text it titles, or an instruction after the field it describes.
- Keyboard tab order (which follows DOM order) contradicts the visual reading sequence in a way that causes confusion.

---

### TC-3: Wizard and Stepper Controls Expose Steps in Correct Sequence

**Method:** Manual + Screen Reader
**Platform:** All / PCF / Power Pages

**Steps:**
1. Navigate to any wizard, multi-step form, or numbered stepper component.
2. Inspect the DOM: confirm step labels and step content are ordered numerically in DOM source (Step 1, Step 2, Step 3…).
3. Verify that a visually reversed or reordered layout (if any) is purely presentational and not load-bearing to comprehension.
4. Activate screen reader; navigate through the stepper steps and confirm they are announced in the correct logical sequence.

**Pass Criteria:**
- Steps appear in DOM order matching their numbered or logical sequence regardless of visual layout.
- Screen reader reads steps in the correct order.

**Fail Criteria:**
- DOM places Step 3 before Step 1 because a CSS grid template-area places it visually after.
- Screen reader announces steps out of order.

---

### TC-4: Sidebar Content Does Not Precede Main Content in DOM

**Method:** Manual
**Platform:** Power Pages / PCF

**Steps:**
1. On pages with a left or right sidebar navigation alongside a main content area, inspect the HTML source order.
2. Confirm the `<main>` content element appears before or logically alongside sidebar content in the DOM (or that `<main>` uses a skip link so users can bypass the sidebar).
3. Disable CSS; verify the reading sequence in linearized form is: page header → (optional skip link) → main content → sidebar → footer.
4. Activate NVDA; arrow continuously from top to bottom; confirm main content is reachable before exhausting all sidebar links.

**Pass Criteria:**
- Main content appears before or is reachable via skip navigation before the sidebar in linearized order.
- Screen reader can reach main content without traversing the entire sidebar first.

**Fail Criteria:**
- Main content is placed after a 40-link sidebar in DOM source order, forcing screen reader users to navigate through all sidebar links to reach primary content.

---

### TC-5: Flex/Grid Reverse Layouts Do Not Invert Meaningful Content Order

**Method:** Manual
**Platform:** PCF / Power Pages

**Steps:**
1. Search the codebase and rendered CSS for `flex-direction: row-reverse`, `flex-direction: column-reverse`, or `grid-auto-flow: dense` usage.
2. For each instance, compare DOM order to visual order and determine if the content has a meaning-dependent sequence.
3. Verify the sequence is not relied upon for comprehension (e.g., a button row visually reversed is acceptable; a narrative reversed is not).
4. Tab through reversed elements; confirm focus order does not contradict reading order.

**Pass Criteria:**
- Any `row-reverse`/`column-reverse` applied only to UI chrome elements (button groups, utility icons) where sequence does not affect meaning.
- Focus order follows the logical sequence even when visual order is reversed.

**Fail Criteria:**
- `column-reverse` applied to a Q&A section renders the answer before the question in focus/reading order.
- Users tabbing through the page encounter logical inconsistencies caused by reverse flex layouts.

---

## Automated Test Pattern

```tsx
// jest-dom DOM order assertion — 1.3.2 Meaningful Sequence
import { render } from '@testing-library/react';
import { WizardStepper } from './WizardStepper';

it('renders wizard steps in correct DOM sequence', () => {
  const { getAllByRole } = render(
    <WizardStepper steps={['Personal Info', 'Address', 'Review', 'Submit']} />
  );
  // Steps should appear in DOM order matching their index
  const stepLabels = getAllByRole('listitem').map((el) => el.textContent?.trim());
  expect(stepLabels).toEqual(['Personal Info', 'Address', 'Review', 'Submit']);
});

it('main content precedes sidebar content in DOM order', () => {
  const { container } = render(<PageLayout />);
  const main = container.querySelector('main');
  const sidebar = container.querySelector('aside');
  if (main && sidebar) {
    // compareDocumentPosition: 4 means sidebar follows main in DOM
    const position = main.compareDocumentPosition(sidebar);
    expect(position & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  }
});
```

---

## Acceptance Criteria Summary

| TC ID | Title | Method | Pass | Fail |
|---|---|---|---|---|
| TC-1 | DOM Order Matches Visual Reading Order | Manual | [ ] | [ ] |
| TC-2 | CSS `order` Property Does Not Create Meaningful Reordering | Manual | [ ] | [ ] |
| TC-3 | Wizard/Stepper Controls Expose Steps in Correct Sequence | Manual + Screen Reader | [ ] | [ ] |
| TC-4 | Sidebar Content Does Not Precede Main Content in DOM | Manual | [ ] | [ ] |
| TC-5 | Flex/Grid Reverse Layouts Do Not Invert Meaningful Content | Manual | [ ] | [ ] |

---

## Common Failure Patterns — Power Platform

- **Canvas Apps:** Canvas Apps render controls in a Z-index and position-based layout that does not necessarily match the visual order. Tab order must be manually configured via the `TabIndex` property; developers often set `TabIndex` values inconsistently with visual layout.
- **Model-Driven / Power Pages:** Liquid templates may push sidebar includes before the main content block for caching reasons, creating a DOM order that contradicts visual layout. Inspect rendered HTML, not the template source.
- **PCF / React:** Flexbox components using `order` or `row-reverse` for responsive design can inadvertently create meaningful sequence violations; audit all responsive breakpoints, not just the desktop view.

---

## Remediation on Failure

- Reorder DOM source to match the intended reading sequence rather than relying on CSS to reposition content (technique C27).
- Replace CSS `order` on meaningful content with DOM reordering; reserve `order` for purely visual adjustments to decorative elements.
- For Canvas Apps, set `TabIndex` properties in sequential numerical order that matches visual reading sequence from top-left to bottom-right.
- Add a "Skip to main content" link as the first focusable element when sidebar content precedes main content in DOM order (technique G1).
