---
name: 2-4-1-bypass-blocks-test-plan
description: Unit test plan for WCAG 2.2 SC 2.4.1 Bypass Blocks — verify skip navigation mechanisms allow keyboard users to bypass repeated content blocks. Level A.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# Unit Test Plan — SC 2.4.1: Bypass Blocks (Level A)

## Test Objective

Verify that a skip link or equivalent landmark-based bypass mechanism is the first focusable element on every page, is visible on focus, and successfully moves focus past repeated navigation blocks to primary content. Confirm SPA route changes also relocate focus to the main content region.

## Skill Reference

→ [`skills/section-508-compliance/2-4-1-bypass-blocks/SKILL.md`](../section-508-compliance/2-4-1-bypass-blocks/SKILL.md)

## Prerequisites

| Item | Requirement |
|---|---|
| Application state | Deployed to test environment with representative content including global nav and sidebar |
| Tools — Automated | axe-core 4.x / axe DevTools browser extension |
| Tools — Screen Reader | NVDA + Firefox or JAWS + Chrome (Windows); VoiceOver + Safari (macOS/iOS) |
| Tools — Visual | Browser DevTools (Chrome/Edge), Tab key navigation with focus rings enabled |
| Test data | Multi-page application with repeated header nav containing at least 5 links; one SPA with client-side routing |

---

## Test Cases

### TC-1: Skip Link Is First Focusable Element

**Method:** Manual  
**Platform:** All / Power Pages / React App Shell

**Steps:**
1. Load the target page in a browser with no prior focus state.
2. Press Tab once from the browser address bar.
3. Observe which element receives focus first.

**Pass Criteria:**
- First Tab stop is a skip link with text such as "Skip to main content" or equivalent.

**Fail Criteria:**
- First Tab stop is a logo, nav link, or any non-skip-link element.
- No focusable element receives focus on first Tab press.

---

### TC-2: Skip Link Becomes Visible on Focus

**Method:** Visual Inspection  
**Platform:** All / Power Pages / React App Shell

**Steps:**
1. Press Tab once to focus the skip link.
2. Inspect the element visually and via DevTools computed styles.
3. Verify the skip link is rendered in the viewport (not off-screen via `left: -9999px` while focused).

**Pass Criteria:**
- Skip link is visible (sufficient size, readable text, visible focus ring) when focused.
- CSS transitions the element into view on `:focus` or `:focus-visible`.

**Fail Criteria:**
- Skip link remains visually hidden or positioned off-screen when focused.
- Skip link appears but has no visible focus indicator.

---

### TC-3: Skip Link Target Accepts Focus and Scrolls

**Method:** Manual  
**Platform:** All / Canvas App / Power Pages

**Steps:**
1. Focus the skip link with Tab.
2. Activate the skip link by pressing Enter.
3. Observe focus destination using DevTools (`document.activeElement`).
4. Verify the page scrolls to and focuses the `<main>` region or target element.

**Pass Criteria:**
- Focus lands on the element referenced by the skip link `href` (e.g., `#main-content`).
- Target element has `tabindex="-1"` so it can receive programmatic focus.
- Screen reader announces the landmark or heading at the target.

**Fail Criteria:**
- Focus does not move after activating the skip link.
- Target element lacks `tabindex="-1"` and cannot receive focus.
- Page scrolls visually but focus remains on the skip link.

---

### TC-4: Landmark Structure Provides Bypass for Non-Skip-Link Pages

**Method:** Automated  
**Platform:** All / Model-Driven / Power Pages

**Steps:**
1. Run axe-core scan targeting `bypass` and `landmark-one-main` rules.
2. Open browser accessibility tree and verify `<main>`, `<nav>`, `<header>`, and `<footer>` landmarks are present.
3. Use NVDA/JAWS landmark navigation (Insert+F7 or F6) to jump between regions.

**Pass Criteria:**
- axe reports zero violations for `bypass` and `landmark-one-main`.
- One `<main>` landmark exists per page.
- Screen reader can navigate to `<main>` via landmark shortcut without tabbing through nav.

**Fail Criteria:**
- axe reports `bypass` or `landmark-one-main` violation.
- Multiple `<main>` elements exist without `aria-label` differentiation.
- No landmarks present; entire page is a flat DOM structure.

---

### TC-5: SPA Route Change Moves Focus to Main Content

**Method:** Manual  
**Platform:** React App Shell / Power Pages Single-Page Portal

**Steps:**
1. Navigate to the home page; confirm focus is on skip link or main content.
2. Click an in-app navigation link to trigger a client-side route change.
3. Observe `document.activeElement` in DevTools console immediately after route change.
4. Press Tab and verify tab order starts from the new page's primary content or skip link.

**Pass Criteria:**
- After route change, focus is programmatically moved to `<main>` or the page's `<h1>`.
- Screen reader announces the new page heading/title without requiring manual navigation.

**Fail Criteria:**
- Focus remains on the clicked navigation link after route change.
- Focus is lost to `document.body` with no announcement.
- Tab order restarts from the top of the repeated nav on every route change.

---

## Automated Test Pattern

```tsx
// axe-core automated scan — 2.4.1 Bypass Blocks
import { axe } from 'jest-axe';
import { render } from '@testing-library/react';
import { AppShell } from './AppShell';

it('passes axe bypass and landmark checks for SC 2.4.1', async () => {
  const { container } = render(<AppShell />);
  const results = await axe(container, {
    rules: {
      'bypass': { enabled: true },
      'landmark-one-main': { enabled: true },
      'region': { enabled: true }
    }
  });
  expect(results).toHaveNoViolations();
});

it('skip link is the first focusable element', () => {
  const { container } = render(<AppShell />);
  const focusableElements = container.querySelectorAll(
    'a[href], button, input, [tabindex]:not([tabindex="-1"])'
  );
  expect(focusableElements[0]).toHaveAttribute('href', '#main-content');
});
```

---

## Acceptance Criteria Summary

| TC ID | Title | Method | Pass | Fail |
|---|---|---|---|---|
| TC-1 | Skip Link Is First Focusable Element | Manual | [ ] | [ ] |
| TC-2 | Skip Link Becomes Visible on Focus | Visual Inspection | [ ] | [ ] |
| TC-3 | Skip Link Target Accepts Focus and Scrolls | Manual | [ ] | [ ] |
| TC-4 | Landmark Structure Provides Bypass | Automated | [ ] | [ ] |
| TC-5 | SPA Route Change Moves Focus to Main Content | Manual | [ ] | [ ] |

---

## Common Failure Patterns — Power Platform

- **Canvas Apps:** Default tab order begins with app header controls; no skip link mechanism exists. First meaningful content must be the first tab stop via Tab Index = 1 on primary content control.
- **Model-Driven / Power Pages:** Auto-generated portal themes omit skip links. Power Pages master template (`_Layout.html`) must be customized to inject `<a href="#mainContent" class="skip-link">Skip to main content</a>` as the first child of `<body>`.
- **PCF / React:** SPA shells using React Router must implement a `<RouteAnnouncer>` or focus management hook that shifts focus to `<main>` or `<h1>` on every `history.push` / `useNavigate` event.

---

## Remediation on Failure

- Add `<a class="skip-link" href="#main-content">Skip to main content</a>` as the first element inside `<body>`, styled to appear on `:focus` (Technique G1).
- Ensure the target `<main id="main-content" tabindex="-1">` element can receive programmatic focus (Technique H69, ARIA11).
- For React SPA shells, invoke `mainRef.current.focus()` inside a `useEffect` that fires on route change, or adopt a focus management library (Technique SCR37).
- Replace div-based layouts with semantic landmark elements (`<header>`, `<nav>`, `<main>`, `<footer>`) so screen reader landmark navigation serves as a secondary bypass mechanism (Technique ARIA11).
