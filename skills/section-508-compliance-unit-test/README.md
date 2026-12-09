# Section 508 / WCAG 2.2 Unit Test Plans

Unit test plans for auditing and verifying Section 508 / WCAG 2.2 compliance in Power Platform applications (Canvas Apps, Power Pages, PCF components, and Model-Driven Apps).

Each test plan maps 1:1 to a skill in [`/skills/section-508-compliance/`](../section-508-compliance/) and provides:
- Concrete test cases with steps, pass criteria, and fail criteria
- Automated test patterns using axe-core / jest-axe / Testing Library
- Manual and visual inspection procedures
- Acceptance criteria summary table
- Power Platform-specific failure patterns
- Remediation guidance on failure

Use these plans with the `/agents/section-508-compliance/section-508-unit-test.md` agent to execute tests, generate findings, and produce before/after audit reports.

---

## Table of Contents

### Guideline 1.1 — Text Alternatives
- [1.1.1 Non-text Content](#111-non-text-content)

### Guideline 1.3 — Adaptable
- [1.3.1 Info and Relationships](#131-info-and-relationships)
- [1.3.2 Meaningful Sequence](#132-meaningful-sequence)
- [1.3.3 Sensory Characteristics](#133-sensory-characteristics)
- [1.3.4 Orientation](#134-orientation)
- [1.3.5 Identify Input Purpose](#135-identify-input-purpose)
- [1.3.6 Identify Purpose](#136-identify-purpose)

### Guideline 1.4 — Distinguishable
- [1.4.1 Use of Color](#141-use-of-color)
- [1.4.2 Audio Control](#142-audio-control)
- [1.4.3 Contrast (Minimum)](#143-contrast-minimum)
- [1.4.4 Resize Text](#144-resize-text)
- [1.4.5 Images of Text](#145-images-of-text)
- [1.4.6 Contrast (Enhanced)](#146-contrast-enhanced)
- [1.4.7 Low or No Background Audio](#147-low-or-no-background-audio)
- [1.4.8 Visual Presentation](#148-visual-presentation)
- [1.4.9 Images of Text (No Exception)](#149-images-of-text-no-exception)
- [1.4.10 Reflow](#1410-reflow)
- [1.4.11 Non-text Contrast](#1411-non-text-contrast)
- [1.4.12 Text Spacing](#1412-text-spacing)
- [1.4.13 Content on Hover or Focus](#1413-content-on-hover-or-focus)

### Guideline 2.4 — Navigable
- [2.4.1 Bypass Blocks](#241-bypass-blocks)
- [2.4.2 Page Titled](#242-page-titled)
- [2.4.3 Focus Order](#243-focus-order)
- [2.4.4 Link Purpose (In Context)](#244-link-purpose-in-context)
- [2.4.5 Multiple Ways](#245-multiple-ways)
- [2.4.6 Headings and Labels](#246-headings-and-labels)
- [2.4.7 Focus Visible](#247-focus-visible)
- [2.4.8 Location](#248-location)
- [2.4.9 Link Purpose (Link Only)](#249-link-purpose-link-only)
- [2.4.10 Section Headings](#2410-section-headings)
- [2.4.11 Focus Not Obscured (Minimum)](#2411-focus-not-obscured-minimum)
- [2.4.12 Focus Not Obscured (Enhanced)](#2412-focus-not-obscured-enhanced)
- [2.4.13 Focus Appearance](#2413-focus-appearance)

### Guideline 2.5 — Input Modalities
- [2.5.1 Pointer Gestures](#251-pointer-gestures)
- [2.5.2 Pointer Cancellation](#252-pointer-cancellation)
- [2.5.3 Label in Name](#253-label-in-name)
- [2.5.4 Motion Actuation](#254-motion-actuation)
- [2.5.5 Target Size (Enhanced)](#255-target-size-enhanced)
- [2.5.6 Concurrent Input Mechanisms](#256-concurrent-input-mechanisms)
- [2.5.7 Dragging Movements](#257-dragging-movements)
- [2.5.8 Target Size (Minimum)](#258-target-size-minimum)

### Guideline 3.1 — Readable
- [3.1.1 Language of Page](#311-language-of-page)
- [3.1.2 Language of Parts](#312-language-of-parts)
- [3.1.3 Unusual Words](#313-unusual-words)
- [3.1.4 Abbreviations](#314-abbreviations)
- [3.1.5 Reading Level](#315-reading-level)
- [3.1.6 Pronunciation](#316-pronunciation)

### Guideline 3.2 — Predictable
- [3.2.1 On Focus](#321-on-focus)
- [3.2.2 On Input](#322-on-input)
- [3.2.3 Consistent Navigation](#323-consistent-navigation)
- [3.2.4 Consistent Identification](#324-consistent-identification)
- [3.2.5 Change on Request](#325-change-on-request)
- [3.2.6 Consistent Help](#326-consistent-help)

### Guideline 3.3 — Input Assistance
- [3.3.1 Error Identification](#331-error-identification)
- [3.3.2 Labels or Instructions](#332-labels-or-instructions)
- [3.3.3 Error Suggestion](#333-error-suggestion)
- [3.3.4 Error Prevention (Legal, Financial, Data)](#334-error-prevention-legal-financial-data)
- [3.3.5 Help](#335-help)
- [3.3.6 Error Prevention (All)](#336-error-prevention-all)
- [3.3.7 Redundant Entry](#337-redundant-entry)
- [3.3.8 Accessible Authentication (Minimum)](#338-accessible-authentication-minimum)
- [3.3.9 Accessible Authentication (Enhanced)](#339-accessible-authentication-enhanced)

---

## Guideline 1.1 — Text Alternatives

### [1.1.1 Non-text Content](1-1-1-non-text-content-test-plan/SKILL.md)

| Field | Value |
|---|---|
| Test Plan | [`1-1-1-non-text-content-test-plan/SKILL.md`](1-1-1-non-text-content-test-plan/SKILL.md) |
| Skill | [`1-1-1-non-text-content/SKILL.md`](../section-508-compliance/1-1-1-non-text-content/SKILL.md) |
| Criterion | 1.1.1 Non-text Content |
| Level | A |
| Primary Test Method | Automated (axe: `image-alt`, `input-image-alt`) + Manual |

---

## Guideline 1.3 — Adaptable

### [1.3.1 Info and Relationships](1-3-1-info-and-relationships-test-plan/SKILL.md)

| Field | Value |
|---|---|
| Test Plan | [`1-3-1-info-and-relationships-test-plan/SKILL.md`](1-3-1-info-and-relationships-test-plan/SKILL.md) |
| Skill | [`1-3-1-info-and-relationships/SKILL.md`](../section-508-compliance/1-3-1-info-and-relationships/SKILL.md) |
| Criterion | 1.3.1 Info and Relationships |
| Level | A |
| Primary Test Method | Automated (axe: `label`, `region`) + Manual |

### [1.3.2 Meaningful Sequence](1-3-2-meaningful-sequence-test-plan/SKILL.md)

| Field | Value |
|---|---|
| Test Plan | [`1-3-2-meaningful-sequence-test-plan/SKILL.md`](1-3-2-meaningful-sequence-test-plan/SKILL.md) |
| Skill | [`1-3-2-meaningful-sequence/SKILL.md`](../section-508-compliance/1-3-2-meaningful-sequence/SKILL.md) |
| Criterion | 1.3.2 Meaningful Sequence |
| Level | A |
| Primary Test Method | Manual (DOM order inspection) |

### [1.3.3 Sensory Characteristics](1-3-3-sensory-characteristics-test-plan/SKILL.md)

| Field | Value |
|---|---|
| Test Plan | [`1-3-3-sensory-characteristics-test-plan/SKILL.md`](1-3-3-sensory-characteristics-test-plan/SKILL.md) |
| Skill | [`1-3-3-sensory-characteristics/SKILL.md`](../section-508-compliance/1-3-3-sensory-characteristics/SKILL.md) |
| Criterion | 1.3.3 Sensory Characteristics |
| Level | A |
| Primary Test Method | Manual (content review) |

### [1.3.4 Orientation](1-3-4-orientation-test-plan/SKILL.md)

| Field | Value |
|---|---|
| Test Plan | [`1-3-4-orientation-test-plan/SKILL.md`](1-3-4-orientation-test-plan/SKILL.md) |
| Skill | [`1-3-4-orientation/SKILL.md`](../section-508-compliance/1-3-4-orientation/SKILL.md) |
| Criterion | 1.3.4 Orientation |
| Level | AA |
| Primary Test Method | Manual (device/emulation test) |

### [1.3.5 Identify Input Purpose](1-3-5-identify-input-purpose-test-plan/SKILL.md)

| Field | Value |
|---|---|
| Test Plan | [`1-3-5-identify-input-purpose-test-plan/SKILL.md`](1-3-5-identify-input-purpose-test-plan/SKILL.md) |
| Skill | [`1-3-5-identify-input-purpose/SKILL.md`](../section-508-compliance/1-3-5-identify-input-purpose/SKILL.md) |
| Criterion | 1.3.5 Identify Input Purpose |
| Level | AA |
| Primary Test Method | Automated (axe: `autocomplete-valid`) |

### [1.3.6 Identify Purpose](1-3-6-identify-purpose-test-plan/SKILL.md)

| Field | Value |
|---|---|
| Test Plan | [`1-3-6-identify-purpose-test-plan/SKILL.md`](1-3-6-identify-purpose-test-plan/SKILL.md) |
| Skill | [`1-3-6-identify-purpose/SKILL.md`](../section-508-compliance/1-3-6-identify-purpose/SKILL.md) |
| Criterion | 1.3.6 Identify Purpose |
| Level | AAA |
| Primary Test Method | Manual (ARIA role and landmark review) |

---

## Guideline 1.4 — Distinguishable

### [1.4.1 Use of Color](1-4-1-use-of-color-test-plan/SKILL.md)

| Field | Value |
|---|---|
| Test Plan | [`1-4-1-use-of-color-test-plan/SKILL.md`](1-4-1-use-of-color-test-plan/SKILL.md) |
| Skill | [`1-4-1-use-of-color/SKILL.md`](../section-508-compliance/1-4-1-use-of-color/SKILL.md) |
| Criterion | 1.4.1 Use of Color |
| Level | A |
| Primary Test Method | Manual (grayscale rendering check) |

### [1.4.2 Audio Control](1-4-2-audio-control-test-plan/SKILL.md)

| Field | Value |
|---|---|
| Test Plan | [`1-4-2-audio-control-test-plan/SKILL.md`](1-4-2-audio-control-test-plan/SKILL.md) |
| Skill | [`1-4-2-audio-control/SKILL.md`](../section-508-compliance/1-4-2-audio-control/SKILL.md) |
| Criterion | 1.4.2 Audio Control |
| Level | A |
| Primary Test Method | Automated (axe: `no-autoplay-audio`) + Manual |

### [1.4.3 Contrast (Minimum)](1-4-3-contrast-minimum-test-plan/SKILL.md)

| Field | Value |
|---|---|
| Test Plan | [`1-4-3-contrast-minimum-test-plan/SKILL.md`](1-4-3-contrast-minimum-test-plan/SKILL.md) |
| Skill | [`1-4-3-contrast-minimum/SKILL.md`](../section-508-compliance/1-4-3-contrast-minimum/SKILL.md) |
| Criterion | 1.4.3 Contrast (Minimum) |
| Level | AA |
| Primary Test Method | Automated (axe: `color-contrast`) + Visual |

### [1.4.4 Resize Text](1-4-4-resize-text-test-plan/SKILL.md)

| Field | Value |
|---|---|
| Test Plan | [`1-4-4-resize-text-test-plan/SKILL.md`](1-4-4-resize-text-test-plan/SKILL.md) |
| Skill | [`1-4-4-resize-text/SKILL.md`](../section-508-compliance/1-4-4-resize-text/SKILL.md) |
| Criterion | 1.4.4 Resize Text |
| Level | AA |
| Primary Test Method | Manual (200% browser zoom) |

### [1.4.5 Images of Text](1-4-5-images-of-text-test-plan/SKILL.md)

| Field | Value |
|---|---|
| Test Plan | [`1-4-5-images-of-text-test-plan/SKILL.md`](1-4-5-images-of-text-test-plan/SKILL.md) |
| Skill | [`1-4-5-images-of-text/SKILL.md`](../section-508-compliance/1-4-5-images-of-text/SKILL.md) |
| Criterion | 1.4.5 Images of Text |
| Level | AA |
| Primary Test Method | Manual (visual + DOM inspection) |

### [1.4.6 Contrast (Enhanced)](1-4-6-contrast-enhanced-test-plan/SKILL.md)

| Field | Value |
|---|---|
| Test Plan | [`1-4-6-contrast-enhanced-test-plan/SKILL.md`](1-4-6-contrast-enhanced-test-plan/SKILL.md) |
| Skill | [`1-4-6-contrast-enhanced/SKILL.md`](../section-508-compliance/1-4-6-contrast-enhanced/SKILL.md) |
| Criterion | 1.4.6 Contrast (Enhanced) |
| Level | AAA |
| Primary Test Method | Automated (axe AAA: `color-contrast-enhanced`) + Visual |

### [1.4.7 Low or No Background Audio](1-4-7-low-or-no-background-audio-test-plan/SKILL.md)

| Field | Value |
|---|---|
| Test Plan | [`1-4-7-low-or-no-background-audio-test-plan/SKILL.md`](1-4-7-low-or-no-background-audio-test-plan/SKILL.md) |
| Skill | [`1-4-7-low-or-no-background-audio/SKILL.md`](../section-508-compliance/1-4-7-low-or-no-background-audio/SKILL.md) |
| Criterion | 1.4.7 Low or No Background Audio |
| Level | AAA |
| Primary Test Method | Manual (audio level review) |

### [1.4.8 Visual Presentation](1-4-8-visual-presentation-test-plan/SKILL.md)

| Field | Value |
|---|---|
| Test Plan | [`1-4-8-visual-presentation-test-plan/SKILL.md`](1-4-8-visual-presentation-test-plan/SKILL.md) |
| Skill | [`1-4-8-visual-presentation/SKILL.md`](../section-508-compliance/1-4-8-visual-presentation/SKILL.md) |
| Criterion | 1.4.8 Visual Presentation |
| Level | AAA |
| Primary Test Method | Manual (CSS/user override check) |

### [1.4.9 Images of Text (No Exception)](1-4-9-images-of-text-no-exception-test-plan/SKILL.md)

| Field | Value |
|---|---|
| Test Plan | [`1-4-9-images-of-text-no-exception-test-plan/SKILL.md`](1-4-9-images-of-text-no-exception-test-plan/SKILL.md) |
| Skill | [`1-4-9-images-of-text-no-exception/SKILL.md`](../section-508-compliance/1-4-9-images-of-text-no-exception/SKILL.md) |
| Criterion | 1.4.9 Images of Text (No Exception) |
| Level | AAA |
| Primary Test Method | Manual (DOM + asset inspection) |

### [1.4.10 Reflow](1-4-10-reflow-test-plan/SKILL.md)

| Field | Value |
|---|---|
| Test Plan | [`1-4-10-reflow-test-plan/SKILL.md`](1-4-10-reflow-test-plan/SKILL.md) |
| Skill | [`1-4-10-reflow/SKILL.md`](../section-508-compliance/1-4-10-reflow/SKILL.md) |
| Criterion | 1.4.10 Reflow |
| Level | AA |
| Primary Test Method | Manual (320px viewport test) |

### [1.4.11 Non-text Contrast](1-4-11-non-text-contrast-test-plan/SKILL.md)

| Field | Value |
|---|---|
| Test Plan | [`1-4-11-non-text-contrast-test-plan/SKILL.md`](1-4-11-non-text-contrast-test-plan/SKILL.md) |
| Skill | [`1-4-11-non-text-contrast/SKILL.md`](../section-508-compliance/1-4-11-non-text-contrast/SKILL.md) |
| Criterion | 1.4.11 Non-text Contrast |
| Level | AA |
| Primary Test Method | Visual (Colour Contrast Analyser on UI borders/icons) |

### [1.4.12 Text Spacing](1-4-12-text-spacing-test-plan/SKILL.md)

| Field | Value |
|---|---|
| Test Plan | [`1-4-12-text-spacing-test-plan/SKILL.md`](1-4-12-text-spacing-test-plan/SKILL.md) |
| Skill | [`1-4-12-text-spacing/SKILL.md`](../section-508-compliance/1-4-12-text-spacing/SKILL.md) |
| Criterion | 1.4.12 Text Spacing |
| Level | AA |
| Primary Test Method | Manual (text spacing bookmarklet override) |

### [1.4.13 Content on Hover or Focus](1-4-13-content-on-hover-or-focus-test-plan/SKILL.md)

| Field | Value |
|---|---|
| Test Plan | [`1-4-13-content-on-hover-or-focus-test-plan/SKILL.md`](1-4-13-content-on-hover-or-focus-test-plan/SKILL.md) |
| Skill | [`1-4-13-content-on-hover-or-focus/SKILL.md`](../section-508-compliance/1-4-13-content-on-hover-or-focus/SKILL.md) |
| Criterion | 1.4.13 Content on Hover or Focus |
| Level | AA |
| Primary Test Method | Manual (hover/focus interaction testing) |

---

## Guideline 2.4 — Navigable

### [2.4.1 Bypass Blocks](2-4-1-bypass-blocks-test-plan/SKILL.md)

| Field | Value |
|---|---|
| Test Plan | [`2-4-1-bypass-blocks-test-plan/SKILL.md`](2-4-1-bypass-blocks-test-plan/SKILL.md) |
| Skill | [`2-4-1-bypass-blocks/SKILL.md`](../section-508-compliance/2-4-1-bypass-blocks/SKILL.md) |
| Criterion | 2.4.1 Bypass Blocks |
| Level | A |
| Primary Test Method | Automated (axe: `bypass`) + Manual keyboard |

### [2.4.2 Page Titled](2-4-2-page-titled-test-plan/SKILL.md)

| Field | Value |
|---|---|
| Test Plan | [`2-4-2-page-titled-test-plan/SKILL.md`](2-4-2-page-titled-test-plan/SKILL.md) |
| Skill | [`2-4-2-page-titled/SKILL.md`](../section-508-compliance/2-4-2-page-titled/SKILL.md) |
| Criterion | 2.4.2 Page Titled |
| Level | A |
| Primary Test Method | Automated (axe: `document-title`) |

### [2.4.3 Focus Order](2-4-3-focus-order-test-plan/SKILL.md)

| Field | Value |
|---|---|
| Test Plan | [`2-4-3-focus-order-test-plan/SKILL.md`](2-4-3-focus-order-test-plan/SKILL.md) |
| Skill | [`2-4-3-focus-order/SKILL.md`](../section-508-compliance/2-4-3-focus-order/SKILL.md) |
| Criterion | 2.4.3 Focus Order |
| Level | A |
| Primary Test Method | Automated (axe: `tabindex`) + Manual keyboard |

### [2.4.4 Link Purpose (In Context)](2-4-4-link-purpose-in-context-test-plan/SKILL.md)

| Field | Value |
|---|---|
| Test Plan | [`2-4-4-link-purpose-in-context-test-plan/SKILL.md`](2-4-4-link-purpose-in-context-test-plan/SKILL.md) |
| Skill | [`2-4-4-link-purpose-in-context/SKILL.md`](../section-508-compliance/2-4-4-link-purpose-in-context/SKILL.md) |
| Criterion | 2.4.4 Link Purpose (In Context) |
| Level | A |
| Primary Test Method | Automated (axe: `link-name`) + Manual |

### [2.4.5 Multiple Ways](2-4-5-multiple-ways-test-plan/SKILL.md)

| Field | Value |
|---|---|
| Test Plan | [`2-4-5-multiple-ways-test-plan/SKILL.md`](2-4-5-multiple-ways-test-plan/SKILL.md) |
| Skill | [`2-4-5-multiple-ways/SKILL.md`](../section-508-compliance/2-4-5-multiple-ways/SKILL.md) |
| Criterion | 2.4.5 Multiple Ways |
| Level | AA |
| Primary Test Method | Manual (site-level navigation audit) |

### [2.4.6 Headings and Labels](2-4-6-headings-and-labels-test-plan/SKILL.md)

| Field | Value |
|---|---|
| Test Plan | [`2-4-6-headings-and-labels-test-plan/SKILL.md`](2-4-6-headings-and-labels-test-plan/SKILL.md) |
| Skill | [`2-4-6-headings-and-labels/SKILL.md`](../section-508-compliance/2-4-6-headings-and-labels/SKILL.md) |
| Criterion | 2.4.6 Headings and Labels |
| Level | AA |
| Primary Test Method | Manual (content descriptiveness review) |

### [2.4.7 Focus Visible](2-4-7-focus-visible-test-plan/SKILL.md)

| Field | Value |
|---|---|
| Test Plan | [`2-4-7-focus-visible-test-plan/SKILL.md`](2-4-7-focus-visible-test-plan/SKILL.md) |
| Skill | [`2-4-7-focus-visible/SKILL.md`](../section-508-compliance/2-4-7-focus-visible/SKILL.md) |
| Criterion | 2.4.7 Focus Visible |
| Level | AA |
| Primary Test Method | Manual (keyboard tab through all interactive elements) |

### [2.4.8 Location](2-4-8-location-test-plan/SKILL.md)

| Field | Value |
|---|---|
| Test Plan | [`2-4-8-location-test-plan/SKILL.md`](2-4-8-location-test-plan/SKILL.md) |
| Skill | [`2-4-8-location/SKILL.md`](../section-508-compliance/2-4-8-location/SKILL.md) |
| Criterion | 2.4.8 Location |
| Level | AAA |
| Primary Test Method | Manual (breadcrumb/aria-current inspection) |

### [2.4.9 Link Purpose (Link Only)](2-4-9-link-purpose-link-only-test-plan/SKILL.md)

| Field | Value |
|---|---|
| Test Plan | [`2-4-9-link-purpose-link-only-test-plan/SKILL.md`](2-4-9-link-purpose-link-only-test-plan/SKILL.md) |
| Skill | [`2-4-9-link-purpose-link-only/SKILL.md`](../section-508-compliance/2-4-9-link-purpose-link-only/SKILL.md) |
| Criterion | 2.4.9 Link Purpose (Link Only) |
| Level | AAA |
| Primary Test Method | Automated (axe: `link-name`) + Manual |

### [2.4.10 Section Headings](2-4-10-section-headings-test-plan/SKILL.md)

| Field | Value |
|---|---|
| Test Plan | [`2-4-10-section-headings-test-plan/SKILL.md`](2-4-10-section-headings-test-plan/SKILL.md) |
| Skill | [`2-4-10-section-headings/SKILL.md`](../section-508-compliance/2-4-10-section-headings/SKILL.md) |
| Criterion | 2.4.10 Section Headings |
| Level | AAA |
| Primary Test Method | Automated (axe: `heading-order`) + Manual |

### [2.4.11 Focus Not Obscured (Minimum)](2-4-11-focus-not-obscured-minimum-test-plan/SKILL.md)

| Field | Value |
|---|---|
| Test Plan | [`2-4-11-focus-not-obscured-minimum-test-plan/SKILL.md`](2-4-11-focus-not-obscured-minimum-test-plan/SKILL.md) |
| Skill | [`2-4-11-focus-not-obscured-minimum/SKILL.md`](../section-508-compliance/2-4-11-focus-not-obscured-minimum/SKILL.md) |
| Criterion | 2.4.11 Focus Not Obscured (Minimum) |
| Level | AA |
| Primary Test Method | Manual (keyboard + sticky overlay check) |

### [2.4.12 Focus Not Obscured (Enhanced)](2-4-12-focus-not-obscured-enhanced-test-plan/SKILL.md)

| Field | Value |
|---|---|
| Test Plan | [`2-4-12-focus-not-obscured-enhanced-test-plan/SKILL.md`](2-4-12-focus-not-obscured-enhanced-test-plan/SKILL.md) |
| Skill | [`2-4-12-focus-not-obscured-enhanced/SKILL.md`](../section-508-compliance/2-4-12-focus-not-obscured-enhanced/SKILL.md) |
| Criterion | 2.4.12 Focus Not Obscured (Enhanced) |
| Level | AAA |
| Primary Test Method | Manual (100% visibility verification) |

### [2.4.13 Focus Appearance](2-4-13-focus-appearance-test-plan/SKILL.md)

| Field | Value |
|---|---|
| Test Plan | [`2-4-13-focus-appearance-test-plan/SKILL.md`](2-4-13-focus-appearance-test-plan/SKILL.md) |
| Skill | [`2-4-13-focus-appearance/SKILL.md`](../section-508-compliance/2-4-13-focus-appearance/SKILL.md) |
| Criterion | 2.4.13 Focus Appearance |
| Level | AAA |
| Primary Test Method | Visual measurement (ring area, contrast ratio) |

---

## Guideline 2.5 — Input Modalities

### [2.5.1 Pointer Gestures](2-5-1-pointer-gestures-test-plan/SKILL.md)

| Field | Value |
|---|---|
| Test Plan | [`2-5-1-pointer-gestures-test-plan/SKILL.md`](2-5-1-pointer-gestures-test-plan/SKILL.md) |
| Skill | [`2-5-1-pointer-gestures/SKILL.md`](../section-508-compliance/2-5-1-pointer-gestures/SKILL.md) |
| Criterion | 2.5.1 Pointer Gestures |
| Level | A |
| Primary Test Method | Manual (gesture inventory + single-pointer alternative test) |

### [2.5.2 Pointer Cancellation](2-5-2-pointer-cancellation-test-plan/SKILL.md)

| Field | Value |
|---|---|
| Test Plan | [`2-5-2-pointer-cancellation-test-plan/SKILL.md`](2-5-2-pointer-cancellation-test-plan/SKILL.md) |
| Skill | [`2-5-2-pointer-cancellation/SKILL.md`](../section-508-compliance/2-5-2-pointer-cancellation/SKILL.md) |
| Criterion | 2.5.2 Pointer Cancellation |
| Level | A |
| Primary Test Method | Manual (down-event activation test) |

### [2.5.3 Label in Name](2-5-3-label-in-name-test-plan/SKILL.md)

| Field | Value |
|---|---|
| Test Plan | [`2-5-3-label-in-name-test-plan/SKILL.md`](2-5-3-label-in-name-test-plan/SKILL.md) |
| Skill | [`2-5-3-label-in-name/SKILL.md`](../section-508-compliance/2-5-3-label-in-name/SKILL.md) |
| Criterion | 2.5.3 Label in Name |
| Level | A |
| Primary Test Method | Automated (axe: `label-content-name-mismatch`) |

### [2.5.4 Motion Actuation](2-5-4-motion-actuation-test-plan/SKILL.md)

| Field | Value |
|---|---|
| Test Plan | [`2-5-4-motion-actuation-test-plan/SKILL.md`](2-5-4-motion-actuation-test-plan/SKILL.md) |
| Skill | [`2-5-4-motion-actuation/SKILL.md`](../section-508-compliance/2-5-4-motion-actuation/SKILL.md) |
| Criterion | 2.5.4 Motion Actuation |
| Level | A |
| Primary Test Method | Manual (motion feature inventory) |

### [2.5.5 Target Size (Enhanced)](2-5-5-target-size-enhanced-test-plan/SKILL.md)

| Field | Value |
|---|---|
| Test Plan | [`2-5-5-target-size-enhanced-test-plan/SKILL.md`](2-5-5-target-size-enhanced-test-plan/SKILL.md) |
| Skill | [`2-5-5-target-size-enhanced/SKILL.md`](../section-508-compliance/2-5-5-target-size-enhanced/SKILL.md) |
| Criterion | 2.5.5 Target Size (Enhanced) |
| Level | AAA |
| Primary Test Method | Automated (axe AAA: `target-size`) + Visual measurement |

### [2.5.6 Concurrent Input Mechanisms](2-5-6-concurrent-input-mechanisms-test-plan/SKILL.md)

| Field | Value |
|---|---|
| Test Plan | [`2-5-6-concurrent-input-mechanisms-test-plan/SKILL.md`](2-5-6-concurrent-input-mechanisms-test-plan/SKILL.md) |
| Skill | [`2-5-6-concurrent-input-mechanisms/SKILL.md`](../section-508-compliance/2-5-6-concurrent-input-mechanisms/SKILL.md) |
| Criterion | 2.5.6 Concurrent Input Mechanisms |
| Level | AAA |
| Primary Test Method | Manual (multi-modal input switching test) |

### [2.5.7 Dragging Movements](2-5-7-dragging-movements-test-plan/SKILL.md)

| Field | Value |
|---|---|
| Test Plan | [`2-5-7-dragging-movements-test-plan/SKILL.md`](2-5-7-dragging-movements-test-plan/SKILL.md) |
| Skill | [`2-5-7-dragging-movements/SKILL.md`](../section-508-compliance/2-5-7-dragging-movements/SKILL.md) |
| Criterion | 2.5.7 Dragging Movements |
| Level | AA |
| Primary Test Method | Manual (drag feature inventory + alternative test) |

### [2.5.8 Target Size (Minimum)](2-5-8-target-size-minimum-test-plan/SKILL.md)

| Field | Value |
|---|---|
| Test Plan | [`2-5-8-target-size-minimum-test-plan/SKILL.md`](2-5-8-target-size-minimum-test-plan/SKILL.md) |
| Skill | [`2-5-8-target-size-minimum/SKILL.md`](../section-508-compliance/2-5-8-target-size-minimum/SKILL.md) |
| Criterion | 2.5.8 Target Size (Minimum) |
| Level | AA |
| Primary Test Method | Automated (axe: `target-size`) + Visual measurement |

---

## Guideline 3.1 — Readable

### [3.1.1 Language of Page](3-1-1-language-of-page-test-plan/SKILL.md)

| Field | Value |
|---|---|
| Test Plan | [`3-1-1-language-of-page-test-plan/SKILL.md`](3-1-1-language-of-page-test-plan/SKILL.md) |
| Skill | [`3-1-1-language-of-page/SKILL.md`](../section-508-compliance/3-1-1-language-of-page/SKILL.md) |
| Criterion | 3.1.1 Language of Page |
| Level | A |
| Primary Test Method | Automated (axe: `html-has-lang`, `html-lang-valid`) |

### [3.1.2 Language of Parts](3-1-2-language-of-parts-test-plan/SKILL.md)

| Field | Value |
|---|---|
| Test Plan | [`3-1-2-language-of-parts-test-plan/SKILL.md`](3-1-2-language-of-parts-test-plan/SKILL.md) |
| Skill | [`3-1-2-language-of-parts/SKILL.md`](../section-508-compliance/3-1-2-language-of-parts/SKILL.md) |
| Criterion | 3.1.2 Language of Parts |
| Level | AA |
| Primary Test Method | Automated (axe: `valid-lang`) + Manual content review |

### [3.1.3 Unusual Words](3-1-3-unusual-words-test-plan/SKILL.md)

| Field | Value |
|---|---|
| Test Plan | [`3-1-3-unusual-words-test-plan/SKILL.md`](3-1-3-unusual-words-test-plan/SKILL.md) |
| Skill | [`3-1-3-unusual-words/SKILL.md`](../section-508-compliance/3-1-3-unusual-words/SKILL.md) |
| Criterion | 3.1.3 Unusual Words |
| Level | AAA |
| Primary Test Method | Manual (jargon/idiom content review) |

### [3.1.4 Abbreviations](3-1-4-abbreviations-test-plan/SKILL.md)

| Field | Value |
|---|---|
| Test Plan | [`3-1-4-abbreviations-test-plan/SKILL.md`](3-1-4-abbreviations-test-plan/SKILL.md) |
| Skill | [`3-1-4-abbreviations/SKILL.md`](../section-508-compliance/3-1-4-abbreviations/SKILL.md) |
| Criterion | 3.1.4 Abbreviations |
| Level | AAA |
| Primary Test Method | Manual (`<abbr>` and glossary review) |

### [3.1.5 Reading Level](3-1-5-reading-level-test-plan/SKILL.md)

| Field | Value |
|---|---|
| Test Plan | [`3-1-5-reading-level-test-plan/SKILL.md`](3-1-5-reading-level-test-plan/SKILL.md) |
| Skill | [`3-1-5-reading-level/SKILL.md`](../section-508-compliance/3-1-5-reading-level/SKILL.md) |
| Criterion | 3.1.5 Reading Level |
| Level | AAA |
| Primary Test Method | Manual (Flesch-Kincaid analysis + plain-language alternative check) |

### [3.1.6 Pronunciation](3-1-6-pronunciation-test-plan/SKILL.md)

| Field | Value |
|---|---|
| Test Plan | [`3-1-6-pronunciation-test-plan/SKILL.md`](3-1-6-pronunciation-test-plan/SKILL.md) |
| Skill | [`3-1-6-pronunciation/SKILL.md`](../section-508-compliance/3-1-6-pronunciation/SKILL.md) |
| Criterion | 3.1.6 Pronunciation |
| Level | AAA |
| Primary Test Method | Manual (heteronym / ambiguous word review) |

---

## Guideline 3.2 — Predictable

### [3.2.1 On Focus](3-2-1-on-focus-test-plan/SKILL.md)

| Field | Value |
|---|---|
| Test Plan | [`3-2-1-on-focus-test-plan/SKILL.md`](3-2-1-on-focus-test-plan/SKILL.md) |
| Skill | [`3-2-1-on-focus/SKILL.md`](../section-508-compliance/3-2-1-on-focus/SKILL.md) |
| Criterion | 3.2.1 On Focus |
| Level | A |
| Primary Test Method | Manual (keyboard focus + context change monitoring) |

### [3.2.2 On Input](3-2-2-on-input-test-plan/SKILL.md)

| Field | Value |
|---|---|
| Test Plan | [`3-2-2-on-input-test-plan/SKILL.md`](3-2-2-on-input-test-plan/SKILL.md) |
| Skill | [`3-2-2-on-input/SKILL.md`](../section-508-compliance/3-2-2-on-input/SKILL.md) |
| Criterion | 3.2.2 On Input |
| Level | A |
| Primary Test Method | Manual (input change + context change monitoring) |

### [3.2.3 Consistent Navigation](3-2-3-consistent-navigation-test-plan/SKILL.md)

| Field | Value |
|---|---|
| Test Plan | [`3-2-3-consistent-navigation-test-plan/SKILL.md`](3-2-3-consistent-navigation-test-plan/SKILL.md) |
| Skill | [`3-2-3-consistent-navigation/SKILL.md`](../section-508-compliance/3-2-3-consistent-navigation/SKILL.md) |
| Criterion | 3.2.3 Consistent Navigation |
| Level | AA |
| Primary Test Method | Manual (cross-page DOM order comparison) |

### [3.2.4 Consistent Identification](3-2-4-consistent-identification-test-plan/SKILL.md)

| Field | Value |
|---|---|
| Test Plan | [`3-2-4-consistent-identification-test-plan/SKILL.md`](3-2-4-consistent-identification-test-plan/SKILL.md) |
| Skill | [`3-2-4-consistent-identification/SKILL.md`](../section-508-compliance/3-2-4-consistent-identification/SKILL.md) |
| Criterion | 3.2.4 Consistent Identification |
| Level | AA |
| Primary Test Method | Manual (cross-page label/accessible name consistency) |

### [3.2.5 Change on Request](3-2-5-change-on-request-test-plan/SKILL.md)

| Field | Value |
|---|---|
| Test Plan | [`3-2-5-change-on-request-test-plan/SKILL.md`](3-2-5-change-on-request-test-plan/SKILL.md) |
| Skill | [`3-2-5-change-on-request/SKILL.md`](../section-508-compliance/3-2-5-change-on-request/SKILL.md) |
| Criterion | 3.2.5 Change on Request |
| Level | AAA |
| Primary Test Method | Automated (axe: `meta-refresh`) + Manual |

### [3.2.6 Consistent Help](3-2-6-consistent-help-test-plan/SKILL.md)

| Field | Value |
|---|---|
| Test Plan | [`3-2-6-consistent-help-test-plan/SKILL.md`](3-2-6-consistent-help-test-plan/SKILL.md) |
| Skill | [`3-2-6-consistent-help/SKILL.md`](../section-508-compliance/3-2-6-consistent-help/SKILL.md) |
| Criterion | 3.2.6 Consistent Help |
| Level | A |
| Primary Test Method | Manual (help mechanism position across pages) |

---

## Guideline 3.3 — Input Assistance

### [3.3.1 Error Identification](3-3-1-error-identification-test-plan/SKILL.md)

| Field | Value |
|---|---|
| Test Plan | [`3-3-1-error-identification-test-plan/SKILL.md`](3-3-1-error-identification-test-plan/SKILL.md) |
| Skill | [`3-3-1-error-identification/SKILL.md`](../section-508-compliance/3-3-1-error-identification/SKILL.md) |
| Criterion | 3.3.1 Error Identification |
| Level | A |
| Primary Test Method | Automated (axe) + Manual form submission testing |

### [3.3.2 Labels or Instructions](3-3-2-labels-or-instructions-test-plan/SKILL.md)

| Field | Value |
|---|---|
| Test Plan | [`3-3-2-labels-or-instructions-test-plan/SKILL.md`](3-3-2-labels-or-instructions-test-plan/SKILL.md) |
| Skill | [`3-3-2-labels-or-instructions/SKILL.md`](../section-508-compliance/3-3-2-labels-or-instructions/SKILL.md) |
| Criterion | 3.3.2 Labels or Instructions |
| Level | A |
| Primary Test Method | Automated (axe: `label`, `label-title-only`) |

### [3.3.3 Error Suggestion](3-3-3-error-suggestion-test-plan/SKILL.md)

| Field | Value |
|---|---|
| Test Plan | [`3-3-3-error-suggestion-test-plan/SKILL.md`](3-3-3-error-suggestion-test-plan/SKILL.md) |
| Skill | [`3-3-3-error-suggestion/SKILL.md`](../section-508-compliance/3-3-3-error-suggestion/SKILL.md) |
| Criterion | 3.3.3 Error Suggestion |
| Level | AA |
| Primary Test Method | Manual (error message content review) |

### [3.3.4 Error Prevention (Legal, Financial, Data)](3-3-4-error-prevention-legal-financial-data-test-plan/SKILL.md)

| Field | Value |
|---|---|
| Test Plan | [`3-3-4-error-prevention-legal-financial-data-test-plan/SKILL.md`](3-3-4-error-prevention-legal-financial-data-test-plan/SKILL.md) |
| Skill | [`3-3-4-error-prevention-legal-financial-data/SKILL.md`](../section-508-compliance/3-3-4-error-prevention-legal-financial-data/SKILL.md) |
| Criterion | 3.3.4 Error Prevention (Legal, Financial, Data) |
| Level | AA |
| Primary Test Method | Manual (transaction workflow review) |

### [3.3.5 Help](3-3-5-help-test-plan/SKILL.md)

| Field | Value |
|---|---|
| Test Plan | [`3-3-5-help-test-plan/SKILL.md`](3-3-5-help-test-plan/SKILL.md) |
| Skill | [`3-3-5-help/SKILL.md`](../section-508-compliance/3-3-5-help/SKILL.md) |
| Criterion | 3.3.5 Help |
| Level | AAA |
| Primary Test Method | Manual (contextual help availability review) |

### [3.3.6 Error Prevention (All)](3-3-6-error-prevention-all-test-plan/SKILL.md)

| Field | Value |
|---|---|
| Test Plan | [`3-3-6-error-prevention-all-test-plan/SKILL.md`](3-3-6-error-prevention-all-test-plan/SKILL.md) |
| Skill | [`3-3-6-error-prevention-all/SKILL.md`](../section-508-compliance/3-3-6-error-prevention-all/SKILL.md) |
| Criterion | 3.3.6 Error Prevention (All) |
| Level | AAA |
| Primary Test Method | Manual (all form submission workflow review) |

### [3.3.7 Redundant Entry](3-3-7-redundant-entry-test-plan/SKILL.md)

| Field | Value |
|---|---|
| Test Plan | [`3-3-7-redundant-entry-test-plan/SKILL.md`](3-3-7-redundant-entry-test-plan/SKILL.md) |
| Skill | [`3-3-7-redundant-entry/SKILL.md`](../section-508-compliance/3-3-7-redundant-entry/SKILL.md) |
| Criterion | 3.3.7 Redundant Entry |
| Level | A |
| Primary Test Method | Automated (axe: `autocomplete-valid` partial) + Manual multi-step form test |

### [3.3.8 Accessible Authentication (Minimum)](3-3-8-accessible-authentication-minimum-test-plan/SKILL.md)

| Field | Value |
|---|---|
| Test Plan | [`3-3-8-accessible-authentication-minimum-test-plan/SKILL.md`](3-3-8-accessible-authentication-minimum-test-plan/SKILL.md) |
| Skill | [`3-3-8-accessible-authentication-minimum/SKILL.md`](../section-508-compliance/3-3-8-accessible-authentication-minimum/SKILL.md) |
| Criterion | 3.3.8 Accessible Authentication (Minimum) |
| Level | AA |
| Primary Test Method | Manual (auth flow + CAPTCHA alternative testing) |

### [3.3.9 Accessible Authentication (Enhanced)](3-3-9-accessible-authentication-enhanced-test-plan/SKILL.md)

| Field | Value |
|---|---|
| Test Plan | [`3-3-9-accessible-authentication-enhanced-test-plan/SKILL.md`](3-3-9-accessible-authentication-enhanced-test-plan/SKILL.md) |
| Skill | [`3-3-9-accessible-authentication-enhanced/SKILL.md`](../section-508-compliance/3-3-9-accessible-authentication-enhanced/SKILL.md) |
| Criterion | 3.3.9 Accessible Authentication (Enhanced) |
| Level | AAA |
| Primary Test Method | Manual (cognitive-test-free auth verification) |
