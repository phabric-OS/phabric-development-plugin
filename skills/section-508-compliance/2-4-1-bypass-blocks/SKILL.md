---
name: 2-4-1-bypass-blocks
description: A mechanism is available to bypass blocks of content that are repeated on multiple web pages so keyboard users can reach primary content directly.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# WCAG 2.2 — Success Criterion 2.4.1: Bypass Blocks (Level A)

## What This Criterion Requires

Every page in a multi-page site must provide **at least one mechanism** to skip past repeated blocks of content (navigation, headers, sidebars) so keyboard and AT users can reach the primary content without tabbing through every repeated element on every page visit.

---

## Intent

Keyboard-only users and screen reader users navigate sequentially. Without a bypass, they must tab through every navigation link, header element, and sidebar item — potentially dozens of keystrokes — before reaching the main content on every page. A single skip mechanism eliminates this barrier.

---

## Benefits

| User Group | How They Benefit |
|---|---|
| Keyboard-only users | Skip to main content in one keystroke |
| Screen reader users | Avoid hearing 40+ nav links repeated on every page |
| Screen magnifier users | Skip searching through repeated headers at high zoom |
| Cognitive disabilities | Reach content faster with less navigation overhead |

---

## Valid Bypass Mechanisms

Any one of the following satisfies the criterion:

| Mechanism | Implementation |
|---|---|
| **Skip link** | Visually hidden (or visible) link at top of page — `<a href="#main">Skip to main content</a>` |
| **ARIA landmarks** | `<main>`, `<nav>`, `<header>` — AT users navigate by landmark |
| **Heading navigation** | `<h1>` at start of main content — screen reader users jump to headings |
| **Expandable navigation** | Collapsed nav by default; users expand only when needed |
| **iframe titles** | Frames with `title` attributes allow users to skip entire frames |

**Best practice:** Provide both a skip link AND landmark structure — skip links serve all keyboard users; landmarks serve screen reader users specifically.

---

## Pass / Fail Examples

### Failures

```html
<!-- FAIL — repeated nav with no skip mechanism, no landmarks -->
<div class="nav">
  <a href="/home">Home</a>
  <a href="/about">About</a>
  <!-- 38 more links -->
</div>
<div class="content">Main content here</div>
```

### Passes

```html
<!-- PASS — skip link + landmark -->
<body>
  <a href="#main-content" class="skip-link">Skip to main content</a>

  <header>
    <nav aria-label="Primary navigation">
      <a href="/home">Home</a>
      <!-- nav links -->
    </nav>
  </header>

  <main id="main-content" tabindex="-1">
    <h1>Page Title</h1>
    <!-- primary content -->
  </main>
</body>
```

---

## Skip Link Implementation

### Visually Hidden Until Focused (Standard Pattern)

```css
.skip-link {
  position: absolute;
  top: -100%;
  left: 0;
  z-index: 9999;
  padding: 0.5rem 1rem;
  background: #000;
  color: #fff;
  font-weight: bold;
  text-decoration: none;
}

.skip-link:focus {
  top: 0;   /* becomes visible on focus */
}
```

```html
<a href="#main-content" class="skip-link">Skip to main content</a>
```

### Target Requires `tabindex="-1"` for Reliable Focus

```html
<!-- Without tabindex, some browsers won't move focus to non-interactive elements -->
<main id="main-content" tabindex="-1">
  <h1>Dashboard</h1>
</main>
```

### Multiple Skip Links (When Needed)

```html
<a href="#main-content" class="skip-link">Skip to main content</a>
<a href="#main-nav" class="skip-link">Skip to navigation</a>
<a href="#search" class="skip-link">Skip to search</a>
```

---

## Applicable Techniques

**Sufficient:**
- **G1** — Add a link at the top of the page that goes directly to the main content.
- **G123** — Add a link at the beginning of a block of repeated content to go to the end of the block.
- **G124** — Add links at the top to each area of the content.
- **H69** — Provide heading elements at the beginning of each section.
- **ARIA11** — Use ARIA landmark roles to identify page regions.

**Failures:**
- No bypass mechanism exists on any page where repeated blocks precede main content.

---

## How to Apply This Skill

1. **Identify repeated blocks** — navigation, global headers, sidebars, cookie banners that appear across pages.
2. **Verify a skip mechanism exists** — skip link at DOM start, or landmark structure navigable by AT.
3. **Test with keyboard only** — Tab to the first interactive element; it should be the skip link. Press Enter; focus should move to `#main-content`.
4. **Test with screen reader** — use landmark navigation (NVDA: `R`, JAWS: `;`, VoiceOver: `VO+U`) to verify `<main>`, `<nav>`, `<header>` are announced.
5. **Verify skip link focus** — the skip link must be visible when focused (not permanently hidden off-screen).

### Quick Audit Checklist

- [ ] A skip-to-main-content link exists as the first focusable element in the DOM.
- [ ] The skip link becomes visible when focused (not permanently off-screen).
- [ ] The skip link target (`id="main-content"`) exists and has `tabindex="-1"`.
- [ ] `<main>`, `<nav>`, `<header>`, and `<footer>` landmarks are present.
- [ ] Multiple `<nav>` elements each have a unique `aria-label`.
- [ ] Screen reader landmark navigation reaches all major page regions.
- [ ] Pages with multiple distinct content blocks offer skip links to each block if needed.

---

## Power Platform / React Specific Guidance

### React App Shell

```tsx
const AppShell = ({ children }) => (
  <>
    <a href="#main-content" className="skip-link">Skip to main content</a>
    <header>
      <nav aria-label="Primary">
        <NavLinks />
      </nav>
    </header>
    <main id="main-content" tabIndex={-1}>
      {children}
    </main>
    <footer>
      <FooterContent />
    </footer>
  </>
);
```

### Single-Page App (SPA) Route Changes

On SPA route navigation, move focus to `<main>` or the new page `<h1>` so keyboard users don't restart from the top:

```tsx
const router = useRouter();

useEffect(() => {
  const mainEl = document.getElementById('main-content');
  mainEl?.focus();   // requires tabindex="-1" on <main>
}, [router.pathname]);
```

### Power Pages

Add a skip link to the master page template before the navigation partial:

```html
<!-- _Layout.html or master template -->
<a href="#mainContent" class="skip-link">Skip to main content</a>
{% include 'Navigation' %}
<main id="mainContent" tabindex="-1">
  {% block content %}{% endblock %}
</main>
```

### Power Apps Canvas Apps

Canvas Apps render in a scaled WebView. Sequential keyboard navigation is limited by platform. Mitigations:

- Ensure the first control in the app's tab order is meaningful content, not decorative chrome.
- Use **Tab Index** property to order controls logically — set navigation controls after primary content controls where possible.
- Document the platform limitation in the accessibility conformance report.

---

## Related Criteria

- **1.3.6 Identify Purpose (AAA)** — Landmarks created for bypass blocks serve dual purpose as region identifiers.
- **2.1.1 Keyboard (A)** — All bypass mechanisms must be keyboard operable.
- **2.4.6 Headings and Labels (AA)** — Heading structure provides an alternative bypass mechanism for screen reader users.
