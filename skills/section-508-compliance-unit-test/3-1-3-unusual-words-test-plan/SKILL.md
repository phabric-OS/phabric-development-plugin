---
name: 3-1-3-unusual-words-test-plan
description: Unit test plan for WCAG 2.2 SC 3.1.3 Unusual Words — verify a mechanism exists to identify definitions of jargon, idioms, and restricted-use terms. Level AAA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# Unit Test Plan — SC 3.1.3: Unusual Words (Level AAA)

## Test Objective

Verify that a mechanism is available to identify the specific definitions of words used in unusual, restricted, or figurative ways — including jargon, idioms, and specialized business process terminology — and that this mechanism is accessible to keyboard and screen reader users.

## Skill Reference

→ [`skills/section-508-compliance/3-1-3-unusual-words/SKILL.md`](../section-508-compliance/3-1-3-unusual-words/SKILL.md)

## Prerequisites

| Item | Requirement |
|---|---|
| Application state | Deployed to test environment with representative documentation or process content |
| Tools — Automated | axe-core 4.x (general accessibility scan); no direct axe rule for this criterion |
| Tools — Screen Reader | NVDA + Firefox or JAWS + Chrome (Windows); VoiceOver + Safari (macOS/iOS) |
| Tools — Visual | Browser DevTools; content review spreadsheet listing jargon terms |
| Test data | Inventory of domain-specific terms, idioms, and restricted-use vocabulary on the page; accessible glossary or definition mechanism |

---

## Test Cases

### TC-1: Jargon Terms Link to or Reveal Their Definitions

**Method:** Manual / Visual Inspection
**Platform:** Power Pages / Model-Driven documentation portals

**Steps:**
1. Compile a list of jargon or domain-specific terms visible on the page under test.
2. For each term, verify that at least one of the following mechanisms is present:
   a. A hyperlink to a glossary entry.
   b. An inline definition in parentheses on first use.
   c. A `<dfn>` element wrapping the term.
   d. A tooltip or expandable definition accessible by keyboard.
3. Activate each definition mechanism using keyboard only (Tab + Enter or Space).

**Pass Criteria:**
- Every identified jargon term has an accessible definition mechanism.
- The mechanism is operable without a mouse.

**Fail Criteria:**
- Jargon terms appear without any definition mechanism.
- Definition mechanism is only accessible via hover (no keyboard equivalent).

---

### TC-2: Idioms and Figurative Language Are Explained

**Method:** Manual / Content Review
**Platform:** Power Pages / help documentation

**Steps:**
1. Identify figurative or idiomatic phrases in the content (e.g., "close the loop", "blue-sky thinking", "boil the ocean").
2. Verify each phrase is explained on first use or linked to a glossary entry.
3. Check that the explanation is available in the same language as the idiom.

**Pass Criteria:**
- Each idiom is explained inline on first use or via a linked glossary.
- The explanation does not itself use figurative language.

**Fail Criteria:**
- Idiomatic phrases are used without explanation, relying on cultural familiarity.
- Explanation is only available in a different language from the idiom.

---

### TC-3: Glossary Page Is Keyboard Accessible and Screen Reader Compatible

**Method:** Manual — Keyboard + Screen Reader
**Platform:** Power Pages

**Steps:**
1. Navigate to the glossary page using the keyboard (Tab key from the main navigation).
2. Verify the glossary list is structured semantically (e.g., `<dl>`, `<dt>`, `<dd>` or heading + paragraph pairs).
3. Test with NVDA + Firefox: navigate through glossary entries using virtual cursor; confirm term and definition are read together coherently.
4. Verify the glossary page passes a general axe-core scan.

**Pass Criteria:**
- Glossary is reachable by keyboard from any page that references it.
- Screen reader reads each term and its definition without skipping content.
- axe-core reports no violations on the glossary page.

**Fail Criteria:**
- Glossary page is not linked from content pages.
- Glossary markup lacks semantic structure; terms and definitions are indistinguishable programmatically.

---

### TC-4: First-Use Inline Definitions Are Present for Restricted-Use Technical Terms

**Method:** Manual / Content Review
**Platform:** All

**Steps:**
1. Identify technical terms used in a restricted or specialized sense (e.g., "claim" in an insurance context vs. general use).
2. Locate the first occurrence of each term on each page.
3. Confirm the first occurrence is followed by an inline parenthetical definition or linked to a definition.
4. Verify subsequent occurrences on the same page do not need re-definition.

**Pass Criteria:**
- First occurrence of each restricted-use term carries an inline definition or glossary link.
- Definition is visible to all users including those using assistive technology.

**Fail Criteria:**
- Restricted-use terms are used throughout content without any definition mechanism on any occurrence.
- Definition exists but is only visible on hover with no accessible alternative.

---

### TC-5: Definition Tooltips Are Accessible via Keyboard and ARIA

**Method:** Manual / Automated
**Platform:** PCF / Canvas App / Power Pages

**Steps:**
1. Identify any tooltip-style definition mechanisms triggered by hover or focus.
2. Tab to the trigger element (button, link, or `<dfn>` with tooltip).
3. Confirm the tooltip appears on focus (not only on hover).
4. Inspect tooltip markup: confirm `role="tooltip"` and `aria-describedby` linking trigger to tooltip.
5. Press Escape; confirm tooltip dismisses without losing focus on the trigger.

**Pass Criteria:**
- Tooltip is visible on keyboard focus.
- `role="tooltip"` and `aria-describedby` are correctly implemented.
- Tooltip content is read by screen reader when the trigger receives focus.

**Fail Criteria:**
- Tooltip only appears on mouse hover; keyboard users cannot access the definition.
- Tooltip lacks ARIA roles; screen readers do not announce the definition.

---

## Automated Test Pattern

```tsx
// jest-dom check — SC 3.1.3 Unusual Words — glossary link presence and tooltip ARIA
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import GlossaryTerm from './GlossaryTerm';

describe('SC 3.1.3 — Unusual Words', () => {
  it('renders a glossary link for jargon terms', () => {
    render(<GlossaryTerm term="ROI" definition="Return on Investment" />);
    const link = screen.getByRole('link', { name: /ROI/i });
    expect(link).toHaveAttribute('href', expect.stringContaining('/glossary'));
  });

  it('tooltip has role="tooltip" and is linked via aria-describedby', async () => {
    render(<GlossaryTerm term="ROI" definition="Return on Investment" useTooltip />);
    const trigger = screen.getByRole('button', { name: /ROI/i });
    await userEvent.tab(); // focus trigger
    const tooltip = screen.getByRole('tooltip');
    expect(trigger).toHaveAttribute('aria-describedby', tooltip.id);
    expect(tooltip).toHaveTextContent('Return on Investment');
  });

  it('tooltip is visible on keyboard focus', async () => {
    render(<GlossaryTerm term="ROI" definition="Return on Investment" useTooltip />);
    const trigger = screen.getByRole('button', { name: /ROI/i });
    await userEvent.tab();
    expect(screen.getByRole('tooltip')).toBeVisible();
  });
});
```

---

## Acceptance Criteria Summary

| TC ID | Title | Method | Pass | Fail |
|---|---|---|---|---|
| TC-1 | Jargon Terms Link to or Reveal Definitions | Manual | [ ] | [ ] |
| TC-2 | Idioms and Figurative Language Explained | Manual/Content Review | [ ] | [ ] |
| TC-3 | Glossary Page Is Keyboard and Screen Reader Accessible | Manual | [ ] | [ ] |
| TC-4 | First-Use Inline Definitions for Restricted Terms | Manual/Content Review | [ ] | [ ] |
| TC-5 | Definition Tooltips Are Keyboard and ARIA Accessible | Manual/Automated | [ ] | [ ] |

---

## Common Failure Patterns — Power Platform

- **Canvas Apps:** Canvas App labels that contain business process jargon (e.g., "CPQ", "NTE") have no accessible tooltip or glossary link because Canvas HTML text controls do not support anchor or dfn elements natively.
- **Model-Driven / Power Pages:** Knowledge base articles and help content in Power Pages frequently use domain jargon without glossary links; content authors are not trained on the SC 3.1.3 requirement.
- **PCF / React:** PCF components rendering Dataverse record fields may display coded or abbreviated field values without a definition mechanism; add a tooltip PCF pattern wrapping unusual values.

---

## Remediation on Failure

- Implement a `<dfn>` element wrapping the first occurrence of each jargon term, paired with a `<dl>`-based glossary page linked from the site navigation (Technique G55, G62).
- For Power Pages content, create a Glossary content page and instruct authors to link jargon terms using the rich-text editor's hyperlink function on first use (Technique G112).
- Build a reusable accessible tooltip PCF component that implements `role="tooltip"` and `aria-describedby`, and deploy it on all model-driven form fields using restricted-use terminology.
- Provide a content style guide to Power Pages authors documenting the jargon inventory and requiring inline first-use definition or glossary link for all listed terms.
