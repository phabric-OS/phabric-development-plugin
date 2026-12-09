---
name: 2-4-9-link-purpose-link-only-test-plan
description: Unit test plan for WCAG 2.2 SC 2.4.9 Link Purpose (Link Only) — verify every link's purpose is determinable from its link text alone, without relying on surrounding context. Level AAA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# Unit Test Plan — SC 2.4.9: Link Purpose (Link Only) (Level AAA)

## Test Objective

Verify that the accessible name of every link — evaluated in isolation, without surrounding context — unambiguously describes the link's destination or purpose, so users navigating via screen reader link lists or voice control can determine where each link leads before activating it.

## Skill Reference

→ [`skills/section-508-compliance/2-4-9-link-purpose-link-only/SKILL.md`](../section-508-compliance/2-4-9-link-purpose-link-only/SKILL.md)

## Prerequisites

| Item | Requirement |
|---|---|
| Application state | Deployed with representative content pages: news/blog listing, data grid, card gallery, navigation menus |
| Tools — Automated | axe-core 4.x (`link-name` rule) |
| Tools — Screen Reader | NVDA + Firefox or JAWS + Chrome (Windows); VoiceOver + Safari (macOS/iOS) |
| Tools — Visual | Browser DevTools (Chrome/Edge); NVDA link list (Insert+F7) |
| Test data | Page with at least 10 links including repeated generic-text links; page with icon-only navigation links |

---

## Test Cases

### TC-1: Extract All Link Texts and Verify Self-Descriptiveness Out of Context

**Method:** Manual  
**Platform:** All / Power Pages / Model-Driven

**Steps:**
1. Extract all link accessible names from the page using the screen reader's links list (NVDA: Insert+F7 → Links).
2. Read through the links list without looking at the page content.
3. For each link name, determine whether it unambiguously communicates the link's destination or purpose.
4. Flag any link whose name is: "click here", "here", "more", "read more", "learn more", "details", "link", "this", or any other context-dependent phrase.

**Pass Criteria:**
- Every link in the links list is self-descriptive out of context.
- No two links with different destinations share identical accessible names.

**Fail Criteria:**
- Any link name is generic and requires surrounding context to understand.
- Multiple links share identical accessible names but navigate to different URLs.

---

### TC-2: aria-label and aria-labelledby Provide Self-Descriptive Names

**Method:** Manual  
**Platform:** All / PCF / Power Pages

**Steps:**
1. Identify links that use `aria-label` or `aria-labelledby` to override visible text.
2. Read only the `aria-label` value or the referenced element text without surrounding context.
3. Verify the override value is fully self-descriptive (e.g., "Download Annual Report 2025 PDF" not just "Download").
4. Verify `aria-label` contains the visible link text or closely matches it (SC 2.5.3 alignment).

**Pass Criteria:**
- `aria-label` values are fully self-descriptive when read in isolation.
- `aria-label` incorporates the visible text as a prefix or contains it verbatim.

**Fail Criteria:**
- `aria-label` replaces visible text with an equally generic alternative (e.g., visible: "More"; `aria-label`: "More information" — still insufficient for link-only).
- `aria-label` is set to a destination URL path rather than a human-readable description.

---

### TC-3: Icon-Only and Image Links Have Descriptive Accessible Names

**Method:** Automated + Manual  
**Platform:** PCF / Power Pages / React App Shell

**Steps:**
1. Run axe-core `link-name` rule to identify empty-name links.
2. Identify all links containing only SVG icons, `<img>` elements, or icon font characters.
3. For each icon link, verify a non-empty accessible name is provided via `aria-label`, `title`, `aria-labelledby`, or `alt` text on a child image.
4. Confirm the accessible name is self-descriptive from the links list.

**Pass Criteria:**
- All icon-only links have a non-empty accessible name.
- Accessible names for icon links are self-descriptive (e.g., "Edit Contoso Ltd", "Download Q3 Report PDF").

**Fail Criteria:**
- Icon link has empty accessible name: axe reports `link-name` violation.
- Icon link has `aria-label="edit"` without the record name — passes SC 2.4.4 with context but fails SC 2.4.9 link-only.

---

### TC-4: Repeated Link Text Across Multiple Cards/List Items Are Uniquely Named

**Method:** Manual  
**Platform:** Power Pages / Model-Driven Portal / PCF Grid

**Steps:**
1. Load a page with a card grid or list view where multiple items each have a "View", "Edit", or "Read" link.
2. Open the screen reader links list (NVDA: Insert+F7).
3. Count how many links share the same text.
4. For each set of identically-named links, verify they all navigate to different destinations and that each has a unique accessible name via `aria-label`.

**Pass Criteria:**
- All per-row/per-card action links are uniquely named including the record or item context.
- Links list contains no duplicate accessible names for links pointing to different destinations.

**Fail Criteria:**
- Links list contains 10 items all named "Edit" that lead to 10 different records.
- Card "View details" links lack aria-labels and are indistinguishable in the links list.

---

### TC-5: Navigation Menu Links Are Fully Self-Descriptive

**Method:** Manual  
**Platform:** All

**Steps:**
1. Navigate to the primary navigation menu.
2. Open the screen reader links list.
3. Confirm every navigation link name communicates its destination without context (e.g., "Reports Dashboard", "Account Settings", "Help Center" — not just "Reports", "Settings", "Help" when those could be ambiguous).

**Pass Criteria:**
- All navigation links are self-descriptive when read from the links list.
- Abbreviated nav labels have a full descriptive `aria-label` if the short visible text is ambiguous.

**Fail Criteria:**
- Nav link named "IT" with no additional context (could mean Information Technology section, Italian locale, etc.).
- Nav links truncated by CSS overflow with no `aria-label` providing the full name.

---

## Automated Test Pattern

```tsx
// axe-core + custom check — 2.4.9 Link Purpose (Link Only)
import { axe } from 'jest-axe';
import { render, screen } from '@testing-library/react';
import { ArticleList } from './ArticleList';

const GENERIC_LINK_NAMES = ['click here', 'here', 'more', 'read more',
  'learn more', 'details', 'link', 'this', 'view', 'edit', 'download'];

it('passes axe link-name check for SC 2.4.9', async () => {
  const { container } = render(<ArticleList />);
  const results = await axe(container, {
    rules: { 'link-name': { enabled: true } }
  });
  expect(results).toHaveNoViolations();
});

it('no link has a generic accessible name without record context', () => {
  render(<ArticleList />);
  const links = screen.getAllByRole('link');
  links.forEach(link => {
    const name = (link.getAttribute('aria-label') || link.textContent || '').toLowerCase().trim();
    const isGeneric = GENERIC_LINK_NAMES.some(generic => name === generic);
    expect(isGeneric).toBe(false);
  });
});
```

---

## Acceptance Criteria Summary

| TC ID | Title | Method | Pass | Fail |
|---|---|---|---|---|
| TC-1 | All Link Texts Self-Descriptive Out of Context | Manual | [ ] | [ ] |
| TC-2 | aria-label Overrides Are Self-Descriptive | Manual | [ ] | [ ] |
| TC-3 | Icon-Only Links Have Descriptive Names | Automated + Manual | [ ] | [ ] |
| TC-4 | Repeated Card/Grid Links Are Uniquely Named | Manual | [ ] | [ ] |
| TC-5 | Navigation Menu Links Are Fully Self-Descriptive | Manual | [ ] | [ ] |

---

## Common Failure Patterns — Power Platform

- **Canvas Apps:** Button labels set to short verbs ("View", "Edit", "Delete") without an `AccessibleLabel` that includes the record name from `ThisItem`. Use `AccessibleLabel = "Edit " & ThisItem.'Full Name'` on all action buttons in galleries.
- **Model-Driven / Power Pages:** Entity list generated "Edit" and "Delete" links lack record-specific accessible names. Customize the entity list item template to inject `aria-label="Edit {name}"` via Liquid output.
- **PCF / React:** PCF grid action column renders icon buttons with generic `aria-label="Edit"`. Pass the row's display name as part of the `aria-label`: `aria-label={\`Edit \${row.primaryName}\`}`.

---

## Remediation on Failure

- Replace all generic link text with fully self-descriptive text, or provide an `aria-label` that functions as a standalone description including the subject (Technique G91, H30).
- For card/list repeated links, generate unique `aria-label` values server-side that incorporate the record's primary display name (Technique ARIA8).
- For icon-only links, add a visually-hidden `<span class="sr-only">Descriptive Name</span>` inside the link element that includes the record/entity context (Technique C7, H30).
- Conduct a periodic link audit using the screen reader links list (NVDA Insert+F7) as part of every sprint review cycle to catch regression failures early.
