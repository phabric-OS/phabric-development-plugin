---
name: 2-5-1-pointer-gestures
description: All functionality using multipoint or path-based gestures can also be operated with a single pointer without a path-based gesture. Level A.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# WCAG 2.2 — Success Criterion 2.5.1: Pointer Gestures (Level A)

## What This Criterion Requires

All functionality that uses **multipoint** or **path-based gestures** must also be operable with a **single pointer** without requiring a path-based gesture — unless the gesture is essential.

| Gesture Type | Definition | Example |
|---|---|---|
| Path-based gesture | Movement path matters (not just start/end) | Swipe, flick, drawing a shape |
| Multipoint gesture | Multiple simultaneous touch points required | Pinch-to-zoom, two-finger scroll |

> **Note:** Dragging (where only start and end points matter, not the path) is **not** covered here — that falls under SC 2.5.7.

---

## Intent

Users who cannot perform complex gestures precisely — including those using head pointers, eye-gaze systems, switch access, or styluses — must still be able to operate all functionality. Single-pointer alternatives (tap, click) remove the requirement for fine motor coordination.

---

## Benefits

| User Group | How They Benefit |
|---|---|
| Head pointer / eye-gaze users | Cannot pinch or swipe — need button alternatives |
| Motor impairments | Cannot reliably trace a path — single-point tap works |
| Single-finger / one-handed users | Multipoint gestures are impossible |
| Unfamiliar gesture users | Button controls are universally understood |

---

## Examples

### Map Interface
```
❌ Pinch-only zoom → ✅ Pinch zoom + Plus/Minus buttons
```

### Carousel / Slider
```
❌ Swipe-only navigation → ✅ Swipe + Previous/Next buttons
```

---

## Pass / Fail Examples

### Failures (F105)

```tsx
// FAIL — swipe gesture with no button alternative
<Carousel onSwipeLeft={goNext} onSwipeRight={goPrev} />

// FAIL — pinch-only zoom, no zoom controls
<Map onPinchZoom={zoom} />
```

### Passes

```tsx
// PASS — swipe supported AND buttons provided
<Carousel
  onSwipeLeft={goNext}
  onSwipeRight={goPrev}
  controls={<><PrevButton onClick={goPrev} /><NextButton onClick={goNext} /></>}
/>

// PASS — pinch zoom AND button controls
<Map onPinchZoom={zoom}>
  <ZoomInButton onClick={() => zoom(+1)} />
  <ZoomOutButton onClick={() => zoom(-1)} />
</Map>
```

---

## Applicable Techniques

**Sufficient:**
- **G215** — Providing controls to achieve the same result as path-based or multipoint gestures.
- **G216** — Providing single-point activation for a control slider (e.g., click-on-track moves thumb).

**Failures:**
- **F105** — Providing functionality only via a path-based gesture with no simple pointer alternative.

---

## How to Apply This Skill

### Quick Audit Checklist

- [ ] Every swipe/flick gesture has a tap/click button alternative.
- [ ] Every pinch/spread gesture has +/- or equivalent button controls.
- [ ] Every path-traced gesture (shape drawing, signature) has a non-path alternative or is marked essential.
- [ ] Drag-and-drop interactions are reviewed under **SC 2.5.7** (not this criterion).
- [ ] No gesture is the only means of reaching or activating any function.

---

## Power Platform / React Specific Guidance

### Fluent UI Carousel / Pivot

```tsx
// PASS — Fluent Pivot provides tab-click navigation; no swipe-only dependency
<Pivot>
  <PivotItem headerText="Tab 1">...</PivotItem>
  <PivotItem headerText="Tab 2">...</PivotItem>
</Pivot>
```

### Custom Touch Carousels

```tsx
// FAIL — swipe-only
<div onTouchStart={handleStart} onTouchEnd={handleSwipe}>{slides}</div>

// PASS — add visible button controls
<div>
  <button onClick={goPrev} aria-label="Previous slide">‹</button>
  <div onTouchStart={handleStart} onTouchEnd={handleSwipe}>{slides}</div>
  <button onClick={goNext} aria-label="Next slide">›</button>
</div>
```

### Map / Diagram Components

```tsx
// PASS — map with zoom buttons alongside pinch support
<MapContainer>
  <TileLayer />
  <ZoomControl position="bottomright" />  {/* Leaflet built-in — passes */}
</MapContainer>
```

### Power Apps Canvas Apps

Canvas Apps render in a scaled WebView. Touch gestures on canvas controls should always pair with tap-accessible on-screen buttons. Document any gesture-only control in the accessibility conformance report.

### Power Pages / PCF Components

For PCF controls using gesture libraries (Hammer.js, etc.), wrap gesture-only handlers with button equivalents exposed to all pointer types.

---

## Related Criteria

- **2.5.7 Dragging Movements (AA)** — Covers drag operations specifically (start/end only, no path requirement).
- **2.1.1 Keyboard (A)** — All functionality must also be keyboard operable.
- **2.5.4 Motion Actuation (A)** — Device-motion gestures (tilt, shake) need alternatives too.
