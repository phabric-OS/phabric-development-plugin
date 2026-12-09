---
name: 2-4-9-link-purpose-link-only
description: A mechanism allows the purpose of each link to be identified from the link text alone, without requiring surrounding context. Level AAA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# WCAG 2.2 — Success Criterion 2.4.9: Link Purpose (Link Only) (Level AAA)

## What This Criterion Requires

A mechanism must be available so that the purpose of **every link** can be determined from the **link text alone** — without relying on surrounding context (sentence, paragraph, table cell).

Exception: links whose purpose would be **ambiguous to users in general** (not just AT users) — for example, a link whose destination is genuinely unknown until visited, like "Today's Lucky Link."

---

## Difference from SC 2.4.4

| Criterion | Requirement |
|---|---|
| **2.4.4 Link Purpose (In Context) — AA** | Purpose determinable from link text OR programmatic context (same paragraph, list item, table cell) |
| **2.4.9 Link Purpose (Link Only) — AAA** | Purpose determinable from **link text alone** — no context dependency |

SC 2.4.9 is stricter because screen reader users often pull up a link list divorced from surrounding content. At AAA, every link in that list must be self-describing.

---

## Intent

Screen reader users frequently navigate via a list of all links on the page (NVDA: `Insert+F7`, JAWS: `Insert+F7`, VoiceOver: `VO+U > Links`). When extracted from context, links reading "Read more," "Click here," or "Download" are indistinguishable. Self-describing link text eliminates this problem entirely.

---

## Benefits

| User Group | How They Benefit |
|---|---|
| Screen reader users | Link list navigation is fully informative without context |
| Motor impairment | Skip irrelevant links without visiting them — fewer keystrokes |
| Cognitive disabilities | Avoid disorientation from unexpected destinations |
| All keyboard users | Understand link destinations at a glance |

---

## Pass / Fail Examples

### Failures

```html
<!-- FAIL — ambiguous without context -->
<a href="/report2024">Read more</a>
<a href="/q3">Read more</a>
<a href="/policy">Click here</a>
<a href="/invoice-123.pdf">Download</a>
<a href="/contact">Learn more</a>

<!-- FAIL — icon link with no accessible name -->
<a href="/delete"><span class="icon-trash"></span></a>

<!-- FAIL — image link with empty alt -->
<a href="/home"><img src="logo.png" alt="" /></a>
```

### Passes

```html
<!-- PASS — self-describing link text -->
<a href="/report2024">Annual Report 2024</a>
<a href="/q3">Q3 Earnings Summary</a>
<a href="/policy">Privacy Policy</a>
<a href="/invoice-123.pdf">Download Invoice #123 (PDF)</a>
<a href="/contact">Contact our sales team</a>

<!-- PASS — icon link with aria-label -->
<a href="/delete" aria-label="Delete record #1045">
  <span class="icon-trash" aria-hidden="true"></span>
</a>

<!-- PASS — image link with descriptive alt -->
<a href="/home"><img src="logo.png" alt="Contoso — Home" /></a>

<!-- PASS — visually short text + hidden supplement -->
<a href="/report2024">
  Download
  <span class="sr-only">Annual Report 2024 (PDF, 2.3 MB)</span>
</a>
```

---

## Applicable Techniques

**Sufficient:**
- **G91** — Providing link text that describes the purpose of the link.
- **H30** — Providing link text that describes the purpose for `<a>` elements containing images.
- **ARIA8** — Using `aria-label` to provide a descriptive name (overrides visible text in AT link lists).
- **G189 + SCR30** — Providing controls that allow users to toggle between short and descriptive link text.
- **C7** — Using CSS to hide a supplementary portion of link text (visible to AT, hidden visually).

**Failures:**
- Generic link text ("click here," "more," "here," "read more") with no mechanism to determine purpose.
- Image-only links with empty or missing `alt` text.
- Icon-only links with no `aria-label`.

---

## How to Apply This Skill

AAA level — apply for full conformance or for applications where screen reader users routinely use link-list navigation.

1. **Extract all link text** — pull the accessible name of every `<a>` element (including `aria-label`, `aria-labelledby`, and `alt` text of child images).
2. **Review each in isolation** — would a user understand the destination from this text alone?
3. **Flag ambiguous links** — "Read more," "Download," "Here," "More," "Details," "Learn more," "Click here."
4. **Fix with one of:** descriptive text, `aria-label`, visually hidden supplement, or user-controlled text toggle.

### Quick Audit Checklist

- [ ] No link text is "click here," "here," "read more," "more," "download," or equivalent.
- [ ] All image-only links have descriptive `alt` text on the `<img>`.
- [ ] All icon-only links have `aria-label` describing the action and target.
- [ ] Duplicate link text (same visible text, different destinations) resolved with unique `aria-label`.
- [ ] "Download" links specify file name and format: "Download Q3 Report (PDF)."
- [ ] External links include destination indicator: "Contoso on LinkedIn (opens in new tab)."
- [ ] "Read more" / "Learn more" links include the topic: `aria-label="Learn more about pricing plans"`.

---

## Power Platform / React Specific Guidance

### Self-Describing Link Text

```tsx
// FAIL
<a href={article.url}>Read more</a>

// PASS — descriptive
<a href={article.url}>Read more about {article.title}</a>

// PASS — aria-label supplements short visible text
<a href={article.url} aria-label={`Read more about ${article.title}`}>
  Read more
</a>

// PASS — visually hidden supplement
<a href={article.url}>
  Read more
  <span className="sr-only"> about {article.title}</span>
</a>
```

### Download Links

```tsx
// FAIL
<a href={doc.url}>Download</a>

// PASS
<a href={doc.url}>
  Download {doc.title} ({doc.format}, {doc.size})
</a>

// PASS — aria-label
<a href={doc.url} aria-label={`Download ${doc.title} (${doc.format})`}>
  <DownloadIcon aria-hidden={true} /> Download
</a>
```

### Delete / Action Icon Links

```tsx
// FAIL — icon link with no name
<a href={`/records/${id}/delete`}>
  <TrashIcon />
</a>

// PASS
<a
  href={`/records/${id}/delete`}
  aria-label={`Delete ${record.name}`}
>
  <TrashIcon aria-hidden={true} />
</a>
```

### External Links

```tsx
const ExternalLink = ({ href, children }) => (
  <a
    href={href}
    target="_blank"
    rel="noopener noreferrer"
    aria-label={`${children} (opens in new tab)`}
  >
    {children}
    <ExternalLinkIcon aria-hidden={true} />
  </a>
);
```

### Power Pages CMS Content

- Provide authors with a link text style guide.
- "Click here" and "Read more" are common CMS authoring anti-patterns.
- Use CMS-level validation or a custom liquid filter to flag short generic link text in content blocks.

---

## Related Criteria

- **2.4.4 Link Purpose (In Context) (AA)** — Baseline: context-dependent link purpose. 2.4.9 removes the context dependency.
- **1.1.1 Non-text Content (A)** — Images used as links need descriptive `alt` text.
- **4.1.2 Name, Role, Value (A)** — All interactive elements must have accessible names; 2.4.9 requires those names to be self-descriptive.
