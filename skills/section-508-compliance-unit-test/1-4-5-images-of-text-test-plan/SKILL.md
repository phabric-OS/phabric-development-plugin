---
name: 1-4-5-images-of-text-test-plan
description: Unit test plan for WCAG 2.2 SC 1.4.5 Images of Text — verify that images of text are only used for decoration or where a specific visual presentation is essential. Level AA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# Unit Test Plan — SC 1.4.5: Images of Text (Level AA)

## Test Objective

Text must be presented using actual text characters rather than as bitmapped or rasterized images of text, except when the visual presentation of the text is essential (e.g., a logotype or brand trademark) or when the image of text is purely decorative. This ensures text can be zoomed, recolored, and read by assistive technology without quality degradation.

## Skill Reference

→ [`skills/section-508-compliance/1-4-5-images-of-text/SKILL.md`](../section-508-compliance/1-4-5-images-of-text/SKILL.md)

## Prerequisites

| Item | Requirement |
|---|---|
| Application state | Deployed to test environment with representative content including headers, banners, marketing sections, and any custom-designed UI elements |
| Tools — Automated | axe-core 4.x (no direct rule — manual inspection required) |
| Tools — Screen Reader | NVDA + Firefox — confirm whether text in images is announced or silently skipped |
| Tools — Visual | Browser DevTools (Elements panel); Images off mode (browser setting or DevTools) |
| Test data | All pages with graphical headers, hero images, banner text, certificate or badge images, button images, and any image assets that appear to contain text |

---

## Test Cases

### TC-1: Heading and Section Title Text Is Rendered as HTML Text, Not as Images

**Method:** Manual — DOM Inspection
**Platform:** All / Power Pages

**Steps:**
1. Identify all visible headings and section titles on major page templates.
2. Inspect each heading in DevTools; confirm the element is `<h1>`–`<h6>` or a text-bearing element — not an `<img>` with text rendered in the image file.
3. Disable images in the browser (DevTools > Rendering > disable images, or use a browser extension); verify all headings remain visible as text.
4. Zoom to 200%; confirm heading text scales crisply without pixelation (rasterized image text becomes blurry at 200%).

**Pass Criteria:**
- All headings and section titles are rendered as real HTML text, not as images.
- Text remains sharp and fully visible with images disabled or at 200% zoom.

**Fail Criteria:**
- A page hero uses an `<img>` tag containing a graphic with the product name rendered as text in the image file.
- Heading text becomes blurry at 200% zoom (indicating a rasterized image of text).

---

### TC-2: Banner and Hero Image Text Is Not the Sole Presentation of Information

**Method:** Manual — Visual + DOM Inspection
**Platform:** All / Power Pages

**Steps:**
1. Identify all banner, hero, and promotional sections containing text overlaid on or embedded in images.
2. Inspect whether the text visible in the image also exists as real HTML text on the page (either visible or via `alt` text on the image).
3. Disable images; verify any information conveyed by the text in the image is still available as real HTML text.
4. If the image text is purely decorative and the same information is provided in real HTML text, the image is acceptable.

**Pass Criteria:**
- Text information in hero/banner images is duplicated as real HTML text on the page, OR the image of text is purely decorative and all substantive information is in real HTML text.

**Fail Criteria:**
- A hero banner image contains a promotional headline that exists only in the image file with no equivalent HTML text anywhere on the page.
- Disabling images causes meaningful text information to disappear from the page entirely.

---

### TC-3: Button and CTA Text Is Rendered as HTML Text, Not as Image Buttons

**Method:** Manual — DOM Inspection
**Platform:** All / Power Pages / PCF

**Steps:**
1. Inspect all call-to-action buttons and link buttons in DevTools.
2. Verify each button uses a `<button>` or `<a>` element with real text content — not an `<img>` or CSS `background-image` containing the button text.
3. Check `<input type="image">` elements: if present, verify they are not used for buttons where a standard button with text could serve the same purpose.
4. Zoom to 200%; confirm button labels are sharp and scalable.

**Pass Criteria:**
- All actionable buttons use real HTML text labels, not image-based text.
- `<input type="image">` is not used as a substitute for a button with text unless the image is a logotype (e.g., a branded sign-in button).

**Fail Criteria:**
- A "Download PDF" button is implemented as `<img src="download-btn.png" alt="Download PDF">` rather than a `<button>` with text.

---

### TC-4: Logos and Wordmarks Are Correctly Treated as Essential Image-of-Text Exceptions

**Method:** Manual — Content Review
**Platform:** All / Power Pages

**Steps:**
1. Identify all logo and brand wordmark images in the application.
2. Confirm each logo `<img>` has an `alt` attribute conveying the organization/brand name (e.g., `alt="Contoso logo"`).
3. Verify the logo is used only for brand identification purposes (an essential exception) and not as a substitute for a heading or section title that could be real text.
4. Confirm logos are not reused elsewhere as content headings (e.g., the same logo image used as an H1 substitute on an internal page).

**Pass Criteria:**
- Logo/wordmark images are limited to brand identification contexts and have descriptive `alt` text.
- Internal page headings use real HTML text, not brand wordmark images.

**Fail Criteria:**
- The site's internal dashboard uses the company wordmark image as the page `<h1>` with no other real-text heading.

---

### TC-5: CSS Background Images Do Not Convey Text Information

**Method:** Manual — Code + Visual Review
**Platform:** All / Power Pages / PCF

**Steps:**
1. Inspect all CSS `background-image` properties in the application stylesheet for instances where the image file contains text (e.g., a banner background with a promotional slogan baked into the image).
2. For each identified CSS background image containing text, verify the same text information is available as real HTML text in the adjacent markup.
3. Disable CSS (DevTools > Rendering > disable CSS); verify no text information is lost.

**Pass Criteria:**
- No meaningful text information exists only within CSS background images.
- Disabling CSS does not cause any text information to disappear.

**Fail Criteria:**
- A section header's background image contains a decorative slogan that is presented as primary marketing content, with no HTML text equivalent.

---

## Automated Test Pattern

```tsx
// jest — 1.4.5 Images of Text: detect input[type=image] used as text buttons
import { render } from '@testing-library/react';
import { LandingPage } from './LandingPage';

it('does not use input[type=image] as a substitute for text buttons (1.4.5)', () => {
  const { container } = render(<LandingPage />);
  const imageInputs = container.querySelectorAll('input[type="image"]');
  // input[type=image] should only exist for genuinely essential image-based controls
  // For most applications, this should be zero
  expect(imageInputs.length).toBe(0);
});

it('hero section contains real HTML text alongside or instead of image text', () => {
  const { container } = render(<LandingPage />);
  const hero = container.querySelector('.hero, [class*="hero"], [class*="banner"]');
  if (hero) {
    // Hero section should contain at least one real text element
    const realText = hero.querySelector('h1, h2, p, span, [class*="title"], [class*="headline"]');
    expect(realText).not.toBeNull();
    expect(realText?.textContent?.trim().length).toBeGreaterThan(0);
  }
});
```

---

## Acceptance Criteria Summary

| TC ID | Title | Method | Pass | Fail |
|---|---|---|---|---|
| TC-1 | Heading Text Is Rendered as HTML Text, Not Images | Manual | [ ] | [ ] |
| TC-2 | Banner/Hero Image Text Is Not Sole Presentation | Manual | [ ] | [ ] |
| TC-3 | Button and CTA Text Is HTML Text, Not Image Buttons | Manual | [ ] | [ ] |
| TC-4 | Logos Treated as Essential Image-of-Text Exceptions | Manual | [ ] | [ ] |
| TC-5 | CSS Background Images Do Not Convey Text Information | Manual | [ ] | [ ] |

---

## Common Failure Patterns — Power Platform

- **Canvas Apps:** Canvas App Label controls render as real text in the canvas — this is acceptable. However, developers sometimes use Image controls with pre-rendered text for stylistic reasons (custom fonts); replace with Label controls and apply custom fonts via the Canvas App theme.
- **Model-Driven / Power Pages:** Marketing-focused portal pages frequently use hero images with promotional text baked into the image file. Work with the design team to separate text from image using HTML overlays and CSS positioning.
- **PCF / React:** Custom PCF components that display styled banners may use `<img>` tags with text for cross-browser font rendering consistency; replace with real text styled via web fonts (Google Fonts, Azure CDN).

---

## Remediation on Failure

- Replace `<img>` elements containing text content with real HTML text styled with CSS and web fonts (technique C22); web fonts provide the same visual presentation as images of text without the accessibility drawbacks.
- For hero banners, layer real HTML text over a background image using CSS positioning (`position: absolute` text over `background-image` container) rather than embedding text in the image file (technique C22).
- Retain image-of-text only for logotypes and brand wordmarks where the specific visual rendering is legally or brand-required (essential exception per SC 1.4.5).
- For Canvas Apps, use Label controls with themed typography rather than Image controls containing pre-rendered text.
