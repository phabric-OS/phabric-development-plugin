---
name: 1-4-6-contrast-enhanced-test-plan
description: Unit test plan for WCAG 2.2 SC 1.4.6 Contrast (Enhanced) — verify text and images of text meet 7:1 contrast ratio for normal text and 4.5:1 for large text. Level AAA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# Unit Test Plan — SC 1.4.6: Contrast (Enhanced) (Level AAA)

## Test Objective

All text and images of text must achieve a minimum contrast ratio of 7:1 against their background for normal-sized text, and 4.5:1 for large text (at least 24px regular weight, or 18.67px bold). This is the AAA-level counterpart to SC 1.4.3 and applies the highest contrast threshold to support users with severe low vision.

## Skill Reference

→ [`skills/section-508-compliance/1-4-6-contrast-enhanced/SKILL.md`](../section-508-compliance/1-4-6-contrast-enhanced/SKILL.md)

## Prerequisites

| Item | Requirement |
|---|---|
| Application state | Deployed to test environment with final theme/branding applied |
| Tools — Automated | axe-core 4.x with AAA rules enabled (`color-contrast-enhanced` rule) |
| Tools — Screen Reader | Not required for this criterion — visual measurement only |
| Tools — Visual | Colour Contrast Analyser desktop tool (TPGi); WebAIM Contrast Checker |
| Test data | Same as SC 1.4.3 — all text-bearing pages with final colors applied |

---

## Test Cases

### TC-1: Body Text Meets 7:1 Enhanced Contrast Ratio

**Method:** Automated + Manual
**Platform:** All / Power Pages / PCF

**Steps:**
1. Run axe-core with `color-contrast-enhanced` rule enabled (this rule applies the 7:1 threshold for normal text).
2. For any text elements on image or gradient backgrounds, use the Colour Contrast Analyser to measure foreground/background ratios manually.
3. Verify all body text (normal weight, under 24px) achieves ≥ 7:1 contrast against its background.
4. Common fail case: Fluent UI default text `#323130` on white = 13.4:1 (pass), but secondary/muted text `#605e5c` on white = 5.74:1 (AA pass but AAA fail at 7:1 threshold).

**Pass Criteria:**
- All body text has a contrast ratio of ≥ 7:1 against its background.

**Fail Criteria:**
- Secondary/muted text using medium-gray colors falls between 4.5:1 and 7:1 — passes SC 1.4.3 but fails this criterion.
- axe `color-contrast-enhanced` rule reports violations.

---

### TC-2: Large Text Meets 4.5:1 Enhanced Contrast Ratio

**Method:** Automated + Manual
**Platform:** All / Power Pages / PCF

**Steps:**
1. Identify all large text (≥ 24px normal weight, ≥ 18.67px bold).
2. Run axe-core with `color-contrast-enhanced` enabled; the tool applies 4.5:1 for large text automatically.
3. Manually measure large headings with Colour Contrast Analyser.
4. Note: Fluent UI heading colors generally pass — the risk area is themed or custom-colored headings in Power Pages templates.

**Pass Criteria:**
- All large text achieves ≥ 4.5:1 contrast against its background.

**Fail Criteria:**
- A large decorative heading in a brand color (e.g., a medium blue) achieves only 3.5:1 — passes SC 1.4.3 at the 3:1 large-text threshold but fails this 4.5:1 enhanced threshold.

---

### TC-3: Button and Interactive Control Text Meets 7:1

**Method:** Automated + Manual
**Platform:** All / Canvas App / Power Pages / PCF

**Steps:**
1. Run axe-core `color-contrast-enhanced` on all pages with interactive controls.
2. Inspect primary, secondary, ghost, and destructive button variants.
3. Measure contrast ratio with Colour Contrast Analyser for each variant.
4. Note: Fluent UI `#0078d4` (primary blue) on white = 4.54:1 — passes SC 1.4.3 (AA) but FAILS this SC 1.4.6 (AAA) 7:1 threshold for normal button label text.
5. Document the gap if the platform's default theme inherently cannot meet this threshold.

**Pass Criteria:**
- All enabled button label text achieves ≥ 7:1 (or ≥ 4.5:1 if label text qualifies as large text).

**Fail Criteria:**
- White text on `#0078d4` button background = 4.54:1 — fails the 7:1 AAA threshold.
- Any button variant with label contrast below 7:1 for normal-sized text.

---

### TC-4: Placeholder and Helper Text Meets 7:1

**Method:** Manual — Colour Contrast Analyser
**Platform:** All / Power Pages / PCF

**Steps:**
1. Inspect all form fields with placeholder text using DevTools to extract the `::placeholder` color.
2. Measure the contrast ratio between placeholder text and the input background using Colour Contrast Analyser.
3. Verify ≥ 7:1 for placeholder text.
4. Note: standard light gray placeholder (`#767676` on white = 4.54:1) passes SC 1.4.3 but fails this 7:1 threshold. Only `#595959` or darker on white achieves 7:1.

**Pass Criteria:**
- Placeholder text achieves ≥ 7:1 contrast against the input field background.

**Fail Criteria:**
- `#767676` placeholder on white = 4.54:1 — passes AA but fails AAA 7:1 threshold.

---

### TC-5: Link Text in Body Content Meets 7:1

**Method:** Automated + Manual
**Platform:** All / Power Pages

**Steps:**
1. Run axe-core `color-contrast-enhanced` on pages with inline links.
2. Measure link text color contrast against the background.
3. Verify both the default link state and visited link state meet 7:1.
4. Check link contrast in hover state as well (hover state applies SC 1.4.3 minimum; at AAA level verify ≥ 7:1 in hover too for full compliance).

**Pass Criteria:**
- Link text (default and visited states) meets ≥ 7:1 contrast against page background.

**Fail Criteria:**
- Default link color `#0078d4` on white = 4.54:1 — passes AA but fails AAA.

---

## Automated Test Pattern

```tsx
// axe-core automated scan — 1.4.6 Contrast (Enhanced) — AAA rules
import { axe, toHaveNoViolations } from 'jest-axe';
import { render } from '@testing-library/react';
import { ArticlePage } from './ArticlePage';

expect.extend(toHaveNoViolations);

it('passes axe color-contrast-enhanced AAA check (1.4.6)', async () => {
  const { container } = render(<ArticlePage />);
  const results = await axe(container, {
    // Run AAA-level rules
    runOnly: {
      type: 'tag',
      values: ['wcag2aaa', 'wcag22aaa'],
    },
    rules: {
      'color-contrast-enhanced': { enabled: true },
    },
  });
  expect(results).toHaveNoViolations();
});
```

---

## Acceptance Criteria Summary

| TC ID | Title | Method | Pass | Fail |
|---|---|---|---|---|
| TC-1 | Body Text Meets 7:1 Enhanced Contrast Ratio | Automated + Manual | [ ] | [ ] |
| TC-2 | Large Text Meets 4.5:1 Enhanced Contrast Ratio | Automated + Manual | [ ] | [ ] |
| TC-3 | Button and Interactive Control Text Meets 7:1 | Automated + Manual | [ ] | [ ] |
| TC-4 | Placeholder and Helper Text Meets 7:1 | Manual | [ ] | [ ] |
| TC-5 | Link Text Meets 7:1 Enhanced Ratio | Automated + Manual | [ ] | [ ] |

---

## Common Failure Patterns — Power Platform

- **Canvas Apps:** The default Canvas App theme uses `#0078d4` for primary interactive elements — this is a known AAA failure at 4.54:1 on white. Achieving 7:1 on white requires a darker blue such as `#004578` (dark theme blue, approximately 10.3:1).
- **Model-Driven / Power Pages:** Fluent UI's full component library uses `#0078d4` as its primary brand color — virtually all interactive elements will fail the 7:1 AAA threshold. This criterion is AAA and is not required for Section 508 compliance; document as a known deviation for AAA audits.
- **PCF / React:** Secondary text and metadata labels frequently use `#605e5c` (Fluent UI neutral tertiary) which achieves approximately 5.74:1 — passes AA but fails AAA. Darken to `#444` or `#3b3a39` for AAA compliance.

---

## Remediation on Failure

- Darken all text colors to achieve 7:1 for normal text; for body text, `#1b1a19` on white = approximately 18:1, `#323130` = 13.4:1, and `#595959` = 7.0:1 (minimum AAA pass on white).
- For interactive elements using branded colors that cannot be darkened without brand approval, document the AAA exception and confirm the element meets the AA 4.5:1 threshold (SC 1.4.3) at minimum.
- Use the WebAIM Contrast Checker or Colour Contrast Analyser to select the darkest acceptable shade of each brand color that achieves 7:1 against the page background.
- Note: SC 1.4.6 is AAA level — it is not required for Section 508 compliance. Treat failures as advisory unless AAA conformance is explicitly required by the contract or policy.
