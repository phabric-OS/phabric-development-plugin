---
name: 3-2-3-consistent-navigation
description: Repeated navigation components must appear in the same relative order across pages within a site. Level AA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# WCAG 2.2 — Success Criterion 3.2.3: Consistent Navigation (Level AA)

## What This Criterion Requires

Navigation mechanisms that **repeat across multiple pages** must present their items in the **same relative order** each time they appear. Users may initiate changes to that order (via browser extensions, user preferences, or adaptive agents) without violating this criterion — but the default, author-defined order must be stable.

| Element | Consistency Required? |
|---|---|
| Site-wide header navigation | Yes |
| Footer link list | Yes |
| Skip navigation links | Yes |
| Search field placement | Yes |
| Page-specific sidebar (only on one page) | No — not repeated |
| Sub-navigation within a section | Only within that section |

---

## Intent

Users who rely on spatial memory — including those with cognitive disabilities, low-vision users using magnification, and screen reader users who build a mental map of the page — depend on predictable navigation placement. When the same menu appears in a different order on different pages, users must re-learn the layout each time, increasing cognitive load and the chance of errors.

---

## Benefits

| User Group | How They Benefit |
|---|---|
| Cognitive disability users | Reduced re-learning; spatial memory transfers page to page |
| Low-vision / magnification users | Can jump directly to expected coordinates without re-scanning |
| Blind / screen reader users | Keyboard shortcut muscle memory remains valid across pages |
| Intellectual disability users | Consistent patterns lower interaction complexity |
| All users | Faster navigation after the first visit |

---

## Pass / Fail Examples

### Failures

```html
<!-- FAIL (F66) — nav link order changes between pages -->

<!-- Page A: Home | About | Contact | Search -->
<nav>
  <a href="/home">Home</a>
  <a href="/about">About</a>
  <a href="/contact">Contact</a>
  <input type="search" />
</nav>

<!-- Page B (same site): Search | Contact | Home | About — different order -->
<nav>
  <input type="search" />
  <a href="/contact">Contact</a>
  <a href="/home">Home</a>
  <a href="/about">About</a>
</nav>
```

### Passes

```html
<!-- PASS — same relative order on every page, sub-items may expand inline -->
<nav aria-label="Main navigation">
  <a href="/home">Home</a>
  <a href="/products">Products</a>  <!-- sub-menu expands but top item stays here -->
  <a href="/about">About</a>
  <a href="/contact">Contact</a>
</nav>

<!-- PASS — search field always last in header -->
<header>
  <nav>...</nav>
  <form role="search"><input type="search" aria-label="Search" /></form>
</header>

<!-- PASS — skip link always first focusable element -->
<body>
  <a class="skip-link" href="#main">Skip to main content</a>
  <header>...</header>
</body>
```

---

## Applicable Techniques

**Sufficient:**
- **G61** — Present repeated components in the same relative order each time they appear.

**Advisory:**
- **PDF14** — Provide running headers and footers in consistent positions in PDF documents.
- **PDF17** — Consistent page numbering in PDFs.

**Failures to avoid:**
- **F66** — Presenting navigation links in a different relative order on different pages.

---

## How to Apply This Skill

### Quick Audit Checklist

- [ ] Site-wide header navigation appears in the same element order on every page (DOM order, not just visual).
- [ ] Footer navigation links maintain the same relative order site-wide.
- [ ] Skip navigation links appear as the first focusable element on all pages that include them.
- [ ] Search field is always in the same position relative to the navigation block.
- [ ] Conditional navigation items (e.g., shown only when logged in) are added/removed consistently — not reordered.
- [ ] Verify DOM order (not just visual) using browser DevTools or a screen reader.

---

## Power Platform / React Specific Guidance

### Shared Layout Component

The safest pattern is a single shared layout component that renders navigation. Avoid duplicating nav markup per-page.

```tsx
// SharedLayout.tsx — single source of truth for nav order
const SharedLayout = ({ children }: { children: React.ReactNode }) => (
  <>
    <a href="#main" className="skip-link">Skip to main content</a>
    <header>
      <nav aria-label="Main navigation">
        <NavLink to="/home">Home</NavLink>
        <NavLink to="/products">Products</NavLink>
        <NavLink to="/reports">Reports</NavLink>
        <NavLink to="/contact">Contact</NavLink>
      </nav>
      <SearchBar />
    </header>
    <main id="main">{children}</main>
    <footer>
      <FooterNav />  {/* also a single shared component */}
    </footer>
  </>
);
```

### Dynamic / Permission-Based Nav Items

When navigation items appear conditionally (admin links, feature flags), **add or remove** items at a fixed position — do not shuffle the entire list.

```tsx
// PASS — admin link inserted at a consistent position
const navItems = [
  { to: '/home', label: 'Home' },
  { to: '/reports', label: 'Reports' },
  ...(isAdmin ? [{ to: '/admin', label: 'Admin' }] : []),
  { to: '/contact', label: 'Contact' },
];
```

### Power Pages (Liquid Templates)

Use a single shared `_Layout.html` template with one nav include. Do not override nav order in child templates.

```liquid
{% include 'navbar' %}  {# defined once, included everywhere #}
```

### Fluent UI Nav Component

When using `Nav` from Fluent UI, define `navLinkGroups` in a shared constant — do not redefine per-page.

```tsx
// navConfig.ts — shared across all pages
export const NAV_GROUPS: INavLinkGroup[] = [
  {
    links: [
      { name: 'Home', url: '/home', key: 'home' },
      { name: 'Reports', url: '/reports', key: 'reports' },
      { name: 'Settings', url: '/settings', key: 'settings' },
    ],
  },
];

// Every page that renders Nav imports from navConfig.ts
<Nav groups={NAV_GROUPS} />
```

### Canvas Apps

Canvas App screens share a common app bar or navigation component. Use a single reusable component (Component Library) for the nav bar and reference it on every screen rather than recreating it per-screen.

---

## Related Criteria

- **3.2.4 Consistent Identification (AA)** — Repeated functional components must also be consistently identified (labeled).
- **2.4.1 Bypass Blocks (A)** — Skip navigation links must be consistently placed for this benefit to work.
- **1.3.2 Meaningful Sequence (A)** — DOM order must reflect reading/navigation order.
