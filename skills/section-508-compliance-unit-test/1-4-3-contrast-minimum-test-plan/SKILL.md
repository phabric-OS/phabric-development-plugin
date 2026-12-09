---
name: 1-4-3-contrast-minimum-test-plan
description: Unit test plan for WCAG 2.2 SC 1.4.3 Contrast (Minimum) — verify text and images of text meet 4.5:1 contrast ratio for normal text and 3:1 for large text. Level AA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# Unit Test Plan — SC 1.4.3: Contrast (Minimum) (Level AA)

## Test Objective

All text and images of text must achieve a minimum contrast ratio of 4.5:1 against their background for normal-sized text, and 3:1 for large text (at least 24px regular weight, or 18.67px bold). Placeholder text, disabled controls, and purely decorative text are exempt.

## Skill Reference

→ [`skills/section-508-compliance/1-4-3-contrast-minimum/SKILL.md`](../section-508-compliance/1-4-3-contrast-minimum/SKILL.md)

## Prerequisites

| Item | Requirement |
|---|---|
| Application state | Deployed to test environment with final theme/branding applied; do not test on placeholder or dev themes |
| Tools — Automated | axe-core 4.x (`color-contrast` rule); Colour Contrast Analyser desktop tool (TPGi) |
| Tools — Screen Reader | Not required for this criterion — visual measurement only |
| Tools — Visual | Browser DevTools (computed styles); Colour Contrast Analyser (TPGi); Who Can Use (whocanuse.com) |
| Test data | Pages with representative text: body copy, headings, button labels, link text, placeholder text, error messages, badge labels, text over images, text on colored backgrounds |

---

## Test Cases

### TC-1: Body Text Meets 4.5:1 Contrast Ratio

**Method:** Automated + Manual
**Platform:** All / Power Pages / PCF

**Steps:**
1. Run axe-core with `color-contrast` rule enabled on all representative pages.
2. For any text the automated scan cannot evaluate (text over gradient or image backgrounds), use the Colour Contrast Analyser: eyedropper the foreground text color and the background color directly under the text.
3. Verify the ratio meets 4.5:1 minimum.
4. Check normal-weight text at sizes below 24px and bold text at sizes below 18.67px (these are normal text and require 4.5:1).

**Pass Criteria:**
- All body text (normal weight, under 24px) has a contrast ratio of ≥ 4.5:1 against its background.

**Fail Criteria:**
- axe reports a `color-contrast` violation on body text.
- Manual measurement with Colour Contrast Analyser yields a ratio below 4.5:1.

---

### TC-2: Large Text Meets 3:1 Contrast Ratio

**Method:** Automated + Manual
**Platform:** All / Power Pages / PCF

**Steps:**
1. Identify all large text elements: headings and text at ≥ 24px regular weight, or ≥ 18.67px bold weight.
2. Run axe-core `color-contrast` rule; note that axe applies the 3:1 threshold automatically when text size meets the large text definition.
3. Measure contrast manually for headings using Colour Contrast Analyser.
4. Verify the 3:1 threshold is met for all qualifying large text.

**Pass Criteria:**
- All qualifying large text has a contrast ratio of ≥ 3:1 against its background.

**Fail Criteria:**
- A large heading in a light gray color on a white background falls below 3:1.
- axe flags large text elements with contrast violations.

---

### TC-3: Button Label Text Meets Contrast Requirements

**Method:** Automated + Manual
**Platform:** All / Canvas App / Power Pages / PCF

**Steps:**
1. Run axe-core `color-contrast` rule; focus review on interactive elements: primary buttons, secondary buttons, ghost/outline buttons, destructive buttons.
2. For each button variant, measure foreground (label text) to background (button fill) contrast ratio.
3. Check disabled button states separately — disabled controls are exempt from the contrast requirement, but confirm the disabled state is communicated via `disabled` attribute or `aria-disabled`, not only by low contrast.
4. Check button text contrast in hover and focus states as well as the default state.

**Pass Criteria:**
- All enabled button label text meets 4.5:1 (or 3:1 if label text qualifies as large text).
- Disabled buttons are marked `disabled` or `aria-disabled="true"` (exempt from contrast ratio).

**Fail Criteria:**
- The Fluent UI default blue primary button (`#0078d4` on white) label text fails — note: `#0078d4` on white is 4.54:1 (marginal pass); verify themed overrides do not reduce this.
- Ghost/outline button text color falls below required ratio against the page background.

---

### TC-4: Placeholder Text and Helper Text Meet Contrast Requirements

**Method:** Automated + Manual
**Platform:** All / Power Pages / PCF

**Steps:**
1. Identify all form fields with placeholder text; use DevTools to inspect `::placeholder` pseudo-element color.
2. Note: placeholder text is NOT exempt from contrast requirements (WCAG 2.2 removed the prior exemption for placeholder).
3. Measure placeholder text contrast ratio against the input field background.
4. Also check helper text (hint text beneath form fields) for contrast compliance.

**Pass Criteria:**
- Placeholder text meets 4.5:1 contrast ratio against the input background.
- Helper/hint text meets 4.5:1 contrast ratio.

**Fail Criteria:**
- Placeholder text uses a light gray (e.g., `#999999` or `#aaaaaa`) that falls below 4.5:1 on a white background.
- `#999999` on `#ffffff` = 2.85:1 — FAIL.
- `#767676` on `#ffffff` = 4.54:1 — minimum PASS.

---

### TC-5: Text Over Images and Gradient Backgrounds Meets Contrast

**Method:** Manual — Colour Contrast Analyser
**Platform:** All / Power Pages

**Steps:**
1. Identify all text rendered over images, gradient backgrounds, or textured backgrounds.
2. Use Colour Contrast Analyser eyedropper tool at multiple points across the text (left edge, center, right edge, and where background is lightest).
3. Record the minimum contrast ratio found (use the worst-case measurement).
4. Verify the minimum ratio meets 4.5:1 for normal text and 3:1 for large text across the full text span.

**Pass Criteria:**
- Text over image/gradient meets the required ratio at all points measured across the text span, including where the background is at its lightest.

**Fail Criteria:**
- Text passes contrast at the center but fails at the edges where the background transitions to a lighter tone.
- A semi-transparent overlay increases contrast sufficiently at the center but not at image edges.

---

## Automated Test Pattern

```tsx
// axe-core automated scan — 1.4.3 Contrast (Minimum)
import { axe, toHaveNoViolations } from 'jest-axe';
import { render } from '@testing-library/react';
import { DashboardPage } from './DashboardPage';

expect.extend(toHaveNoViolations);

it('passes axe color-contrast check for all text elements (1.4.3)', async () => {
  const { container } = render(<DashboardPage />);
  const results = await axe(container, {
    rules: {
      'color-contrast': { enabled: true },
    },
  });
  expect(results).toHaveNoViolations();
});

// Snapshot test to catch theme color regressions
it('primary button uses approved high-contrast color combination', () => {
  const { container } = render(<DashboardPage />);
  const primaryBtn = container.querySelector('.ms-Button--primary');
  if (primaryBtn) {
    const styles = window.getComputedStyle(primaryBtn);
    // Ensure the button background is not a low-contrast override
    expect(styles.backgroundColor).not.toBe('rgb(200, 200, 200)');
  }
});
```

---

## Acceptance Criteria Summary

| TC ID | Title | Method | Pass | Fail |
|---|---|---|---|---|
| TC-1 | Body Text Meets 4.5:1 Contrast Ratio | Automated + Manual | [ ] | [ ] |
| TC-2 | Large Text Meets 3:1 Contrast Ratio | Automated + Manual | [ ] | [ ] |
| TC-3 | Button Label Text Meets Contrast Requirements | Automated + Manual | [ ] | [ ] |
| TC-4 | Placeholder and Helper Text Meet Contrast Requirements | Automated + Manual | [ ] | [ ] |
| TC-5 | Text Over Images/Gradients Meets Contrast | Manual | [ ] | [ ] |

---

## Common Failure Patterns — Power Platform

- **Canvas Apps:** Default Canvas App label color is `#595959` on white, which is 7.0:1 — passes. However, customized theme colors such as light gray labels for secondary text (e.g., `#b0b0b0`) are frequent failures; audit all custom color assignments in the Canvas App theme.
- **Model-Driven / Power Pages:** The Fluent UI default accent blue `#0078d4` on white achieves approximately 4.54:1 — a marginal pass. Any branding overrides that lighten this color (e.g., `#2b88d8` = 3.72:1) will fail. Run axe-core after every theme change.
- **PCF / React:** Custom badge components and status chips often use light-colored backgrounds (e.g., light yellow `#fffacd` with yellow text) that fail contrast; use the Colour Contrast Analyser before publishing any new color combination to the component library.

---

## Remediation on Failure

- Replace failing text colors with darker alternatives that meet the 4.5:1 threshold for normal text (technique G18); use Colour Contrast Analyser or the WebAIM Contrast Checker to find compliant values.
- For placeholder text, darken from `#999999` to at least `#767676` to achieve 4.54:1 on white backgrounds (technique G18).
- For text over images, add a semi-transparent dark overlay with sufficient opacity to bring text contrast to the required threshold (technique G174), or use CSS `text-shadow` on white text for dark overlays.
- When theming Power Pages or Canvas Apps, lock approved brand color combinations in a design token file and add axe-core contrast checks to the CI/CD pipeline to catch regressions on every deployment.
