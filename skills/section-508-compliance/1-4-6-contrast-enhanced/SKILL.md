---
name: 1-4-6-contrast-enhanced
description: Text and images of text have a contrast ratio of at least 7:1 against their background (4.5:1 for large text). Level AAA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# WCAG 2.2 — Success Criterion 1.4.6: Contrast (Enhanced) (Level AAA)

## What This Criterion Requires

Text and images of text must have a **luminance contrast ratio** of at least:

| Text Type | Minimum Ratio |
|---|---|
| Normal text (< 18pt or < 14pt bold) | **7:1** |
| Large text (≥ 18pt / 24px, or ≥ 14pt / ~18.67px bold) | **4.5:1** |
| Decorative text | Exempt |
| Inactive UI component text | Exempt |
| Logotypes / brand names | Exempt |

This is the AAA-level extension of SC 1.4.3 (which requires 4.5:1 / 3:1). Targeting 7:1 addresses users with approximately **20/80 visual acuity**.

---

## Intent

Users with moderately low vision — beyond the 20/40 threshold covered by 1.4.3 — need even higher contrast to read text without assistive technology. The 7:1 ratio also provides a larger safety margin for color-blind users since luminance contrast calculations are color-agnostic.

---

## Contrast Ratio Comparison

| Level | Normal Text | Large Text |
|---|---|---|
| AA (SC 1.4.3) | 4.5:1 | 3:1 |
| **AAA (SC 1.4.6)** | **7:1** | **4.5:1** |

---

## Common Color Pairs

| Foreground | Background | Ratio | AA Normal | AAA Normal |
|---|---|---|---|---|
| `#000000` | `#ffffff` | 21:1 | Pass | Pass |
| `#595959` | `#ffffff` | 7.0:1 | Pass | Pass (borderline) |
| `#606060` | `#ffffff` | 6.6:1 | Pass | **Fail** |
| `#767676` | `#ffffff` | 4.54:1 | Pass | **Fail** |
| `#0052a3` | `#ffffff` | 7.0:1 | Pass | Pass |
| `#0066cc` | `#ffffff` | 4.56:1 | Pass | **Fail** |

---

## Applicable Techniques

**Sufficient:**
- Ensure contrast ratio of at least **7:1** between normal text and background.
- Ensure contrast ratio of at least **4.5:1** for large-scale text.
- Provide a user control to switch to a high-contrast presentation (G174).

**Failures:**
- Specifying foreground color without background color (F24) — unknown background may drop below 7:1.
- Using a background image under text without verifying the worst-case contrast area meets 7:1.

---

## How to Apply This Skill

This criterion is Level AAA — meaning it is **aspirational** rather than a baseline legal requirement for most Section 508 applications. Apply it when:

- The application serves users with documented significant low vision.
- A high-contrast mode or theme is being built.
- The client requires full WCAG 2.2 AAA conformance.

Steps:
1. Use the same audit process as SC 1.4.3 but apply the **7:1** threshold for normal text.
2. Focus on body copy, form labels, and error text first — these are highest impact.
3. For brand colors that fall between 4.5:1 and 7:1, offer a **high-contrast theme toggle**.

### Quick Audit Checklist

- [ ] All normal text meets 7:1 against its background.
- [ ] All large text (≥ 24px regular or ≥ 18.67px bold) meets 4.5:1.
- [ ] Placeholder text meets 7:1 (same standard as normal text).
- [ ] Text on images/gradients: worst-case region meets 7:1.
- [ ] A high-contrast mode is available if brand colors cannot meet 7:1 natively.
- [ ] Decorative, inactive, and logotype text is genuinely exempt (not used as functional text).

---

## Power Platform / React Specific Guidance

### High-Contrast Theme Toggle

```tsx
const [highContrast, setHighContrast] = useState(false);

const theme = highContrast ? {
  colorNeutralForeground1: '#000000',
  colorNeutralBackground1: '#ffffff',
  colorBrandForeground1: '#0052a3',   // 7:1 on white
} : defaultTheme;

<FluentProvider theme={theme}>
  <button onClick={() => setHighContrast(v => !v)}>
    Toggle high contrast
  </button>
  {/* app content */}
</FluentProvider>
```

### CSS Custom Properties for Dual-Theme

```css
:root {
  --color-text: #595959;        /* 7:1 on white — AAA */
  --color-brand: #0052a3;       /* 7:1 on white — AAA */
}

[data-theme="standard"] {
  --color-text: #767676;        /* 4.54:1 — AA only */
  --color-brand: #0066cc;       /* 4.56:1 — AA only */
}
```

### Power Apps Canvas Apps

- Canvas Apps do not natively support dynamic theme switching.
- For AAA compliance, configure all label/text `Color` properties to a value that meets 7:1 against the screen background.
- Recommended safe values on white (`#ffffff`) backgrounds: `#595959` or darker.

---

## Related Criteria

- **1.4.3 Contrast (Minimum) (AA)** — Baseline: 4.5:1 normal / 3:1 large. Start here before targeting AAA.
- **1.4.11 Non-text Contrast (AA)** — 3:1 for UI components and graphical objects.
- **1.4.1 Use of Color (A)** — Color must not be the only visual means of conveying information.
