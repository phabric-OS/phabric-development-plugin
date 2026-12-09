---
name: 2-4-4-link-purpose-in-context-test-plan
description: Unit test plan for WCAG 2.2 SC 2.4.4 Link Purpose (In Context) — verify link purpose is determinable from link text alone or with programmatic context. Level A.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# Unit Test Plan — SC 2.4.4: Link Purpose (In Context) (Level A)

## Test Objective

Verify that every link's purpose is understandable either from its visible link text alone, or from the combination of the link text and its programmatically determined context (surrounding paragraph, list item, table cell, or heading), and that `aria-label` / `aria-labelledby` correctly overrides ambiguous generic link text.

## Skill Reference

→ [`skills/section-508-compliance/2-4-4-link-purpose-in-context/SKILL.md`](../section-508-compliance/2-4-4-link-purpose-in-context/SKILL.md)

## Prerequisites

| Item | Requirement |
|---|---|
| Application state | Deployed to test environment with card layouts, data grids, and list views containing action links |
| Tools — Automated | axe-core 4.x / axe DevTools browser extension |
| Tools — Screen Reader | NVDA + Firefox or JAWS + Chrome (Windows); VoiceOver + Safari (macOS/iOS) |
| Tools — Visual | Browser DevTools (Chrome/Edge), axe DevTools Link checker |
| Test data | Page with repeated "Read more" / "Learn more" links; data grid with per-row Edit/Delete/View links; navigation with icon-only links |

---

## Test Cases

### TC-1: Generic Link Text Has Descriptive aria-label or aria-labelledby

**Method:** Automated + Manual  
**Platform:** All / Power Pages / PCF

**Steps:**
1. Run axe-core scan with `link-name` rule enabled.
2. Query all links: `document.querySelectorAll('a[href]')` and extract `innerText` for each.
3. Flag any links whose `innerText.trim()` matches: "read more", "click here", "here", "more", "learn more", "details", "link".
4. For flagged links, inspect `aria-label` or `aria-labelledby` in DevTools to verify a descriptive accessible name is provided.

**Pass Criteria:**
- axe reports zero violations for `link-name`.
- All generic-text links have an `aria-label` that uniquely identifies the link destination or action.

**Fail Criteria:**
- axe reports `link-name` violation (empty accessible name).
- Link text is generic and no `aria-label` / `aria-labelledby` provides additional context.

---

### TC-2: Links With Identical Text Navigate to Different Destinations

**Method:** Manual  
**Platform:** All / Power Pages Card Layouts / PCF Grid

**Steps:**
1. Identify all sets of links that share identical visible text (e.g., multiple "Edit" links in a data grid).
2. For each set, inspect each link's `aria-label` in the accessibility tree.
3. Verify each link in the set has a unique accessible name that identifies the specific record or destination.
4. Activate each link with keyboard Enter and confirm it navigates to the expected unique destination.

**Pass Criteria:**
- Each "Edit" / "Delete" / "View" link in a repeated set has a unique `aria-label` incorporating the row's record name (e.g., "Edit Contoso Ltd account").
- Screen reader announces the unique label, not just the generic visible text.

**Fail Criteria:**
- Multiple links share the same accessible name AND navigate to different destinations.
- `aria-label` is set to the same generic text as `innerText` with no additional context added.

---

### TC-3: Link Purpose Determinable From Surrounding Context

**Method:** Manual  
**Platform:** All / Power Pages / Model-Driven

**Steps:**
1. Identify links where the purpose is implied by surrounding context (e.g., a "Details" link inside a `<li>` containing a product name).
2. Using NVDA or JAWS, navigate to each such link and read it in context (do NOT use link-list navigation mode).
3. Verify that when the surrounding paragraph, list item, or table cell is read, the link purpose is clear.
4. Switch to links-list mode (NVDA: Insert+F7) and note whether the link is ambiguous out of context.

**Pass Criteria:**
- In sequential reading mode, the link purpose is determinable from adjacent text.
- If the link is ambiguous in link-list mode, an `aria-label` or `aria-labelledby` has been provided.

**Fail Criteria:**
- In sequential reading mode, the surrounding content does not clarify the link purpose.
- No programmatic association exists between the link and its contextual heading or description.

---

### TC-4: Icon-Only Links Have Accessible Names

**Method:** Automated + Manual  
**Platform:** PCF / Power Pages / React App Shell

**Steps:**
1. Identify all links rendered with only an SVG icon, image, or icon font (no visible text).
2. Run axe-core `link-name` rule; review any icon-link violations.
3. Inspect each icon-only link for `aria-label`, `title`, or a visually-hidden span providing the accessible name.
4. Use screen reader to navigate to each icon link and confirm the announced name is descriptive.

**Pass Criteria:**
- Every icon-only link has a non-empty accessible name describing its destination or action.
- Screen reader announces a meaningful label (e.g., "Edit Contoso account") not "link" alone.

**Fail Criteria:**
- Icon-only link has empty `aria-label=""` or no text alternative at all.
- `title` attribute provides a tooltip but the accessible name remains empty in the accessibility tree.

---

### TC-5: Card Layout "Learn More" Links Are Uniquely Labelled

**Method:** Manual  
**Platform:** Power Pages / Model-Driven App Portals

**Steps:**
1. Load a page containing a card grid (e.g., product listings, news articles, knowledge base articles).
2. Tab through all "Learn more" / "Read more" links in the cards.
3. For each link, confirm the screen reader announces a unique name incorporating the card title (e.g., "Learn more about Annual Report 2025").
4. Verify `aria-labelledby` points to both the link text and the card heading, or `aria-label` contains the card title.

**Pass Criteria:**
- Each card's action link has a unique accessible name that includes the card title.
- NVDA/JAWS reads the full descriptive label when the link receives focus.

**Fail Criteria:**
- All card links announce identically as "Learn more" or "Read more" without record context.
- `aria-labelledby` references a heading that is hidden from the accessibility tree.

---

## Automated Test Pattern

```tsx
// axe-core automated scan — 2.4.4 Link Purpose (In Context)
import { axe } from 'jest-axe';
import { render, screen } from '@testing-library/react';
import { CardGrid } from './CardGrid';

const mockItems = [
  { id: '1', title: 'Annual Report 2025', href: '/reports/2025' },
  { id: '2', title: 'Q3 Earnings Summary', href: '/reports/q3' },
];

it('passes axe link-name check for SC 2.4.4', async () => {
  const { container } = render(<CardGrid items={mockItems} />);
  const results = await axe(container, {
    rules: { 'link-name': { enabled: true } }
  });
  expect(results).toHaveNoViolations();
});

it('each card link has a unique accessible name', () => {
  render(<CardGrid items={mockItems} />);
  const links = screen.getAllByRole('link', { name: /learn more/i });
  const names = links.map(link => link.getAttribute('aria-label') || link.textContent);
  const uniqueNames = new Set(names);
  expect(uniqueNames.size).toBe(links.length);
});
```

---

## Acceptance Criteria Summary

| TC ID | Title | Method | Pass | Fail |
|---|---|---|---|---|
| TC-1 | Generic Link Text Has Descriptive aria-label | Automated + Manual | [ ] | [ ] |
| TC-2 | Identical Link Text to Different Destinations | Manual | [ ] | [ ] |
| TC-3 | Purpose Determinable From Surrounding Context | Manual | [ ] | [ ] |
| TC-4 | Icon-Only Links Have Accessible Names | Automated + Manual | [ ] | [ ] |
| TC-5 | Card Layout Links Are Uniquely Labelled | Manual | [ ] | [ ] |

---

## Common Failure Patterns — Power Platform

- **Canvas Apps:** Button labels set to "View" or "Edit" without a dynamic `AccessibleLabel` formula. Use `"Edit " & ThisItem.Name` in the AccessibleLabel property to inject record context.
- **Model-Driven / Power Pages:** Portal entity list views generate per-row "Edit" and "Delete" links without row-specific accessible names. Customize the entity list row template to add `aria-label="Edit {record name}"` via Liquid.
- **PCF / React:** PCF grid action columns use icon buttons with no `aria-label`. Pass the row's primary column value as the button's `aria-label` prop: `aria-label={\`Edit \${row.name}\`}`.

---

## Remediation on Failure

- Replace generic link text with descriptive text, or add `aria-label` that includes the record/page name: `<a href="..." aria-label="Read more about Annual Report 2025">Read more</a>` (Technique ARIA8, H30).
- Use `aria-labelledby` to combine link text with adjacent heading: `<a href="..." aria-labelledby="card-heading-1 link-text-1">` (Technique ARIA7).
- For repeated action links in data grids, generate unique `aria-label` values server-side or via template expressions incorporating the primary record identifier (Technique G91).
- Add a visually-hidden `<span>` inside icon-only links that provides a descriptive text alternative readable by assistive technology (Technique C7, H30).
