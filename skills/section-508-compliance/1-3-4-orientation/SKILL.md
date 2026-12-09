---
name: 1-3-4-orientation
description: Content does not restrict its view and operation to a single display orientation (portrait or landscape) unless a specific orientation is essential.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# WCAG 2.2 — Success Criterion 1.3.4: Orientation (Level AA)

## What This Criterion Requires

Content must **not** be locked to a single display orientation — either portrait or landscape — unless that specific orientation is **essential** to the content's function.

Users must be able to view and operate content in whichever orientation their device is in, including when the device is physically fixed and cannot be rotated.

---

## Intent

Some users — particularly wheelchair users with tablet/phone mounts — cannot physically rotate their device. If an application locks to one orientation, those users may be completely blocked from accessing content.

This criterion targets **author-level** orientation locking (CSS, JavaScript, manifest settings), not device-level OS orientation locks set by the user intentionally.

---

## Essential Exceptions

Orientation restrictions are permitted only when the specific orientation is functionally necessary:

| App / Content Type | Reason Landscape Is Essential |
|---|---|
| Bank check capture | Check dimensions require landscape framing |
| Piano / music keyboard app | Key sizing requires landscape width |
| Projector / slideshow | Output device is fixed landscape |
| VR / XR content | Immersive experience requires fixed orientation |

If your orientation lock does **not** fit one of these categories, it fails this criterion.

---

## Benefits

- **Wheelchair / mobility device users** with fixed-mounted screens can access content without physical device rotation.
- **Low-vision users** can choose the orientation that gives them the largest text size or most readable layout.
- **Users in bed or lying down** can use portrait or landscape depending on their position.

---

## Pass / Fail Examples

### Failures

| Scenario | Failure |
|---|---|
| App forces landscape, shows "Please rotate your device" message | F97 + F100 |
| CSS `@media` query hides all content in portrait mode | F97 |
| `screen.orientation.lock('landscape')` called unconditionally | F97 |
| Web app manifest sets `"orientation": "portrait"` for a general-purpose app | F97 |

### Passes

| Scenario | Why It Passes |
|---|---|
| Video streaming site plays content in both orientations | No restriction |
| Messaging app reflows layout for portrait and landscape | Responsive design |
| Banking app locks to landscape **only** for the check-capture screen | Essential exception scoped to one screen |
| eReader adjusts columns/font size per orientation | Flexible layout |

---

## Applicable Techniques

**Sufficient:**
- **G214** — Provide controls that allow access to all content regardless of orientation (if an orientation-specific view is needed, provide an alternative path).

**Failures to eliminate:**
- **F97** — Locking orientation via CSS, JS, or app manifest to portrait or landscape exclusively.
- **F100** — Displaying a message that instructs the user to rotate their device (implies content is inaccessible in the current orientation).

**Test Rule:**
- Verify page orientation is not restricted using CSS `transform` or JS `screen.orientation.lock()`.

---

## How to Apply This Skill

When reviewing a Power Platform app, PCF component, or React web app:

1. **Search for orientation locks** — CSS media queries that hide/disable content, JS orientation lock calls, or manifest orientation settings.
2. **Check for "rotate device" messages** — any UI that instructs users to change orientation is a failure signal.
3. **If an orientation lock exists**, confirm it meets an essential exception and is scoped as narrowly as possible (single screen, not the whole app).
4. **Test in both orientations** — open DevTools device emulator and toggle portrait/landscape; all content and controls must remain operable.

### Quick Audit Checklist

- [ ] No `screen.orientation.lock()` called unconditionally or app-wide.
- [ ] No web app manifest `"orientation"` field set to `"portrait"` or `"landscape"` for general content.
- [ ] No CSS that hides the entire page body in one orientation (e.g., `@media (orientation: portrait) { body { display: none; } }`).
- [ ] No "Please rotate your device" message displayed to users.
- [ ] All interactive controls are reachable and usable in both portrait and landscape.
- [ ] Any orientation lock is scoped to a single essential-use screen, not the entire app.

---

## Power Platform / React Specific Guidance

### CSS — What to Avoid

```css
/* FAIL — hides content entirely in portrait */
@media (orientation: portrait) {
  body { display: none; }
}

/* FAIL — blocks interaction in landscape */
@media (orientation: landscape) {
  .app-container { pointer-events: none; visibility: hidden; }
}
```

```css
/* PASS — responsive reflow without hiding content */
@media (orientation: portrait) {
  .dashboard { flex-direction: column; }
}
@media (orientation: landscape) {
  .dashboard { flex-direction: row; }
}
```

### JavaScript — What to Avoid

```ts
// FAIL — unconditional app-wide lock
screen.orientation.lock('portrait').catch(() => {});

// PASS — scoped to an essential-use screen, released on exit
async function openCheckCapture() {
  await screen.orientation.lock('landscape');
  // ... check capture logic ...
}
function closeCheckCapture() {
  screen.orientation.unlock();
}
```

### Web App Manifest — What to Avoid

```json
// FAIL — locks entire PWA to one orientation
{
  "orientation": "portrait"
}

// PASS — allow any orientation
{
  "orientation": "any"
}
```

### Power Apps Canvas Apps

- Canvas apps render in the orientation the device/browser reports. Do not use conditional visibility formulas that hide all content based on `App.Width < App.Height` (portrait check) without providing equivalent content in both states.
- If using a tablet layout app, enable **Scale to fit** and test in both orientations in the preview.

### PCF Components

- PCF components must respond to container resize events. Use `updateView` to reflow layout when dimensions change — never assume a fixed width/height ratio that would break in one orientation.

---

## Related Criteria

- **1.3.3 Sensory Characteristics** — Instructions must not rely solely on orientation-based language ("the button below", "the panel on the right").
- **1.4.4 Resize Text** — Content must remain operable when text is resized; orientation-aware layouts should not break text reflow.
- **2.1.1 Keyboard** — All functionality available regardless of orientation must also be keyboard accessible.
