---
name: 2-4-5-multiple-ways
description: More than one way is available to locate a web page within a set of web pages, except where the page is the result of or a step in a process.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# WCAG 2.2 — Success Criterion 2.4.5: Multiple Ways (Level AA)

## What This Criterion Requires

At least **two different ways** must be available to locate any web page within a set of pages — except for pages that are **the result of a process** (e.g., a checkout confirmation) or **a step within a process** (e.g., step 2 of a multi-step form).

---

## Intent

Different users have different navigation preferences. Screen reader users may prefer a search function over browsing a navigation tree. Users with cognitive disabilities may prefer a site map or table of contents over drilling through hierarchical menus. Providing multiple paths ensures users can always find content by the method that works best for them.

---

## Benefits

| User Group | How They Benefit |
|---|---|
| Visual impairments | Search may be faster than navigating a visual hierarchy |
| Cognitive disabilities | Site map or table of contents provides an overview to orient in |
| Motor impairments | Fewer navigation steps via search reduces keystrokes |
| All users | Can use the navigation method most efficient for their task |

---

## Valid Navigation Methods (Choose ≥ 2)

| Method | Example |
|---|---|
| **Navigation links** | Primary nav, sidebar links, related page links |
| **Site map** | Page listing all site sections and pages |
| **Search function** | Site-wide or section search |
  | **Table of contents** | TOC linking to sections within a page or document set |
| **Complete page listing** | "All articles," "All products" index |
| **Home page links** | Links from the home page to all key pages |
| **Breadcrumb + parent navigation** | Hierarchical trail with clickable ancestor links |

---

## Process Exception

Pages that are the **result of a user process** or a **step within a process** are exempt:

| Exempt | Not Exempt |
|---|---|
| Order confirmation page | Product detail page |
| Step 2 of a form wizard | Category browse page |
| Password reset confirmation | Knowledge base article |
| Transaction receipt | Settings page |
| Search results page | — |

Search results are exempt because they are the result of a process (the search query).

---

## Pass / Fail Examples

### Failures

| Scenario | Why It Fails |
|---|---|
| Website with only a navigation menu, no search or site map | Only one navigation method |
| Intranet portal with no search and only a top-level menu | One method only |
| Documentation site with no TOC or search — navigation menu only | One method only |

### Passes

| Scenario | Why It Passes |
|---|---|
| Site with primary navigation + search bar | Two methods |
| Portal with navigation menu + site map page | Two methods |
| Documentation site with sidebar TOC + search | Two methods |
| E-commerce site with category navigation + search + "all products" page | Three methods |

---

## Applicable Techniques

**Sufficient (provide two or more):**
- **G125** — Providing links to navigate to related web pages.
- **G64** — Providing a table of contents.
- **G63** — Providing a site map.
- **G161** — Providing a search function to help users find content.
- **G126** — Providing a list of links to all other web pages.
- **G185** — Linking to all of the pages on the site from the home page.

**No explicit failure codes** — implied failure is providing only one navigation method for non-process pages.

---

## How to Apply This Skill

1. **Identify all navigation methods** available on the site.
2. **Count distinct methods** — navigation links, search, site map, TOC, index pages.
3. **Verify at least two methods exist** and are accessible from any non-process page.
4. **Verify each method is keyboard accessible** — search inputs, site map links, TOC links must all be keyboard reachable.
5. **Identify process pages** and confirm they are correctly exempted.

### Quick Audit Checklist

- [ ] At least two navigation methods are available to find any non-process page.
- [ ] A search function exists and is keyboard accessible.
- [ ] A site map or navigation index page exists (for larger sites).
- [ ] Table of contents is provided for long documents or large content sections.
- [ ] All navigation methods (search, site map, nav links) meet keyboard and contrast requirements.
- [ ] Process pages (confirmations, wizard steps) are identified as exempt.
- [ ] Search results pages are identified as exempt (they are the result of a process).

---

## Power Platform / React Specific Guidance

### React SPA — Providing Multiple Ways

```tsx
// Method 1: Primary navigation
<nav aria-label="Primary">
  <NavLink to="/employees">Employees</NavLink>
  <NavLink to="/reports">Reports</NavLink>
  <NavLink to="/settings">Settings</NavLink>
</nav>

// Method 2: Search
<form role="search" action="/search">
  <label htmlFor="site-search">Search</label>
  <input id="site-search" type="search" name="q" />
  <button type="submit">Search</button>
</form>
```

### Site Map Page Pattern

```tsx
// /sitemap route — a complete listing of accessible pages
const SiteMap = () => (
  <main>
    <h1>Site Map</h1>
    <nav aria-label="Site map">
      <ul>
        <li><a href="/employees">Employee Directory</a>
          <ul>
            <li><a href="/employees/new">Add Employee</a></li>
            <li><a href="/employees/reports">Employee Reports</a></li>
          </ul>
        </li>
        <li><a href="/reports">Reports</a></li>
        <li><a href="/settings">Settings</a></li>
      </ul>
    </nav>
  </main>
);
```

### Power Pages

Power Pages provides:
- **Primary navigation** — site header nav (Method 1).
- **Search** — built-in Dataverse search widget (Method 2).
- **Site map** — create a `/sitemap` page listing all sections.

Verify both the navigation and search are enabled and accessible in the portal configuration.

### Model-Driven Apps

Model-driven apps provide:
- **App navigation** (sitemap) — left-side area navigation (Method 1).
- **Quick search / Global search** — top search bar (Method 2).

Ensure the sitemap is fully configured with all relevant entities and the global search is enabled.

### Power Apps Canvas Apps

Canvas Apps are typically single-screen applications — the "multiple ways" criterion applies if the app contains multiple screens/pages. Mitigations:

- Provide a **Home screen** with links to all major sections (Method 1).
- Add a **search control** on list/gallery screens (Method 2).
- Add a **navigation menu** that is accessible from all screens.

---

## Related Criteria

- **2.4.1 Bypass Blocks (A)** — Repeated navigation blocks must be bypassable; the navigation itself (Method 1 here) must comply.
- **2.4.8 Location (AAA)** — Users should know their current location within the navigation structure; breadcrumbs support both criteria simultaneously.
- **3.2.3 Consistent Navigation (AA)** — Navigation that appears across pages must appear in the same relative order.
