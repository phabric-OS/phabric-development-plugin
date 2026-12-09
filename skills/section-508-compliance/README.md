# Section 508 / WCAG 2.2 Compliance Skills

Skills for auditing, reviewing, and fixing Section 508 / WCAG 2.2 accessibility violations in Power Platform applications (Canvas Apps, Power Pages, PCF components, and Model-Driven Apps).

---

## Table of Contents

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

## Guideline 1.3 — Adaptable

---

### [1.3.1 Info and Relationships](1-3-1-info-and-relationships/SKILL.md)

| Field     | Value                                  |
|-----------|----------------------------------------|
| Folder    | `1-3-1-info-and-relationships`         |
| Criterion | 1.3.1 Info and Relationships           |
| Level     | A                                      |
| Topic     | Semantic Structure & Relationships     |

**Summary:** Information and relationships conveyed visually must be programmatically determinable so assistive technologies can convey the same meaning.

**Success:** All structural relationships (headings, lists, form associations, table headers) are marked with semantic HTML or ARIA equivalents.

---

### [1.3.2 Meaningful Sequence](1-3-2-meaningful-sequence/SKILL.md)

| Field     | Value                              |
|-----------|------------------------------------|
| Folder    | `1-3-2-meaningful-sequence`        |
| Criterion | 1.3.2 Meaningful Sequence          |
| Level     | A                                  |
| Topic     | Reading Order Preservation         |

**Summary:** The sequence in which content is presented must preserve meaning when CSS is disabled or content is read sequentially.

**Success:** DOM order matches logical reading order and visual layout does not contradict the sequence.

---

### [1.3.3 Sensory Characteristics](1-3-3-sensory-characteristics/SKILL.md)

| Field     | Value                              |
|-----------|------------------------------------|
| Folder    | `1-3-3-sensory-characteristics`    |
| Criterion | 1.3.3 Sensory Characteristics      |
| Level     | A                                  |
| Topic     | Non-Sensory Instructions           |

**Summary:** Instructions must not rely solely on sensory properties like shape, color, size, location, or sound without text alternatives.

**Success:** All sensory cues are paired with text labels or programmatic identifiers.

---

### [1.3.4 Orientation](1-3-4-orientation/SKILL.md)

| Field     | Value                              |
|-----------|------------------------------------|
| Folder    | `1-3-4-orientation`                |
| Criterion | 1.3.4 Orientation                  |
| Level     | AA                                 |
| Topic     | Responsive Device Orientation      |

**Summary:** Content must not restrict view and operation to a single display orientation unless the orientation is essential to function.

**Success:** Content works in both portrait and landscape orientations without locking the device.

---

### [1.3.5 Identify Input Purpose](1-3-5-identify-input-purpose/SKILL.md)

| Field     | Value                              |
|-----------|------------------------------------|
| Folder    | `1-3-5-identify-input-purpose`     |
| Criterion | 1.3.5 Identify Input Purpose       |
| Level     | AA                                 |
| Topic     | Autocomplete Token Fields          |

**Summary:** Personal data input fields must have their purpose programmatically determinable using autocomplete attributes.

**Success:** All personal data inputs include valid WHATWG autocomplete tokens.

---

### [1.3.6 Identify Purpose](1-3-6-identify-purpose/SKILL.md)

| Field     | Value                              |
|-----------|------------------------------------|
| Folder    | `1-3-6-identify-purpose`           |
| Criterion | 1.3.6 Identify Purpose             |
| Level     | AAA                                |
| Topic     | UI Component Purposes              |

**Summary:** The purpose of user interface components, icons, and page regions must be programmatically determinable.

**Success:** All landmarks, interactive elements, and icons have semantic markup or ARIA roles exposing their purpose.

---

## Guideline 1.4 — Distinguishable

---

### [1.4.1 Use of Color](1-4-1-use-of-color/SKILL.md)

| Field     | Value                              |
|-----------|------------------------------------|
| Folder    | `1-4-1-use-of-color`               |
| Criterion | 1.4.1 Use of Color                 |
| Level     | A                                  |
| Topic     | Color as Supplement Only           |

**Summary:** Color must not be the only visual means of conveying information; a non-color alternative must accompany color cues.

**Success:** All color-coded indicators also include text, patterns, shapes, or other non-color visual differentiators.

---

### [1.4.2 Audio Control](1-4-2-audio-control/SKILL.md)

| Field     | Value                              |
|-----------|------------------------------------|
| Folder    | `1-4-2-audio-control`              |
| Criterion | 1.4.2 Audio Control                |
| Level     | A                                  |
| Topic     | Auto-Play Audio Controls           |

**Summary:** Auto-playing audio longer than 3 seconds must have pause/stop or volume controls independent of system volume.

**Success:** All auto-playing audio can be paused or its volume controlled without muting the entire system.

---

### [1.4.3 Contrast (Minimum)](1-4-3-contrast-minimum/SKILL.md)

| Field     | Value                              |
|-----------|------------------------------------|
| Folder    | `1-4-3-contrast-minimum`           |
| Criterion | 1.4.3 Contrast (Minimum)           |
| Level     | AA                                 |
| Topic     | Text Contrast Ratios               |

**Summary:** Text must have a contrast ratio of at least 4.5:1 against background (3:1 for large text).

**Success:** All text meets the required contrast ratio; measured luminance values are verified.

---

### [1.4.4 Resize Text](1-4-4-resize-text/SKILL.md)

| Field     | Value                              |
|-----------|------------------------------------|
| Folder    | `1-4-4-resize-text`                |
| Criterion | 1.4.4 Resize Text                  |
| Level     | AA                                 |
| Topic     | Text Zoom Without Loss             |

**Summary:** Text must be resizable up to 200% without loss of content or functionality.

**Success:** All content remains visible and functional when text is enlarged to 200% via browser zoom.

---

### [1.4.5 Images of Text](1-4-5-images-of-text/SKILL.md)

| Field     | Value                              |
|-----------|------------------------------------|
| Folder    | `1-4-5-images-of-text`             |
| Criterion | 1.4.5 Images of Text               |
| Level     | AA                                 |
| Topic     | Text Alternative to Images         |

**Summary:** Real text must be used instead of images of text unless the image is customizable or the presentation is essential.

**Success:** Text is rendered as HTML with CSS styling rather than as rasterized images.

---

### [1.4.6 Contrast (Enhanced)](1-4-6-contrast-enhanced/SKILL.md)

| Field     | Value                              |
|-----------|------------------------------------|
| Folder    | `1-4-6-contrast-enhanced`          |
| Criterion | 1.4.6 Contrast (Enhanced)          |
| Level     | AAA                                |
| Topic     | Enhanced Contrast Requirements     |

**Summary:** Text must have a contrast ratio of at least 7:1 against background (4.5:1 for large text).

**Success:** All text meets the enhanced 7:1 / 4.5:1 contrast thresholds for AAA compliance.

---

### [1.4.7 Low or No Background Audio](1-4-7-low-or-no-background-audio/SKILL.md)

| Field     | Value                              |
|-----------|------------------------------------|
| Folder    | `1-4-7-low-or-no-background-audio` |
| Criterion | 1.4.7 Low or No Background Audio   |
| Level     | AAA                                |
| Topic     | Speech Audio Clarity               |

**Summary:** Prerecorded speech-primary audio must have no background sounds or allow background audio to be turned off.

**Success:** Background audio is at least 20 dB quieter than foreground speech or can be disabled by the user.

---

### [1.4.8 Visual Presentation](1-4-8-visual-presentation/SKILL.md)

| Field     | Value                              |
|-----------|------------------------------------|
| Folder    | `1-4-8-visual-presentation`        |
| Criterion | 1.4.8 Visual Presentation          |
| Level     | AAA                                |
| Topic     | Customizable Text Appearance       |

**Summary:** A mechanism must exist for users to customize text color, line width, alignment, spacing, and resize to 200% without horizontal scrolling.

**Success:** Users can adjust all five visual presentation properties without content loss or horizontal scrolling.

---

### [1.4.9 Images of Text (No Exception)](1-4-9-images-of-text-no-exception/SKILL.md)

| Field     | Value                                   |
|-----------|-----------------------------------------|
| Folder    | `1-4-9-images-of-text-no-exception`     |
| Criterion | 1.4.9 Images of Text (No Exception)     |
| Level     | AAA                                     |
| Topic     | No Images of Text (AAA)                 |

**Summary:** Images of text are only allowed when purely decorative or when a specific visual presentation is essential.

**Success:** All text is rendered as real text; remaining images of text are documented as decorative or essential.

---

### [1.4.10 Reflow](1-4-10-reflow/SKILL.md)

| Field     | Value                              |
|-----------|------------------------------------|
| Folder    | `1-4-10-reflow`                    |
| Criterion | 1.4.10 Reflow                      |
| Level     | AA                                 |
| Topic     | Responsive Single-Column Layout    |

**Summary:** Content must reflow at 320 CSS pixels wide without loss of information or two-dimensional scrolling.

**Success:** All content is readable and functional in a single column at 320px viewport without requiring horizontal scroll.

---

### [1.4.11 Non-text Contrast](1-4-11-non-text-contrast/SKILL.md)

| Field     | Value                              |
|-----------|------------------------------------|
| Folder    | `1-4-11-non-text-contrast`         |
| Criterion | 1.4.11 Non-text Contrast           |
| Level     | AA                                 |
| Topic     | UI Component Contrast              |

**Summary:** User interface components and graphical objects must have a contrast ratio of at least 3:1 against adjacent colors.

**Success:** All UI component boundaries, icons, and focus indicators meet the 3:1 contrast requirement.

---

### [1.4.12 Text Spacing](1-4-12-text-spacing/SKILL.md)

| Field     | Value                              |
|-----------|------------------------------------|
| Folder    | `1-4-12-text-spacing`              |
| Criterion | 1.4.12 Text Spacing                |
| Level     | AA                                 |
| Topic     | Text Spacing Overrides             |

**Summary:** Content must not clip or overlap when text spacing is overridden to specified thresholds.

**Success:** Content survives all text spacing overrides with no clipping, overlap, or loss of functionality.

---

### [1.4.13 Content on Hover or Focus](1-4-13-content-on-hover-or-focus/SKILL.md)

| Field     | Value                              |
|-----------|------------------------------------|
| Folder    | `1-4-13-content-on-hover-or-focus` |
| Criterion | 1.4.13 Content on Hover or Focus   |
| Level     | AA                                 |
| Topic     | Tooltip Behavior Rules             |

**Summary:** Content appearing on hover or focus must be dismissable, hoverable, and persistent.

**Success:** All hover/focus-triggered content can be dismissed via Escape, entered without closing, and remains until dismissed.

---

## Guideline 2.4 — Navigable

---

### [2.4.1 Bypass Blocks](2-4-1-bypass-blocks/SKILL.md)

| Field     | Value                              |
|-----------|------------------------------------|
| Folder    | `2-4-1-bypass-blocks`              |
| Criterion | 2.4.1 Bypass Blocks                |
| Level     | A                                  |
| Topic     | Skip Navigation Links              |

**Summary:** A mechanism must exist to bypass repeated content blocks so keyboard users reach primary content directly.

**Success:** A skip-to-main-content link is the first focusable element and correctly targets the main content.

---

### [2.4.2 Page Titled](2-4-2-page-titled/SKILL.md)

| Field     | Value                              |
|-----------|------------------------------------|
| Folder    | `2-4-2-page-titled`                |
| Criterion | 2.4.2 Page Titled                  |
| Level     | A                                  |
| Topic     | Descriptive Page Titles            |

**Summary:** Every web page must have a descriptive title that identifies the page's topic or purpose.

**Success:** Each page has a unique, descriptive title that matches or aligns with the primary heading.

---

### [2.4.3 Focus Order](2-4-3-focus-order/SKILL.md)

| Field     | Value                              |
|-----------|------------------------------------|
| Folder    | `2-4-3-focus-order`                |
| Criterion | 2.4.3 Focus Order                  |
| Level     | A                                  |
| Topic     | Logical Tab Sequence               |

**Summary:** Focusable components must receive focus in an order that preserves meaning and operability.

**Success:** Tab order follows the reading order; no positive tabindex values are used to create illogical jumps.

---

### [2.4.4 Link Purpose (In Context)](2-4-4-link-purpose-in-context/SKILL.md)

| Field     | Value                              |
|-----------|------------------------------------|
| Folder    | `2-4-4-link-purpose-in-context`    |
| Criterion | 2.4.4 Link Purpose (In Context)    |
| Level     | A                                  |
| Topic     | Link Text Clarity                  |

**Summary:** The purpose of each link must be determinable from the link text alone or combined with programmatic context.

**Success:** All links have descriptive text or are clarified by their surrounding sentence, list item, or table cell.

---

### [2.4.5 Multiple Ways](2-4-5-multiple-ways/SKILL.md)

| Field     | Value                              |
|-----------|------------------------------------|
| Folder    | `2-4-5-multiple-ways`              |
| Criterion | 2.4.5 Multiple Ways                |
| Level     | AA                                 |
| Topic     | Navigation Paths                   |

**Summary:** At least two different ways must be available to locate any non-process page within a site.

**Success:** Every page is reachable through at least two distinct navigation methods (e.g., navigation links and search).

---

### [2.4.6 Headings and Labels](2-4-6-headings-and-labels/SKILL.md)

| Field     | Value                              |
|-----------|------------------------------------|
| Folder    | `2-4-6-headings-and-labels`        |
| Criterion | 2.4.6 Headings and Labels          |
| Level     | AA                                 |
| Topic     | Descriptive Headings & Labels      |

**Summary:** Headings and labels must describe the topic or purpose of their associated content or control.

**Success:** All headings are unique and descriptive; all form labels are specific to the input's expected data.

---

### [2.4.7 Focus Visible](2-4-7-focus-visible/SKILL.md)

| Field     | Value                              |
|-----------|------------------------------------|
| Folder    | `2-4-7-focus-visible`              |
| Criterion | 2.4.7 Focus Visible                |
| Level     | AA                                 |
| Topic     | Keyboard Focus Indicators          |

**Summary:** Keyboard focus indicators must be visible on all interactive elements.

**Success:** Every focusable element shows a visible focus ring when navigated by keyboard.

---

### [2.4.8 Location](2-4-8-location/SKILL.md)

| Field     | Value                              |
|-----------|------------------------------------|
| Folder    | `2-4-8-location`                   |
| Criterion | 2.4.8 Location                     |
| Level     | AAA                                |
| Topic     | User Position in Site              |

**Summary:** Users must have information about their location within a set of web pages.

**Success:** A breadcrumb trail, active navigation indicator, or site map shows the user's current location.

---

### [2.4.9 Link Purpose (Link Only)](2-4-9-link-purpose-link-only/SKILL.md)

| Field     | Value                              |
|-----------|------------------------------------|
| Folder    | `2-4-9-link-purpose-link-only`     |
| Criterion | 2.4.9 Link Purpose (Link Only)     |
| Level     | AAA                                |
| Topic     | Self-Describing Link Text          |

**Summary:** The purpose of every link must be determinable from the link text alone without requiring context.

**Success:** All link text is self-descriptive and would be clear in a link list extracted from the page.

---

### [2.4.10 Section Headings](2-4-10-section-headings/SKILL.md)

| Field     | Value                              |
|-----------|------------------------------------|
| Folder    | `2-4-10-section-headings`          |
| Criterion | 2.4.10 Section Headings            |
| Level     | AAA                                |
| Topic     | Heading-Based Organization         |

**Summary:** Organized sections of content must be introduced with heading elements.

**Success:** Every visually distinct section is preceded by an appropriate heading element.

---

### [2.4.11 Focus Not Obscured (Minimum)](2-4-11-focus-not-obscured-minimum/SKILL.md)

| Field     | Value                                    |
|-----------|------------------------------------------|
| Folder    | `2-4-11-focus-not-obscured-minimum`      |
| Criterion | 2.4.11 Focus Not Obscured (Minimum)      |
| Level     | AA                                       |
| Topic     | Sticky Header Management                 |

**Summary:** Focused elements must not be entirely hidden by author-created sticky content like headers or footers.

**Success:** Focused elements are at least partially visible; scroll-padding is applied to account for sticky overlays.

---

### [2.4.12 Focus Not Obscured (Enhanced)](2-4-12-focus-not-obscured-enhanced/SKILL.md)

| Field     | Value                                    |
|-----------|------------------------------------------|
| Folder    | `2-4-12-focus-not-obscured-enhanced`     |
| Criterion | 2.4.12 Focus Not Obscured (Enhanced)     |
| Level     | AAA                                      |
| Topic     | Full Focus Visibility                    |

**Summary:** When a UI component receives focus, no part of it must be hidden by author-created content.

**Success:** Focused elements are 100% visible; scroll-padding clears all sticky headers and footers.

---

### [2.4.13 Focus Appearance](2-4-13-focus-appearance/SKILL.md)

| Field     | Value                              |
|-----------|------------------------------------|
| Folder    | `2-4-13-focus-appearance`          |
| Criterion | 2.4.13 Focus Appearance            |
| Level     | AAA                                |
| Topic     | Focus Indicator Size & Contrast    |

**Summary:** Focus indicators must meet minimum area (2px perimeter) and contrast (3:1 change) requirements.

**Success:** All focus indicators are at least 2px thick and have 3:1 contrast between focused and unfocused states.

---

## Guideline 2.5 — Input Modalities

---

### [2.5.1 Pointer Gestures](2-5-1-pointer-gestures/SKILL.md)

| Field     | Value                              |
|-----------|------------------------------------|
| Folder    | `2-5-1-pointer-gestures`           |
| Criterion | 2.5.1 Pointer Gestures             |
| Level     | A                                  |
| Topic     | Single-Pointer Alternatives        |

**Summary:** All functionality using multipoint or path-based gestures must also be operable with a single pointer.

**Success:** Swipes, pinches, and path gestures have button or menu alternatives for single-pointer users.

---

### [2.5.2 Pointer Cancellation](2-5-2-pointer-cancellation/SKILL.md)

| Field     | Value                              |
|-----------|------------------------------------|
| Folder    | `2-5-2-pointer-cancellation`       |
| Criterion | 2.5.2 Pointer Cancellation         |
| Level     | A                                  |
| Topic     | Up-Event Activation                |

**Summary:** Single-pointer functionality must not activate on the down-event unless abort/undo or up-reversal is provided.

**Success:** Actions are triggered on pointer-up; users can abort mis-taps by moving off target before releasing.

---

### [2.5.3 Label in Name](2-5-3-label-in-name/SKILL.md)

| Field     | Value                              |
|-----------|------------------------------------|
| Folder    | `2-5-3-label-in-name`              |
| Criterion | 2.5.3 Label in Name                |
| Level     | A                                  |
| Topic     | Voice-Friendly Control Names       |

**Summary:** UI components with visible labels must have accessible names containing that visible text.

**Success:** All aria-label values start with or include the visible label text for speech input compatibility.

---

### [2.5.4 Motion Actuation](2-5-4-motion-actuation/SKILL.md)

| Field     | Value                              |
|-----------|------------------------------------|
| Folder    | `2-5-4-motion-actuation`           |
| Criterion | 2.5.4 Motion Actuation             |
| Level     | A                                  |
| Topic     | Motion Gesture Alternatives        |

**Summary:** Functionality triggered by device motion must have a UI alternative and be disableable.

**Success:** Motion-triggered features have button controls and a settings toggle to disable motion response.

---

### [2.5.5 Target Size (Enhanced)](2-5-5-target-size-enhanced/SKILL.md)

| Field     | Value                              |
|-----------|------------------------------------|
| Folder    | `2-5-5-target-size-enhanced`       |
| Criterion | 2.5.5 Target Size (Enhanced)       |
| Level     | AAA                                |
| Topic     | Large Touch Targets                |

**Summary:** Pointer input targets must be at least 44×44 CSS pixels.

**Success:** All interactive controls are at least 44×44 CSS pixels, or an equivalent larger control exists.

---

### [2.5.6 Concurrent Input Mechanisms](2-5-6-concurrent-input-mechanisms/SKILL.md)

| Field     | Value                                |
|-----------|--------------------------------------|
| Folder    | `2-5-6-concurrent-input-mechanisms`  |
| Criterion | 2.5.6 Concurrent Input Mechanisms    |
| Level     | AAA                                  |
| Topic     | Multi-Modal Input Support            |

**Summary:** Content must not restrict users to a single input modality; keyboard, mouse, touch, and speech must all work.

**Success:** All interactive controls respond to multiple input types without input-type detection locking out other modalities.

---

### [2.5.7 Dragging Movements](2-5-7-dragging-movements/SKILL.md)

| Field     | Value                              |
|-----------|------------------------------------|
| Folder    | `2-5-7-dragging-movements`         |
| Criterion | 2.5.7 Dragging Movements           |
| Level     | AA                                 |
| Topic     | Drag Alternatives                  |

**Summary:** All functionality requiring dragging must also be operable with a single pointer without dragging.

**Success:** Drag-to-reorder lists have up/down buttons; drag-to-pan maps have arrow button alternatives.

---

### [2.5.8 Target Size (Minimum)](2-5-8-target-size-minimum/SKILL.md)

| Field     | Value                              |
|-----------|------------------------------------|
| Folder    | `2-5-8-target-size-minimum`        |
| Criterion | 2.5.8 Target Size (Minimum)        |
| Level     | AA                                 |
| Topic     | Minimum Touch Target Size          |

**Summary:** Pointer input targets must be at least 24×24 CSS pixels or satisfy a spacing exception.

**Success:** All interactive controls are at least 24×24 CSS pixels, or 24px-diameter circles around targets do not overlap.

---

## Guideline 3.1 — Readable

---

### [3.1.1 Language of Page](3-1-1-language-of-page/SKILL.md)

| Field     | Value                              |
|-----------|------------------------------------|
| Folder    | `3-1-1-language-of-page`           |
| Criterion | 3.1.1 Language of Page             |
| Level     | A                                  |
| Topic     | Primary Language Declaration       |

**Summary:** The default human language of each web page must be programmatically determinable via a lang attribute.

**Success:** The `<html>` element has a valid lang attribute matching the page's primary language.

---

### [3.1.2 Language of Parts](3-1-2-language-of-parts/SKILL.md)

| Field     | Value                              |
|-----------|------------------------------------|
| Folder    | `3-1-2-language-of-parts`          |
| Criterion | 3.1.2 Language of Parts            |
| Level     | AA                                 |
| Topic     | Multilingual Content Marking       |

**Summary:** Language changes within a page must be programmatically marked with lang attributes.

**Success:** Foreign-language passages are wrapped with lang attributes; proper names and adopted terms are intentionally unmarked.

---

### [3.1.3 Unusual Words](3-1-3-unusual-words/SKILL.md)

| Field     | Value                              |
|-----------|------------------------------------|
| Folder    | `3-1-3-unusual-words`              |
| Criterion | 3.1.3 Unusual Words                |
| Level     | AAA                                |
| Topic     | Jargon and Idiom Definitions       |

**Summary:** Words used in unusual, restricted, or figurative ways must have a mechanism to identify their definitions.

**Success:** Technical jargon, idioms, and restricted-use terms are linked to glossary entries or have inline definitions.

---

### [3.1.4 Abbreviations](3-1-4-abbreviations/SKILL.md)

| Field     | Value                              |
|-----------|------------------------------------|
| Folder    | `3-1-4-abbreviations`              |
| Criterion | 3.1.4 Abbreviations                |
| Level     | AAA                                |
| Topic     | Abbreviation Expansion             |

**Summary:** A mechanism must be available to identify the expanded form of any abbreviation.

**Success:** All acronyms and initialisms are expanded at first occurrence, linked to a glossary, or carry `<abbr title>` attributes.

---

### [3.1.5 Reading Level](3-1-5-reading-level/SKILL.md)

| Field     | Value                              |
|-----------|------------------------------------|
| Folder    | `3-1-5-reading-level`              |
| Criterion | 3.1.5 Reading Level                |
| Level     | AAA                                |
| Topic     | Supplemental Plain Language        |

**Summary:** Text requiring reading ability beyond lower secondary level must have supplemental accessible versions.

**Success:** Complex content has a plain-language summary, audio version, or visual aids alongside the full text.

---

### [3.1.6 Pronunciation](3-1-6-pronunciation/SKILL.md)

| Field     | Value                              |
|-----------|------------------------------------|
| Folder    | `3-1-6-pronunciation`              |
| Criterion | 3.1.6 Pronunciation                |
| Level     | AAA                                |
| Topic     | Pronunciation Disambiguation       |

**Summary:** Words with meaning-ambiguous pronunciation must have a mechanism to identify their pronunciation.

**Success:** Heteronyms and ambiguous-pronunciation words include pronunciation mechanisms (IPA, audio, ruby annotations).

---

## Guideline 3.2 — Predictable

---

### [3.2.1 On Focus](3-2-1-on-focus/SKILL.md)

| Field     | Value                              |
|-----------|------------------------------------|
| Folder    | `3-2-1-on-focus`                   |
| Criterion | 3.2.1 On Focus                     |
| Level     | A                                  |
| Topic     | No Context Change on Focus         |

**Summary:** Receiving focus must not trigger a change of context without user activation.

**Success:** Focus events do not submit forms, open windows, or redirect pages; only explicit user actions do.

---

### [3.2.2 On Input](3-2-2-on-input/SKILL.md)

| Field     | Value                              |
|-----------|------------------------------------|
| Folder    | `3-2-2-on-input`                   |
| Criterion | 3.2.2 On Input                     |
| Level     | A                                  |
| Topic     | No Auto-Submit on Change           |

**Summary:** Changing a control's setting must not auto-trigger a context change unless the user is forewarned.

**Success:** Select dropdowns and checkboxes require explicit submit buttons; users are warned if input causes navigation.

---

### [3.2.3 Consistent Navigation](3-2-3-consistent-navigation/SKILL.md)

| Field     | Value                              |
|-----------|------------------------------------|
| Folder    | `3-2-3-consistent-navigation`      |
| Criterion | 3.2.3 Consistent Navigation        |
| Level     | AA                                 |
| Topic     | Stable Navigation Order            |

**Summary:** Navigation mechanisms repeated across pages must appear in the same relative order.

**Success:** Header and footer navigation items maintain identical order on all pages; DOM order is consistent.

---

### [3.2.4 Consistent Identification](3-2-4-consistent-identification/SKILL.md)

| Field     | Value                              |
|-----------|------------------------------------|
| Folder    | `3-2-4-consistent-identification`  |
| Criterion | 3.2.4 Consistent Identification    |
| Level     | AA                                 |
| Topic     | Consistent Control Labels          |

**Summary:** Components with the same functionality must be identified consistently across pages.

**Success:** Search fields, close buttons, and other repeated controls have identical labels and accessible names site-wide.

---

### [3.2.5 Change on Request](3-2-5-change-on-request/SKILL.md)

| Field     | Value                              |
|-----------|------------------------------------|
| Folder    | `3-2-5-change-on-request`          |
| Criterion | 3.2.5 Change on Request            |
| Level     | AAA                                |
| Topic     | Explicit User Request Required     |

**Summary:** Changes of context are allowed only in response to an explicit user request.

**Success:** All page navigation, form submission, and window opening occurs in response to deliberate user action.

---

### [3.2.6 Consistent Help](3-2-6-consistent-help/SKILL.md)

| Field     | Value                              |
|-----------|------------------------------------|
| Folder    | `3-2-6-consistent-help`            |
| Criterion | 3.2.6 Consistent Help              |
| Level     | A                                  |
| Topic     | Help Access Consistency            |

**Summary:** Help mechanisms must be consistently accessible and identified across pages.

**Success:** Help links, support contacts, or assistance mechanisms appear in the same location on all pages.

---

## Guideline 3.3 — Input Assistance

---

### [3.3.1 Error Identification](3-3-1-error-identification/SKILL.md)

| Field     | Value                              |
|-----------|------------------------------------|
| Folder    | `3-3-1-error-identification`       |
| Criterion | 3.3.1 Error Identification         |
| Level     | A                                  |
| Topic     | Error Messages & Locations         |

**Summary:** Validation errors must be identified to users and described in text; location must be programmatically determinable.

**Success:** Invalid fields are marked with `aria-invalid="true"` and linked to error messages via `aria-describedby`.

---

### [3.3.2 Labels or Instructions](3-3-2-labels-or-instructions/SKILL.md)

| Field     | Value                              |
|-----------|------------------------------------|
| Folder    | `3-3-2-labels-or-instructions`     |
| Criterion | 3.3.2 Labels or Instructions       |
| Level     | A                                  |
| Topic     | Form Label Requirements            |

**Summary:** Form inputs requiring user input must have associated labels or instructions.

**Success:** Every form field has a programmatically associated label via `<label>`, `aria-labelledby`, or `aria-label`.

---

### [3.3.3 Error Suggestion](3-3-3-error-suggestion/SKILL.md)

| Field     | Value                              |
|-----------|------------------------------------|
| Folder    | `3-3-3-error-suggestion`           |
| Criterion | 3.3.3 Error Suggestion             |
| Level     | AA                                 |
| Topic     | Error Recovery Guidance            |

**Summary:** When input errors are detected, suggestions for correction must be provided.

**Success:** Error messages include specific guidance on how to correct the invalid input.

---

### [3.3.4 Error Prevention (Legal, Financial, Data)](3-3-4-error-prevention-legal-financial-data/SKILL.md)

| Field     | Value                                             |
|-----------|---------------------------------------------------|
| Folder    | `3-3-4-error-prevention-legal-financial-data`     |
| Criterion | 3.3.4 Error Prevention (Legal, Financial, Data)   |
| Level     | AA                                                |
| Topic     | High-Stakes Transaction Safety                    |

**Summary:** For transactions involving legal or financial commitments, errors must be reversible or confirmed.

**Success:** Users can review, correct, and confirm critical transactions before submission.

---

### [3.3.5 Help](3-3-5-help/SKILL.md)

| Field     | Value                              |
|-----------|------------------------------------|
| Folder    | `3-3-5-help`                       |
| Criterion | 3.3.5 Help                         |
| Level     | AAA                                |
| Topic     | Contextual Help Availability       |

**Summary:** Context-sensitive help must be available for form inputs and processes.

**Success:** Help links or descriptions are available for complex form fields and multi-step processes.

---

### [3.3.6 Error Prevention (All)](3-3-6-error-prevention-all/SKILL.md)

| Field     | Value                              |
|-----------|------------------------------------|
| Folder    | `3-3-6-error-prevention-all`       |
| Criterion | 3.3.6 Error Prevention (All)       |
| Level     | AAA                                |
| Topic     | Prevention & Recovery for All      |

**Summary:** For all submissions, errors must be reversible, confirmed, or prevented.

**Success:** All forms provide error correction or confirmation mechanisms for user submissions.

---

### [3.3.7 Redundant Entry](3-3-7-redundant-entry/SKILL.md)

| Field     | Value                              |
|-----------|------------------------------------|
| Folder    | `3-3-7-redundant-entry`            |
| Criterion | 3.3.7 Redundant Entry              |
| Level     | A                                  |
| Topic     | Avoid Re-Entry of Information      |

**Summary:** Previously entered information must be auto-populated or available for re-selection.

**Success:** Users are not required to re-enter data in multi-step processes; autocomplete is enabled where applicable.

---

### [3.3.8 Accessible Authentication (Minimum)](3-3-8-accessible-authentication-minimum/SKILL.md)

| Field     | Value                                       |
|-----------|---------------------------------------------|
| Folder    | `3-3-8-accessible-authentication-minimum`   |
| Criterion | 3.3.8 Accessible Authentication (Minimum)   |
| Level     | AA                                          |
| Topic     | Cognitive Load in Auth                      |

**Summary:** Authentication must not rely on memory-intensive mechanisms like CAPTCHA without alternatives.

**Success:** Auth mechanisms provide non-cognitive alternatives (e.g., object recognition without relying on recall).

---

### [3.3.9 Accessible Authentication (Enhanced)](3-3-9-accessible-authentication-enhanced/SKILL.md)

| Field     | Value                                        |
|-----------|----------------------------------------------|
| Folder    | `3-3-9-accessible-authentication-enhanced`   |
| Criterion | 3.3.9 Accessible Authentication (Enhanced)   |
| Level     | AAA                                          |
| Topic     | Fully Accessible Authentication              |

**Summary:** Authentication must avoid cognitive function tests entirely or provide accessible alternatives.

**Success:** No cognitive function tests are required; accessible methods like passkeys work without memory tests.
