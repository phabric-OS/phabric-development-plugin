---
name: 2-5-7-dragging-movements-test-plan
description: Unit test plan for WCAG 2.2 SC 2.5.7 Dragging Movements — verify all drag functionality can be achieved with a single pointer without dragging. Level AA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# Unit Test Plan — SC 2.5.7: Dragging Movements (Level AA)

## Test Objective

Verify that every feature requiring a dragging movement (sustained click-and-move or touch-and-slide) also provides a single-pointer non-drag alternative — such as buttons, menus, or click-to-place mechanisms — so users who have difficulty performing precise dragging motions can access equivalent functionality.

## Skill Reference

→ [`skills/section-508-compliance/2-5-7-dragging-movements/SKILL.md`](../section-508-compliance/2-5-7-dragging-movements/SKILL.md)

## Prerequisites

| Item | Requirement |
|---|---|
| Application state | Deployed with all drag-enabled features active: sortable lists, resizable panels, file drop zones, kanban boards, slider controls |
| Tools — Automated | None direct — feature audit and interaction testing required |
| Tools — Screen Reader | NVDA or JAWS for verifying keyboard alternative accessibility |
| Tools — Visual | Browser DevTools; keyboard-only navigation session |
| Test data | Page with drag-to-reorder list; page with resizable split panels; file upload with drag-and-drop zone; kanban board with card movement; range slider control |

---

## Test Cases

### TC-1: Drag-to-Reorder List Has Up/Down Button Alternative

**Method:** Manual  
**Platform:** PCF / Canvas App / Power Pages

**Steps:**
1. Load a page with a drag-to-reorder list (e.g., ordered task list, priority queue).
2. Identify whether up/down arrow buttons, a numerical position input, or a context menu "Move to" option exists for each list item.
3. Using only single clicks (no drag), reorder at least 3 items using the alternative mechanism.
4. Verify the new order is applied and persisted.

**Pass Criteria:**
- Items can be reordered to any position using only single-pointer click interactions without dragging.
- The alternative mechanism provides full ordering capability (not just increment/decrement of one position).

**Fail Criteria:**
- No alternative to drag exists for reordering.
- Up/down buttons exist but are only accessible on hover, requiring a hover state before single-pointer interaction.

---

### TC-2: Drag-to-Resize Panels Have Size Input or Toggle Alternative

**Method:** Manual  
**Platform:** PCF / Model-Driven / React App Shell

**Steps:**
1. Load a page with resizable split panels (e.g., a main content area and a sidebar with a draggable divider).
2. Identify whether a non-drag resize alternative exists: preset size buttons ("25% / 50% / 75%"), a numeric width input, or a toggle to collapse/expand the panel.
3. Test resizing the panel using only the alternative controls (no drag on the divider).
4. Verify the panel resizes to the expected dimensions.

**Pass Criteria:**
- Panel size can be changed using single-pointer interactions without dragging the resize handle.

**Fail Criteria:**
- The only way to resize is by clicking and dragging the panel divider handle.
- A collapse button exists but there is no way to set intermediate sizes without dragging.

---

### TC-3: File Drag-and-Drop Zone Has Browse Button Alternative

**Method:** Manual  
**Platform:** Power Pages / PCF / Canvas App

**Steps:**
1. Load a page with a file upload drop zone ("Drag files here or click to browse").
2. Verify a visible "Browse files" or "Choose file" button is present in or adjacent to the drop zone.
3. Click/tap the browse button and select a file using the OS file picker dialog.
4. Verify the selected file is attached without using drag-and-drop.

**Pass Criteria:**
- A "Browse" or "Choose file" button is present and functional as an alternative to drag-and-drop.
- File attachment succeeds via the button-based alternative.

**Fail Criteria:**
- File drop zone exists but has no browse button; dragging is the only upload method.
- Browse button is present but non-functional (event listener missing or disabled).

---

### TC-4: Kanban Card Drag-to-Move Has "Move to" Menu Alternative

**Method:** Manual  
**Platform:** PCF Kanban / Power Pages / Model-Driven

**Steps:**
1. Load a kanban board with draggable cards.
2. For a specific card, identify whether a right-click context menu, ellipsis action menu, or "Move to column" button provides a drag alternative.
3. Using only the alternative mechanism (no drag), move a card from one column to another.
4. Verify the card appears in the destination column.

**Pass Criteria:**
- Cards can be moved between columns using a single-pointer menu or button interaction without dragging.

**Fail Criteria:**
- Drag is the only way to move cards between columns; no menu or button alternative exists.
- A "Move" option exists but only in a keyboard-accessible context menu not triggered by single pointer.

---

### TC-5: Range Slider Has Numeric Input Alternative

**Method:** Manual  
**Platform:** All / PCF / Power Pages / Canvas App

**Steps:**
1. Load a page with a range slider control.
2. Identify whether a numeric input field, up/down spinner buttons, or a text entry accepting the value is provided alongside the slider.
3. Enter a specific value using the numeric input without touching the slider thumb.
4. Verify the slider moves to the entered value and the form reflects the correct value.

**Pass Criteria:**
- Slider value can be set precisely using a numeric input or spinner without dragging the thumb.

**Fail Criteria:**
- Only the slider drag mechanism sets the value; no numeric alternative exists.
- Numeric input exists but is read-only and only reflects the slider's drag position.

---

## Automated Test Pattern

```tsx
// SC 2.5.7 — Dragging alternative: verify non-drag controls exist
import { render, screen, fireEvent } from '@testing-library/react';
import { SortableList } from './SortableList';
import { FileUploadZone } from './FileUploadZone';

it('sortable list renders move-up and move-down buttons', () => {
  render(<SortableList items={['Task A', 'Task B', 'Task C']} />);
  expect(screen.getAllByRole('button', { name: /move up/i }).length).toBeGreaterThan(0);
  expect(screen.getAllByRole('button', { name: /move down/i }).length).toBeGreaterThan(0);
});

it('file upload zone has a browse button alternative', () => {
  render(<FileUploadZone onUpload={() => {}} />);
  const browseButton = screen.getByRole('button', { name: /browse|choose file/i });
  expect(browseButton).toBeInTheDocument();
  expect(browseButton).not.toBeDisabled();
});

it('range slider has an associated numeric input', () => {
  render(<RangeSliderWithInput min={0} max={100} defaultValue={50} />);
  const numericInput = screen.getByRole('spinbutton');
  expect(numericInput).toBeInTheDocument();
  fireEvent.change(numericInput, { target: { value: '75' } });
  expect(numericInput).toHaveValue(75);
});
```

---

## Acceptance Criteria Summary

| TC ID | Title | Method | Pass | Fail |
|---|---|---|---|---|
| TC-1 | Drag-to-Reorder List Has Button Alternative | Manual | [ ] | [ ] |
| TC-2 | Drag-to-Resize Panels Have Size Alternative | Manual | [ ] | [ ] |
| TC-3 | File Drop Zone Has Browse Button Alternative | Manual | [ ] | [ ] |
| TC-4 | Kanban Card Drag Has Move-to-Menu Alternative | Manual | [ ] | [ ] |
| TC-5 | Range Slider Has Numeric Input Alternative | Manual | [ ] | [ ] |

---

## Common Failure Patterns — Power Platform

- **Canvas Apps:** Canvas App gallery controls support swipe/drag navigation without any button-based paging alternative. Add explicit Previous/Next buttons to all swipeable galleries and enable `AccessibleLabel` on navigation buttons.
- **Model-Driven / Power Pages:** Power Apps drag-and-drop file attachment components (e.g., the Notes control's attachment zone) expose a drag-only interface in some configurations. Verify the "Browse" button is enabled in the component's control settings.
- **PCF / React:** PCF drag-and-drop components built on `@dnd-kit` or `react-beautiful-dnd` often implement keyboard DnD but not single-pointer button alternatives. Add a "Move" context menu or up/down buttons that invoke the library's programmatic move API (`arrayMove`, `reorder`) without a drag interaction.

---

## Remediation on Failure

- For sortable lists, add move-up/move-down buttons to each list item that programmatically call the reorder function; ensure boundary handling (top item has no move-up, bottom item has no move-down, or buttons are disabled at boundaries) (Technique G219).
- For file upload drop zones, ensure `<input type="file">` with a visible `<label>` or `<button>` is always rendered alongside the drop zone; never rely solely on the drag-and-drop target (Technique G219).
- For kanban boards, implement a "Move to" action in the card's context/action menu that presents destination column options as clickable items (Technique G219).
- For range sliders, pair every `<input type="range">` with a companion `<input type="number">` that two-way binds to the slider value; include min/max/step constraints on the number input (Technique G219).
