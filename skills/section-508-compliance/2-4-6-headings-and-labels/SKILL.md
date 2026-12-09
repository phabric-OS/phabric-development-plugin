---
name: 2-4-6-headings-and-labels
description: Headings and labels describe topic or purpose — they are descriptive, accurate, and help users understand content organization and form field purpose.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# WCAG 2.2 — Success Criterion 2.4.6: Headings and Labels (Level AA)

## What This Criterion Requires

**Headings** and **labels** that are present on a page must **describe the topic or purpose** of their associated content or control. This criterion does not require that headings or labels exist — it only requires that those which do exist are descriptive and accurate.

> Heading and label existence is governed by SC 1.3.1 (Info and Relationships) and SC 3.3.2 (Labels or Instructions).

---

## Intent

Descriptive headings let screen reader users understand page structure before reading content. Descriptive labels let all users understand what a form field expects. Vague headings and labels force users to read surrounding content to determine purpose — which negates the navigational value of the heading or label entirely.

---

## Benefits

| User Group | How They Benefit |
|---|---|
| Screen reader users | Jump to headings by topic; skip irrelevant sections |
| Cognitive / reading disabilities | Section titles preview content before reading |
| Low vision (screen magnifier) | Navigate by heading without panning through full content |
| All form users | Accurate labels reduce input errors |

---

## Headings: What Makes Them Descriptive

### Good Headings
- Accurately describe the content of the section they introduce.
- Are unique within a page (where possible) — duplicate headings make navigation ambiguous.
- Are concise but specific — "Account Settings" not "Settings," "Q3 Revenue by Region" not "Report."
- Match or align with the page `<title>` for the primary `<h1>`.

### Bad Headings
- Generic: "Introduction," "Section 1," "More Information," "Details."
- Repeated across multiple unrelated sections with the same text.
- Do not reflect the content that follows.
- Used only for visual styling (size/weight) not to signal structure.

---

## Labels: What Makes Them Descriptive

### Good Labels
- Name the specific data expected: "Date of Birth," "Business Email Address," "Phone Number (US)."
- Include format hints when necessary: "Start Date (MM/DD/YYYY)."
- Distinguish similar fields: "Billing Zip Code" vs. "Shipping Zip Code."

### Bad Labels
- Generic: "Name," "Input," "Field," "Enter here."
- Ambiguous: "Name" when both first and last name are separate fields.
- Missing from required fields.
- Placeholder text used as the only label (disappears on input).

---

## Pass / Fail Examples

### Headings

```html
<!-- FAIL — generic, provides no information -->
<h2>Section</h2>
<h2>Details</h2>
<h2>More</h2>

<!-- FAIL — heading used for styling only -->
<h3 style="font-size: 1.2rem; font-weight: normal;">See also</h3>

<!-- PASS — descriptive and specific -->
<h1>Employee Expense Report — March 2024</h1>
<h2>Transportation Expenses</h2>
<h2>Meal Allowances</h2>
<h2>Lodging</h2>
```

### Labels

```html
<!-- FAIL — placeholder only, no label element -->
<input type="text" placeholder="First name" />

<!-- FAIL — generic label -->
<label for="f1">Input 1</label>
<input id="f1" />

<!-- FAIL — same label for different fields -->
<label for="addr1">Address</label>
<input id="addr1" />
<label for="addr2">Address</label>
<input id="addr2" />

<!-- PASS — specific, distinct labels -->
<label for="given-name">First Name</label>
<input id="given-name" autocomplete="given-name" />

<label for="billing-addr">Billing Address Line 1</label>
<input id="billing-addr" autocomplete="billing address-line1" />

<label for="shipping-addr">Shipping Address Line 1</label>
<input id="shipping-addr" autocomplete="shipping address-line1" />
```

---

## Applicable Techniques

**Sufficient:**
- **G130** — Providing descriptive headings.
- **G131** — Providing descriptive labels.

**Supporting (headings must also be programmatically determined per SC 1.3.1):**
- **H42** — Using `<h1>` through `<h6>` elements.
- **H44** — Using `<label>` elements to associate text labels with form controls.
- **ARIA14** — Using `aria-label` to provide an invisible label where a visible label cannot be used.
- **ARIA16** — Using `aria-labelledby` to name UI controls.

**Implied Failures:**
- Headings that are inaccurate, generic, or do not describe the following content.
- Labels that are ambiguous or do not identify the specific expected input.
- Placeholder text used as the sole label for an input.

---

## How to Apply This Skill

1. **List all headings** (`<h1>`–`<h6>`) — verify each describes what follows.
2. **Check for duplicates** — same heading text in multiple sections signals a problem unless those sections are genuinely equivalent.
3. **List all form labels** — verify each is specific enough to identify the exact expected input.
4. **Check placeholder-only fields** — placeholder text is not a label substitute.
5. **Check grouped fields** — a fieldset with `<legend>` counts as context for radio/checkbox groups.

### Quick Audit Checklist

- [ ] Every `<h1>`–`<h6>` describes the content of the section it introduces.
- [ ] No generic heading text: "Section," "Details," "More," "Info," "Item."
- [ ] Heading text is unique across the page (or clearly contextually distinguishable).
- [ ] `<h1>` matches or closely aligns with the page `<title>`.
- [ ] Every form input has a `<label>`, `aria-label`, or `aria-labelledby`.
- [ ] No input relies solely on `placeholder` as its label.
- [ ] Labels for similar fields are distinct (e.g., "Billing City" vs. "Shipping City").
- [ ] Radio button groups and checkbox groups use `<fieldset>` + `<legend>`.
- [ ] Search inputs are labeled (e.g., `<label>Search</label>` or `aria-label="Search"`).

---

## Power Platform / React Specific Guidance

### Heading Hierarchy

```tsx
// FAIL — headings used for visual styling, not structure
<h3>Summary</h3>
<h5>Total Amount</h5>   {/* skips h4, used for small text */}

// PASS — logical hierarchy
<h1>Purchase Order #4521</h1>
  <h2>Line Items</h2>
  <h2>Summary</h2>
    <h3>Subtotal</h3>
    <h3>Tax</h3>
    <h3>Total</h3>
```

### Form Labels — Fluent UI

```tsx
import { Field, Input, Label } from '@fluentui/react-components';

// PASS — Field component associates label with input
<Field label="Business Email Address" required>
  <Input type="email" autoComplete="email" />
</Field>

// PASS — explicit label for a custom input
<Label htmlFor="start-date">Start Date (MM/DD/YYYY)</Label>
<Input id="start-date" type="text" />
```

### Placeholder ≠ Label

```tsx
// FAIL — placeholder disappears on input, AT may not re-announce it
<input type="text" placeholder="First Name" />

// PASS — visible label + optional placeholder for format hint
<label htmlFor="given-name">First Name</label>
<input id="given-name" type="text" placeholder="e.g., Jane" />
```

### Radio / Checkbox Groups

```html
<!-- PASS — fieldset + legend provides group label context -->
<fieldset>
  <legend>Preferred Contact Method</legend>
  <label><input type="radio" name="contact" value="email" /> Email</label>
  <label><input type="radio" name="contact" value="phone" /> Phone</label>
  <label><input type="radio" name="contact" value="mail" /> Mail</label>
</fieldset>
```

### Power Pages CMS-Authored Content

- Provide content authors with heading guidelines — H1 for page title, H2 for major sections, H3 for subsections.
- Add CMS validation that warns when heading text matches a blocklist ("Section," "Details," "More").
- Power Pages form labels are pulled from the Dataverse field **Display Name** — ensure all column display names are descriptive.

### Model-Driven Apps

- Dataverse column **Display Names** are used as form labels — rename generic names like "Field 1" or "Name" to specific names like "Primary Contact Name."
- Section headers on model-driven forms must be descriptive — avoid leaving them as "General" for multiple unrelated sections.

---

## Related Criteria

- **1.3.1 Info and Relationships (A)** — Headings and labels must be programmatically determinable — 2.4.6 governs their descriptiveness.
- **3.3.2 Labels or Instructions (A)** — Inputs that require user input must have labels or instructions.
- **2.4.10 Section Headings (AAA)** — All organized sections must have headings; 2.4.6 ensures those headings are descriptive.
