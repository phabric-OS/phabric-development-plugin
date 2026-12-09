---
name: 2-5-5-target-size-enhanced
description: Pointer input targets must be at least 44×44 CSS pixels (with specified exceptions). Level AAA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# WCAG 2.2 — Success Criterion 2.5.5: Target Size (Enhanced) (Level AAA)

## What This Criterion Requires

The **clickable/tappable area** (target) for pointer inputs must be at least **44 × 44 CSS pixels**.

Exceptions apply when:
- **Equivalent** — Another control on the same page performs the same action and meets the size requirement.
- **Inline** — The target is within a sentence or block of text (e.g., an inline hyperlink).
- **User agent** — The size is set by the browser/OS and not modified by the author.
- **Essential** — A specific presentation of the target is legally required or essential to the information conveyed.

> This is a **Level AAA** criterion. SC 2.5.8 (Level AA) sets the lower 24×24 px threshold with spacing provisions.

---

## Intent

Touch targets that are too small cause accidental activation errors — especially for users with hand tremors, limited dexterity, or large fingers. A finger obscures the precise activation point, unlike a mouse cursor. 44×44 px provides enough margin for reliable activation across pointer types and ability levels.

Prioritize larger targets for:
- Frequently-used controls
- Irreversible or destructive actions
- Controls in hard-to-reach areas of the screen
- Sequential task flows where mis-taps cause significant disruption

---

## Benefits

| User Group | How They Benefit |
|---|---|
| Tremor / spasticity | Larger target absorbs positional inaccuracy |
| Limited dexterity | Easier to land on larger area |
| Large fingers | Reduces accidental adjacent-target activation |
| One-handed users | Stable activation without precise positioning |
| Low vision | Larger target is easier to locate visually |
| Mobile / touch devices | Compensates for imprecise finger input |

---

## Size Reference

```
Minimum (AAA): 44 × 44 CSS pixels
Minimum (AA):  24 × 24 CSS pixels  → see SC 2.5.8
```

---

## Pass / Fail Examples

### Failures

```css
/* FAIL — button too small */
.icon-btn { width: 24px; height: 24px; }

/* FAIL — close button in corner */
.close { width: 16px; height: 16px; }
```

### Passes

```css
/* PASS — meets 44×44 */
.btn { min-width: 44px; min-height: 44px; }

/* PASS — padding expands touch area without changing visible size */
.icon-btn {
  width: 24px;
  height: 24px;
  padding: 10px;          /* total tappable area: 44×44 */
  box-sizing: content-box;
}
```

```tsx
// PASS — equivalent large control exists elsewhere on page
<SmallIconBtn aria-label="Delete" />  {/* 24×24 — but: */}
<DeleteButton>Delete selected items</DeleteButton>  {/* 44×44 equivalent */}

// PASS — inline link exempt
<p>Read the <a href="/docs">full documentation</a> for details.</p>
```

---

## Applicable Techniques

**Sufficient:**
- **C44** — Using CSS to ensure targets are at least 44×44 CSS pixels.

**Advisory:**
- Ensuring inline links within flowing text provide sufficiently large activation areas where possible.

**Failures:**
- Targets measuring less than 44×44 CSS pixels that do not fall under an exception.

---

## How to Apply This Skill

### Quick Audit Checklist

- [ ] All standalone buttons and interactive controls are ≥ 44×44 CSS pixels (including padding in touch area).
- [ ] Icon-only buttons use padding to expand touch area to 44×44 without enlarging the visible icon.
- [ ] Close / dismiss / delete buttons (high-consequence, small) are at least 44×44 px.
- [ ] Controls in navigation menus, toolbars, and header/footer areas meet the 44×44 threshold.
- [ ] Inline links within running text are documented as exceptions.
- [ ] Any target below 44×44 either has an equivalent larger target or is documented under an accepted exception.

---

## Power Platform / React Specific Guidance

### CSS Utility

```css
/* Apply to all interactive targets globally */
.touch-target {
  min-width: 44px;
  min-height: 44px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
```

### Expanding Small Icons with Padding

```css
/* Icon is 20×20 visually; padding makes touch area 44×44 */
.icon-btn {
  padding: 12px;
  width: 20px;
  height: 20px;
  box-sizing: content-box;
  background: none;
  border: none;
  cursor: pointer;
}
```

### Fluent UI

Fluent UI `Button` defaults to 32px height in some variants — below 44px. Override with min-height or use the `size="large"` prop where available:

```tsx
// Check rendered size; override if needed
<Button style={{ minHeight: '44px', minWidth: '44px' }}>
  Action
</Button>

// Icon button — expand hit area with padding
<Button
  icon={<DeleteIcon />}
  style={{ padding: '10px', minWidth: '44px', minHeight: '44px' }}
  aria-label="Delete"
/>
```

### Toolbar / Action Bar Buttons

```tsx
<Toolbar>
  {actions.map(action => (
    <ToolbarButton
      key={action.id}
      icon={action.icon}
      aria-label={action.label}
      style={{ minWidth: '44px', minHeight: '44px' }}
    />
  ))}
</Toolbar>
```

### Power Apps Canvas Apps

Canvas Apps use fixed pixel coordinates. Set button Height and Width properties to minimum 44 in the Power Apps Studio property panel. This is a design-time setting, not a CSS concern.

### Power Pages

Add global CSS targeting buttons and interactive controls:

```css
/* Power Pages global styles */
button,
[role="button"],
input[type="submit"],
input[type="button"],
a.btn {
  min-height: 44px;
  min-width: 44px;
}
```

---

## Related Criteria

- **2.5.8 Target Size Minimum (AA)** — Lower threshold (24×24 px) with spacing provisions; achievable by more teams.
- **2.5.1 Pointer Gestures (A)** — Gesture alternatives for complex interactions.
- **1.4.10 Reflow (AA)** — Content must reflow at 320px; large targets must still work after reflow.
