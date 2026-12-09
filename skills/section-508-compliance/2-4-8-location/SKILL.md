---
name: 2-4-8-location
description: Information about the user's location within a set of web pages is available so users can orient themselves within the site structure.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# WCAG 2.2 — Success Criterion 2.4.8: Location (Level AAA)

## What This Criterion Requires

Users must have access to **information about their current location** within a set of web pages — so they know where they are in relation to the site structure and can navigate to related pages.

---

## Intent

Users who arrive at a page via a direct link (search engine, email, bookmark) may have no context about where that page sits in the site hierarchy. Users with cognitive or attention difficulties may lose their orientation during extended navigation sequences. Location information helps users understand what site they are on, where in that site they are, and how to navigate to related content.

---

## Benefits

| User Group | How They Benefit |
|---|---|
| Cognitive / attention difficulties | Breadcrumb or site indicator prevents disorientation mid-session |
| All users arriving via direct link | Understand site context without browsing from the home page |
| Screen reader users | Breadcrumb or nav indicator announced on page load |
| Low vision users | Location context visible without needing to scan the full page |

---

## Valid Location Mechanisms

Any one of the following satisfies the criterion:

| Mechanism | Description |
|---|---|
| **Breadcrumb trail** | "Home > Products > Laptops > Model X" |
| **Site map** | A page listing all site sections — current page highlighted |
| **Current page indicator in navigation** | Active nav item visually and programmatically marked |
| **Section/category indicator** | Header or label showing current section context |
| **Document numbering** | "Page 12 of 45" in paginated documents |
| **Highlighted item in table of contents** | TOC with current section visually/programmatically marked |

**Best practice:** Provide a **breadcrumb trail** — it satisfies this criterion, provides context to all users, and is understood universally.

---

## Pass / Fail Examples

### Failures

```html
<!-- FAIL — navigation with no active state indicator -->
<nav>
  <a href="/home">Home</a>
  <a href="/products">Products</a>
  <a href="/contact">Contact</a>
  <!-- No indication of which page is current -->
</nav>

<!-- FAIL — page with no breadcrumb, no active nav, no section indicator -->
<main>
  <h1>Model X Laptop</h1>
  <!-- User has no idea where in the site this page is -->
</main>
```

### Passes

```html
<!-- PASS — breadcrumb trail -->
<nav aria-label="Breadcrumb">
  <ol>
    <li><a href="/">Home</a></li>
    <li><a href="/products">Products</a></li>
    <li><a href="/products/laptops">Laptops</a></li>
    <li><span aria-current="page">Model X</span></li>
  </ol>
</nav>

<!-- PASS — navigation with aria-current on active item -->
<nav aria-label="Primary">
  <a href="/home">Home</a>
  <a href="/products" aria-current="page">Products</a>
  <a href="/contact">Contact</a>
</nav>

<!-- PASS — site map page with current location highlighted -->
<ul>
  <li><a href="/home">Home</a></li>
  <li><strong aria-current="page">Products</strong></li>
  <li><a href="/contact">Contact</a></li>
</ul>
```

---

## Applicable Techniques

**Sufficient:**
- **G65** — Provide a breadcrumb trail.
- **G63** — Provide a site map.
- **G128** — Indicate the current location within navigation bars.
- **G127** — Identify the relationship of a page to a collection of pages.
- **ARIA** — Use `aria-current="page"` on the current page link in navigation.

**Advisory:**
- **PDF14** — Provide running headers/footers in PDFs.
- **PDF17** — Provide consistent page numbering in PDFs.

**Implied Failures:**
- No location indicator (breadcrumb, active nav, or site map) present on any page.
- `aria-current` not applied to the active navigation item.

---

## How to Apply This Skill

This criterion is Level AAA — apply for full conformance or in applications where users navigate deep hierarchies.

1. **Check for breadcrumb** — does a breadcrumb trail exist on all deep pages?
2. **Check nav active states** — does the current page's navigation link use `aria-current="page"`?
3. **Check programmatic indicators** — active states must be in the DOM (CSS-only active styles without `aria-current` are insufficient for AT).
4. **Verify screen reader announcement** — `aria-current="page"` is announced by all major screen readers.

### Quick Audit Checklist

- [ ] Breadcrumb trail present on all pages more than one level deep.
- [ ] Breadcrumb uses `<nav aria-label="Breadcrumb">` wrapper.
- [ ] Breadcrumb uses `<ol>` (ordered list — hierarchy is sequential).
- [ ] Current page in breadcrumb uses `aria-current="page"` and is not a link.
- [ ] Navigation items for the current page use `aria-current="page"`.
- [ ] Active nav state is applied programmatically (not only via CSS class for visual users).
- [ ] Site map page exists and links to all major sections.
- [ ] Paginated content includes current page / total page indicator.

---

## Power Platform / React Specific Guidance

### Breadcrumb Component

```tsx
interface BreadcrumbItem {
  label: string;
  href?: string;
}

const Breadcrumb = ({ items }: { items: BreadcrumbItem[] }) => (
  <nav aria-label="Breadcrumb">
    <ol style={{ display: 'flex', gap: '0.5rem', listStyle: 'none', padding: 0 }}>
      {items.map((item, index) => {
        const isCurrent = index === items.length - 1;
        return (
          <li key={index}>
            {isCurrent ? (
              <span aria-current="page">{item.label}</span>
            ) : (
              <>
                <a href={item.href}>{item.label}</a>
                <span aria-hidden="true"> / </span>
              </>
            )}
          </li>
        );
      })}
    </ol>
  </nav>
);

// Usage
<Breadcrumb items={[
  { label: 'Home', href: '/' },
  { label: 'Products', href: '/products' },
  { label: 'Laptops', href: '/products/laptops' },
  { label: 'Model X' },   // no href — current page
]} />
```

### Active Navigation Link

```tsx
import { NavLink } from 'react-router-dom';

// React Router's NavLink adds 'active' class automatically
// Add aria-current for AT
<NavLink
  to="/products"
  aria-current={location.pathname === '/products' ? 'page' : undefined}
>
  Products
</NavLink>

// Or use NavLink's render prop
<NavLink to="/products">
  {({ isActive }) => (
    <span aria-current={isActive ? 'page' : undefined}>Products</span>
  )}
</NavLink>
```

### Fluent UI Breadcrumb

```tsx
import { Breadcrumb, BreadcrumbItem, BreadcrumbDivider, BreadcrumbButton } from '@fluentui/react-components';

<Breadcrumb aria-label="Breadcrumb">
  <BreadcrumbItem><BreadcrumbButton href="/">Home</BreadcrumbButton></BreadcrumbItem>
  <BreadcrumbDivider />
  <BreadcrumbItem><BreadcrumbButton href="/products">Products</BreadcrumbButton></BreadcrumbItem>
  <BreadcrumbDivider />
  <BreadcrumbItem>
    <BreadcrumbButton current>Model X</BreadcrumbButton>
  </BreadcrumbItem>
</Breadcrumb>
```

### Power Pages

Power Pages supports breadcrumbs natively via the `breadcrumbs` Liquid object:

```html
{% if breadcrumbs.size > 0 %}
<nav aria-label="Breadcrumb">
  <ol>
    {% for crumb in breadcrumbs %}
    <li>
      {% if forloop.last %}
        <span aria-current="page">{{ crumb.title }}</span>
      {% else %}
        <a href="{{ crumb.url }}">{{ crumb.title }}</a>
      {% endif %}
    </li>
    {% endfor %}
  </ol>
</nav>
{% endif %}
```

### Model-Driven Apps

Model-driven apps show a breadcrumb-like path in the top navigation bar automatically. Verify:
- The current entity/record name is displayed in the header.
- The navigation path (area > group > entity) is visible in the sitemap navigation.

---

## Related Criteria

- **2.4.5 Multiple Ways (AA)** — Site map (a valid location mechanism) also satisfies the multiple-ways requirement.
- **2.4.2 Page Titled (A)** — Page title provides the most basic location indicator; 2.4.8 requires more contextual information.
- **3.2.3 Consistent Navigation (AA)** — Navigation must be consistent; breadcrumbs in consistent positions satisfy both criteria together.
