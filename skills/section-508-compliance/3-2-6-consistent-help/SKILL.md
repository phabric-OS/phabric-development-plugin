---
name: 3-2-6-consistent-help
description: Help mechanisms that appear across multiple pages must be presented in a consistent relative order. Level A.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# WCAG 2.2 — Success Criterion 3.2.6: Consistent Help (Level A)

## What This Criterion Requires

When a **help mechanism** appears on **multiple pages** within a set of web pages, it must appear in the **same relative order** compared to other repeated page content — unless the user initiates a change.

Help mechanisms covered by this criterion fall into four categories:

| Category | Examples |
|---|---|
| Human contact details | Phone number, mailing address, business hours |
| Human contact mechanism | Contact form, live chat link, email link |
| Self-help option | FAQ page, knowledge base, help article links |
| Fully automated mechanism | Chatbot, virtual assistant |

This criterion only applies **when help exists**. Pages with no help mechanism are not affected.

---

## Intent

Users with cognitive and learning disabilities may struggle to complete tasks on websites without assistance. When they do seek help, they should be able to find it in a predictable, consistent location — without having to search the page layout anew on each visit or each page. Consistent help placement reduces task abandonment and cognitive effort.

---

## Benefits

| User Group | How They Benefit |
|---|---|
| Cognitive / learning disability users | Can locate help resources without re-scanning the layout |
| Users with memory difficulties | Consistent location reduces reliance on remembering where help lives |
| Users experiencing task-related anxiety | Knowing help is always in the same place reduces stress |
| All users on complex workflows | Quick access to help without interrupting task flow |

---

## Pass / Fail Examples

### Failures

```html
<!-- FAIL — "Contact Us" link appears in different positions across pages -->

<!-- Page A: footer order = Privacy | Terms | Contact Us -->
<footer>
  <a href="/privacy">Privacy</a>
  <a href="/terms">Terms</a>
  <a href="/contact">Contact Us</a>
</footer>

<!-- Page B: footer order changed — Contact Us moved to first position -->
<footer>
  <a href="/contact">Contact Us</a>
  <a href="/privacy">Privacy</a>
  <a href="/terms">Terms</a>
</footer>
```

### Passes

```html
<!-- PASS — "Contact Us" always last in footer, same relative position -->
<footer>
  <a href="/privacy">Privacy</a>
  <a href="/terms">Terms</a>
  <a href="/contact">Contact Us</a>  <!-- same position on every page -->
</footer>

<!-- PASS — chatbot widget always positioned in bottom-right, rendered after main content in DOM -->
<main id="main">...</main>
<aside aria-label="Live chat help">
  <button id="chat-trigger">Chat with us</button>
</aside>

<!-- PASS — help link in header nav, always third item -->
<nav aria-label="Main">
  <a href="/home">Home</a>
  <a href="/products">Products</a>
  <a href="/help">Help</a>      <!-- consistent third position -->
  <a href="/account">Account</a>
</nav>

<!-- PASS — help absent on some pages; criterion only applies where help exists -->
<!-- Login page has no help link — no violation -->
```

---

## Applicable Techniques

**Sufficient:**
- **G220** — Provide a contact-us link in a consistent location across pages.

**General principle:** Apply G61 (consistent relative order) from 3.2.3 to any help mechanism across pages.

---

## How to Apply This Skill

### Quick Audit Checklist

- [ ] Any phone number, contact form link, live chat, FAQ link, or chatbot appears in the same relative DOM position on every page it appears on.
- [ ] Footer help links are defined in a shared component — not duplicated with potentially different ordering per page.
- [ ] Chatbot or help widget injection script inserts the widget at a consistent DOM position relative to surrounding content.
- [ ] Responsive layout changes triggered by user zoom or orientation do not violate consistent ordering (these are acceptable exceptions).
- [ ] Help mechanisms added behind feature flags appear in the same position when enabled.

---

## Power Platform / React Specific Guidance

### Shared Footer Component

```tsx
// Footer.tsx — single source of truth; help link always in same position
const Footer = () => (
  <footer>
    <nav aria-label="Footer links">
      <a href="/privacy">Privacy Policy</a>
      <a href="/terms">Terms of Use</a>
      <a href="/accessibility">Accessibility</a>
      <a href="/contact">Contact Us</a>      {/* always last — consistent */}
    </nav>
  </footer>
);

// Used identically in every page layout
const PageLayout = ({ children }) => (
  <>
    <Header />
    <main>{children}</main>
    <Footer />    {/* never re-ordered, never omitted from pages that have it */}
  </>
);
```

### Chatbot / Help Widget

```tsx
// HelpWidget.tsx — injected after <main> in consistent DOM position
const HelpWidget = () => (
  <aside aria-label="Help and support">
    <button
      aria-haspopup="dialog"
      onClick={openChatDialog}
      className="help-widget-trigger"
    >
      Chat with support
    </button>
  </aside>
);

// SharedLayout always renders HelpWidget after main, never inside conditional branches
const SharedLayout = ({ showHelp, children }) => (
  <>
    <Header />
    <main>{children}</main>
    {showHelp && <HelpWidget />}   {/* present/absent; never re-ordered relative to main */}
  </>
);
```

### Fluent UI — CommandBar / Header Help Action

If a help icon or link lives in a `CommandBar`, it must occupy the same index in `farItems` or `items` on every page that renders that CommandBar.

```tsx
import { CommandBar } from '@fluentui/react';
import { LABELS } from '../labels';

// farItems: Help is always the last far item
const farItems = [
  { key: 'settings', text: 'Settings', iconProps: { iconName: 'Settings' } },
  { key: 'help', text: LABELS.help, iconProps: { iconName: 'Help' }, href: '/help' },
];

<CommandBar items={mainItems} farItems={farItems} />
```

### Power Pages

- Define the help link in the shared header/footer web template, not in individual page templates.
- Use a single content snippet (`{% include 'help-link' %}`) placed at a fixed location in `_Layout.html`.

```liquid
{# _Layout.html — help link always in footer, always second-to-last #}
<footer>
  <a href="{{ sitemap | page: 'Privacy' | attribute: 'url' }}">Privacy</a>
  {% include 'help-link' %}   {# consistent position #}
</footer>
```

### Canvas Apps

In Canvas Apps, place the help button (link to a help screen or external URL) in the App-level navigation component at a fixed position. Do not add or reorder it per-screen.

```
// App navigation component — help icon always rightmost
HStack:
  [ HomeIcon ] [ ReportsIcon ] [ SettingsIcon ] [ HelpIcon ]
```

---

## Exceptions

- Layout reordering caused by **user-initiated zoom, orientation change, or assistive technology preferences** does not violate this criterion.
- Pages that have **no help mechanism** at all are not in scope.
- Logging in or out (which may show/hide help links) does not exempt a site from keeping help in a consistent position when it is present.

---

## Related Criteria

- **3.2.3 Consistent Navigation (AA)** — Same consistency principle applied to navigation components.
- **3.2.4 Consistent Identification (AA)** — Help links must also be consistently labeled.
- **2.4.5 Multiple Ways (AA)** — Multiple paths to content, including help content.
- **1.3.1 Info and Relationships (A)** — Help mechanisms must be programmatically determinable (not conveyed by position alone).
