---
name: 1-4-8-visual-presentation
description: A mechanism exists to allow users to select foreground/background colors, limit line width, avoid justified text, control line/paragraph spacing, and resize text to 200% without horizontal scrolling. Level AAA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# WCAG 2.2 — Success Criterion 1.4.8: Visual Presentation (Level AAA)

## What This Criterion Requires

For **blocks of text** (more than a single sentence), a mechanism must be available for users to achieve **all five** of the following:

| Requirement | Specification |
|---|---|
| **Color selection** | Foreground and background colors are user-selectable |
| **Line width** | Width does not exceed 80 characters (40 for CJK) |
| **Text alignment** | Text is NOT justified to both left and right margins |
| **Line spacing** | At least 1.5× the font size within paragraphs |
| **Text resize** | Text resizable to 200% without horizontal scrolling on a full-screen window |

All five must be achievable — not just some.

---

## Intent

Users with cognitive disabilities, low vision, dyslexia, and visual tracking difficulties need control over how text blocks are presented. Long lines, tight spacing, and full justification all impair readability for these users. This criterion requires authors to either design defaults that meet all five requirements or provide an accessible reading mode that does.

---

## Benefits

| User Group | How They Benefit |
|---|---|
| Low vision | Customizable colors and text size improve visibility |
| Dyslexia | Wider spacing and shorter line lengths reduce letter confusion |
| Cognitive disabilities | Consistent word spacing (no justification gaps) and line spacing aid tracking |
| Visual tracking issues | Narrow columns and generous spacing help maintain reading position |

---

## The Five Requirements in Detail

### 1. Color Selection
Users must be able to choose their preferred text and background colors. This can be achieved by:
- Respecting the browser's user stylesheet / OS high-contrast mode.
- Providing an on-page color picker or theme selector.
- Not overriding `color` and `background-color` with `!important` in ways that block user stylesheets.

### 2. Line Width ≤ 80 Characters
Content columns must not exceed 80 characters wide (40 for Chinese, Japanese, Korean).
- Use `max-width: 75ch` or `max-width: 80ch` on text containers.
- `ch` unit = width of the "0" character in the current font.

### 3. No Full Justification
`text-align: justify` is prohibited without a user-accessible mechanism to remove it. Left or right alignment is acceptable. Full justification creates uneven word gaps that disrupt reading flow.

### 4. Line Spacing ≥ 1.5× Font Size
Within paragraphs: `line-height: 1.5` (minimum). Paragraph spacing must be at least 1.5× the line spacing (i.e., `margin-bottom: 2.25em` or greater if `line-height: 1.5`).

### 5. Text Resize to 200% Without Horizontal Scrolling
When text is resized to 200%, the full-screen window should not require horizontal scrolling to read content. This is stricter than SC 1.4.4 (which only requires no content loss, not no horizontal scroll).

---

## Pass / Fail Examples

### Failures

```css
/* FAIL — justified text with no mechanism to change */
p { text-align: justify; }

/* FAIL — fixed narrow line height */
p { line-height: 1.1; }

/* FAIL — overrides user color preferences with !important */
body { color: #333 !important; background: #fff !important; }

/* FAIL — line width far exceeds 80ch */
.content { max-width: 1200px; } /* with small font = 150+ characters per line */
```

### Passes

```css
/* PASS — all five requirements met by default */
.article-body {
  max-width: 75ch;
  line-height: 1.6;
  text-align: left;
  font-size: 1rem;
  margin-bottom: 1.5em;  /* paragraph spacing > line spacing */
}
```

---

## Applicable Techniques

**Sufficient by requirement:**

| Requirement | Techniques |
|---|---|
| Color selection | C23, C25 (CSS without overriding user colors); G156 (user agent support); G175 (on-page color tool) |
| Line width | G204, C20 (relative measures / reflow) |
| No justification | C19 (CSS left/right align); G172 (mechanism to remove justification); G169 (default left/right align) |
| Line spacing | G188 (spacing controls); C21 (CSS line-height ≥ 1.5) |
| Resize/reflow | G146 (liquid layout); C12–C14 (relative font sizes); G206 (layout-switching option) |

**Failures:**
- **F24** — Specifying foreground without background (or vice versa).
- **F88** — Using justified text alignment without a mechanism to override.

---

## How to Apply This Skill

This criterion is Level AAA — apply when targeting full WCAG conformance or building reading-intensive interfaces (documentation portals, knowledge bases, policy pages).

1. **Check text-align** — find all `justify` values and remove or provide an override mechanism.
2. **Check line-height** — ensure `≥ 1.5` on paragraph text.
3. **Check max-width** — verify text columns use `ch` units or equivalent to stay ≤ 80 characters.
4. **Check paragraph spacing** — `margin-bottom` ≥ `line-height × font-size × 1.5`.
5. **Check color overrides** — avoid `!important` on color properties; support OS/browser high-contrast.
6. **Test at 200% zoom** — no horizontal scrollbar on a full-screen window.

### Quick Audit Checklist

- [ ] No `text-align: justify` without a user override mechanism.
- [ ] Paragraph `line-height` ≥ 1.5.
- [ ] Paragraph spacing (`margin-bottom`) ≥ 1.5× the line height.
- [ ] Text container `max-width` ≤ 80ch (or ≤ 40ch for CJK).
- [ ] Colors not overridden with `!important` in ways that block user stylesheets.
- [ ] On-page reading mode, color picker, or high-contrast toggle available.
- [ ] At 200% browser zoom (full-screen window), no horizontal scrollbar appears on text content.

---

## Power Platform / React Specific Guidance

### Accessible Article / Body Text Defaults

```css
.body-text {
  max-width: 75ch;
  line-height: 1.6;
  text-align: left;           /* never justify */
  font-size: 1rem;
  margin-bottom: calc(1.6em * 1.5);  /* paragraph spacing ≥ 1.5× line height */
}
```

### Reading Mode Toggle

```tsx
const [readingMode, setReadingMode] = useState(false);

const readingStyles = readingMode ? {
  maxWidth: '65ch',
  lineHeight: 1.8,
  fontSize: '1.125rem',
  backgroundColor: '#fffff8',
  color: '#1a1a1a',
} : {};

<article style={readingStyles}>
  {content}
</article>
<button onClick={() => setReadingMode(v => !v)}>
  {readingMode ? 'Exit' : 'Enter'} reading mode
</button>
```

### Avoiding Color Override Issues

```css
/* FAIL — blocks high-contrast user stylesheets */
body { color: #333333 !important; background-color: #ffffff !important; }

/* PASS — sets defaults without blocking user overrides */
body { color: #333333; background-color: #ffffff; }
```

### Power Pages Knowledge Base / Article Templates

```html
<!-- Apply these defaults to all article body templates -->
<style>
  .article-content {
    max-width: 75ch;
    line-height: 1.6;
    text-align: left;
  }
  .article-content p {
    margin-bottom: 2.4em;  /* 1.6 × 1.5 */
  }
</style>
```

---

## Related Criteria

- **1.4.4 Resize Text (AA)** — Baseline resize requirement; 1.4.8 extends to no horizontal scrolling at 200%.
- **1.4.12 Text Spacing (AA)** — Users must be able to override spacing without content loss.
- **1.4.3 Contrast Minimum (AA)** — Color selection mechanism must produce sufficient contrast.
