---
name: 3-3-5-help
description: Context-sensitive help is available to users whenever they need it, enabling them to complete tasks without losing their place. Level AAA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# WCAG 2.2 — Success Criterion 3.3.5: Help (Level AAA)

## What This Criterion Requires

**Context-sensitive help is available** whenever users need it. Help must be:

- **Obvious** — users can find it without effort
- **Accessible** — available at the point of need without navigating away and losing context
- Provided by the content itself OR surfaced through the user agent

> Note: Clear, descriptive labels (SC 3.3.2) may themselves serve as context-sensitive help. Additional help mechanisms are only necessary when labels alone do not sufficiently explain the required input or functionality.

---

## Intent

Users with disabilities — particularly those with writing, reading, intellectual, or motor impairments — are more likely to make mistakes and more likely to need guidance at the moment of input. Help must be available *in context* (not just on a separate FAQ page) so users do not lose their place or their progress.

---

## Benefits

| User Group | How They Benefit |
|---|---|
| Writing disabilities | Spell-check suggestions and format hints reduce input errors |
| Reading / intellectual disabilities | Inline explanations reduce ambiguity without requiring users to navigate away |
| Aging users / motor impairments | Accessible help reduces frustration and avoids repetitive corrective input |

---

## Sufficient Techniques

**For forms requiring text input:**
- **G71** — Provide a help link on the web page
- **G193** — Provide help by an assistant in the web page (e.g., live chat, virtual assistant)
- **G194** — Provide spell-checking and suggestions for text input
- **G184** — Provide text instructions at the beginning of a form or set of fields describing necessary input

**For forms requiring formatted data:**
- **G89** — Provide expected data format and an example
- **G184** — Provide text instructions describing required data format

**Advisory:**
- Use `title` attributes to provide additional context-sensitive help on individual controls (advisory only — `title` has inconsistent support and should supplement, not replace, visible help text)

---

## Pass / Fail Examples

```tsx
// MINIMAL — label alone may be sufficient for simple fields
<label htmlFor="email">Email address</label>
<input id="email" type="email" />

// BETTER — help text at field level for non-obvious requirements
<label htmlFor="password">Password</label>
<input
  id="password"
  type="password"
  aria-describedby="pwd-help"
/>
<span id="pwd-help" className="field-help">
  At least 8 characters, including one number and one uppercase letter.
</span>

// GOOD — help link available in context without leaving the page
<label htmlFor="routing">Routing number</label>
<input id="routing" type="text" aria-describedby="routing-help" />
<span id="routing-help">
  9-digit number at the bottom left of your check.{' '}
  <button type="button" aria-expanded={helpOpen} onClick={() => setHelpOpen(!helpOpen)}>
    Where do I find this?
  </button>
  {helpOpen && (
    <img src="/images/check-routing-diagram.png" alt="Check diagram showing routing number location" />
  )}
</span>
```

---

## Quick Audit Checklist

- [ ] Complex fields have help text that explains the required format or purpose.
- [ ] A help mechanism (inline text, expandable section, or help link) is available at the point of input without requiring navigation away.
- [ ] Help content is accessible to keyboard and screen reader users.
- [ ] Spell-check is enabled for text input fields where appropriate (not disabled by `spellcheck="false"` without good reason).
- [ ] Help text remains visible while the user is typing — not only shown before focus.
- [ ] Virtual assistants or chatbots, if used, are keyboard operable and announce themselves to screen readers.

---

## Power Platform / React Specific Guidance

### Fluent UI — Tooltip and Description

```tsx
import { TextField, TooltipHost, IconButton } from '@fluentui/react';

// PASS — description prop provides persistent help text
<TextField
  label="Routing number"
  description="9-digit number found at the bottom-left of your check."
  value={routing}
  onChange={(_, v) => setRouting(v ?? '')}
/>

// PASS — tooltip for supplemental icon help
<TooltipHost content="Your routing number is the 9-digit number at the bottom left of a paper check.">
  <IconButton iconProps={{ iconName: 'Info' }} aria-label="Routing number help" />
</TooltipHost>
```

> The `description` prop in Fluent UI `TextField` is rendered as visible text below the input and associated via `aria-describedby`.

### Expandable Inline Help

```tsx
const [showHelp, setShowHelp] = useState(false);

<>
  <button
    type="button"
    aria-expanded={showHelp}
    aria-controls="iban-help-content"
    onClick={() => setShowHelp(v => !v)}
  >
    {showHelp ? 'Hide help' : 'What is an IBAN?'}
  </button>
  <div id="iban-help-content" hidden={!showHelp}>
    <p>An IBAN (International Bank Account Number) is up to 34 alphanumeric characters. Example: GB29 NWBK 6016 1331 9268 19</p>
  </div>
</>
```

### Power Pages

Use the Power Pages **Section Description** field on form steps to add instructions visible above the form fields. For individual fields, use the **Additional Notes** tooltip configuration in the form editor, but supplement with visible `<div>` hint text in custom HTML if the tooltip is the only source.

### Power Apps Canvas

Place a `Label` control below each `TextInput` with help text. For complex fields, use an `Icon` (Info icon) next to the label that toggles a visible overlay `Label` with explanation text.

---

## Related Criteria

- **3.3.2 Labels or Instructions (A)** — Required baseline; clear labels may themselves satisfy this AAA criterion.
- **3.3.1 Error Identification (A)** — Help reduces error occurrence; 3.3.1 handles errors after they occur.
- **2.4.6 Headings and Labels (AA)** — Descriptive headings and labels contribute to reducing need for separate help.
