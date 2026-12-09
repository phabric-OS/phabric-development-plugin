---
name: 1-1-1-non-text-content-test-plan
description: Unit test plan for WCAG 2.2 SC 1.1.1 Non-text Content — verify all non-text content has a programmatically determinable text alternative. Level A.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# Unit Test Plan — SC 1.1.1: Non-text Content (Level A)

## Test Objective

Every non-text element (images, icon buttons, CAPTCHA, charts, decorative graphics) must expose a text alternative that conveys the same information or function, or be marked as decorative so that assistive technology ignores it.

## Skill Reference

→ [`skills/section-508-compliance/1-1-1-non-text-content/SKILL.md`](../section-508-compliance/1-1-1-non-text-content/SKILL.md)

## Prerequisites

| Item | Requirement |
|---|---|
| Application state | Deployed to test environment with representative content including images, icons, charts, and forms |
| Tools — Automated | axe-core 4.x / axe DevTools browser extension |
| Tools — Screen Reader | NVDA + Firefox or JAWS + Chrome (Windows); VoiceOver + Safari (macOS/iOS) |
| Tools — Visual | Browser DevTools (Chrome/Edge), Accessibility Insights for Web |
| Test data | Pages containing: informative images, decorative images, icon-only buttons, a CAPTCHA or functional control, and a complex chart or diagram |

---

## Test Cases

### TC-1: Informative Images Have Non-Empty Alt Text

**Method:** Automated + Manual
**Platform:** All / Canvas App / Model-Driven / Power Pages / PCF

**Steps:**
1. Run axe-core scan with rule `image-alt` enabled on the target page.
2. Inspect each `<img>` element using DevTools; confirm `alt` attribute is present and non-empty.
3. Activate NVDA (browse mode) and navigate through all images using the `G` key; verify each image is announced with meaningful text.
4. Confirm the announced text describes the purpose or content of the image, not just its filename or generic label.

**Pass Criteria:**
- All informative `<img>` elements have a non-empty `alt` attribute that describes their content or purpose.
- Screen reader announces the alt text without announcing the filename or "image".

**Fail Criteria:**
- Any informative `<img>` has `alt=""`, a missing `alt` attribute, or `alt` containing only whitespace.
- Screen reader skips an informative image or reads a raw filename such as `img_0042.png`.

---

### TC-2: Decorative Images Are Hidden from Assistive Technology

**Method:** Automated + Manual
**Platform:** All / Canvas App / Model-Driven / Power Pages / PCF

**Steps:**
1. Identify all purely decorative images (spacers, background-only graphics, repeated divider icons).
2. Inspect each for `alt=""` (empty string, not absent) or `role="presentation"` / `aria-hidden="true"`.
3. Run NVDA in browse mode; navigate with `G`; verify decorative images are not announced at all.
4. Confirm no axe `image-alt` violation fires on elements correctly hidden.

**Pass Criteria:**
- Decorative images have `alt=""` or `aria-hidden="true"` and are silently skipped by screen readers.

**Fail Criteria:**
- A decorative image is read aloud with its filename or "image" by a screen reader.
- `alt` attribute is absent entirely (axe flags as violation even on decorative images unless `role="presentation"` is present).

---

### TC-3: Icon-Only Buttons Expose a Text Label

**Method:** Automated + Manual
**Platform:** All / PCF / Canvas App

**Steps:**
1. Identify all buttons and interactive controls that display only an icon (no visible text).
2. Run axe-core with `button-name` and `role-img-alt` rules enabled.
3. Inspect each icon button in DevTools; verify it has an `aria-label`, `aria-labelledby` pointing to visible text, or a visually-hidden `<span>`.
4. Tab to each icon button with keyboard only; confirm the screen reader announces a meaningful action label (e.g., "Delete record", "Open filter panel").

**Pass Criteria:**
- Every icon-only button has a programmatically associated name surfaced to the accessibility tree.
- Screen reader announces the button's function, not just "button" or the icon's Unicode character.

**Fail Criteria:**
- Button accessible name is empty, is the icon character (e.g., "✕"), or is a raw image filename.
- axe reports a `button-name` violation.

---

### TC-4: Complex Images and Charts Have Long Descriptions

**Method:** Manual
**Platform:** All / Power Pages / PCF

**Steps:**
1. Locate all charts, infographics, diagrams, and maps on the page.
2. Inspect the element for a short `alt` text plus one of: `aria-describedby` pointing to a visible description, a `<figcaption>`, a linked long description, or `role="img"` with a detailed `aria-label`.
3. Activate VoiceOver (macOS); navigate to each complex image and verify that both the short label and the extended description are reachable.
4. Confirm the extended description conveys all data represented visually (e.g., axis labels, trend data, legend meanings).

**Pass Criteria:**
- Complex images have a short alt text (purpose) and an accessible long description that conveys all information present in the graphic.

**Fail Criteria:**
- Chart's `alt` is generic (e.g., "Sales chart") with no extended description.
- Long description exists in the DOM but is not programmatically associated via `aria-describedby` or equivalent.

---

### TC-5: CAPTCHA Provides an Auditory or Text Alternative

**Method:** Manual
**Platform:** Power Pages

**Steps:**
1. Navigate to any page containing a CAPTCHA challenge.
2. Verify a non-visual alternative is available (audio CAPTCHA button, link to alternative task, or human review path).
3. Confirm the CAPTCHA widget itself has an accessible name identifying it as a security check.
4. Activate NVDA; navigate to the CAPTCHA; verify the user is informed of the alternative method without needing to solve the visual challenge first.

**Pass Criteria:**
- An auditory CAPTCHA or non-visual alternative is reachable from the CAPTCHA widget via keyboard.
- The CAPTCHA region is labelled so users understand its purpose before attempting it.

**Fail Criteria:**
- No alternative to the visual CAPTCHA is provided.
- The alternative mechanism is not reachable via keyboard.

---

## Automated Test Pattern

```tsx
// axe-core automated scan — 1.1.1 Non-text Content
import { axe, toHaveNoViolations } from 'jest-axe';
import { render } from '@testing-library/react';
import { ImageCard } from './ImageCard';

expect.extend(toHaveNoViolations);

it('passes axe accessibility check for non-text content (1.1.1)', async () => {
  const { container } = render(
    <ImageCard
      src="/assets/quarterly-report.png"
      alt="Bar chart showing Q1–Q4 revenue growth of 12% year-over-year"
    />
  );
  const results = await axe(container, {
    rules: {
      'image-alt': { enabled: true },
      'input-image-alt': { enabled: true },
      'area-alt': { enabled: true },
      'role-img-alt': { enabled: true },
      'button-name': { enabled: true },
    },
  });
  expect(results).toHaveNoViolations();
});

it('treats decorative images as presentational', async () => {
  const { container } = render(
    <img src="/assets/divider.png" alt="" role="presentation" />
  );
  const results = await axe(container, {
    rules: { 'image-alt': { enabled: true } },
  });
  expect(results).toHaveNoViolations();
});
```

---

## Acceptance Criteria Summary

| TC ID | Title | Method | Pass | Fail |
|---|---|---|---|---|
| TC-1 | Informative Images Have Non-Empty Alt Text | Automated + Manual | [ ] | [ ] |
| TC-2 | Decorative Images Are Hidden from AT | Automated + Manual | [ ] | [ ] |
| TC-3 | Icon-Only Buttons Expose a Text Label | Automated + Manual | [ ] | [ ] |
| TC-4 | Complex Images and Charts Have Long Descriptions | Manual | [ ] | [ ] |
| TC-5 | CAPTCHA Provides an Auditory or Text Alternative | Manual | [ ] | [ ] |

---

## Common Failure Patterns — Power Platform

- **Canvas Apps:** Image controls default to no `AccessibleLabel`; developers must set `AccessibleLabel` property on every Image control. Decorative images should use `AccessibleLabel = ""` and ensure the control's `Role` is set to `None`.
- **Model-Driven / Power Pages:** Dataverse-generated `<img>` tags for entity images often lack `alt` attributes. Custom portal templates may use CSS background images for content that needs a text alternative.
- **PCF / React:** Icon-only buttons built with `<Icon>` from `@fluentui/react` must pass `ariaLabel` prop explicitly; the default render does not generate an accessible name. SVG icons used inline must have `aria-label` on the containing element or use `<title>` within the SVG.

---

## Remediation on Failure

- Add `alt` text to all informative `<img>` elements using technique H37; for Canvas Apps set the `AccessibleLabel` property to a meaningful description.
- Mark purely decorative images with `alt=""` (technique H67) or `aria-hidden="true"` to remove them from the accessibility tree.
- For icon-only interactive controls, apply technique ARIA6 (`aria-label`) or ARIA14 (`aria-labelledby`) to provide the accessible name; in PCF components pass the `ariaLabel` prop to Fluent UI components.
- For complex images, link a long description using `aria-describedby` pointing to a visible or visually-hidden paragraph (technique G92/G73) that conveys all data in the graphic.
