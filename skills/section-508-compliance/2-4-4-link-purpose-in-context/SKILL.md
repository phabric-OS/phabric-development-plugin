---
name: 2-4-4-link-purpose-in-context
description: The purpose of each link can be determined from the link text alone or from the link text together with its programmatically determined context.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# WCAG 2.2 — Success Criterion 2.4.4: Link Purpose (In Context) (Level A)

## What This Criterion Requires

Every link's purpose must be determinable from **either**:
1. The **link text alone**, OR
2. The link text **combined with its programmatically determined context** — the surrounding sentence, paragraph, list item, table cell, or table header.

Users must be able to decide whether to follow a link without visiting it first.

---

## Intent

Screen reader users frequently navigate by pulling up a list of all links on a page. If every link says "Click here" or "Read more," the list is useless. Even outside a link list, ambiguous link text forces users to read surrounding context that they may have already navigated past. Clear link text or clear context eliminates this burden.

---

## What Counts as Programmatically Determined Context

Context is only valid if it is **programmatically associated** with the link — not just visually adjacent:

| Context Source | Valid? | Notes |
|---|---|---|
| Same sentence as the link | Yes | Inline context |
| Same paragraph (`<p>`) | Yes | Paragraph context |
| Same list item (`<li>`) | Yes | List item context |
| Same table cell (`<td>`) | Yes | Cell context |
| Associated table header (`<th>`) | Yes | Row/column header context |
| Text visually above the link in a different element | No | Not programmatically associated |
| Tooltip text only (`title` attribute) | Partial | Not reliably exposed by all AT |

---

## Pass / Fail Examples

### Failures (F63, F89)

```html
<!-- FAIL F63 — ambiguous "read more" links, context in a different element -->
<h2>Annual Report 2024</h2>
<p><a href="/report2024">Read more</a></p>

<h2>Q3 Earnings</h2>
<p><a href="/q3">Read more</a></p>

<!-- FAIL — "click here" with no context -->
<p>To download the invoice, <a href="/invoice">click here</a>.</p>

<!-- FAIL F89 — image link with no alt text -->
<a href="/home"><img src="logo.png" /></a>

<!-- FAIL — duplicate link text going to different destinations -->
<a href="/plan-a">Learn more</a>
<a href="/plan-b">Learn more</a>
```

### Passes

```html
<!-- PASS — descriptive link text alone -->
<a href="/report2024">Annual Report 2024</a>

<!-- PASS — context in same sentence -->
<p>Download the <a href="/invoice-123.pdf">Invoice #123 (PDF)</a>.</p>

<!-- PASS — context in same list item -->
<li>Annual Report 2024 — <a href="/report2024">Download PDF</a></li>

<!-- PASS — aria-label overrides link text with full description -->
<a href="/report2024" aria-label="Annual Report 2024 — Download PDF">Download</a>

<!-- PASS — aria-labelledby combines heading + link text -->
<h2 id="report-heading">Annual Report 2024</h2>
<a href="/report2024" aria-labelledby="report-heading link-action">
  <span id="link-action">Download</span>
</a>

<!-- PASS — image link with descriptive alt -->
<a href="/home"><img src="logo.png" alt="Contoso — Home" /></a>

<!-- PASS — table context links -->
<table>
  <tr>
    <th>Document</th><th>Action</th>
  </tr>
  <tr>
    <td>Annual Report 2024</td>
    <td><a href="/report2024">Download</a></td>
  </tr>
</table>
```

---

## Applicable Techniques

**Sufficient:**
- **G91** — Providing link text that describes the purpose of a link.
- **H30** — Providing link text that describes the purpose of a link for `<a>` elements.
- **H24** — Providing text alternatives for the `<area>` elements of image maps.
- **H77** — Identifying the purpose of a link using link text combined with its enclosing list item.
- **H78** — Identifying the purpose using link text combined with its enclosing paragraph.
- **H79** — Identifying the purpose using link text combined with its enclosing table cell and associated table header.
- **H81** — Identifying the purpose of a link in a nested list using link text combined with the parent list item.
- **ARIA7** — Using `aria-labelledby` for link purpose.
- **ARIA8** — Using `aria-label` for link purpose.
- **C7** — Using CSS to hide a portion of the link text (visually hidden supplement).

**Failures:**
- **F63** — Providing link context only in content that is not related to the link.
- **F89** — Not providing an accessible name for an image that is the only content of a link.

---

## How to Apply This Skill

1. **Extract all links** — pull a list of all `<a>` elements with their text content.
2. **Check for ambiguous text** — "click here," "here," "read more," "more," "download," "learn more" with no context.
3. **For ambiguous links** — check if the programmatic context (same sentence/paragraph/list item/table cell) makes the purpose clear.
4. **Check image links** — `<img>` inside `<a>` must have descriptive `alt` text; icon fonts inside `<a>` must have `aria-label` on the link.
5. **Check duplicate link text** — two links with the same visible text must go to the same destination, or must have distinct `aria-label`/`aria-labelledby` values.

### Quick Audit Checklist

- [ ] No links use generic text ("click here," "here," "more," "read more") without descriptive context in the same programmatic element.
- [ ] Image-only links have descriptive `alt` text on the `<img>` or `aria-label` on the `<a>`.
- [ ] Icon-only links (SVG, icon font) have `aria-label` on the `<a>` element.
- [ ] Duplicate visible link text resolves to unique purposes via `aria-label` or `aria-labelledby`.
- [ ] "Download" links specify what is being downloaded (filename, format, document name).
- [ ] Links in data tables can be understood using the table cell + column/row header context.
- [ ] External links are distinguishable — text or icon indicates they open in a new tab/window.

---

## Power Platform / React Specific Guidance

### Visually Hidden Supplement Pattern

```tsx
// PASS — visible "Download" text + hidden context for AT
<a href="/report2024.pdf">
  Download
  <span className="sr-only"> Annual Report 2024 (PDF)</span>
</a>
```

```css
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0,0,0,0);
  white-space: nowrap;
}
```

### Icon Buttons Used as Links

```tsx
// FAIL — icon-only link with no accessible name
<a href="/settings"><SettingsIcon /></a>

// PASS — aria-label provides the name
<a href="/settings" aria-label="Account settings">
  <SettingsIcon aria-hidden={true} />
</a>
```

### Card "Read More" Pattern

```tsx
// FAIL — multiple identical "Read more" links
{articles.map(article => (
  <div key={article.id}>
    <h3>{article.title}</h3>
    <a href={article.url}>Read more</a>
  </div>
))}

// PASS — aria-label includes the article title
{articles.map(article => (
  <div key={article.id}>
    <h3>{article.title}</h3>
    <a href={article.url} aria-label={`Read more about ${article.title}`}>
      Read more
    </a>
  </div>
))}
```

### Fluent UI Link Component

```tsx
import { Link } from '@fluentui/react-components';

// FAIL
<Link href="/report">Download</Link>

// PASS
<Link href="/report">Download Annual Report 2024 (PDF)</Link>

// PASS — aria-label supplements short visible text
<Link href="/report" aria-label="Download Annual Report 2024 (PDF)">Download</Link>
```

### Power Pages / CMS-Authored Links

- Train content authors on link text requirements — "click here" patterns often come from non-technical editors.
- Add CMS validation rules that flag link text shorter than 5 characters or matching a blocklist ("here," "this," "more").
- Use Power Pages page templates that auto-generate links from the page title (e.g., `<a href="{{ page.url }}">{{ page.title }}</a>`).

---

## Related Criteria

- **2.4.9 Link Purpose (Link Only) (AAA)** — Stricter: link text alone (without context) must describe the purpose.
- **1.1.1 Non-text Content (A)** — Images used as links must have descriptive alt text.
- **4.1.2 Name, Role, Value (A)** — All interactive elements (including links) must have accessible names.
