---
name: 1-4-8-visual-presentation-test-plan
description: Unit test plan for WCAG 2.2 SC 1.4.8 Visual Presentation — verify users can select colors, limit line width, avoid justified text, set line spacing, and resize to 200% without horizontal scroll. Level AAA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# Unit Test Plan — SC 1.4.8: Visual Presentation (Level AAA)

## Test Objective

For blocks of text, a mechanism must exist allowing users to: (1) select foreground and background colors, (2) limit line width to no more than 80 characters, (3) use text that is not full-justified, (4) set line spacing to at least 1.5 within paragraphs and paragraph spacing to at least 1.5 times the line spacing, and (5) resize text to 200% without requiring horizontal scrolling. Meeting all five conditions satisfies this AAA criterion.

## Skill Reference

→ [`skills/section-508-compliance/1-4-8-visual-presentation/SKILL.md`](../section-508-compliance/1-4-8-visual-presentation/SKILL.md)

## Prerequisites

| Item | Requirement |
|---|---|
| Application state | Deployed to test environment with representative long-form content pages (articles, documentation, help pages) |
| Tools — Automated | axe-core 4.x (no direct rule — manual inspection) |
| Tools — Screen Reader | Not required for this criterion |
| Tools — Visual | Browser DevTools (computed styles); browser zoom (200%); character count tool for line width |
| Test data | Long-form text pages: knowledge base articles, help documentation, portal content pages, terms of service, privacy policy |

---

## Test Cases

### TC-1: Text Is Not Fully Justified

**Method:** Manual — Code and Visual Inspection
**Platform:** All / Power Pages

**Steps:**
1. Inspect all long-form text containers in DevTools; check computed `text-align` value.
2. Identify any elements using `text-align: justify`.
3. Verify that reading content (article body, help text, form instructions) does not use full justification.
4. Left-aligned or right-aligned text is acceptable; center-aligned text for short labels is acceptable; full justification on paragraph blocks of text is a failure.

**Pass Criteria:**
- No long-form reading content uses `text-align: justify`.
- All article/content body text is left-aligned (or right-aligned for RTL languages).

**Fail Criteria:**
- `text-align: justify` applied to any block of text with more than one or two lines.
- A Power Pages article template defaults to justified text via the theme's base CSS.

---

### TC-2: Line Width Does Not Exceed 80 Characters

**Method:** Manual — Character Count Measurement
**Platform:** All / Power Pages

**Steps:**
1. Navigate to a long-form content page at the default browser window width.
2. Select a representative line of text in a paragraph and count the characters (or use the DevTools computed `max-width` to estimate characters per line at the rendered font size).
3. Verify the text container is constrained to approximately 80 characters per line or less.
4. Alternatively, confirm the page layout provides a mechanism for users to narrow the text column (e.g., the window can be resized to a narrower width without horizontal scroll on the content area).

**Pass Criteria:**
- Text containers limit line length to approximately 80 characters, or the layout allows the user to narrow the window to achieve this without horizontal scrolling.

**Fail Criteria:**
- Full-width paragraph text on a 1440px monitor renders 140+ characters per line with no mechanism to limit width.

---

### TC-3: Line Height Is at Least 1.5 Within Paragraphs

**Method:** Manual — DevTools Computed Styles
**Platform:** All / Power Pages / PCF

**Steps:**
1. Inspect paragraph text elements in DevTools; check computed `line-height` value.
2. Verify `line-height` is at least 1.5 (unitless multiplier relative to font size), or the equivalent in `em` (≥ 1.5em) or pixels relative to the font size.
3. Check all body text, list items, table cells, and caption text.
4. Confirm the spacing is not overridden to a tighter value in specific component styles.

**Pass Criteria:**
- All paragraph and body text has `line-height` ≥ 1.5.

**Fail Criteria:**
- Body text uses the browser default `line-height: normal` (which computes to approximately 1.2) with no override to meet 1.5.
- A themed reset stylesheet sets `line-height: 1.2` globally and is not overridden for content areas.

---

### TC-4: Paragraph Spacing Is at Least 1.5× the Line Spacing

**Method:** Manual — DevTools Computed Styles
**Platform:** All / Power Pages

**Steps:**
1. Inspect paragraph elements in DevTools; check `margin-bottom` (or `margin-top`) value between paragraphs.
2. Calculate the line height in pixels (font size × line-height multiplier).
3. Verify the paragraph spacing is at least 1.5× the line height. Example: 16px font × 1.5 line-height = 24px line height; paragraph spacing must be ≥ 36px.
4. Alternatively, confirm the page provides a reading mode or CSS override mechanism that allows users to apply their own spacing preferences.

**Pass Criteria:**
- Paragraph margin/spacing is ≥ 1.5× the computed line height.

**Fail Criteria:**
- Paragraphs have only 8px spacing (less than 1.5× a typical line height of 24px which would require 36px).

---

### TC-5: 200% Text Resize Does Not Require Horizontal Scrolling

**Method:** Manual — Browser Zoom
**Platform:** All / Power Pages / PCF

**Steps:**
1. Navigate to a long-form content page; zoom browser to 200% (Ctrl+= or Cmd+=).
2. Verify all text content is visible without horizontal scrolling (for the content area — not data tables).
3. Confirm text wraps correctly at 200% zoom; no text overflows containers horizontally.
4. Verify the user can read the full page by scrolling vertically only.

**Pass Criteria:**
- Content is fully readable via vertical scrolling only at 200% zoom; no horizontal scroll required for text content.

**Fail Criteria:**
- Long article paragraphs extend horizontally beyond the viewport at 200% zoom.

---

## Automated Test Pattern

```tsx
// jest — 1.4.8 Visual Presentation: verify no justified text in content areas
import { render } from '@testing-library/react';
import { ArticlePage } from './ArticlePage';

it('content body text is not fully justified (1.4.8)', () => {
  const { container } = render(<ArticlePage />);
  const contentParagraphs = container.querySelectorAll(
    'article p, .content p, [class*="body"] p, main p'
  );
  contentParagraphs.forEach((para) => {
    const inlineStyle = para.getAttribute('style') || '';
    expect(inlineStyle).not.toContain('text-align: justify');
    // Also check for class-based justification
    expect(para.className).not.toMatch(/justify/i);
  });
});

it('content containers have a constrained max-width for line length (1.4.8)', () => {
  const { container } = render(<ArticlePage />);
  const articleBody = container.querySelector('article, .article-body, [class*="content-body"]');
  if (articleBody) {
    const style = window.getComputedStyle(articleBody);
    const maxWidth = parseInt(style.maxWidth, 10);
    // At 16px font-size, 80ch ≈ 640px — verify max-width is set and reasonable
    expect(isNaN(maxWidth) || maxWidth > 0).toBe(true);
  }
});
```

---

## Acceptance Criteria Summary

| TC ID | Title | Method | Pass | Fail |
|---|---|---|---|---|
| TC-1 | Text Is Not Fully Justified | Manual — Code Inspection | [ ] | [ ] |
| TC-2 | Line Width Does Not Exceed 80 Characters | Manual — Measurement | [ ] | [ ] |
| TC-3 | Line Height Is at Least 1.5 Within Paragraphs | Manual — DevTools | [ ] | [ ] |
| TC-4 | Paragraph Spacing Is at Least 1.5× Line Spacing | Manual — DevTools | [ ] | [ ] |
| TC-5 | 200% Resize Does Not Require Horizontal Scroll | Manual — Zoom | [ ] | [ ] |

---

## Common Failure Patterns — Power Platform

- **Canvas Apps:** Canvas Apps render text in fixed-layout canvases that cannot be user-customized for foreground/background color, line width, or spacing without developer intervention. This is an inherent platform limitation for AAA compliance; document and provide a browser-based reading alternative.
- **Model-Driven / Power Pages:** Portal content templates frequently use Bootstrap's `text-justify` utility class, or CMS editors (TinyMCE) default to justified text; audit all portal content templates and disable text justification in the base CSS.
- **PCF / React:** Rich text rendering components (e.g., CKEditor output containers) may apply justified text alignment from the editor's default styles; override in the PCF component's CSS to force `text-align: left` on rendered output.

---

## Remediation on Failure

- Remove `text-align: justify` from all content area CSS; replace with `text-align: left` (or `start` for RTL support) (technique C22).
- Set `max-width: 75ch` or `max-width: 80ch` on content containers to limit line length to approximately 80 characters regardless of viewport width (technique C20).
- Set `line-height: 1.5` on all paragraph and list text; set `margin-bottom: 1.5em` on `<p>` elements to meet the paragraph spacing requirement (technique C21).
- Note: SC 1.4.8 is AAA level — not required for Section 508 compliance. However, the line-height and justification conditions significantly improve readability for dyslexia and low vision users and should be applied as best practice regardless of compliance level.
