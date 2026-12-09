---
name: 2-5-4-motion-actuation
description: Functionality triggered by device or user motion must have a UI alternative and the motion response must be disableable to prevent accidental actuation. Level A.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# WCAG 2.2 — Success Criterion 2.5.4: Motion Actuation (Level A)

## What This Criterion Requires

Any functionality triggered by **device motion** (tilt, shake, rotation) or **user motion** (gestures toward a camera) must:

1. **Also be operable via a UI component** (button, control), AND
2. **Allow the motion response to be disabled** — to prevent accidental actuation from tremors or involuntary movement.

**Exceptions** apply when:
- The motion is used through an **accessibility-supported interface** (e.g., the OS already handles it accessibly).
- The motion is **essential** to the function (e.g., a pedometer that counts steps via accelerometer).

---

## Intent

Users with motor disabilities — including tremors, spasticity, or devices mounted in fixed positions — cannot perform intentional device motion and may trigger motion-based features accidentally. Requiring a UI alternative and a disable option gives all users equal access without accidental activation.

**What is NOT covered:**
- Geolocation-based movement (walking triggers map updates)
- Keyboard or mouse operation
- Standard touchscreen interaction
- Assistive technology use

---

## Benefits

| User Group | How They Benefit |
|---|---|
| Tremor / spasticity | Disable motion response to prevent accidental triggers |
| Fixed-mount device users | Cannot tilt/shake — need UI controls |
| Motor impairments | Cannot perform deliberate device motion reliably |
| Situational limitations | Hand occupied, device on a stand — UI fallback works |

---

## Examples

| Motion Feature | Compliant Alternative |
|---|---|
| Shake to Undo | Settings toggle to disable shake + Undo button in UI |
| Tilt to scroll | Arrow buttons / scrollbar also scroll |
| Tilt to pan photo | On-screen directional controls also pan |
| Camera gesture navigation | On-screen navigation buttons also work |

---

## Pass / Fail Examples

### Failures

**F106 — Motion actuation cannot be disabled**

```tsx
// FAIL — shake-to-undo wired to DeviceMotionEvent with no disable option
useEffect(() => {
  window.addEventListener('devicemotion', handleShake);
  return () => window.removeEventListener('devicemotion', handleShake);
}, []);
// No settings toggle to turn this off
```

**Disabling system-level motion features**

```tsx
// FAIL — overrides OS "Reduce Motion" or disables browser motion APIs
// that users rely on to suppress motion entirely
```

### Passes

```tsx
// PASS — shake to undo with UI undo button AND disable setting
const { motionEnabled } = useSettings();

useEffect(() => {
  if (!motionEnabled) return;
  window.addEventListener('devicemotion', handleShake);
  return () => window.removeEventListener('devicemotion', handleShake);
}, [motionEnabled]);

// Undo also available via button
<button onClick={undoLastAction}>Undo</button>

// Settings panel
<Toggle
  label="Shake to Undo"
  checked={motionEnabled}
  onChange={setMotionEnabled}
/>
```

```tsx
// PASS — tilt-to-pan with directional button fallback
<PhotoViewer
  onDeviceTilt={pan}        // motion input
  onDirectionalPress={pan}  // button input
/>
<DirectionalPad onPress={pan} />
```

---

## Applicable Techniques

**Sufficient:**
- **G213** — Provide conventional controls AND an application setting to disable motion-activated input.
- Hooking into system-level motion preferences (e.g., `prefers-reduced-motion` for visual, OS accessibility settings for sensor motion).

**Failures:**
- **F106** — Motion actuation cannot be disabled by the user.
- Disabling or overriding system-level motion-deactivation features.

---

## How to Apply This Skill

### Quick Audit Checklist

- [ ] Every `devicemotion`, `deviceorientation`, or camera-gesture event handler has a UI control that performs the same action.
- [ ] A settings toggle (in-app or OS-level hook) allows the user to disable motion actuation entirely.
- [ ] The app does not suppress or override the OS "Reduce Motion" / accessibility motion settings.
- [ ] Motion-essential features (pedometer, level tool) are documented and justified in the accessibility conformance report.
- [ ] Disable state persists across sessions (stored in user preferences, not reset on reload).

---

## Power Platform / React Specific Guidance

### Detecting and Respecting Reduce Motion

```tsx
// Use CSS media query as a baseline
@media (prefers-reduced-motion: reduce) {
  /* disable motion-driven animations */
}

// In JS — hook into the media query
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
```

### In-App Motion Settings Pattern

```tsx
// settings context
const SettingsContext = createContext({ motionEnabled: true, setMotionEnabled: () => {} });

// Usage in motion-aware component
const { motionEnabled } = useSettings();

useEffect(() => {
  if (!motionEnabled) return;
  const handler = (e: DeviceMotionEvent) => processMotion(e);
  window.addEventListener('devicemotion', handler);
  return () => window.removeEventListener('devicemotion', handler);
}, [motionEnabled]);
```

### Fluent UI Settings Toggle

```tsx
<Toggle
  label="Enable shake to undo"
  checked={settings.motionEnabled}
  onChange={(_, checked) => settings.setMotionEnabled(checked)}
  aria-describedby="motion-desc"
/>
<Text id="motion-desc" variant="small">
  Disable if device movement causes unintended actions.
</Text>
```

### Power Apps Canvas Apps

Canvas Apps do not expose `DeviceMotion` APIs directly. If a PCF control uses device motion, it must include an in-control toggle and a UI alternative. Document sensor-dependent features in the app's accessibility statement.

### Power Pages

If custom JavaScript on a Power Page uses `devicemotion` or `deviceorientation`:
1. Add a visible on-page settings control to disable.
2. Persist the preference in a cookie or `localStorage`.
3. Provide equivalent button/link UI for all motion-triggered actions.

---

## Related Criteria

- **2.5.1 Pointer Gestures (A)** — Multipoint / path gestures need single-pointer alternatives.
- **2.1.1 Keyboard (A)** — All functionality must be keyboard operable.
- **1.4.13 Content on Hover or Focus (AA)** — Persistent, dismissable, hoverable content.
- **2.3.3 Animation from Interactions (AAA)** — Disabling motion-triggered animation.
