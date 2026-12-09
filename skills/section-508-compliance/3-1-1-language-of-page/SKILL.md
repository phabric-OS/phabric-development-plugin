---
name: 3-1-1-language-of-page
description: The default human language of each web page must be programmatically determined via a lang attribute. Level A.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# WCAG 2.2 — Success Criterion 3.1.1: Language of Page (Level A)

## What This Criterion Requires

The **default human language** of each web page must be **programmatically determinable** — meaning assistive technologies can detect it from markup, not just by reading visible content.

| Requirement | Detail |
|---|---|
| Must identify | Primary language of the page |
| How to identify | `lang` attribute on `<html>` element |
| When multiple equal languages exist | Use the first language encountered |
| PDF equivalent | `/Lang` entry in the document catalog |

---

## Intent

Screen readers switch pronunciation engines based on language. Without a declared language, text-to-speech software guesses — often reading French words with English rules or Japanese characters as gibberish. Declaring the language lets user agents apply the correct pronunciation, glyph rendering, and caption display logic.

---

## Benefits

| User Group | How They Benefit |
|---|---|
| Screen reader users | Correct pronunciation rules applied automatically |
| Text-to-speech users | Accurate speech output without manual language switching |
| Reading / learning disabilities | Assistive software operates with correct language context |
| Caption users | Synchronized media captions display correctly |
| Low vision users | Browser renders correct character sets for glyphs |

---

## Pass / Fail Examples

### Failures

```html
<!-- FAIL — no lang attribute, screen reader guesses -->
<html>
  <head><title>Bienvenue</title></head>
  <body>Bonjour le monde</body>
</html>

<!-- FAIL — lang present but wrong value -->
<html lang="de">
  <body>Welcome to our English site.</body>
</html>
```

### Passes

```html
<!-- PASS — correct primary language declared -->
<html lang="en">
  <body>Welcome to our site.</body>
</html>

<!-- PASS — French page correctly declared -->
<html lang="fr">
  <body>Bienvenue sur notre site.</body>
</html>

<!-- PASS — language subtag for regional variant -->
<html lang="pt-BR">
  <body>Bem-vindo ao nosso site.</body>
</html>
```

---

## Applicable Techniques

**Sufficient:**
- **H57** — Using the `lang` attribute on the `<html>` element.
- **PDF16** — Setting the default language using the `/Lang` entry in the PDF document catalog.
- **PDF19** — Specifying language for passages/phrases in PDF using the `Lang` entry.

**Advisory:**
- **SVR5** — Specifying the default language in the HTTP `Content-Language` header (supplements markup, not a substitute).

---

## How to Apply This Skill

### Quick Audit Checklist

- [ ] `<html>` element has a `lang` attribute.
- [ ] `lang` value is a valid BCP 47 language tag (e.g., `en`, `fr`, `es`, `pt-BR`).
- [ ] The declared language matches the actual predominant language of the page.
- [ ] PDFs have `/Lang` set in the document catalog.
- [ ] Pages with a mix of equal languages use the first language in the page.

---

## Power Platform / React Specific Guidance

### React / Next.js

```tsx
// PASS — lang set on the root HTML element
// In Next.js App Router: app/layout.tsx
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

// In Next.js Pages Router: pages/_document.tsx
import { Html, Head, Main, NextScript } from 'next/document';
export default function Document() {
  return (
    <Html lang="en">
      <Head />
      <body>
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}
```

### Power Pages (Portal)

In Power Pages, set the language attribute in the master page template. Navigate to **Web Templates** and ensure the root `<html>` tag includes `lang="{{ website.language.code }}"` to dynamically match the active portal language.

### Power Apps Canvas Apps

Canvas Apps render inside a host page controlled by the Power Apps runtime. Verify the host shell sets `lang` appropriately. For embedded canvas apps (iframe), the outer page must still carry the correct `lang` attribute — you cannot control it from within the canvas.

### PCF Components

PCF components render inside an existing DOM. They inherit the `lang` from the host page (Model-Driven App or Canvas). Do not override the root `lang` from within a PCF component; instead, flag missing root `lang` to the platform team.

---

## Common BCP 47 Language Tags

| Language | Tag |
|---|---|
| English | `en` |
| Spanish | `es` |
| French | `fr` |
| Portuguese (Brazil) | `pt-BR` |
| Chinese (Simplified) | `zh-Hans` |
| Arabic | `ar` |
| Japanese | `ja` |

---

## Related Criteria

- **3.1.2 Language of Parts (AA)** — Individual passages in a different language must also be marked.
- **1.3.1 Info and Relationships (A)** — Structure must be programmatically determinable.
