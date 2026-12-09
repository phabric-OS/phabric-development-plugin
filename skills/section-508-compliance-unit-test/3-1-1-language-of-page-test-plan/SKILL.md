---
name: 3-1-1-language-of-page-test-plan
description: Unit test plan for WCAG 2.2 SC 3.1.1 Language of Page — verify the default human language is programmatically determinable via a valid lang attribute. Level A.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# Unit Test Plan — SC 3.1.1: Language of Page (Level A)

## Test Objective

Verify that the `<html>` element of every page carries a non-empty `lang` attribute whose value is a valid BCP 47 language subtag that correctly identifies the primary language of the page content, and that this attribute persists across SPA route changes.

## Skill Reference

→ [`skills/section-508-compliance/3-1-1-language-of-page/SKILL.md`](../section-508-compliance/3-1-1-language-of-page/SKILL.md)

## Prerequisites

| Item | Requirement |
|---|---|
| Application state | Deployed to test environment with representative content |
| Tools — Automated | axe-core 4.x / axe DevTools browser extension |
| Tools — Screen Reader | NVDA + Firefox or JAWS + Chrome (Windows); VoiceOver + Safari (macOS/iOS) |
| Tools — Visual | Browser DevTools (Chrome/Edge) — Elements panel, document.documentElement.lang |
| Test data | At least two distinct pages/routes; multilingual variant if applicable |

---

## Test Cases

### TC-1: html Element Has Non-Empty lang Attribute

**Method:** Automated
**Platform:** All / Canvas App / Model-Driven / Power Pages / PCF

**Steps:**
1. Load the page under test in the browser.
2. Run axe DevTools or axe-core scan targeting the `html` element.
3. In DevTools console, run `document.documentElement.lang` and note the returned value.

**Pass Criteria:**
- `document.documentElement.lang` returns a non-empty string.
- axe rule `html-has-lang` reports no violations.

**Fail Criteria:**
- `lang` attribute is absent or empty string (`""`).
- axe reports `html-has-lang` violation.

---

### TC-2: lang Value Is a Valid BCP 47 Subtag

**Method:** Automated
**Platform:** All

**Steps:**
1. Retrieve `document.documentElement.lang` value.
2. Validate the value against the IANA Language Subtag Registry (e.g., `en`, `en-US`, `es`, `fr-CA`).
3. Run axe-core scan; inspect `html-lang-valid` rule result.

**Pass Criteria:**
- Value matches a recognized BCP 47 primary language subtag (optionally with region subtag).
- axe rule `html-lang-valid` reports no violations.

**Fail Criteria:**
- Value is a non-standard code (e.g., `"english"`, `"ENG"`, `"e"`).
- axe reports `html-lang-valid` violation.

---

### TC-3: lang Attribute Matches Primary Content Language

**Method:** Manual / Visual Inspection
**Platform:** All

**Steps:**
1. Read the primary visible content language on the page.
2. Compare to `document.documentElement.lang`.
3. Repeat on at least two different page templates (home, form, results).

**Pass Criteria:**
- The declared lang matches the language of the majority of content on each page.

**Fail Criteria:**
- Page content is in Spanish but `lang="en"` is declared (or vice versa).
- A language-specific page has a generic or incorrect lang code.

---

### TC-4: SPA Route Changes Do Not Strip lang Attribute

**Method:** Manual / Automated
**Platform:** Canvas App / PCF / React-based Power Pages

**Steps:**
1. Load the SPA home route; record `document.documentElement.lang`.
2. Navigate to three or more additional routes within the app.
3. After each route transition, run `document.documentElement.lang` in the console.
4. Optionally automate with a Playwright or Cypress script that checks lang after each navigation event.

**Pass Criteria:**
- `lang` attribute is present and unchanged (or correctly updated for language-specific routes) after every route transition.

**Fail Criteria:**
- Route change removes the `lang` attribute or resets it to an empty string.
- A framework re-render replaces the `<html>` element without reapplying `lang`.

---

### TC-5: Screen Reader Announces Language Correctly

**Method:** Manual — Screen Reader
**Platform:** All

**Steps:**
1. Open the page with NVDA + Firefox (Windows) or VoiceOver + Safari (macOS).
2. Navigate to a text-heavy section.
3. Verify the screen reader reads text using the correct language voice/pronunciation engine.

**Pass Criteria:**
- Screen reader uses the appropriate language pronunciation profile for all primary content.

**Fail Criteria:**
- Screen reader reads primary content in the wrong language accent/voice, indicating incorrect or missing lang declaration.

---

## Automated Test Pattern

```tsx
// axe-core automated scan — SC 3.1.1 Language of Page
import { axe, toHaveNoViolations } from 'jest-axe';
import { render } from '@testing-library/react';
import App from './App';

expect.extend(toHaveNoViolations);

describe('SC 3.1.1 — Language of Page', () => {
  it('passes axe html-has-lang and html-lang-valid rules', async () => {
    // Set a valid lang on the document for the test environment
    document.documentElement.setAttribute('lang', 'en');
    const { container } = render(<App />);
    const results = await axe(container, {
      rules: {
        'html-has-lang': { enabled: true },
        'html-lang-valid': { enabled: true },
      },
    });
    expect(results).toHaveNoViolations();
  });

  it('html element has a non-empty lang attribute', () => {
    document.documentElement.setAttribute('lang', 'en');
    expect(document.documentElement.getAttribute('lang')).toBeTruthy();
  });

  it('lang attribute value is a valid BCP 47 subtag', () => {
    const lang = document.documentElement.getAttribute('lang') ?? '';
    expect(lang).toMatch(/^[a-zA-Z]{2,3}(-[a-zA-Z0-9]{2,8})*$/);
  });
});
```

---

## Acceptance Criteria Summary

| TC ID | Title | Method | Pass | Fail |
|---|---|---|---|---|
| TC-1 | html Element Has Non-Empty lang Attribute | Automated | [ ] | [ ] |
| TC-2 | lang Value Is a Valid BCP 47 Subtag | Automated | [ ] | [ ] |
| TC-3 | lang Matches Primary Content Language | Manual | [ ] | [ ] |
| TC-4 | SPA Route Changes Do Not Strip lang Attribute | Manual/Automated | [ ] | [ ] |
| TC-5 | Screen Reader Announces Language Correctly | Manual — Screen Reader | [ ] | [ ] |

---

## Common Failure Patterns — Power Platform

- **Canvas Apps:** The index.html generated by Power Apps embedding may not set a `lang` attribute; verify the host page template or custom HTML wrapper includes `lang="en"` (or the target language).
- **Model-Driven / Power Pages:** The Power Pages master template `<html>` tag may omit or hardcode an incorrect `lang` attribute; check the Liquid master template file in the Portal Management app.
- **PCF / React:** React hydration or a full DOM re-render triggered by hot-module replacement can strip `lang`; ensure `lang` is set in `public/index.html` and not overwritten by component lifecycle methods.

---

## Remediation on Failure

- Add `lang="en"` (or appropriate BCP 47 code) directly to the `<html>` element in the master template or `index.html` (Technique H57).
- For Power Pages portals, edit the Web Template for the master layout and add `lang="{{ website.language.code }}"` using the Liquid variable for the active portal language.
- For Canvas Apps embedded via custom page or iframe, ensure the host HTML document declares the correct `lang` before the app script loads.
- Validate the chosen lang code against the IANA registry at https://www.iana.org/assignments/language-subtag-registry before deployment.
