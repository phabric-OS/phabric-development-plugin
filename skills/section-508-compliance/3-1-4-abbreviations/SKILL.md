---
name: 3-1-4-abbreviations
description: A mechanism must be available to identify the expanded form or meaning of abbreviations. Level AAA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# WCAG 2.2 — Success Criterion 3.1.4: Abbreviations (Level AAA)

## What This Criterion Requires

A **mechanism must be available** for users to find the **expanded form or meaning** of any abbreviation used on the page — unless that abbreviation has become part of the language in its abbreviated form.

| Abbreviation Type | Requirement |
|---|---|
| Acronym (NASA, HTML, API) | Provide expansion |
| Initialism (e.g., FBI, WCAG) | Provide expansion |
| Abbreviation with multiple meanings on one page | Expand at **every** occurrence |
| Abbreviation that has entered the language as a word (laser, radar, scuba) | **Exempt** |
| Recognized dictionary entries in abbreviated form (e.g., "etc.") | **Exempt** |
| Well-known organization names (IBM, WHO) | May be exempt if unambiguous |

> **Key distinction:** "Laser" (Light Amplification by Stimulated Emission of Radiation) is now a word in the dictionary — no expansion needed. "WCAG" is not a dictionary word — expansion required.

---

## Intent

Users who struggle to decode words, who rely on screen magnification (losing surrounding context), or who have memory or comprehension difficulties cannot always resolve an abbreviation from context alone. Providing an expansion mechanism ensures meaning is always retrievable without leaving the page.

---

## Benefits

| User Group | How They Benefit |
|---|---|
| Reading / decoding difficulties | Can resolve abbreviations they cannot infer |
| Low vision / screen magnifier users | Context lost to magnification is restored via expansion |
| Limited memory / cognitive disabilities | Do not need to remember earlier expansions |
| Non-native speakers | Technical initialisms clarified in full |
| Screen reader users | `<abbr>` title read aloud; linked expansions navigable |

---

## Pass / Fail Examples

### Failures

```html
<!-- FAIL — no mechanism to discover what WCAG stands for -->
<p>All components must comply with WCAG guidelines.</p>

<!-- FAIL — API used multiple times, never expanded -->
<p>Call the API endpoint, then validate the API response.</p>

<!-- FAIL — ambiguous abbreviation (DR = Disaster Recovery or Doctor?) -->
<p>Contact the DR team before deploying.</p>
```

### Passes

```html
<!-- PASS — expansion at first occurrence -->
<p>
  All components must comply with
  Web Content Accessibility Guidelines (WCAG) guidelines.
  Subsequent uses of WCAG need not be expanded.
</p>

<!-- PASS — abbr element with title -->
<p>
  Call the <abbr title="Application Programming Interface">API</abbr> endpoint,
  then validate the <abbr title="Application Programming Interface">API</abbr> response.
</p>

<!-- PASS — linked glossary -->
<p>
  Contact the <a href="/glossary#dr">DR</a> team before deploying.
</p>
```

---

## Applicable Techniques

**Sufficient — Situation A (single meaning):**
- **G102** — Providing the expansion of an abbreviation at first occurrence in the text.
- **G97** — Providing the abbreviation immediately following the expanded form (e.g., "Web Content Accessibility Guidelines (WCAG)").
- **G55** — Linking to a definition in the text.
- **G62** — Providing a glossary.
- **G70** — Providing a searchable online dictionary function.
- **PDF8** — Providing definitions for abbreviations in PDFs via `E` entry in structure elements.

**Sufficient — Situation B (multiple meanings on the same page):**
- **G102** — Expansion at each occurrence.
- **G55** — Linking to appropriate definition at each occurrence.
- **PDF8** — Per-occurrence `E` entry in PDF structure elements.

**Advisory:**
- **H28** — Using the `title` attribute of the `<abbr>` element to provide the expansion.

---

## How to Apply This Skill

### Quick Audit Checklist

- [ ] All acronyms and initialisms are expanded at first occurrence OR linked to a definition.
- [ ] Abbreviations with multiple meanings on the same page are expanded at every occurrence.
- [ ] `<abbr title="...">` is used where appropriate.
- [ ] A glossary or searchable reference exists for pages with high abbreviation density.
- [ ] Exemptions (dictionary words, universally recognized names) are intentionally documented.
- [ ] PDFs use the `E` entry in tagged structure elements for abbreviations.

---

## Power Platform / React Specific Guidance

### `<abbr>` Element Pattern

```tsx
// PASS — abbr with title for inline expansion
const AbbreviationTag = ({ short, full, children }: {
  short: string;
  full: string;
  children?: React.ReactNode;
}) => (
  <abbr title={full}>{children ?? short}</abbr>
);

// Usage
<p>
  All components must comply with{' '}
  <AbbreviationTag short="WCAG" full="Web Content Accessibility Guidelines">
    WCAG
  </AbbreviationTag>{' '}
  2.2 Level AA.
</p>
```

### First-Occurrence Expansion Pattern

```tsx
// PASS — expand inline on first use, use abbr on subsequent uses
const Content = () => (
  <>
    <p>
      The <abbr title="Application Programming Interface">API</abbr> (Application
      Programming Interface) must return a 200 status code.
    </p>
    <p>
      If the <abbr title="Application Programming Interface">API</abbr> returns
      an error, log the response.
    </p>
  </>
);
```

### Fluent UI Tooltip as Expansion

```tsx
import { Tooltip } from '@fluentui/react-components';

// PASS — tooltip shows expansion on hover and focus; abbr provides semantic meaning
const ExpandedAbbr = ({ short, full }: { short: string; full: string }) => (
  <Tooltip content={full} relationship="label">
    <abbr title={full} style={{ cursor: 'help' }}>{short}</abbr>
  </Tooltip>
);
```

> **Caution:** Tooltips must be keyboard accessible (focus-triggered). The `<abbr title>` attribute ensures screen readers still announce the expansion even if the tooltip is not triggered.

### Power Pages (Glossary via Dataverse)

```html
<!-- Liquid: dynamically resolve abbreviation from Dataverse glossary table -->
{% assign abbr_record = entities['cr123_abbr'] | where: 'cr123_short', 'WCAG' | first %}
<abbr title="{{ abbr_record.cr123_full }}">WCAG</abbr>
```

### Power Apps Canvas Apps

Canvas Apps cannot render `<abbr>` elements. Mitigate by:
1. Adding a **Glossary screen** accessible from the app nav.
2. Using an **information icon (ⓘ)** button next to abbreviated labels that opens a tooltip or overlay with the full form.

```
// Pattern: Info icon next to label
[WCAG ⓘ]  → OnSelect: Set(varTooltip, "Web Content Accessibility Guidelines")
```

---

## Expansion Strategy Reference

| Volume of Abbreviations | Recommended Strategy |
|---|---|
| Few (1–5 per page) | Inline expansion at first occurrence |
| Moderate (5–15 per page) | `<abbr title>` on every occurrence |
| High (15+ per page) | Glossary page + `<abbr title>` on first occurrence |
| Dynamic / CMS content | Dataverse/CMS glossary table + auto-inject `<abbr>` |

---

## Related Criteria

- **3.1.3 Unusual Words (AAA)** — Definitions for jargon, idioms, and restricted-use terms.
- **3.1.1 Language of Page (A)** — Base language declaration that affects pronunciation of abbreviations.
- **1.3.1 Info and Relationships (A)** — Semantic structure for programmatic determination.
