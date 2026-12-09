---
name: 2-5-7-dragging-movements
description: All functionality that uses dragging must also be operable with a single pointer without dragging (e.g., click/tap alternatives). Level AA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# WCAG 2.2 — Success Criterion 2.5.7: Dragging Movements (Level AA)

## What This Criterion Requires

All functionality that requires a **dragging movement** must also be achievable using a **single pointer without dragging** — unless the drag is essential.

Dragging = press-and-hold + move + release (start position and end position matter, but not the path traversed).

> **Contrast with SC 2.5.1:** Path-based gestures (where the trajectory matters) are covered by 2.5.1. Dragging (only start/end matter) is specifically addressed here.

---

## Intent

Dragging requires four sequential actions: tap/click to acquire, press and hold, reposition the pointer, then release. Users with motor impairments — including those using trackballs, head pointers, eye-gaze systems, or switch access — often find this sequence difficult or impossible. Providing a single-tap/click alternative removes this barrier.

---

## Benefits

| User Group | How They Benefit |
|---|---|
| Trackball / head pointer users | Cannot maintain press-and-hold while moving |
| Eye-gaze users | Drag sequencing is unreliable with gaze |
| Motor impairments | Tremors break drag interactions before completion |
| Switch access users | Multi-step drag sequence is inaccessible |
| One-handed users | Drag on mobile requires two hands for stability |

---

## Examples

| Drag Interface | Single-Pointer Alternative |
|---|---|
| Map pan by drag | Up/Down/Left/Right arrow buttons |
| Sortable list drag-to-reorder | "Move up" / "Move down" buttons or menu |
| Kanban card drag between columns | Context menu "Move to column…" |
| Color wheel drag to select hue | Click anywhere on wheel changes hue |
| Range slider drag to set value | Click on track positions thumb; or text input |
| Drag-to-draw selection rectangle | Two sequential clicks define corners |
| Carousel drag to scroll | Previous / Next buttons |

---

## Pass / Fail Examples

### Failures (F108)

```tsx
// FAIL — reorder only via drag, no button alternative
<SortableList
  items={items}
  onDragEnd={reorder}
  // No up/down buttons
/>

// FAIL — range slider drag only, no click-on-track support
<div
  className="slider-track"
  onMouseDown={startDrag}
  // track click not handled — only drag from thumb
/>

// FAIL — kanban with drag-only column move
<KanbanBoard onCardDrop={moveCard} />
// No "move to" menu option
```

### Passes

```tsx
// PASS — sortable list with drag AND move buttons
<SortableList items={items} onDragEnd={reorder}>
  {(item, index) => (
    <ListItem key={item.id}>
      {item.label}
      <IconButton onClick={() => reorder(index, index - 1)} aria-label={`Move ${item.label} up`}>↑</IconButton>
      <IconButton onClick={() => reorder(index, index + 1)} aria-label={`Move ${item.label} down`}>↓</IconButton>
    </ListItem>
  )}
</SortableList>

// PASS — slider accepts click on track as well as drag
<SliderTrack onClick={handleTrackClick} onPointerDown={startDrag}>
  <SliderThumb onPointerDown={startThumbDrag} />
</SliderTrack>

// PASS — kanban card with context menu alternative
<KanbanCard
  onDrop={moveCard}
  contextMenu={
    <Menu>
      {columns.map(col => (
        <MenuItem key={col.id} onClick={() => moveCard(card.id, col.id)}>
          Move to {col.name}
        </MenuItem>
      ))}
    </Menu>
  }
/>
```

---

## Applicable Techniques

**Sufficient:**
- **G219** — Ensuring that an alternative is available for dragging movements that operate on content.

**Failures:**
- **F108** — Failure to provide a single-pointer method that does not require a dragging movement.

---

## How to Apply This Skill

### Quick Audit Checklist

- [ ] Every drag-to-reorder interface has up/down/left/right buttons or a menu alternative.
- [ ] Every drag-to-move (kanban, file manager) has a click/tap menu alternative.
- [ ] Range sliders respond to click on the track (not just drag of the thumb).
- [ ] Map and diagram pan-by-drag has directional button controls.
- [ ] Color pickers with drag-to-select hue/saturation accept click-to-select at the same location.
- [ ] Drag-to-draw selection tools offer a click-two-corners alternative.
- [ ] Drag-to-scroll carousels have Previous/Next buttons.
- [ ] No drag interaction is the sole method for any functionality.

---

## Power Platform / React Specific Guidance

### dnd-kit (Recommended for React Drag-and-Drop)

```tsx
import { useSortable } from '@dnd-kit/sortable';

// Always pair sortable items with accessible keyboard/button controls
function SortableItem({ id, label, index, total, onMoveUp, onMoveDown }) {
  const { attributes, listeners, setNodeRef, transform } = useSortable({ id });

  return (
    <div ref={setNodeRef} {...attributes}>
      <span {...listeners}>{label}</span>  {/* drag handle */}
      <button
        onClick={onMoveUp}
        disabled={index === 0}
        aria-label={`Move ${label} up`}
      >↑</button>
      <button
        onClick={onMoveDown}
        disabled={index === total - 1}
        aria-label={`Move ${label} down`}
      >↓</button>
    </div>
  );
}
```

### Fluent UI Slider

Fluent UI's `Slider` component handles click-on-track by default, satisfying the non-drag alternative requirement for range controls.

```tsx
// PASS — Fluent Slider accepts click on track as value selection
<Slider min={0} max={100} value={val} onChange={(_, d) => setVal(d.value)} />
```

### Custom Range / Scrubber

```tsx
// Add click handler to the track element
<div
  className="slider-track"
  onPointerDown={startDrag}
  onClick={(e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = (e.clientX - rect.left) / rect.width;
    setValue(Math.round(ratio * max));
  }}
>
  <div className="slider-thumb" style={{ left: `${(value / max) * 100}%` }} />
</div>
```

### Power Apps Canvas Apps

Canvas Apps do not expose native drag APIs. Draggable PCF components must include accessible button alternatives. For built-in Gallery controls used as drag interfaces, consult Power Platform accessibility guidance and add adjacent controls.

### Power Pages / SharePoint Web Parts

For lists with drag-to-reorder (e.g., SharePoint document library): supplement with sort controls or move-to menu options in the item action bar.

---

## Related Criteria

- **2.5.1 Pointer Gestures (A)** — Path-based and multipoint gestures need single-pointer alternatives.
- **2.5.2 Pointer Cancellation (A)** — Drag operations should revert when dropped outside valid targets.
- **2.1.1 Keyboard (A)** — All functionality (including drag targets) must also be keyboard operable.
- **2.5.5 Target Size Enhanced (AAA)** — Drop targets should be large enough for accurate activation.
