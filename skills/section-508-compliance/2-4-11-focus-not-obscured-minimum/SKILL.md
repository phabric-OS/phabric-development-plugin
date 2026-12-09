---
name: 2-4-11-focus-not-obscured-minimum
description: When a UI component receives keyboard focus, it is not entirely hidden by author-created content such as sticky headers, footers, or cookie banners. Level AA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# WCAG 2.2 — Success Criterion 2.4.11: Focus Not Obscured (Minimum) (Level AA)

## What This Criterion Requires

When a user interface component receives keyboard focus, the component must **not be entirely hidden** due to author-created content.

The focused element may be **partially obscured** and still pass this criterion — it only fails when the component is **completely invisible** because sticky or overlay content covers it entirely.

> This is a new criterion in WCAG 2.2. The stricter AAA version (SC 2.4.12) requires that **no part** of the focused component is hidden.

---

## Intent

Keyboard users navigate by moving focus through interactive elements. If a sticky header, sticky footer, cookie consent banner, or chat widget completely covers the currently focused element, the user cannot see where they are in the interface. This is particularly harmful for users who rely on keyboard navigation and cannot use a mouse to scroll the covered element into view.

---

## Benefits

| User Group | How They Benefit |
|---|---|
| Keyboard-only users | Can always see (at least partially) which element has focus |
| Screen magnifier users | Focused element visible in the magnified viewport |
| Cognitive / attention disabilities | Visible focus indicator enables tracking keyboard position |
| Switch access / scanning users | Current scan position remains visible |

---

## Common Causes of Obscured Focus

| Cause | Description |
|---|---|
| Sticky header | Fixed-position top nav covers elements near the top as user tabs down |
| Sticky footer | Fixed-position bottom bar covers elements near the bottom |
| Cookie consent banner | Full-width overlay at bottom/top covers first/last focusable elements |
| Floating chat widget | Bottom-right floating button covers focusable content |
| Notification toast | Temporary overlay covers focused element underneath |
| Persistent modal backdrop | Background content focused while modal is open |

---

## Pass / Fail Examples

### Failures

```css
/* Sticky header that completely covers focused elements */
header {
  position: fixed;
  top: 0;
  width: 100%;
  height: 60px;
  z-index: 100;
  /* No scroll-padding-top on <html> — elements scroll under header */
}

/* Result: when tabbing, focused input near the top is completely hidden under header */
```

### Passes

```css
/* PASS — scroll-padding pushes scroll position below the sticky header */
html {
  scroll-padding-top: 70px;   /* sticky header height + buffer */
}

/* PASS — scroll-padding-bottom for sticky footer */
html {
  scroll-padding-bottom: 60px;  /* sticky footer height + buffer */
}
```

```css
/* PASS — sticky header, focus scrolls clear of it */
header {
  position: sticky;
  top: 0;
  height: 60px;
  z-index: 100;
}
html { scroll-padding-top: 70px; }
```

---

## Key: User-Opened Persistent Content

If a user **intentionally opened** a persistent overlay (e.g., a chat sidebar, a help panel), that overlay may cover focused content — **and still pass** — if the user can reveal the focused component **without returning to dismiss the overlay**. For example:

- Pressing Escape closes the chat panel and reveals the focused element.
- Scrolling within the main content moves the element out from behind the panel.
- A keyboard shortcut switches focus back to the overlay without requiring full dismissal.

If none of these escape paths exist, it fails even for user-opened content.

---

## Applicable Techniques

**Sufficient:**
- **CSS scroll-padding** — apply `scroll-padding-top` / `scroll-padding-bottom` equal to the height of sticky elements so the browser scroll target accounts for the overlay.
- **scroll-margin** on individual elements — `scroll-margin-top: 70px` on focusable elements to achieve the same result per-element.

**Failures:**
- Sticky headers or footers that completely hide focused elements as users tab through content.
- Cookie consent banners or overlays that hide the first or last interactive element on the page.
- Chat widgets that completely cover focused elements in their default position.

---

## How to Apply This Skill

1. **Identify all sticky/fixed position elements** — `position: fixed`, `position: sticky` with `z-index` > content.
2. **Measure their height** — top sticky = affects top scroll area; bottom sticky = affects bottom scroll area.
3. **Check `scroll-padding`** on `<html>` or `<body>` — must be ≥ sticky element height.
4. **Tab through the page** — verify no focused element is completely hidden under sticky content.
5. **Test cookie banners and chat widgets** — tab to the first/last element; must be at least partially visible.

### Quick Audit Checklist

- [ ] `scroll-padding-top` on `<html>` ≥ height of any sticky/fixed header.
- [ ] `scroll-padding-bottom` on `<html>` ≥ height of any sticky/fixed footer.
- [ ] Cookie consent banner does not completely cover the first focusable element on the page.
- [ ] Floating chat widgets do not completely cover focused elements in common viewport sizes.
- [ ] Tab through entire page — no focused element is completely invisible at any point.
- [ ] User-opened overlays have an accessible dismiss or escape mechanism (Escape key, scroll, keyboard shortcut).
- [ ] Notification toasts positioned to avoid covering focused interactive elements.

---

## Power Platform / React Specific Guidance

### Sticky Header Fix

```css
/* Measure your header height — apply as scroll-padding-top */
:root { --header-height: 64px; }

header {
  position: sticky;
  top: 0;
  height: var(--header-height);
  z-index: 100;
}

html {
  scroll-padding-top: calc(var(--header-height) + 8px);  /* +8px buffer */
}
```

### Sticky Footer Fix

```css
:root { --footer-height: 56px; }

footer.sticky-bar {
  position: fixed;
  bottom: 0;
  height: var(--footer-height);
}

html {
  scroll-padding-bottom: calc(var(--footer-height) + 8px);
}
```

### React — Dynamic Scroll Padding

When header height changes (e.g., responsive collapse), update scroll-padding dynamically:

```tsx
const useScrollPadding = (headerRef: React.RefObject<HTMLElement>) => {
  useEffect(() => {
    const update = () => {
      const h = headerRef.current?.offsetHeight ?? 0;
      document.documentElement.style.scrollPaddingTop = `${h + 8}px`;
    };
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, [headerRef]);
};
```

### Cookie Consent Banner

```tsx
// Position banner so it does not cover the first focusable element
// Option 1: Banner slides in from bottom — ensure scroll-padding-bottom is set
// Option 2: Banner pushes content down (non-fixed) — no obscuring
// Option 3: Banner appears at top but first focusable element is INSIDE the banner

const CookieBanner = () => (
  <div role="dialog" aria-label="Cookie consent" aria-modal="false">
    <p>We use cookies to improve your experience.</p>
    <button>Accept All</button>
    <button>Manage Preferences</button>
  </div>
);
```

### Power Pages

```css
/* Power Pages — sticky header scroll-padding */
html {
  scroll-padding-top: 72px;   /* match your portal header height */
}
```

### Power Apps Canvas Apps

Canvas Apps use a scaled WebView layout — sticky overlays are not applicable in the same way. Focus visibility is governed by the **FocusedBorderColor** and **FocusedBorderThickness** properties on individual controls.

---

## Related Criteria

- **2.4.12 Focus Not Obscured (Enhanced) (AAA)** — Stricter: **no part** of the focused component is hidden (vs. "not entirely hidden" here).
- **2.4.7 Focus Visible (AA)** — Focus must be visible; 2.4.11 ensures it is also not covered by overlays.
- **2.4.13 Focus Appearance (AAA)** — Specifies minimum size and contrast for the focus indicator itself.
