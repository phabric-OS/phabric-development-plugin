---
name: 2-5-2-pointer-cancellation
description: Single-pointer functionality must not activate on the down-event unless abort/undo or up-reversal is provided, preventing accidental activation. Level A.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# WCAG 2.2 — Success Criterion 2.5.2: Pointer Cancellation (Level A)

## What This Criterion Requires

For any functionality operable with a **single pointer**, at least one of the following must be true:

| Condition | What It Means |
|---|---|
| **No Down-Event** | The down-event does not execute any part of the function |
| **Abort or Undo** | Completion fires on the up-event AND the user can abort before or undo after |
| **Up Reversal** | The up-event reverses the outcome of the preceding down-event |
| **Essential** | Completing on the down-event is essential (e.g., keyboard emulation) |

The **safest and most accessible** approach is to trigger activation on the **up-event** (mouseup / pointerup / touchend).

---

## Intent

Users with motor impairments frequently mis-tap or mis-click targets. Activating on the up-event lets users slide their pointer away from the target before releasing, cancelling the action. Down-event activation removes that escape route and causes accidental activations.

---

## Benefits

| User Group | How They Benefit |
|---|---|
| Motor impairments | Can abort mis-taps by moving off target before releasing |
| Visual disabilities | Recover from targeting errors without irreversible consequences |
| Cognitive disabilities | Undo/abort prevents disorienting unintended context changes |
| Tremor / spasticity | Accidental down-events do not fire destructive actions |

---

## Pass / Fail Examples

### Failures (F101)

```tsx
// FAIL — action fires on mousedown/pointerdown
<button onMouseDown={deleteItem}>Delete</button>

// FAIL — drag initiates irreversible action on touchstart with no undo
<div onTouchStart={submitForm}>Submit</div>
```

### Passes

```tsx
// PASS — default button click fires on up-event (browser native behavior)
<button onClick={deleteItem}>Delete</button>

// PASS — drag-and-drop with abort: releasing outside valid target cancels action
<DraggableCard onDrop={handleDrop} onCancel={revertPosition} />

// PASS — down-event shows preview (visual feedback), up-event confirms
<Slider
  onPointerDown={showPreview}
  onPointerUp={confirmValue}
/>
```

---

## Applicable Techniques

**Sufficient:**
- **G210** — Ensuring drag-and-drop actions can be cancelled (release outside target reverts).
- **G212** — Using native controls so functionality triggers on the up-event by default.
- Triggering touch events only when touch is removed (touchend / pointerup).

**Failures:**
- **F101** — Activating a control on the down-event (mousedown, pointerdown, touchstart) without abort/undo/up-reversal.

---

## How to Apply This Skill

### Quick Audit Checklist

- [ ] No critical action fires exclusively on `mousedown`, `pointerdown`, or `touchstart`.
- [ ] Native `<button>` and `<a>` elements are used where possible (they fire `click` on up-event by default).
- [ ] Drag-and-drop operations revert to original position when pointer is released outside a valid drop zone.
- [ ] Custom sliders and range controls confirm value on `pointerup`, not `pointerdown`.
- [ ] Confirmation dialogs or undo toasts are present for destructive or hard-to-reverse actions.
- [ ] Any down-event activation is documented and justified as essential.

---

## Power Platform / React Specific Guidance

### Use Native Elements (Preferred)

```tsx
// PASS — browser fires click on pointer-up by default
<button onClick={handleAction}>Confirm</button>

// PASS — anchor navigates on click (up-event)
<a href="/next-page">Continue</a>
```

### Custom Interactive Elements

```tsx
// FAIL — fires on pointer down
<div
  role="button"
  tabIndex={0}
  onPointerDown={handleActivate}
>
  Activate
</div>

// PASS — fires on pointer up
<div
  role="button"
  tabIndex={0}
  onPointerUp={handleActivate}
  onKeyDown={(e) => e.key === 'Enter' && handleActivate()}
>
  Activate
</div>
```

### Drag-and-Drop with Cancellation

```tsx
// PASS — reverts if dropped outside a valid target
function DraggableCard({ id, onMove }) {
  const handleDragEnd = (e) => {
    if (!e.dataTransfer.dropEffect || e.dataTransfer.dropEffect === 'none') {
      revertPosition(id);  // cancel — dropped outside valid zone
    }
  };
  return <div draggable onDragEnd={handleDragEnd}>...</div>;
}
```

### Fluent UI

Fluent UI components (`Button`, `Link`, `Checkbox`, etc.) use native elements internally and activate on click (up-event) by default — they pass out of the box. Avoid wrapping them with custom `onPointerDown` handlers that fire side effects.

### Power Pages / Custom Web Resources

Audit custom JavaScript event bindings. Replace `mousedown`/`touchstart` listeners on interactive controls with `click` or `pointerup` equivalents unless the down-event is provably essential.

---

## Related Criteria

- **2.5.1 Pointer Gestures (A)** — Multipoint/path gestures need single-pointer alternatives.
- **2.5.7 Dragging Movements (AA)** — Dragging needs a non-drag alternative.
- **3.2.1 On Focus (A)** — Focus alone must not trigger context changes.
- **3.2.2 On Input (A)** — Input alone must not cause unexpected context changes.
