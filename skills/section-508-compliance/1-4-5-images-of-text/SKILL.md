---
name: 1-4-5-images-of-text
description: If technologies can achieve the visual presentation, text is used rather than images of text — except for customizable images and essential presentations. Level AA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# WCAG 2.2 — Success Criterion 1.4.5: Images of Text (Level AA)

## What This Criterion Requires

When a technology (HTML + CSS) can produce the same visual appearance, **actual text must be used instead of an image of text**. Users need to be able to adjust font size, color, spacing, and family — which is impossible with rasterized text images.

**Exceptions — images of text are permitted when:**
1. The image can be **visually customized** to the user's requirements (e.g., a server-rendered text image with user-configurable parameters).
2. A **particular presentation is essential** to the information being conveyed — such as a logotype, signature, or historical document reproduction.

---

## Intent

Images of text prevent users from adjusting visual presentation for readability. Users with low vision may need larger fonts, different families, or higher contrast. Images lock in the author's choices and cannot be reflowed, zoomed with text zoom, or adapted by AT.

---

## Benefits

| User Group | How They Benefit |
|---|---|
| Low vision | Can resize, recolor, and respace actual text |
| Dyslexia | Can switch to a preferred font family (e.g., OpenDyslexic) |
| Cognitive disabilities | Can adjust spacing and alignment for reading comfort |
| All users | Text scales cleanly; images become pixelated at zoom |

---

## Pass / Fail Examples

### Failures

| Scenario | Why It Fails |
|---|---|
| Heading rendered as a `.png` image of styled text | CSS could achieve the same visual; image prevents customization |
| Navigation menu items as bitmap images of text labels | CSS + HTML text could reproduce this |
| Promotional banner with text baked into the image | CSS overlay text is achievable |
| PDF with scanned text (no OCR layer) | Text is inaccessible as pixels |

### Passes

| Scenario | Why It Passes |
|---|---|
| Heading styled with Google Fonts via CSS | Actual text, fully customizable |
| Company logo containing text as an image | Essential — logotype exception |
| Screenshot of code in a tutorial | Essential — exact visual presentation required |
| Historical letter reproduced as image | Essential — original visual is the content |
| Font demonstration page using text images | Essential — showing the font itself |

---

## Applicable Techniques

**Sufficient:**
- **C22** — Use CSS to control text visual presentation (font, size, color, spacing).
- **C30** — Use CSS to replace text images with actual text, with a user-controllable switch.
- **G140** — Separate information/structure from presentation with CSS.
- **PDF7** — Apply OCR to scanned PDF documents to create a real text layer.

**Failures:**
- Using images of text when the same visual effect could be achieved with HTML + CSS.

---

## How to Apply This Skill

1. **Inspect all images** (`<img>`, CSS `background-image`) — does the image contain text?
2. **Assess whether CSS could replicate it** — if yes, the image fails unless it meets an exception.
3. **Check exceptions** — is this a logo, signature, historical document, or font demonstration?
4. **Replace with real text + CSS** — reproduce the visual with web fonts, CSS styling, or SVG text.

### Quick Audit Checklist

- [ ] No `<img>` elements contain readable text that could be reproduced with CSS.
- [ ] No CSS `background-image` contains informational text.
- [ ] Headings, labels, navigation items, and promotional text are real HTML text.
- [ ] Any image of text that remains is a logotype, essential visual, or genuinely customizable server-rendered image.
- [ ] PDFs with scanned text have an OCR text layer.

---

## Power Platform / React Specific Guidance

### Replace Image Headings with Styled Text

```tsx
// FAIL — image of a styled heading
<img src="/images/page-title.png" alt="Welcome to the Portal" />

// PASS — CSS-styled actual text
<h1 className="hero-heading">Welcome to the Portal</h1>
```

```css
.hero-heading {
  font-family: 'Montserrat', sans-serif;
  font-size: 2.5rem;
  font-weight: 700;
  color: #1a1a2e;
  letter-spacing: -0.02em;
}
```

### SVG Text is Acceptable

SVG `<text>` elements are actual text nodes — they are searchable, zoomable, and readable by AT:

```tsx
// PASS — SVG text is real text
<svg viewBox="0 0 200 50" aria-label="Company Name">
  <text x="10" y="35" fontFamily="Arial" fontSize="24">Company Name</text>
</svg>
```

### Promotional Banners

```tsx
// FAIL — text baked into image
<img src="/banners/sale-50-off.jpg" alt="50% off this weekend" />

// PASS — image as background, real text overlaid
<div
  style={{ backgroundImage: 'url(/banners/sale-bg.jpg)' }}
  className="banner"
>
  <h2>50% Off This Weekend</h2>
  <p>Use code SAVE50 at checkout</p>
</div>
```

### Power Apps Canvas Apps

- Canvas Apps render labels as visual elements; they are not rasterized images of text — they comply.
- Avoid embedding screenshots or images with text as the primary content display method.
- When displaying rich formatted content, prefer a **HTML Text** control with real text over an image.

### Power Pages

- Never use images as section headings or navigation labels — use HTML `<h1>`–`<h6>` and `<a>` with CSS styling.
- Apply web fonts via the Power Pages theme CSS rather than pre-rendering text as images.

---

## Related Criteria

- **1.4.9 Images of Text (No Exception) (AAA)** — Stricter: images of text only for pure decoration or essential cases.
- **1.4.4 Resize Text (AA)** — Text must be resizable to 200%; images of text cannot be resized by browser zoom.
- **1.1.1 Non-text Content (A)** — Any image of text that remains must have an accurate text alternative.
