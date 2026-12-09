---
name: 2-4-10-section-headings
description: Section headings are used to organize content — organized sections of a page are introduced with heading elements. Level AAA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# WCAG 2.2 — Success Criterion 2.4.10: Section Headings (Level AAA)

## What This Criterion Requires

**Section headings are used to organize content.** Where a page contains organized sections, those sections must be introduced with heading elements — not just visual separators like horizontal rules, boxes, or bold text.

This applies only to **organized content** — it does not require headings where the content is a single cohesive unit without distinct sections.

---

## Intent

Screen reader users navigate pages by jumping between headings (`H` key in NVDA/JAWS, `VO+Command+H` in VoiceOver). Sections of content identified only by visual means (dividers, spacing, color blocks) are invisible to this navigation method. Proper heading elements allow users to:

- Understand the overall page structure.
- Jump directly to the section they need.
- Know when a new topic begins.

This criterion is Level AAA because some content (letters, pre-existing documents, narrative prose) may not naturally accommodate headings.

---

## Benefits

| User Group | How They Benefit |
|---|---|
| Blind / screen reader users | Jump between sections by heading key — find relevant content fast |
| Low vision | Navigate by heading structure to locate content without panning |
| Cognitive / learning disabilities | Headings provide a map of the page — reduce reading load |
| Keyboard users | Heading-based navigation reduces keystrokes to reach content |

---

## What Counts as an "Organized Section"

A section is organized when its content:
- Covers a distinct topic or sub-topic.
- Could stand alone as a named group.
- Would benefit from a descriptive title that allows users to decide whether to read it.

### Examples of Sections Requiring Headings

| Page / Content | Section Groupings |
|---|---|
| Restaurant menu | Appetizers, Salads, Entrees, Desserts |
| Settings page | Account, Security, Notifications, Billing |
| Policy document | Scope, Definitions, Procedures, Exceptions |
| Product page | Description, Specifications, Reviews, FAQs |
| Dashboard | Overview, Recent Activity, Alerts |

### Content That May Not Require Section Headings

| Content | Why Headings May Not Apply |
|---|---|
| A single narrative letter | One cohesive unit — no distinct sections |
| A short FAQ with 3 items | Too brief for section-level organization |
| A form with one logical group | One topic throughout |

---

## Pass / Fail Examples

### Failures

```html
<!-- FAIL — sections separated by <hr> only, no headings -->
<p>Welcome to our portal. Please review the sections below.</p>
<hr />
<p><strong>Account Information</strong></p>
<p>Your account details and profile settings...</p>
<hr />
<p><strong>Security Settings</strong></p>
<p>Password and two-factor authentication...</p>

<!-- FAIL — section labeled only by visual color block -->
<div class="blue-header">Notifications</div>
<p>You have 3 new notifications...</p>
```

### Passes

```html
<!-- PASS — semantic headings introduce each section -->
<h1>Account Dashboard</h1>

<section>
  <h2>Account Information</h2>
  <p>Your account details and profile settings...</p>
</section>

<section>
  <h2>Security Settings</h2>
  <p>Password and two-factor authentication...</p>
</section>

<section>
  <h2>Notifications</h2>
  <p>You have 3 new notifications...</p>
</section>
```

---

## Applicable Techniques

**Sufficient:**
- **G141** — Organizing a page using headings.
- **H69** — Providing heading elements at the beginning of each content section (using `<h1>`–`<h6>`).

**Implied Failures:**
- Organized sections identified only by `<hr>`, spacing, or bold/color text without a heading element.
- Using `<div>` or `<span>` with large font size as a visual heading substitute without an actual `<h>` element.
- Using ARIA `role="heading"` without an appropriate `aria-level` (less semantic than native `<h>` elements).

---

## Heading Level Rules

- `<h1>` — One per page; describes the entire page topic.
- `<h2>` — Major sections of the page.
- `<h3>` — Subsections within an `<h2>` section.
- `<h4>`–`<h6>` — Deeper nesting; rarely needed but valid.
- **Never skip levels downward** (h1 → h3 skipping h2) — creates gaps in the outline.
- **Skipping upward is fine** (h3 → h1 at the end of a section) — closing a section is expected.

---

## How to Apply This Skill

AAA level — apply for full conformance or on content-rich pages like documentation, dashboards, and portals.

1. **Review page content for organized sections** — identify logical groupings of related content.
2. **Check whether each section has a heading element** (`<h1>`–`<h6>`).
3. **Check heading hierarchy** — no skipped levels, logical nesting.
4. **Verify visual-only section markers are not the sole identifier** — `<hr>`, bold text, color blocks.
5. **Run screen reader heading navigation** — press `H` in NVDA/JAWS; all sections should be reachable.

### Quick Audit Checklist

- [ ] Every organized content section has a heading element.
- [ ] Heading hierarchy is logical — no skipped levels going deeper.
- [ ] `<h1>` appears exactly once per page.
- [ ] No visual-only section separators (`<hr>`, bold text, color blocks) are the sole organizational cue.
- [ ] Sections with only one item or one cohesive topic are noted as exempt from the heading requirement.
- [ ] Screen reader heading navigation reaches all major sections.
- [ ] Heading text is descriptive (per SC 2.4.6 Headings and Labels).

---

## Power Platform / React Specific Guidance

### Page Structure with Section Headings

```tsx
const Dashboard = () => (
  <main>
    <h1>Employee Dashboard</h1>

    <section aria-labelledby="overview-heading">
      <h2 id="overview-heading">Overview</h2>
      <OverviewMetrics />
    </section>

    <section aria-labelledby="activity-heading">
      <h2 id="activity-heading">Recent Activity</h2>
      <ActivityFeed />
    </section>

    <section aria-labelledby="alerts-heading">
      <h2 id="alerts-heading">Alerts</h2>
      <AlertList />
    </section>
  </main>
);
```

### Replacing Visual-Only Section Markers

```tsx
// FAIL — horizontal rule + bold text only
<>
  <hr />
  <p><strong>Security Settings</strong></p>
  <SecurityForm />
</>

// PASS — semantic heading
<section>
  <h2>Security Settings</h2>
  <SecurityForm />
</section>
```

### Accordion / Collapsible Sections

```tsx
// PASS — accordion headings use button inside heading element
<h2>
  <button
    aria-expanded={open}
    aria-controls="notifications-panel"
  >
    Notifications
  </button>
</h2>
<div id="notifications-panel" hidden={!open}>
  <NotificationList />
</div>
```

### Fluent UI Accordion

```tsx
import { Accordion, AccordionItem, AccordionHeader, AccordionPanel } from '@fluentui/react-components';

// PASS — Fluent Accordion renders heading-level buttons
<Accordion>
  <AccordionItem value="account">
    <AccordionHeader as="h2">Account Information</AccordionHeader>
    <AccordionPanel><AccountForm /></AccordionPanel>
  </AccordionItem>
  <AccordionItem value="security">
    <AccordionHeader as="h2">Security Settings</AccordionHeader>
    <AccordionPanel><SecurityForm /></AccordionPanel>
  </AccordionItem>
</Accordion>
```

### Power Pages Article Templates

```html
<!-- Knowledge base article template -->
<article>
  <h1>{{ page.title }}</h1>

  <section>
    <h2>Overview</h2>
    {{ page.overview_content }}
  </section>

  <section>
    <h2>Step-by-Step Instructions</h2>
    {{ page.steps_content }}
  </section>

  <section>
    <h2>Troubleshooting</h2>
    {{ page.troubleshooting_content }}
  </section>
</article>
```

### Model-Driven App Form Sections

- Model-driven app form sections have **Section Labels** — ensure every section label is descriptive.
- Section labels render visually but may not always use semantic `<h>` elements — verify with browser DevTools.
- For custom web resources embedded in forms, use proper `<h>` heading hierarchy.

---

## Related Criteria

- **2.4.6 Headings and Labels (AA)** — Headings that exist must be descriptive; 2.4.10 requires that headings exist for organized sections.
- **1.3.1 Info and Relationships (A)** — Sections and headings must be programmatically determinable.
- **2.4.1 Bypass Blocks (A)** — Heading structure provides an alternative bypass mechanism for screen reader users.
