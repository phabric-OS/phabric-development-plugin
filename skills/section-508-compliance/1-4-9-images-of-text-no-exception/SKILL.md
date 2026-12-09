---
name: 1-4-9-images-of-text-no-exception
description: Images of text are only used for pure decoration or where a particular presentation of text is essential to the information being conveyed. Level AAA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# WCAG 2.2 — Success Criterion 1.4.9: Images of Text (No Exception) (Level AAA)

## What This Criterion Requires

Images of text are permissible **only** when:

1. The image is **purely decorative** (conveys no information, could be removed without loss), OR
2. A **particular visual presentation of text is essential** — the specific appearance is inseparable from the information being conveyed.

This is the AAA-level extension of SC 1.4.5. The key difference: **1.4.5 allows customizable images of text as a valid alternative; 1.4.9 does not.** Only decoration and essential cases survive at AAA.

---

## Intent

Even customizable server-rendered text images have limitations — they may not match a user's exact preferred font, spacing, or color combination. The AAA criterion demands real text in all cases except where the visual form itself is the information (e.g., a logotype, a historical handwritten letter, a font catalog preview).

---

## Decorative vs. Essential: Decision Tree

```
Is the image of text purely decorative (no information value)?
  └── YES → Allowed. Add alt="" and aria-hidden="true".
  └── NO → Is the specific visual presentation essential to understanding?
              └── YES → Allowed. Provide a text alternative (alt text).
              └── NO → FAIL. Replace with real CSS-styled text.
```

### What Counts as "Essential"

| Content | Essential? | Reason |
|---|---|---|
| Company logotype / wordmark | Yes | Brand identity is inseparable from the visual form |
| Historical handwritten document | Yes | The handwriting itself is the content |
| Font catalog / typeface demo | Yes | The visual rendering IS the information |
| Symbolic editing buttons (B, I, ABC) | Yes | Symbol represents the action, text would be redundant |
| Screenshot of a UI in a tutorial | Yes | Exact visual is being demonstrated |
| Decorative text banner with no informational content | Yes (decoration) | No information conveyed |
| Marketing heading styled with a Google Font | **No** | CSS web fonts can achieve the same result |
| Navigation link rendered as `.png` | **No** | CSS can reproduce this |
| Promotional text baked into a JPEG | **No** | CSS text overlay achieves the same visual |

---

## Pass / Fail Examples

### Failures

```html
<!-- FAIL — styled heading baked into image; CSS achieves same result -->
<img src="/heading-welcome.png" alt="Welcome to our Portal" />

<!-- FAIL — nav item as image -->
<img src="/nav-home.png" alt="Home" />

<!-- FAIL — customizable server-rendered image (accepted at AA but fails AAA) -->
<img src="/text-renderer?font=Arial&text=Hello&size=24" alt="Hello" />
```

### Passes

```html
<!-- PASS — logotype (essential) -->
<img src="/logo.svg" alt="Contoso" />

<!-- PASS — decorative text graphic (no information) -->
<img src="/decorative-watermark.png" alt="" aria-hidden="true" />

<!-- PASS — real text replacing the image of text -->
<h1 class="hero-heading">Welcome to our Portal</h1>

<!-- PASS — SVG text (real text node, not rasterized) -->
<svg viewBox="0 0 300 60" aria-label="Welcome to our Portal">
  <text x="10" y="45" font-family="Montserrat" font-size="36">Welcome</text>
</svg>
```

---

## Applicable Techniques

**Sufficient:**
- **C22** — CSS to control all text visual presentation.
- **C30** — CSS replacing images of text with actual styled text.
- **G140** — Separate structure from presentation.
- **PDF7** — OCR on scanned PDFs to add a real text layer.

**Failures:**
- Any image of text where CSS + web fonts could reproduce the visual presentation.
- Server-rendered customizable text images (acceptable at AA, fail at AAA).

---

## How to Apply This Skill

AAA level — apply when the project targets maximum accessibility conformance.

1. **Audit all images** (`<img>`, `background-image`, SVG with embedded raster images).
2. **Classify each**: decorative, essential, or neither.
3. **Replace non-essential, non-decorative images of text** with real HTML text + CSS/web fonts.
4. **For essential images** — ensure a text alternative (`alt`) accurately conveys the text content.
5. **For decorative images** — apply `alt=""` and `aria-hidden="true"`.

### Quick Audit Checklist

- [ ] No `<img>` or CSS `background-image` contains informational text that CSS could reproduce.
- [ ] Server-side rendered text images have been replaced with real text (AAA requires this).
- [ ] Remaining images of text are either decorative (`alt=""`) or essential (with accurate `alt`).
- [ ] Logotypes and wordmarks have accurate `alt` text matching the brand name.
- [ ] SVG text elements are used instead of rasterized text wherever possible.
- [ ] PDFs with scanned text have an OCR text layer.

---

## Power Platform / React Specific Guidance

### Replacing Common Image-of-Text Patterns

```tsx
// FAIL (AAA) — customizable text image, even if user-parameterized
<img src={`/api/text-image?content=${title}&font=Roboto`} alt={title} />

// PASS — actual styled text
<h1 style={{ fontFamily: 'Roboto, sans-serif', fontSize: '2rem' }}>{title}</h1>
```

```tsx
// FAIL — SVG with embedded raster text
<image href="/text-logo.png" width="200" height="50" />

// PASS — SVG with real text node
<svg viewBox="0 0 200 50" role="img" aria-label="Contoso">
  <text y="38" fontFamily="Segoe UI" fontSize="28" fontWeight="700">Contoso</text>
</svg>
```

### Power Pages Hero Sections

```html
<!-- FAIL — text baked into hero image -->
<img src="/hero-with-text.jpg" alt="Innovating for tomorrow" />

<!-- PASS — image background + real text overlay -->
<section
  style="background-image: url('/hero-bg.jpg'); background-size: cover;"
  aria-label="Hero section"
>
  <h1>Innovating for tomorrow</h1>
</section>
```

---

## Comparison: SC 1.4.5 vs. SC 1.4.9

| Scenario | 1.4.5 (AA) | 1.4.9 (AAA) |
|---|---|---|
| Decorative image of text | Pass | Pass |
| Essential image of text (logotype) | Pass | Pass |
| Customizable server-rendered image | Pass | **Fail** |
| Non-essential image of text | Fail | Fail |

---

## Related Criteria

- **1.4.5 Images of Text (AA)** — Baseline: customizable text images are acceptable at AA; not at AAA.
- **1.4.4 Resize Text (AA)** — Real text scales with browser zoom; images do not.
- **1.1.1 Non-text Content (A)** — All remaining images of text must have accurate text alternatives.
