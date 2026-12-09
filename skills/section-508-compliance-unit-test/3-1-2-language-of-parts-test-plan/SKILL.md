---
name: 3-1-2-language-of-parts-test-plan
description: Unit test plan for WCAG 2.2 SC 3.1.2 Language of Parts — verify foreign-language passages are annotated with correct lang attributes. Level AA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# Unit Test Plan — SC 3.1.2: Language of Parts (Level AA)

## Test Objective

Verify that every passage or phrase in a language different from the page's default language carries a valid `lang` attribute on its containing element, and that mixed-language content is correctly and completely annotated so screen readers can switch pronunciation engines.

## Skill Reference

→ [`skills/section-508-compliance/3-1-2-language-of-parts/SKILL.md`](../section-508-compliance/3-1-2-language-of-parts/SKILL.md)

## Prerequisites

| Item | Requirement |
|---|---|
| Application state | Deployed to test environment with representative multilingual content |
| Tools — Automated | axe-core 4.x with `valid-lang` rule enabled; axe DevTools browser extension |
| Tools — Screen Reader | NVDA + Firefox (Windows); VoiceOver + Safari (macOS/iOS) |
| Tools — Visual | Browser DevTools — Elements panel; grep/search for inline `lang` attributes |
| Test data | Pages containing at least one foreign-language word, phrase, or passage; multilingual portal content |

---

## Test Cases

### TC-1: Foreign-Language Passages Have a lang Attribute

**Method:** Manual / Automated
**Platform:** All / Power Pages

**Steps:**
1. Identify all content blocks, paragraphs, or inline spans that contain text in a language other than the page default.
2. Inspect each element in DevTools; confirm a `lang` attribute is present on the element or a direct ancestor.
3. Run axe-core with `valid-lang` enabled; review violations.

**Pass Criteria:**
- Every non-default-language passage has a `lang` attribute on itself or its nearest block/inline ancestor.
- axe `valid-lang` reports no violations.

**Fail Criteria:**
- Foreign-language text appears inside a container that carries only the page default `lang` (or no `lang` at all).
- axe reports `valid-lang` violations.

---

### TC-2: Inline lang Values Are Valid BCP 47 Subtags

**Method:** Automated
**Platform:** All

**Steps:**
1. Query the DOM for all elements with a `lang` attribute: `document.querySelectorAll('[lang]')`.
2. For each element, validate that the `lang` value conforms to BCP 47 format (e.g., `fr`, `de`, `zh-Hant`, `es-419`).
3. Assert no value is empty, misspelled, or non-standard.

**Pass Criteria:**
- All `lang` attribute values match the pattern `^[a-zA-Z]{2,3}(-[a-zA-Z0-9]{2,8})*$`.
- No element has `lang=""` or a value like `"french"` or `"ger"`.

**Fail Criteria:**
- Any `lang` value fails BCP 47 validation.
- An element uses a deprecated ISO 639-2 bibliographic code (e.g., `fre` instead of `fr`).

---

### TC-3: Proper Nouns and Technical Terms Are Exempt

**Method:** Manual / Visual Inspection
**Platform:** All

**Steps:**
1. Review page content for proper nouns, brand names, and technical terms borrowed from another language (e.g., "Gestalt", "résumé" used in English).
2. Confirm these terms do NOT require a `lang` attribute per SC 3.1.2 exception.
3. Verify no unnecessary or incorrect `lang` attributes are applied to such terms.

**Pass Criteria:**
- Proper nouns and internationally recognized technical terms without native-language alternatives are not wrapped in `lang` spans.
- No incorrect `lang` annotation causes a screen reader to mispronounce content.

**Fail Criteria:**
- Commonly used loan words or proper nouns are wrapped in `lang` attributes for the wrong language, causing mispronunciation.

---

### TC-4: Screen Reader Language Switching on Mixed Content

**Method:** Manual — Screen Reader
**Platform:** All

**Steps:**
1. Open a page with mixed-language content using NVDA + Firefox or VoiceOver + Safari.
2. Navigate through the page using arrow keys or virtual cursor.
3. Listen for the screen reader switching voice/language profile at each annotated language boundary.
4. Confirm foreign passages are read in the correct language accent.

**Pass Criteria:**
- Screen reader audibly switches pronunciation engine when entering a `lang`-annotated foreign passage.
- The correct language voice is used for each annotated section.

**Fail Criteria:**
- Screen reader reads all text in the page-default language regardless of inline `lang` annotations.
- Foreign-language passage is unintelligible or mispronounced due to missing annotation.

---

### TC-5: Localized Dataverse Data Rendered by PCF Is Annotated

**Method:** Manual / Code Review
**Platform:** PCF / Model-Driven

**Steps:**
1. Identify PCF components that display Dataverse field data returned in a non-default locale (e.g., French field values on an English page).
2. Review PCF component render output in DevTools to confirm the container element includes a `lang` attribute matching the data's locale.
3. Verify the locale code passed from Dataverse is mapped to a valid BCP 47 subtag before being written to the DOM.

**Pass Criteria:**
- PCF render output wraps non-default-locale field values in an element with the correct `lang` attribute.
- Locale codes from Dataverse (e.g., LCID 1036 → `fr`) are correctly converted and applied.

**Fail Criteria:**
- Localized field values are rendered without any `lang` attribute.
- Dataverse LCID codes are applied directly as `lang` values without BCP 47 conversion.

---

## Automated Test Pattern

```tsx
// axe-core automated scan — SC 3.1.2 Language of Parts
import { axe, toHaveNoViolations } from 'jest-axe';
import { render } from '@testing-library/react';

expect.extend(toHaveNoViolations);

const MixedLanguagePage = () => (
  <div lang="en">
    <p>Welcome to our portal.</p>
    <p>
      Our partners say: <span lang="fr">Bienvenue sur notre portail.</span>
    </p>
    <p>
      German disclaimer: <span lang="de">Alle Rechte vorbehalten.</span>
    </p>
  </div>
);

describe('SC 3.1.2 — Language of Parts', () => {
  it('passes axe valid-lang rule for mixed language content', async () => {
    const { container } = render(<MixedLanguagePage />);
    const results = await axe(container, {
      rules: { 'valid-lang': { enabled: true } },
    });
    expect(results).toHaveNoViolations();
  });

  it('all lang attributes on inline elements are valid BCP 47', () => {
    const { container } = render(<MixedLanguagePage />);
    const langElements = container.querySelectorAll('[lang]');
    const bcp47Pattern = /^[a-zA-Z]{2,3}(-[a-zA-Z0-9]{2,8})*$/;
    langElements.forEach((el) => {
      expect(el.getAttribute('lang')).toMatch(bcp47Pattern);
    });
  });
});
```

---

## Acceptance Criteria Summary

| TC ID | Title | Method | Pass | Fail |
|---|---|---|---|---|
| TC-1 | Foreign-Language Passages Have a lang Attribute | Manual/Automated | [ ] | [ ] |
| TC-2 | Inline lang Values Are Valid BCP 47 Subtags | Automated | [ ] | [ ] |
| TC-3 | Proper Nouns and Technical Terms Are Exempt | Manual | [ ] | [ ] |
| TC-4 | Screen Reader Language Switching on Mixed Content | Manual — Screen Reader | [ ] | [ ] |
| TC-5 | Localized Dataverse Data Rendered by PCF Is Annotated | Manual/Code Review | [ ] | [ ] |

---

## Common Failure Patterns — Power Platform

- **Canvas Apps:** Canvas Apps do not expose per-element `lang` control natively; multilingual label values rendered from Dataverse or Excel data sources lack language annotation; use a custom HTML Text component or PCF wrapper to apply `lang`.
- **Model-Driven / Power Pages:** Multilingual Power Pages portals render content from Content Snippets without propagating the snippet's language code to the surrounding HTML element; update Liquid templates to output `lang="{{ snippet.language.code }}"`.
- **PCF / React:** PCF components that call `getFormattedValue()` on locale-specific fields return translated strings with no DOM-level language annotation; wrap output in a `<span lang={bcp47Code}>` where the code is derived from the Dataverse locale ID.

---

## Remediation on Failure

- Wrap foreign-language passages in a `<span lang="xx">` or `<div lang="xx">` element with the appropriate BCP 47 code (Technique H58).
- For Power Pages multilingual portals, update the Liquid master template and content snippet rendering to emit the `lang` attribute from the active language object.
- Convert Dataverse LCID values to BCP 47 using a mapping table (e.g., LCID 1036 → `fr`, LCID 3082 → `es-ES`) before assigning to the DOM `lang` attribute.
- Audit all CKEditor-managed rich-text content in Power Pages for pasted foreign-language text that lacks `lang` annotation, and provide editorial guidance to content authors.
