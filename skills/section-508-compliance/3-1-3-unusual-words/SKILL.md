---
name: 3-1-3-unusual-words
description: A mechanism must be available to identify definitions for words used in unusual, restricted, or figurative ways — including jargon and idioms. Level AAA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# WCAG 2.2 — Success Criterion 3.1.3: Unusual Words (Level AAA)

## What This Criterion Requires

When words or phrases are used in a **non-literal, specialized, or restricted** way — including jargon, idioms, and technical terminology — a **mechanism must be available** to provide their definition.

| Word Type | Requires Definition Mechanism |
|---|---|
| Technical jargon / specialized terms | Yes |
| Idioms and figurative language | Yes |
| Words used in a restricted/unusual context | Yes |
| Invented or made-up words | **Exempt** |
| Common words in their standard meaning | No |

> **Note:** Invented words (neologisms, brand-coined terms) are explicitly exempt — there is no established definition to reference.

---

## Intent

People with cognitive, language, or learning disabilities may decode words letter-by-letter and still not understand their meaning in context. Figurative language ("it's raining cats and dogs") and industry jargon ("scrum sprint", "load-bearing wall") are opaque without a definition mechanism. This criterion ensures those users can always find meaning without leaving the page.

---

## Benefits

| User Group | How They Benefit |
|---|---|
| Cognitive / learning disabilities | Can decode unfamiliar specialized vocabulary |
| Low vision users | Reduced context from magnification — inline definitions restore it |
| Non-native speakers | Idioms and restricted-use terms clarified |
| Screen reader users | Definition links or inline explanations accessible via keyboard |

---

## Pass / Fail Examples

### Failures

```html
<!-- FAIL — technical jargon with no definition -->
<p>The sprint backlog was refined during the scrum ceremony.</p>

<!-- FAIL — idiom with no explanation -->
<p>The project is now on the back burner.</p>

<!-- FAIL — word used in restricted sense with no context -->
<p>The application crashed during the smoke test.</p>
```

### Passes

```html
<!-- PASS — inline definition using <dfn> -->
<p>
  The <dfn>sprint backlog</dfn> (a prioritized list of work for a development
  cycle) was refined during the scrum ceremony.
</p>

<!-- PASS — link to glossary -->
<p>
  The project is now
  <a href="/glossary#back-burner">on the back burner</a>.
</p>

<!-- PASS — description list glossary on the same page -->
<dl>
  <dt>Smoke test</dt>
  <dd>A quick, preliminary test to check that the most critical functions work.</dd>
</dl>
<p>The application crashed during the <a href="#smoke-test">smoke test</a>.</p>
```

---

## Applicable Techniques

**Sufficient — Situation A (word has a unique meaning on the page):**
- **G101** — Providing the definition of a word or phrase at first occurrence (or each occurrence).
- **G55 + H40** — Linking to a definition provided in a description list (`<dl>`).
- **G112 + H54** — Using inline definitions with the `<dfn>` element.
- **G62** — Providing a glossary section or page.
- **G70** — Providing a searchable online dictionary or glossary function.

**Sufficient — Situation B (word has multiple meanings depending on context):**
- **G101 + G55/H40** — Definition at occurrence, linked to a description list entry.
- **G101 + G112/H54** — Definition at occurrence using `<dfn>`.

---

## How to Apply This Skill

### Quick Audit Checklist

- [ ] All technical jargon and specialized terms have an associated definition mechanism.
- [ ] Idioms and figurative expressions are explained (inline, linked, or via glossary).
- [ ] Words with context-dependent meanings are defined at every ambiguous occurrence.
- [ ] A glossary page or section exists and is linked from content that uses specialized vocabulary.
- [ ] `<dfn>` is used where appropriate so assistive technologies can identify defined terms.
- [ ] Invented/coined words are intentionally excluded — document the decision.

---

## Power Platform / React Specific Guidance

### Inline Definitions with `<dfn>`

```tsx
// PASS — using dfn for first occurrence of a specialist term
const TechDoc = () => (
  <p>
    Each <dfn>microservice</dfn> — an independently deployable unit of business
    logic — communicates over a REST API.
  </p>
);
```

### Glossary Link Pattern

```tsx
interface GlossaryTermProps {
  term: string;
  slug: string;
  children: React.ReactNode;
}

// PASS — reusable component linking term to glossary
const GlossaryTerm = ({ term, slug, children }: GlossaryTermProps) => (
  <a href={`/glossary#${slug}`} aria-label={`${term} — see glossary`}>
    {children}
  </a>
);

// Usage
<p>
  The <GlossaryTerm term="Scrum" slug="scrum">scrum</GlossaryTerm> team
  met for their daily stand-up.
</p>
```

### Tooltip / Popover Definition Pattern (Fluent UI)

```tsx
import { Tooltip } from '@fluentui/react-components';

// PASS — tooltip provides definition on hover and focus
const DefinedTerm = ({ term, definition }: { term: string; definition: string }) => (
  <Tooltip content={definition} relationship="description">
    <dfn style={{ cursor: 'help', borderBottom: '1px dotted' }}>{term}</dfn>
  </Tooltip>
);

// Usage
<p>
  Run a <DefinedTerm
    term="smoke test"
    definition="A quick check that the most critical functions work before deeper testing."
  /> before deploying.
</p>
```

> **Note:** Tooltips alone may not be sufficient if users cannot access them via keyboard or screen reader. Always pair with a linked or inline fallback.

### Power Pages

Use liquid snippets to inject glossary definitions dynamically:

```html
{% assign term = entities['cr123_glossary'] | where: 'cr123_slug', 'smoke-test' | first %}
<dfn title="{{ term.cr123_definition }}">smoke test</dfn>
```

### Power Apps Canvas Apps

Canvas Apps lack native HTML definition elements. For apps with heavy specialist terminology, provide a **Glossary screen** accessible from the navigation, and link to it from any label that uses defined terms using a clickable label or icon.

---

## Definition Mechanism Options — Comparison

| Mechanism | Best For | Accessibility Notes |
|---|---|---|
| `<dfn>` inline | First occurrence, technical docs | Semantic; works with screen readers |
| `<a href="#glossary">` | Repeated terms | User can return from glossary |
| `<dl>` glossary | Reference pages | Screen reader–friendly list structure |
| Tooltip / popover | UI-heavy apps | Must be keyboard and screen reader accessible |
| Searchable dictionary | Large vocabulary sets | Requires search to be accessible |

---

## Related Criteria

- **3.1.4 Abbreviations (AAA)** — Expanded forms for abbreviated terms.
- **3.1.5 Reading Level (AAA)** — Overall readability of content.
- **1.3.1 Info and Relationships (A)** — Semantic structure supports programmatic determination.
