---
name: 1-4-9-images-of-text-no-exception-test-plan
description: Unit test plan for WCAG 2.2 SC 1.4.9 Images of Text (No Exception) — verify images of text are used only for decoration or where the visual presentation is essential, with no customization exception. Level AAA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# Unit Test Plan — SC 1.4.9: Images of Text (No Exception) (Level AAA)

## Test Objective

Images of text must only be used in two strictly defined cases: (1) the image is purely decorative, or (2) a specific visual presentation of the text is essential and cannot be reproduced using real text with CSS styling. Unlike SC 1.4.5, there is no exception for customizable images of text — the criterion is absolute.

## Skill Reference

→ [`skills/section-508-compliance/1-4-9-images-of-text-no-exception/SKILL.md`](../section-508-compliance/1-4-9-images-of-text-no-exception/SKILL.md)

## Prerequisites

| Item | Requirement |
|---|---|
| Application state | Deployed to test environment with representative pages including headers, banners, marketing sections, certificates, and any graphical text elements |
| Tools — Automated | axe-core 4.x (no direct rule — manual inspection required) |
| Tools — Screen Reader | NVDA + Firefox — confirm whether image text is announced or silently skipped |
| Tools — Visual | Browser DevTools (Elements panel); Images disabled mode |
| Test data | All pages with: branded headers, hero sections, certificate templates, award badges, decorative text graphics, button images, any non-logo image containing readable text |

---

## Test Cases

### TC-1: No Informative Content Is Delivered Only as an Image of Text

**Method:** Manual — DOM and Visual Inspection
**Platform:** All / Power Pages

**Steps:**
1. Review all pages for `<img>`, `<svg>`, or CSS `background-image` elements that appear to contain readable text.
2. For each identified image of text, determine: is the text purely decorative (no information loss if removed)? Is it a logotype or legally/technically required specific visual presentation?
3. If neither exception applies, the image of text is a violation.
4. Disable images in the browser; verify all informative text content is still present as real HTML text.
5. Cross-reference with SC 1.4.5 findings — any SC 1.4.5 fail also fails SC 1.4.9; additionally, SC 1.4.9 removes the "customizable" exception that existed under 1.4.5.

**Pass Criteria:**
- All images of text are either purely decorative (alt="" or aria-hidden="true") or meet the essential exception (logotype, handwriting sample, screenshot of a document).
- No informative text content is delivered solely through an image.

**Fail Criteria:**
- A "Featured Article" banner uses an image file containing the headline text rather than real HTML text.
- A styled pull-quote is delivered as a PNG image rather than a styled HTML `<blockquote>`.

---

### TC-2: Decorative Text Graphics Are Properly Hidden from Assistive Technology

**Method:** Manual — DOM Inspection
**Platform:** All / Power Pages / PCF

**Steps:**
1. Identify all decorative graphical text elements (watermarks, background calligraphy, ornamental letter graphics).
2. Verify each decorative image of text has `alt=""` or `aria-hidden="true"` applied.
3. Activate NVDA; navigate through the page and confirm decorative text images are not announced.
4. Confirm removing or hiding these elements does not remove any meaningful content from the page.

**Pass Criteria:**
- All decorative text images are hidden from assistive technology.
- No content information is lost when decorative images are visually hidden or removed.

**Fail Criteria:**
- A watermark image containing a legal notice is marked `alt=""` — this text may be informative (legal) rather than decorative.
- Decorative text images have generic alt text like "decorative" which is read by screen readers unnecessarily.

---

### TC-3: Logotype and Wordmark Exceptions Are Properly Scoped

**Method:** Manual — Content Review
**Platform:** All / Power Pages

**Steps:**
1. Identify all company/brand logotype and wordmark images.
2. Confirm each is used exclusively in a branding context (header logo, footer brand mark, partner logo list) and not repurposed as a section heading or UI control label.
3. Verify each logotype image has an `alt` attribute conveying the brand name (not empty, since the logotype conveys brand identity information).
4. Confirm the logotype is not used as a substitute for a page `<h1>` or navigation landmark on interior pages.

**Pass Criteria:**
- Logotype images are limited to branding contexts, have descriptive `alt` text, and are not used as page headings.

**Fail Criteria:**
- The company wordmark image is used as the only `<h1>` equivalent on interior application pages.
- A partner logo in a content area has no `alt` text identifying the partner name.

---

### TC-4: Certificate and Award Badge Text Uses Real Text or Meets Essential Exception

**Method:** Manual — Content and DOM Review
**Platform:** Power Pages / Model-Driven

**Steps:**
1. Locate any certificate images, badge images, or achievement graphics that contain text (names, dates, award titles).
2. Determine whether the specific visual rendering of the text is essential to the purpose of the certificate (e.g., a digital certificate with a specific decorative font and layout that cannot be reproduced with CSS is an essential exception).
3. If the certificate is used primarily to convey completion data (not for its visual presentation), verify that the same information is available as real HTML text alongside the certificate image.
4. Confirm the certificate image has `alt` text or `aria-describedby` that conveys all the textual information in the certificate.

**Pass Criteria:**
- Certificate/badge images either meet the essential exception (specific visual presentation required for the document's purpose) or have a real-text equivalent alongside them.
- All informative text within certificate images is also available as real HTML text.

**Fail Criteria:**
- A completion certificate image contains the user's name, completion date, and course title with no text equivalent — all information is locked in the image.

---

### TC-5: Screenshots and Code Samples Are Supplemented With Real Text

**Method:** Manual — Content Review
**Platform:** Power Pages / Model-Driven

**Steps:**
1. Identify all screenshots of application interfaces, code samples rendered as screenshots, or images of documents used in help content.
2. For each screenshot containing meaningful text (code, configuration values, UI labels), verify the same information is available as real text (code block, transcript, list of values).
3. Verify screenshots of code use a real `<code>` or `<pre>` block alongside the image, or that the screenshot's `alt` or associated description conveys all code shown.
4. Confirm images of documents (forms, contracts) are supplemented with a real-text equivalent or downloadable accessible document.

**Pass Criteria:**
- All screenshots containing informative text are supplemented with equivalent real HTML text.
- Code shown in screenshots is also provided as selectable, copyable text.

**Fail Criteria:**
- A developer guide uses only screenshots of configuration YAML with no real-text code block alternative.
- An image of a form template has no text equivalent; users who cannot see the image cannot access the form structure.

---

## Automated Test Pattern

```tsx
// jest — 1.4.9 Images of Text (No Exception): detect informative images containing text
import { render } from '@testing-library/react';
import { HelpPage } from './HelpPage';

it('code examples are rendered as real text, not screenshots (1.4.9)', () => {
  const { container } = render(<HelpPage />);
  // Code samples should use <code> or <pre> elements, not <img>
  const codeBlocks = container.querySelectorAll('code, pre');
  const codeImages = Array.from(container.querySelectorAll('img')).filter(
    (img) => img.getAttribute('alt')?.toLowerCase().includes('code') ||
             img.getAttribute('alt')?.toLowerCase().includes('example') ||
             img.src?.match(/screenshot|code-sample|snippet/i)
  );
  // If code images exist, real code blocks must also exist
  if (codeImages.length > 0) {
    expect(codeBlocks.length).toBeGreaterThan(0);
  }
});

it('informative images have non-empty alt text or aria-describedby (1.4.9)', () => {
  const { container } = render(<HelpPage />);
  const images = container.querySelectorAll('img:not([aria-hidden="true"])');
  images.forEach((img) => {
    const hasAlt = (img.getAttribute('alt') ?? '').trim().length > 0;
    const hasDescribedBy = img.hasAttribute('aria-describedby');
    const isDecorative = img.getAttribute('alt') === '' || img.getAttribute('role') === 'presentation';
    expect(hasAlt || hasDescribedBy || isDecorative).toBe(true);
  });
});
```

---

## Acceptance Criteria Summary

| TC ID | Title | Method | Pass | Fail |
|---|---|---|---|---|
| TC-1 | No Informative Content Delivered Only as Image of Text | Manual | [ ] | [ ] |
| TC-2 | Decorative Text Graphics Hidden from AT | Manual | [ ] | [ ] |
| TC-3 | Logotype/Wordmark Exceptions Properly Scoped | Manual | [ ] | [ ] |
| TC-4 | Certificate/Badge Text Uses Real Text or Essential Exception | Manual | [ ] | [ ] |
| TC-5 | Screenshots Supplemented With Real Text | Manual | [ ] | [ ] |

---

## Common Failure Patterns — Power Platform

- **Canvas Apps:** Same as SC 1.4.5 — Label controls render real text and are acceptable; Image controls with text baked in are violations. Identify all Image controls and verify they do not contain informative text.
- **Model-Driven / Power Pages:** Help and documentation pages frequently use screenshots of configuration screens as content, with no text alternative for the configuration values shown. Enforce a content publishing standard requiring real-text code blocks alongside all screenshots.
- **PCF / React:** Branded heading components that use `<img>` for a stylized title font instead of a web font are violations; replace with real text and a web font (e.g., Google Fonts or a self-hosted font file).

---

## Remediation on Failure

- Replace all images of text that are not purely decorative or logotypes with real HTML text styled with CSS and web fonts (technique C22); web fonts are now universally supported and eliminate the need for text-as-image for typographic reasons.
- For help documentation screenshots, add a corresponding `<pre>` or `<code>` block with all text content shown in the screenshot, and mark the screenshot as supplemental with `aria-hidden="true"` once the real-text alternative is present.
- For certificate images, add an accessible text summary (`aria-describedby` or a `<details>` disclosure) that lists all text fields in the certificate.
- Note: SC 1.4.9 is AAA level — not required for Section 508 compliance; treat violations as advisory unless AAA conformance is contractually required.
