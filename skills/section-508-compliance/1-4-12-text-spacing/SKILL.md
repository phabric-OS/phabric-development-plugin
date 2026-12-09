---
name: 1-4-12-text-spacing
description: No loss of content or functionality occurs when users override line height, letter spacing, word spacing, and paragraph spacing to specified thresholds. Level AA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# WCAG 2.2 — Success Criterion 1.4.12: Text Spacing (Level AA)

## What This Criterion Requires

When **all four** of the following text spacing properties are applied simultaneously, **no content or functionality must be lost**:

| Property | Override Value |
|---|---|
| Line height (line spacing) | At least **1.5× the font size** |
| Paragraph spacing (after paragraphs) | At least **2× the font size** |
| Letter spacing (tracking) | At least **0.12× the font size** |
| Word spacing | At least **0.16× the font size** |

Authors do not need to set these values by default — they only need to ensure content does not **break, clip, or overlap** when users apply them (e.g., via a browser extension or custom stylesheet).

---

## Intent

Users with dyslexia, low vision, and cognitive disabilities often override default text spacing to improve readability. If containers have fixed heights, `overflow: hidden`, or tightly constrained layouts, overriding spacing can cause text to be cut off or to overlap adjacent content — making the page unreadable.

---

## Benefits

| User Group | How They Benefit |
|---|---|
| Dyslexia | Increased letter/word spacing reduces character confusion |
| Low vision | Greater line spacing improves tracking across lines |
| Cognitive disabilities | White space between paragraphs helps segment content |
| Reading disorders | Custom spacing tools (browser extensions) work without breaking content |

---

## The Four Properties at Test Values

```css
/* Test bookmarklet / user stylesheet values */
* {
  line-height: 1.5 !important;
  letter-spacing: 0.12em !important;
  word-spacing: 0.16em !important;
}
p { margin-bottom: 2em !important; }
```

These are **test overrides** — not design requirements. The page must survive when these are applied.

---

## Pass / Fail Examples

### Failures (F104)

```css
/* FAIL — fixed height clips text when line-height increases */
.card { height: 80px; overflow: hidden; }

/* FAIL — fixed height on a button clips label with larger letter-spacing */
.btn { height: 40px; overflow: hidden; white-space: nowrap; }

/* FAIL — absolutely positioned text overlaps sibling at larger line-height */
.label { position: absolute; top: 10px; height: 20px; overflow: hidden; }

/* FAIL — truncation with ellipsis cuts content at larger word-spacing */
.title { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; width: 200px; }
```

### Passes

```css
/* PASS — min-height allows expansion */
.card { min-height: 80px; }

/* PASS — button height auto-expands */
.btn { padding: 0.5em 1em; height: auto; }

/* PASS — no fixed height, overflow visible */
.label { position: relative; }
```

---

## Applicable Techniques

**Sufficient:**
- **C36** — Allow for text spacing override by not using fixed heights on text containers.
- **C35** — Allow for text spacing without requiring content to wrap (no `white-space: nowrap` on critical content without overflow handling).

**Failures:**
- **F104** — Content or functionality is lost when text spacing is overridden to the specified values. Manifests as:
  - Vertical text cutoff (fixed height + overflow hidden).
  - Horizontal truncation (fixed width + nowrap + overflow hidden).
  - Text overlapping other content (absolute positioning with fixed dimensions).
  - Buttons or inputs clipping their labels.

---

## How to Apply This Skill

**Test method — apply the bookmarklet:**

1. Create a browser bookmark with this URL:
```
javascript:(function(){var d=document,s=d.createElement('style');s.innerHTML='*{line-height:1.5!important;letter-spacing:0.12em!important;word-spacing:0.16em!important;}p{margin-bottom:2em!important;}';d.head.appendChild(s);})();
```
2. Click the bookmark on the page under test.
3. Scroll all content — check for clipped text, overlaps, or inaccessible controls.

Alternatively, install the **Text Spacing Editor** browser extension.

### Quick Audit Checklist

- [ ] No text containers use `height` (fixed) without a fallback — use `min-height` instead.
- [ ] No `overflow: hidden` on containers that hold text content.
- [ ] Buttons and input labels do not clip with `overflow: hidden` on fixed-height containers.
- [ ] No absolutely positioned text blocks with fixed height that would overlap at larger line-height.
- [ ] `white-space: nowrap` is not applied to critical text without adequate container width.
- [ ] `text-overflow: ellipsis` does not hide essential content (truncated content must still be accessible).
- [ ] Page passes the text spacing bookmarklet test with no clipping, overlap, or content loss.

---

## Power Platform / React Specific Guidance

### Common Fix — Replace Fixed Height with Min-Height

```css
/* FAIL */
.notification-card { height: 96px; overflow: hidden; }

/* PASS */
.notification-card { min-height: 96px; overflow: visible; }
```

### Button Labels

```css
/* FAIL — clips label at larger letter-spacing */
.btn {
  height: 40px;
  overflow: hidden;
  white-space: nowrap;
}

/* PASS — padding-based height, auto-expands */
.btn {
  padding-block: 0.625rem;
  padding-inline: 1rem;
  white-space: nowrap;   /* nowrap is fine if the button itself can grow */
}
```

### Tooltip and Popover Content

```tsx
// FAIL — tooltip fixed height clips text at larger line-height
<div style={{ height: '60px', overflow: 'hidden' }}>{tooltipContent}</div>

// PASS — no fixed height on tooltip body
<div style={{ maxWidth: '300px', padding: '0.5rem' }}>{tooltipContent}</div>
```

### Fluent UI

Fluent UI components generally use padding-based sizing, not fixed heights — they pass by default. Watch for custom overrides:

```tsx
// Risky — custom height override on a Fluent component may cause F104
<Button style={{ height: '32px', overflow: 'hidden' }}>Label</Button>

// Safe — let Fluent manage sizing
<Button>Label</Button>
```

### Power Apps Canvas Apps

Canvas Apps use fixed pixel layouts — they do not respond to browser text-spacing overrides because content renders in a scaled WebView. This is an inherent platform limitation. Mitigation: ensure font sizes and control heights provide sufficient visual space at default spacing, and document the limitation in the accessibility conformance report.

### Power Pages / Custom Web Resources

Apply the bookmarklet test to every Power Pages template and custom web resource. Focus on:
- Article/blog templates with body text containers.
- Form field label containers.
- Notification and alert components.
- Navigation menus with fixed-height list items.

---

## Related Criteria

- **1.4.4 Resize Text (AA)** — Text must resize to 200% without content loss; 1.4.12 covers spacing override without content loss.
- **1.4.8 Visual Presentation (AAA)** — Requires line spacing ≥ 1.5 and paragraph spacing by default; 1.4.12 requires survival of user overrides to those values.
- **1.4.10 Reflow (AA)** — Content must reflow at 320px; spacing overrides can interact with reflow behavior.
