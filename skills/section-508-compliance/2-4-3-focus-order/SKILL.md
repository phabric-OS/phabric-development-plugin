---
name: 2-4-3-focus-order
description: Focusable components receive focus in an order that preserves meaning and operability — the tab sequence is logical and consistent with content structure.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# WCAG 2.2 — Success Criterion 2.4.3: Focus Order (Level A)

## What This Criterion Requires

When a page can be navigated sequentially (by keyboard Tab key), focusable components must receive focus in an **order that preserves meaning and operability**. The order must be logical — not necessarily top-to-bottom visually, but coherent with how the content is understood and used.

---

## Intent

Keyboard users navigate by pressing Tab to move forward and Shift+Tab to move backward through interactive elements. If the tab order jumps unpredictably — skipping between unrelated sections, reversing direction, or creating confusing loops — users lose orientation and cannot operate the interface effectively.

The focus order does not need to match visual layout exactly, but it must never be **meaningless or disorienting**.

---

## Benefits

| User Group | How They Benefit |
|---|---|
| Keyboard-only users (mobility impairments) | Predictable tab order enables efficient navigation |
| Screen reader users | Logical order matches the announced sequence of content |
| Reading / cognitive disabilities | Unexpected focus jumps cause disorientation and lost place |
| Screen magnifier users | Focus moves in expected directions, maintaining context |

---

## Focus Order Rules

### What Makes a Good Focus Order
- Follows the natural reading order (left-to-right, top-to-bottom in LTR languages).
- Related controls are grouped and focused together before moving to the next group.
- Dynamic content inserted into the page (modals, alerts, inline widgets) receives focus immediately after the trigger or at a logical position.
- Modal dialogs trap focus within themselves until dismissed.
- Non-modal dialogs (tooltips, flyouts) insert interactive elements immediately after the trigger in DOM order.

### What Breaks Focus Order
- `tabindex` values greater than 0 (creates a separate, prioritized tab sequence that overrides DOM order).
- CSS `order` or `flex/grid` layout that visually reorders elements without matching DOM order.
- Dynamically inserted content appended to `<body>` but far from the trigger in DOM order.
- Modal dialogs that do not trap focus — Tab escapes the modal into hidden background content.

---

## Pass / Fail Examples

### Failures

```html
<!-- FAIL F44 — positive tabindex creates illogical jump sequence -->
<input tabindex="3" name="city" />
<input tabindex="1" name="first-name" />
<input tabindex="2" name="last-name" />
<!-- Tab order: first-name → last-name → city (correct visually)
     But any other tabindex="3" on the page interrupts this -->

<!-- FAIL F85 — modal appended to body far from trigger -->
<button id="open-dialog">Open</button>
<!-- ... 200 DOM elements later ... -->
<dialog id="my-dialog">  <!-- focus jumps far away on open -->
  <button>Close</button>
</dialog>
```

```css
/* FAIL — CSS reorders visually without matching DOM */
.container { display: flex; flex-direction: row-reverse; }
/* DOM order: A, B, C — visual order: C, B, A — tab order follows DOM: A, B, C */
/* User sees focus moving right-to-left visually — disorienting */
```

### Passes

```html
<!-- PASS — DOM order matches reading order -->
<form>
  <label for="fn">First Name</label>
  <input id="fn" name="first-name" />

  <label for="ln">Last Name</label>
  <input id="ln" name="last-name" />

  <label for="city">City</label>
  <input id="city" name="city" />
</form>

<!-- PASS — modal uses <dialog> element for native focus trapping -->
<button id="open-dialog">Open Settings</button>
<dialog id="settings-dialog">
  <h2>Settings</h2>
  <button autofocus>Save</button>
  <button>Cancel</button>
</dialog>

<!-- PASS — non-modal inserted after trigger in DOM -->
<button aria-expanded="true" aria-controls="flyout">Options</button>
<div id="flyout" role="menu">
  <button role="menuitem">Edit</button>
  <button role="menuitem">Delete</button>
</div>
```

---

## Applicable Techniques

**Sufficient:**
- **G59** — Place interactive elements in an order consistent with sequences and relationships within the content.
- **C27** — Make the DOM order match the visual order.
- **SCR26** — Insert dynamic content into the Document Object Model immediately following its trigger element.
- **H102** — Use the `<dialog>` element for modal dialogs (native focus trapping).

**Failures:**
- **F44** — Failure due to using `tabindex` attributes to create a tab order that does not preserve meaning and operability.
- **F85** — Failure due to using dialogs or menus that are not adjacent to their trigger control in the sequential navigation order.

---

## How to Apply This Skill

1. **Tab through the entire page** — note the sequence of focused elements.
2. **Check for positive `tabindex`** — grep for `tabindex="[1-9]"` or `tabIndex > 0` in code.
3. **Check CSS layout reordering** — look for `flex-direction: row-reverse`, `column-reverse`, `order`, or `grid-column` that visually reorders content.
4. **Test modals** — open a modal, verify focus moves into it, Tab stays trapped inside, Escape closes and returns focus to the trigger.
5. **Test dynamic content** — trigger inline widgets/flyouts, verify focus moves to the new content at a logical position.

### Quick Audit Checklist

- [ ] No `tabindex` value greater than 0 anywhere in the codebase.
- [ ] `tabindex="0"` used only to make non-interactive elements focusable where needed.
- [ ] `tabindex="-1"` used for elements that need programmatic focus but are not in the tab order.
- [ ] DOM order matches the visual reading order (or a logical equivalent).
- [ ] CSS layout reordering (`order`, `row-reverse`) does not create a mismatch between visual and tab order.
- [ ] Modal dialogs trap focus — Tab does not leave the modal.
- [ ] Modal dialogs return focus to the trigger element on close.
- [ ] Dynamically inserted interactive content appears adjacent to its trigger in DOM order.
- [ ] Form fields follow a logical completion order (name → address → city → state → zip).

---

## Power Platform / React Specific Guidance

### Auditing for Positive tabindex

```bash
# Grep for positive tabindex in JSX/TSX
grep -rn 'tabIndex={[1-9]' src/
grep -rn 'tabindex="[1-9]' public/
```

### Modal Focus Trap (React)

Use a focus trap library or the native `<dialog>` element:

```tsx
import FocusTrap from 'focus-trap-react';

const Modal = ({ open, onClose, children }) => {
  const triggerRef = useRef<HTMLButtonElement>(null);

  // Return focus to trigger on close
  useEffect(() => {
    if (!open) triggerRef.current?.focus();
  }, [open]);

  if (!open) return null;
  return (
    <FocusTrap>
      <div role="dialog" aria-modal="true" aria-labelledby="dialog-title">
        <h2 id="dialog-title">Settings</h2>
        {children}
        <button onClick={onClose}>Close</button>
      </div>
    </FocusTrap>
  );
};
```

### Native `<dialog>` Element (Preferred)

```tsx
const DialogExample = () => {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button onClick={() => ref.current?.showModal()}>Open</button>
      <dialog ref={ref}>
        <h2>Dialog Title</h2>
        <button onClick={() => ref.current?.close()}>Close</button>
      </dialog>
    </>
  );
};
```

### Fluent UI Dialog

```tsx
import { Dialog, DialogTrigger, DialogSurface, DialogTitle, DialogActions, Button } from '@fluentui/react-components';

// PASS — Fluent UI Dialog handles focus trap natively
<Dialog>
  <DialogTrigger><Button>Open Settings</Button></DialogTrigger>
  <DialogSurface>
    <DialogTitle>Settings</DialogTitle>
    <DialogActions>
      <DialogTrigger><Button appearance="secondary">Close</Button></DialogTrigger>
    </DialogActions>
  </DialogSurface>
</Dialog>
```

### Power Pages Navigation Menus

```html
<!-- PASS — submenu items appear immediately after their trigger in DOM -->
<ul role="menubar">
  <li>
    <button aria-haspopup="true" aria-expanded="true">Products</button>
    <ul role="menu">
      <li><a href="/products/software" role="menuitem">Software</a></li>
      <li><a href="/products/hardware" role="menuitem">Hardware</a></li>
    </ul>
  </li>
</ul>
```

### Power Apps Canvas Apps

- Set **TabIndex** on controls explicitly to define focus order.
- Avoid setting `TabIndex` higher than 0 — use `0` for all interactive controls and rely on screen position.
- Group related controls in containers and order containers logically.
- Verify tab order in the Power Apps Studio **Accessibility checker**.

---

## Related Criteria

- **2.1.1 Keyboard (A)** — All functionality must be keyboard accessible; focus order defines the keyboard navigation path.
- **2.4.7 Focus Visible (AA)** — Focus must be visible as it moves through the focus order.
- **3.2.3 Consistent Navigation (AA)** — Navigation order must be consistent across pages.
