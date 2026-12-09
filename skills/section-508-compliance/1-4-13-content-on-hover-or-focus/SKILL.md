---
name: 1-4-13-content-on-hover-or-focus
description: Additional content that appears on pointer hover or keyboard focus is dismissable, hoverable, and persistent. Level AA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# WCAG 2.2 — Success Criterion 1.4.13: Content on Hover or Focus (Level AA)

## What This Criterion Requires

When **additional content** appears and disappears in response to **pointer hover** or **keyboard focus**, that content must satisfy **all three** of the following:

| Requirement | Description |
|---|---|
| **Dismissable** | Users can dismiss the additional content without moving focus or the pointer — except when the content communicates an input error |
| **Hoverable** | If triggered by hover, users can move their pointer over the additional content without it disappearing |
| **Persistent** | The additional content remains visible until: the hover/focus trigger is removed, the user dismisses it, or the information becomes invalid |

All three conditions must be met simultaneously.

---

## Intent

Users who zoom in heavily, use large cursors, or rely on AT may accidentally trigger hover content and cannot perceive it fully before it disappears. The three requirements ensure:

- **Dismissable** — accidental triggers can be cleared (e.g., Escape key) without moving the pointer.
- **Hoverable** — magnification users can move their pointer to the tooltip to read it without it vanishing.
- **Persistent** — users with cognitive disabilities have sufficient time to read the content; it does not auto-dismiss after a short timeout.

---

## Benefits

| User Group | How They Benefit |
|---|---|
| Low vision (magnification) | Can move pointer onto tooltip/popover to read it without losing it |
| Large cursor users | Can interact with tooltip content without pointer position conflicts |
| Cognitive disabilities | Content stays visible until the user actively dismisses it |
| Low pointer accuracy | Accidental hover triggers can be dismissed via keyboard |
| Keyboard-only users | Focus-triggered content follows the same rules as hover-triggered content |

---

## Affected Patterns

This criterion applies to any UI pattern where content appears on hover/focus and hides on unhover/blur:

- Tooltips
- Custom dropdowns (that appear on hover)
- Hover cards / preview cards
- Submenus (flyouts triggered on hover)
- Popups triggered by focus on an icon or button
- `title` attribute tooltips (native browser — not under author control, but replacements must comply)

**Not affected:**
- Modal dialogs (they persist regardless of hover/focus)
- Content that is always visible
- Dropdown menus triggered by click (not hover)

---

## The Three Requirements in Detail

### 1. Dismissable

Users must be able to close the additional content **without moving their pointer or keyboard focus**. The standard mechanism is the **Escape key**.

Exception: if the additional content is an **input error message**, it does not need to be dismissable (the user should correct the error, not dismiss the message).

```
User hovers over info icon → tooltip appears
User presses Escape → tooltip closes → pointer stays on icon ✓
```

### 2. Hoverable

If content appeared on pointer hover, the user must be able to **move their pointer over the additional content** without it closing.

```
User hovers over button → tooltip appears
User moves pointer from button to tooltip → tooltip stays open ✓
User moves pointer away from both button and tooltip → tooltip closes ✓
```

This requires a "safe triangle" or continuous hover detection that bridges the gap between the trigger and the tooltip.

### 3. Persistent

The content must remain visible until:
- The user removes the pointer/focus from the trigger AND the tooltip (both), OR
- The user actively dismisses it (e.g., Escape), OR
- The information becomes invalid (e.g., a live status update has changed).

**Timers that auto-close tooltips after N seconds violate this requirement** (unless the user has dismissed them).

---

## Pass / Fail Examples

### Failures

```tsx
// FAIL — tooltip closes when pointer moves from trigger to tooltip
<Tooltip content="More info" onMouseLeave={() => setOpen(false)}>
  <button onMouseEnter={() => setOpen(true)}>?</button>
</Tooltip>

// FAIL — tooltip auto-closes after 3 seconds
useEffect(() => {
  if (open) setTimeout(() => setOpen(false), 3000);
}, [open]);

// FAIL — no Escape key handler to dismiss tooltip
// (hover tooltip with no keyboard dismissal mechanism)

// FAIL — tooltip appears on focus but closes immediately on any pointer move
```

### Passes

```tsx
// PASS — hoverable tooltip that stays open when pointer enters it
const Tooltip = ({ content, children }) => {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ position: 'relative', display: 'inline-block' }}>
      <div
        onMouseEnter={() => setOpen(true)}
        onFocus={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onBlur={() => setOpen(false)}
      >
        {children}
      </div>
      {open && (
        <div
          role="tooltip"
          onMouseEnter={() => setOpen(true)}   // hoverable — stays open
          onMouseLeave={() => setOpen(false)}
          style={{ position: 'absolute', zIndex: 100 }}
        >
          {content}
        </div>
      )}
    </div>
  );
};

// PASS — Escape key dismissal
useEffect(() => {
  const handleEscape = (e) => { if (e.key === 'Escape') setOpen(false); };
  document.addEventListener('keydown', handleEscape);
  return () => document.removeEventListener('keydown', handleEscape);
}, []);
```

---

## Applicable Techniques

**Sufficient:**
- **SCR39** — Making content on focus or hover: hoverable, dismissible, and persistent.
- ARIA `role="tooltip"` with appropriate `aria-describedby` on the trigger.
- CSS hover and focus pseudo-classes that maintain tooltip visibility when pointer enters the tooltip element.

**Failures:**
- Tooltip content that closes when the pointer moves from trigger to tooltip (not hoverable).
- Tooltip content with no keyboard dismissal mechanism (not dismissable).
- Tooltip that auto-closes on a timer without user action (not persistent).
- Tooltip positioned so that moving toward it requires passing over other content that dismisses it.

---

## How to Apply This Skill

1. **Identify all hover/focus-triggered content** — tooltips, flyouts, hover cards, submenus.
2. **Test dismissable** — press Escape while the content is visible; it must close without moving pointer/focus.
3. **Test hoverable** — move pointer from trigger onto the tooltip content; it must remain open.
4. **Test persistent** — do NOT add auto-close timers; content must stay until pointer/focus leaves both trigger and tooltip.
5. **Check positioning** — tooltip placement must not require passing over other elements to reach it (use `top`, `bottom`, or offset placement).

### Quick Audit Checklist

- [ ] All tooltips and hover-triggered content can be dismissed with the Escape key.
- [ ] Moving the pointer from the trigger element onto the tooltip content does not close the tooltip.
- [ ] No auto-close timer closes tooltip content without user action.
- [ ] Tooltip content remains visible as long as pointer is on trigger OR tooltip.
- [ ] Keyboard focus-triggered content follows the same rules as hover-triggered content.
- [ ] Tooltip is positioned so the user can reach it without crossing dismissing elements.
- [ ] Tooltips use `role="tooltip"` and triggers use `aria-describedby` pointing to the tooltip.
- [ ] Error messages are exempt from the dismissable requirement (they should not be closeable until corrected).

---

## Power Platform / React Specific Guidance

### Fluent UI Tooltip

Fluent UI's `<Tooltip>` component satisfies all three requirements by default — it is hoverable, dismissable via Escape, and persistent while hovered:

```tsx
import { Tooltip, Button } from '@fluentui/react-components';

// PASS — Fluent UI Tooltip is compliant out of the box
<Tooltip content="Delete this item" relationship="description">
  <Button aria-label="Delete">🗑</Button>
</Tooltip>
```

Do not replace Fluent UI's Tooltip with a custom implementation unless you re-implement all three requirements.

### Custom Tooltip Pattern (React)

```tsx
const useCompliantTooltip = () => {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef(null);
  const tooltipRef = useRef(null);

  const show = () => setOpen(true);
  const hide = () => setOpen(false);

  useEffect(() => {
    const onKeyDown = (e) => { if (e.key === 'Escape') hide(); };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  return {
    open,
    triggerProps: { onMouseEnter: show, onFocus: show, onMouseLeave: hide, onBlur: hide },
    tooltipProps: { onMouseEnter: show, onMouseLeave: hide },  // hoverable
  };
};
```

### Submenu Flyouts (Power Pages Navigation)

```css
/* PASS — submenu remains open when pointer moves into it */
.nav-item:hover .submenu,
.submenu:hover {
  display: block;
}

/* Avoid gap between trigger and submenu — pointer must not leave hover area */
.submenu {
  position: absolute;
  top: 100%;   /* flush with trigger, no gap */
  left: 0;
}
```

### Power Apps Canvas Apps

- Canvas Apps do not have native tooltip components that follow this pattern.
- Use **Pop-up** screens or **Overlay** containers as alternatives to hover-triggered content.
- If a tooltip-like pattern is built in Canvas Apps, trigger it via button press (click/tap), not hover, to avoid these requirements on touch/pointer-ambiguous environments.

---

## Related Criteria

- **2.4.11 Focus Appearance (AA, WCAG 2.2)** — Focus indicators must be visible; focus-triggered tooltips must also meet 1.4.13.
- **1.4.3 Contrast (Minimum) (AA)** — Tooltip text must meet 4.5:1 contrast against the tooltip background.
- **4.1.3 Status Messages (AA)** — Dynamically appearing content (including tooltips carrying status) must be programmatically determinable.
