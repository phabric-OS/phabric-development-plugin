---
name: 3-1-5-reading-level-test-plan
description: Unit test plan for WCAG 2.2 SC 3.1.5 Reading Level — verify that content requiring above lower-secondary reading ability has a plain-language or accessible supplemental alternative. Level AAA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# Unit Test Plan — SC 3.1.5: Reading Level (Level AAA)

## Test Objective

Verify that any page content requiring more than lower secondary education reading ability (approximately US Grade 9, Flesch-Kincaid Grade Level ≤ 9) offers a supplemental plain-language summary, simplified version, or alternative (audio, visual) so that users with reading disabilities or lower literacy can access the information.

## Skill Reference

→ [`skills/section-508-compliance/3-1-5-reading-level/SKILL.md`](../section-508-compliance/3-1-5-reading-level/SKILL.md)

## Prerequisites

| Item | Requirement |
|---|---|
| Application state | Deployed to test environment with representative help, legal, or process documentation |
| Tools — Automated | Hemingway Editor (hemingwayapp.com); Flesch-Kincaid calculator; Microsoft Word Readability Statistics |
| Tools — Screen Reader | NVDA + Firefox or VoiceOver + Safari (for alternative content verification) |
| Tools — Visual | Browser DevTools; content export to .txt for analysis |
| Test data | Pages containing complex procedural, legal, or policy content; existing plain-language summaries or audio alternatives |

---

## Test Cases

### TC-1: Reading Level Assessment of Primary Content

**Method:** Manual / Content Analysis Tool
**Platform:** Power Pages / documentation portals

**Steps:**
1. Export the primary body text of each page under test to plain text (remove navigation, headers, footers).
2. Paste the text into Hemingway Editor or run a Flesch-Kincaid Grade Level calculation.
3. Record the computed grade level for each page.
4. Flag any page with a Flesch-Kincaid Grade Level above 9 (lower secondary education threshold).

**Pass Criteria:**
- Primary content has a Flesch-Kincaid Grade Level of 9 or below, OR
- Content above Grade 9 has a supplemental plain-language alternative available on the same page or via a prominent link.

**Fail Criteria:**
- Content exceeds Grade 9 reading level with no plain-language summary or alternative provided.

---

### TC-2: Plain-Language Summary Is Present for Complex Content

**Method:** Manual / Visual Inspection
**Platform:** Power Pages

**Steps:**
1. Identify pages flagged in TC-1 as exceeding the Grade 9 threshold.
2. Check for a plain-language summary section at the top of the page (e.g., "In Plain English", "Summary", or "TL;DR" block).
3. Assess the summary's own reading level using Hemingway Editor; confirm it is Grade 9 or below.
4. Verify the summary is not hidden behind a disclosure widget that requires prior understanding of the complex content to find.

**Pass Criteria:**
- A plain-language summary is present and visible without extra navigation.
- The summary itself reads at Grade 9 or below.

**Fail Criteria:**
- No summary exists for flagged pages.
- Summary is present but reads above Grade 9 (does not serve its purpose).
- Summary is hidden in a collapsed accordion that is not labeled clearly.

---

### TC-3: Audio or Video Alternative Is Available for Text-Heavy Pages

**Method:** Manual / Visual Inspection
**Platform:** Power Pages / help portals

**Steps:**
1. For pages with highly complex textual content (legal policy, multi-step technical procedure), check for an audio narration or explainer video alternative.
2. Verify the audio/video alternative covers the same informational content as the text.
3. Confirm the media player is keyboard accessible (play/pause/seek operable by keyboard).
4. Verify captions are available on video alternatives (cross-reference SC 1.2.2 / 1.2.4).

**Pass Criteria:**
- An audio or video alternative is available for content rated above Grade 9 where no plain-language text alternative exists.
- Media player is keyboard operable.

**Fail Criteria:**
- No audio or video alternative exists for complex text-only pages.
- Alternative media exists but does not cover the full informational scope of the text.

---

### TC-4: Visual Aids (Diagrams, Flowcharts) Supplement Complex Processes

**Method:** Manual / Visual Inspection
**Platform:** Power Pages / Model-Driven help content

**Steps:**
1. Identify pages describing complex multi-step processes (e.g., procurement workflow, approval chains).
2. Verify that a diagram, flowchart, or annotated screenshot is provided alongside the textual description.
3. Confirm the visual aid has appropriate alt text or a long description (cross-reference SC 1.1.1).
4. Assess whether the visual aid meaningfully reduces the cognitive load required to understand the process.

**Pass Criteria:**
- Complex processes have an accompanying visual aid.
- Visual aids are accessible (alt text present).
- Visual aid meaningfully supplements the text rather than duplicating it verbatim.

**Fail Criteria:**
- Complex multi-step processes are described only in dense paragraphs with no visual support.
- Visual aid exists but is decorative (alt="") and provides no informational value.

---

### TC-5: Legal and Compliance Content Has a Simplified Summary

**Method:** Manual / Content Review
**Platform:** Power Pages legal/compliance sections

**Steps:**
1. Locate legal notices, terms of service, privacy policies, and compliance documentation pages.
2. Run a reading-level check using Flesch-Kincaid on each.
3. Verify a "Plain Language Summary" or "Key Points" section is present at the top of each page.
4. Confirm a prominent link labeled "Full Legal Text" leads to the complete document.
5. Test that the summary section is the first substantive content encountered after the page heading.

**Pass Criteria:**
- All legal/compliance pages have a Grade-9-or-below summary section before the full legal text.
- The full legal text is still accessible for those who need it.

**Fail Criteria:**
- Legal pages present only full legal prose with no simplified version.
- Summary exists but is placed at the bottom of the page after the full legal text.

---

## Automated Test Pattern

```tsx
// Note: Reading level is a content analysis criterion — no direct axe rule.
// This pattern demonstrates automated detection of missing summary sections.
import { render, screen } from '@testing-library/react';
import LegalPage from './LegalPage';

describe('SC 3.1.5 — Reading Level', () => {
  it('legal page renders a plain-language summary section', () => {
    render(<LegalPage />);
    // Expect a summary/plain-language section to be present
    const summaryHeading = screen.getByRole('heading', {
      name: /plain language summary|key points|in plain english|summary/i,
    });
    expect(summaryHeading).toBeInTheDocument();
  });

  it('plain-language summary appears before the full legal text', () => {
    const { container } = render(<LegalPage />);
    const allHeadings = Array.from(container.querySelectorAll('h1, h2, h3'));
    const summaryIndex = allHeadings.findIndex((h) =>
      /plain language summary|summary|key points/i.test(h.textContent ?? '')
    );
    const fullTextIndex = allHeadings.findIndex((h) =>
      /full terms|complete policy|legal text/i.test(h.textContent ?? '')
    );
    expect(summaryIndex).toBeGreaterThanOrEqual(0);
    if (fullTextIndex >= 0) {
      expect(summaryIndex).toBeLessThan(fullTextIndex);
    }
  });

  it('complex procedure page renders a supporting diagram or figure', () => {
    render(<LegalPage />);
    const figure = screen.queryByRole('img');
    // If the page has complex process steps, at least one visual aid should exist
    expect(figure).not.toBeNull();
  });
});
```

---

## Acceptance Criteria Summary

| TC ID | Title | Method | Pass | Fail |
|---|---|---|---|---|
| TC-1 | Reading Level Assessment of Primary Content | Content Analysis | [ ] | [ ] |
| TC-2 | Plain-Language Summary Present for Complex Content | Manual | [ ] | [ ] |
| TC-3 | Audio or Video Alternative for Text-Heavy Pages | Manual | [ ] | [ ] |
| TC-4 | Visual Aids Supplement Complex Processes | Manual | [ ] | [ ] |
| TC-5 | Legal/Compliance Content Has a Simplified Summary | Manual/Content Review | [ ] | [ ] |

---

## Common Failure Patterns — Power Platform

- **Canvas Apps:** Canvas Apps rarely contain long-form documentation content; this criterion is most relevant to embedded Power Pages help portals linked from Canvas Apps.
- **Model-Driven / Power Pages:** Power Pages knowledge base articles, legal disclaimers, and help documentation frequently exceed Grade 9 reading level with no plain-language summary; authoring governance does not include readability requirements.
- **PCF / React:** Rich-text PCF components rendering Dataverse HTML content fields display complex instructional text imported from Word documents without any reading-level review.

---

## Remediation on Failure

- Add a "Plain Language Summary" section as the first content block on every page scoring above Grade 9 on the Flesch-Kincaid scale; target Grade 6–8 for maximum accessibility (Technique G86).
- Establish a content governance rule in Power Pages requiring authors to run Hemingway Editor on all new pages before publishing and achieve a "Good" or "OK" grade.
- For legal content, engage plain-language specialists to produce a parallel simplified version, and link the two versions bidirectionally (Technique G79).
- Provide explainer video or illustrated step-by-step guides for complex process documentation pages, ensuring videos include captions and audio descriptions.
