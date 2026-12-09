---
name: 1-4-1-use-of-color-test-plan
description: Unit test plan for WCAG 2.2 SC 1.4.1 Use of Color — verify that color is never the sole visual means of conveying information, indicating an action, or distinguishing a visual element. Level A.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# Unit Test Plan — SC 1.4.1: Use of Color (Level A)

## Test Objective

Color must not be the only visual mechanism used to convey information, prompt a response, indicate an action, or distinguish an element. Every color-coded signal must have an additional non-color indicator (text, pattern, icon, shape, or border) that communicates the same information to users who cannot perceive color differences.

## Skill Reference

→ [`skills/section-508-compliance/1-4-1-use-of-color/SKILL.md`](../section-508-compliance/1-4-1-use-of-color/SKILL.md)

## Prerequisites

| Item | Requirement |
|---|---|
| Application state | Deployed to test environment with representative content including forms, status indicators, charts, and data tables |
| Tools — Automated | axe-core 4.x (limited — `color-contrast` gives partial coverage only); manual inspection is primary method |
| Tools — Screen Reader | NVDA + Firefox (Windows); VoiceOver + Safari (macOS) |
| Tools — Visual | Chrome DevTools Rendering > Emulate vision deficiencies (Deuteranopia, Protanopia, Achromatopsia); Colour Contrast Analyser (TPGi) |
| Test data | Pages with: required field markers, inline validation errors, status badges (active/inactive/pending), data charts with multiple series, hyperlinks within body text |

---

## Test Cases

### TC-1: Required Field Indicators Use More Than Color

**Method:** Manual + Visual Simulation
**Platform:** All / Power Pages / Model-Driven / Canvas App

**Steps:**
1. Navigate to a form with required and optional fields.
2. Enable Deuteranopia simulation in Chrome DevTools (Rendering > Emulate vision deficiencies > Deuteranopia).
3. Verify that required fields are still distinguishable from optional fields when the red color is indistinguishable — look for a text label ("required"), an asterisk symbol, a typographic indicator, or an icon.
4. Enable Achromatopsia (full grayscale); repeat the verification.
5. Confirm `aria-required="true"` is also present so the distinction is available to screen reader users.

**Pass Criteria:**
- Required fields are distinguished from optional fields by a non-color indicator (asterisk, text "required", bold label, or similar) that remains visible under all color vision simulations.
- `aria-required="true"` supplements the visual indicator.

**Fail Criteria:**
- Required fields are indicated only by a red label or red asterisk that is indistinguishable from non-required fields in grayscale or under color-vision deficiency simulation.

---

### TC-2: Inline Validation Error States Use More Than a Color Change

**Method:** Manual + Visual Simulation
**Platform:** All / Power Pages / Canvas App / PCF

**Steps:**
1. Submit a form with invalid data to trigger inline validation errors.
2. Enable Deuteranopia simulation; examine each error state: look for non-color indicators such as an error icon, "Error" text, an underline, a border-style change, or inline error message text beneath the field.
3. Verify that success states (green check marks) are also distinguishable by shape or text, not color alone.
4. Activate NVDA; confirm error fields are announced as invalid with an associated error message.

**Pass Criteria:**
- Validation error state is indicated by at least one non-color mechanism: an error icon, inline error text, or a border-style change (dashed vs. solid).
- Programmatic error state (`aria-invalid="true"`) is present.

**Fail Criteria:**
- Error state indicated only by a red border color change — no icon, no text, no border-style change.
- Success state indicated only by a green background.

---

### TC-3: Status Badges and Labels Use More Than Color

**Method:** Manual + Visual Simulation
**Platform:** All / Model-Driven / Power Pages / PCF

**Steps:**
1. Locate all status indicators (Active/Inactive, Approved/Rejected/Pending, Online/Offline badges).
2. Enable Protanopia and Deuteranopia simulations.
3. Verify each status badge includes a text label (the status word itself) or a unique icon/pattern in addition to its color.
4. Confirm a badge using only a colored dot (e.g., green dot = active, red dot = inactive) fails unless accompanied by text.

**Pass Criteria:**
- Every status indicator includes the status text or a unique non-color differentiator (distinct icon shape or pattern per status).

**Fail Criteria:**
- Status is communicated only by a colored dot or badge background with no text label or icon.
- All status dots appear identical under Deuteranopia simulation.

---

### TC-4: Chart and Graph Data Series Use More Than Color to Differentiate

**Method:** Manual + Visual Simulation
**Platform:** All / Power Pages / PCF

**Steps:**
1. Locate all charts, graphs, and data visualizations.
2. Enable Deuteranopia or Protanopia simulation; identify whether data series remain distinguishable.
3. Verify that each data series uses at least one non-color differentiator: distinct line patterns (dashed, dotted, solid), distinct point markers (circle, square, triangle), fill patterns (hatching vs. solid), or direct data labels on series.
4. Verify the chart legend uses text labels alongside the color swatches.

**Pass Criteria:**
- Each data series is distinguishable under color-vision deficiency simulation via pattern, shape, or label.
- Chart legend includes text labels (not color-only legend items).

**Fail Criteria:**
- A pie chart with four segments uses only different colors to differentiate segments with no patterns, labels, or other non-color cue.
- All series in a line chart appear as identical gray lines under grayscale simulation.

---

### TC-5: Links Within Body Text Are Distinguished from Non-Link Text

**Method:** Manual + Visual Simulation
**Platform:** All / Power Pages

**Steps:**
1. Identify inline hyperlinks within paragraphs of body text.
2. Enable Deuteranopia simulation; verify links are distinguishable from surrounding non-link text without relying solely on color.
3. Check for non-color differentiators: underline, bold weight, italic, or other typographic treatment.
4. Confirm that removing the color difference (grayscale) still leaves a visible distinction between link and non-link text.

**Pass Criteria:**
- Links within body text are distinguished from adjacent non-link text by underline or another non-color typographic style, in addition to color.

**Fail Criteria:**
- Links differ from body text only by blue color; when viewed in grayscale they are indistinguishable from regular text.
- CSS `text-decoration: none` is applied to body links with no alternative non-color indicator.

---

## Automated Test Pattern

```tsx
// jest — 1.4.1 Use of Color: verify non-color indicators are present on error states
import { render, fireEvent, screen } from '@testing-library/react';
import { LoginForm } from './LoginForm';

it('displays error icon or text alongside color change on validation failure (1.4.1)', async () => {
  render(<LoginForm />);
  fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

  // Error message text must be present — not just a color class
  const errorMessage = await screen.findByRole('alert');
  expect(errorMessage).toBeInTheDocument();
  expect(errorMessage.textContent?.trim().length).toBeGreaterThan(0);

  // Input must have aria-invalid to expose error state to AT
  const emailInput = screen.getByLabelText(/email/i);
  expect(emailInput).toHaveAttribute('aria-invalid', 'true');
});

it('required field uses aria-required in addition to visual marker', () => {
  const { container } = render(<LoginForm />);
  const required = container.querySelectorAll('[aria-required="true"], [required]');
  expect(required.length).toBeGreaterThan(0);
});
```

---

## Acceptance Criteria Summary

| TC ID | Title | Method | Pass | Fail |
|---|---|---|---|---|
| TC-1 | Required Field Indicators Use More Than Color | Manual + Simulation | [ ] | [ ] |
| TC-2 | Inline Validation Error States Use More Than Color | Manual + Simulation | [ ] | [ ] |
| TC-3 | Status Badges and Labels Use More Than Color | Manual + Simulation | [ ] | [ ] |
| TC-4 | Chart Data Series Use More Than Color to Differentiate | Manual + Simulation | [ ] | [ ] |
| TC-5 | Links Within Body Text Distinguished from Non-Link Text | Manual + Simulation | [ ] | [ ] |

---

## Common Failure Patterns — Power Platform

- **Canvas Apps:** Canvas App validation feedback often uses only a color change on a Label control (red text for errors); no icon or "Error:" prefix is added. Implement an error icon PCF component or prefix error messages with "Error: " in the label text.
- **Model-Driven / Power Pages:** Dataverse required field asterisks are red-only in many default themes; however, the asterisk symbol itself is a non-color indicator, so this passes if the asterisk is visible under grayscale — verify the asterisk is not suppressed by CSS.
- **PCF / React:** Fluent UI `MessageBar` (error type) uses red color and an error icon, which meets the criterion. Custom badge components built without Fluent UI may use only CSS background-color; add a text label or icon alongside.

---

## Remediation on Failure

- Add a non-color indicator to every color-coded state: use an error icon alongside red borders (technique G14, G111), include status text inside status badges, and use distinct line/marker patterns in charts (technique G111).
- Ensure inline validation error messages are visible as text beneath the field, not only as a color-change on the field border (technique G83).
- For inline hyperlinks with `text-decoration: none`, either restore the default underline or add another visible non-color style that differentiates links from body text (technique G183, C15).
- In Canvas Apps, prefix all error label text with "Error: " or add an error icon SVG alongside the error label to provide a non-color signal.
