---
name: 3-1-2-language-of-parts
description: Language changes within a page must be programmatically marked with lang attributes on the relevant elements. Level AA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# WCAG 2.2 — Success Criterion 3.1.2: Language of Parts (Level AA)

## What This Criterion Requires

When **a passage, phrase, or word** on a page is in a **different language** from the page's default (declared in `lang` on `<html>`), that segment must be **programmatically identified** with its own `lang` attribute — unless one of the defined exceptions applies.

| Situation | Requirement |
|---|---|
| Inline passage in another language | Add `lang` to the wrapping element |
| Single foreign word with a translation/meaning difference | Mark with `lang` |
| Proper names | **Exempt** — no marking required |
| Technical terms (universal) | **Exempt** |
| Words of indeterminate language | **Exempt** |
| Words adopted into the surrounding language's vernacular | **Exempt** (e.g., "podcast" in French text) |

---

## Intent

A screen reader set to English will mispronounce French, Spanish, or Japanese passages unless the language is declared at the element level. Correct per-language markup lets assistive technologies switch their pronunciation engine mid-page, render the correct glyphs, and ensure captions reflect language shifts in synchronized media.

---

## Benefits

| User Group | How They Benefit |
|---|---|
| Screen reader / TTS users | Pronunciation switches automatically to the correct language |
| Reading / learning disabilities | Assistive vocabulary tools operate in the correct language |
| Caption users | Language changes in media are identifiable |
| Low vision users | Correct character sets render for magnified text |

---

## Pass / Fail Examples

### Failures

```html
<!-- FAIL — French passage on an English page, no lang attribute -->
<p>
  The company motto is
  <span>liberté, égalité, fraternité</span>
  and we live by it.
</p>

<!-- FAIL — Japanese text inline with no lang switch -->
<p>The word for "thank you" in Japanese is ありがとう.</p>
```

### Passes

```html
<!-- PASS — French passage correctly marked -->
<p>
  The company motto is
  <span lang="fr">liberté, égalité, fraternité</span>
  and we live by it.
</p>

<!-- PASS — Japanese text with lang attribute -->
<p>The word for "thank you" in Japanese is <span lang="ja">ありがとう</span>.</p>

<!-- PASS — proper name, no marking needed -->
<p>The restaurant is called <em>La Maison</em>.</p>

<!-- PASS — adopted vernacular term, no marking needed -->
<p lang="fr">Le podcast sera diffusé demain.</p>
```

---

## Applicable Techniques

**Sufficient:**
- **H58** — Using the `lang` attribute on elements to identify changes in human language.
- **PDF19** — Specifying language for passages or phrases in PDF documents using the `Lang` entry in tagged PDF structure elements.

---

## How to Apply This Skill

### Quick Audit Checklist

- [ ] All non-trivial foreign language passages have a `lang` attribute on a wrapping element.
- [ ] `lang` values are valid BCP 47 tags.
- [ ] Proper names, technical terms, and vernacular loanwords are intentionally left unmarked (document the decision).
- [ ] Multilingual content in dynamic/CMS-driven pages marks language at render time, not just in the template.
- [ ] PDFs with multiple languages use tagged structure elements with `Lang` entries per passage.

---

## Power Platform / React Specific Guidance

### Inline Multilingual Content

```tsx
// FAIL — language change unmarked
const Quote = () => (
  <blockquote>
    Descartes wrote: "Je pense, donc je suis."
  </blockquote>
);

// PASS — French quote marked
const Quote = () => (
  <blockquote>
    Descartes wrote: <span lang="fr">"Je pense, donc je suis."</span>
  </blockquote>
);
```

### CMS / Dynamic Content (Power Pages)

When content editors paste multilingual text into a rich-text field, the output HTML may strip `lang` attributes. Configure the rich-text editor (e.g., TinyMCE in Power Pages) to preserve `lang` attributes, or post-process content through a sanitizer that retains them.

```html
<!-- Power Pages liquid template example -->
{% assign quote_lang = entity.quote_language | default: page.adx_language %}
<blockquote lang="{{ quote_lang }}">{{ entity.quote_text }}</blockquote>
```

### Fluent UI / React Components

```tsx
// PASS — wrapping component sets lang for isolated multilingual blocks
interface LocalizedBlockProps {
  lang: string;
  children: React.ReactNode;
}
const LocalizedBlock = ({ lang, children }: LocalizedBlockProps) => (
  <span lang={lang}>{children}</span>
);

// Usage
<p>
  The slogan is <LocalizedBlock lang="es">Hecho con amor</LocalizedBlock>.
</p>
```

### Power Apps Canvas Apps

Canvas Apps do not support per-control `lang` attributes at the HTML level. If your app displays multilingual text, document this limitation in your accessibility conformance report and consider providing a companion accessible web page for bilingual content.

---

## Exceptions Reference

| Exception | Example | Reason |
|---|---|---|
| Proper names | "Jean-Paul Sartre" | Names are not language-dependent |
| Technical terms | "API", "HTTP" | Universal across languages |
| Indeterminate language | Coined words, code names | No valid language to assign |
| Vernacular loanwords | "podcast" in French | Already absorbed into the language |

---

## Related Criteria

- **3.1.1 Language of Page (A)** — Establishes the default page language that 3.1.2 extends.
- **1.3.1 Info and Relationships (A)** — Content structure must be programmatically determinable.
