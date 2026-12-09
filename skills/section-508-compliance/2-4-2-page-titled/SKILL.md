---
name: 2-4-2-page-titled
description: Web pages have titles that describe their topic or purpose so users can identify and orient themselves to the content.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# WCAG 2.2 — Success Criterion 2.4.2: Page Titled (Level A)

## What This Criterion Requires

Every web page must have a **`<title>` element** (or equivalent) that **describes the page's topic or purpose**. The title must be meaningful enough for a user to identify the page without reading its content.

For **single-page applications (SPAs)**, the `<title>` must update dynamically to reflect the current view or route.

---

## Intent

Page titles appear in browser tabs, window titles, bookmarks, search results, and screen reader announcements. A descriptive title lets users instantly know whether the page meets their need — without reading body content. Users with multiple tabs open, screen reader users switching between windows, and users returning to bookmarks all depend on accurate titles.

---

## Benefits

| User Group | How They Benefit |
|---|---|
| All users | Identify page content from browser tab alone |
| Screen reader users | First thing announced when page loads — orients immediately |
| Multiple-tab users | Distinguish open pages at a glance |
| Cognitive / memory disabilities | Short, clear title reduces orientation effort |
| Mobility impairments (audio navigation) | Hear page title without reading content |

---

## Title Naming Conventions

### Recommended Pattern: `[Page Topic] | [Site Name]`

```html
<title>Account Settings | Contoso Portal</title>
<title>Invoice #12345 | Billing | Contoso Portal</title>
<title>Search Results for "expense report" | Contoso Portal</title>
<title>Sign In | Contoso Portal</title>
```

### Rules
- **Be specific first** — the unique page identifier comes before the site name.
- **Match the main heading** — the `<title>` and `<h1>` should describe the same topic.
- **Update dynamically** — SPAs must update `document.title` on every route change.
- **Do not use just the site name** — `<title>Contoso</title>` on every page fails.
- **Do not use generic labels** — `<title>Page 1</title>`, `<title>Untitled</title>` fail.

---

## Pass / Fail Examples

### Failures (F25)

```html
<!-- FAIL — generic, not descriptive -->
<title>Contoso</title>

<!-- FAIL — same title on every page -->
<title>Welcome to our website</title>

<!-- FAIL — no title element -->
<head><meta charset="utf-8" /></head>

<!-- FAIL — SPA that never updates document.title -->
<!-- All routes show: <title>My App</title> -->
```

### Passes

```html
<!-- PASS — descriptive, site name appended -->
<title>Employee Directory | HR Portal</title>

<!-- PASS — includes dynamic context -->
<title>John Smith — Employee Profile | HR Portal</title>

<!-- PASS — search results with query -->
<title>Results for "leave request" | HR Portal</title>

<!-- PASS — multi-step process with step indicator -->
<title>Step 2 of 4: Address Details | Onboarding | HR Portal</title>
```

---

## Applicable Techniques

**Sufficient:**
- **G88** — Providing descriptive titles for web pages.
- **H25** — Providing a title using the `<title>` element.
- **PDF18** — Specifying the document title using the Title entry in the document information dictionary (PDFs).

**Failures:**
- **F25** — Title of a web page does not identify the contents.

---

## How to Apply This Skill

1. **Check every page/route** for a `<title>` element.
2. **Verify uniqueness** — each page must have a distinct title that describes its specific content.
3. **Verify accuracy** — the title must match the actual page content (not a template default).
4. **For SPAs** — verify `document.title` updates on every route change.
5. **For PDFs** — verify the document title property is set in the PDF metadata.

### Quick Audit Checklist

- [ ] Every page has a `<title>` element in `<head>`.
- [ ] Titles are unique across all pages/routes.
- [ ] Titles describe the page topic — not just the site name.
- [ ] SPA routes update `document.title` on navigation.
- [ ] Titles follow a consistent pattern (e.g., `[Page] | [Site]`).
- [ ] Error pages (404, 500) have descriptive titles (e.g., "Page Not Found | Contoso").
- [ ] Search results pages include the search query in the title.
- [ ] Multi-step processes include the step in the title.
- [ ] PDF documents have a Title property set in document metadata.

---

## Power Platform / React Specific Guidance

### React — Dynamic Title Updates

Use a custom hook or `react-helmet` / `@tanstack/react-router` to update `document.title` on route changes:

```tsx
// Simple hook
const usePageTitle = (title: string) => {
  useEffect(() => {
    const previous = document.title;
    document.title = `${title} | Contoso Portal`;
    return () => { document.title = previous; };
  }, [title]);
};

// Usage in a page component
const EmployeeProfilePage = ({ employee }) => {
  usePageTitle(`${employee.name} — Employee Profile`);
  return <h1>{employee.name}</h1>;
};
```

### React Router Pattern

```tsx
// Route-level title management
const routes = [
  {
    path: '/employees',
    element: <EmployeesPage />,
    handle: { title: 'Employee Directory' },
  },
  {
    path: '/employees/:id',
    element: <EmployeeProfilePage />,
    handle: { title: 'Employee Profile' },  // updated dynamically in component
  },
];

// In root layout
const { handle } = useMatches().at(-1) ?? {};
useEffect(() => {
  document.title = handle?.title
    ? `${handle.title} | HR Portal`
    : 'HR Portal';
}, [handle]);
```

### Power Pages

Power Pages generates `<title>` from the page's **Title** field in the Page record. Ensure:

- Every Page record has a unique, descriptive **Title** field.
- The layout template renders `{{ page.title }} | {{ website.name }}`.

```html
<!-- Power Pages master layout -->
<title>{{ page.title | default: website.name }} | {{ website.name }}</title>
```

### Model-Driven Apps

Model-driven apps auto-generate titles from entity display names and record names. Verify:

- Entity display names are descriptive (e.g., "Purchase Order" not "purch_ord").
- The browser tab updates when navigating between records and views.

### Power Apps Canvas Apps

Canvas Apps display the app name in the browser tab — the `<title>` is not configurable per-screen. Document this platform limitation and ensure:

- The **App name** in the maker portal is descriptive (e.g., "Employee Expense Tracker" not "App1").
- The app's first screen `<h1>` (accessible label on the first control) describes the current context.

---

## Related Criteria

- **2.4.6 Headings and Labels (AA)** — The `<h1>` heading should describe the same topic as the `<title>`.
- **3.2.4 Consistent Identification (AA)** — Components with the same function across pages must be identified consistently; titles contribute to consistent orientation.
