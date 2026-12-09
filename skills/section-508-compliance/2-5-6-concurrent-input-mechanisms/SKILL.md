---
name: 2-5-6-concurrent-input-mechanisms
description: Web content must not restrict users to a single input modality; users must be able to switch between keyboard, mouse, touch, and speech at any time. Level AAA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# WCAG 2.2 — Success Criterion 2.5.6: Concurrent Input Mechanisms (Level AAA)

## What This Criterion Requires

Web content must **not restrict** the use of input modalities available on a platform, except where restriction is:
- **Essential** to the function (e.g., a typing-tutor app that teaches keyboard skills), OR
- **Required for security** (e.g., hardware token interaction), OR
- **Required to respect user settings** (e.g., OS accessibility mode restricting input).

Users must be able to **switch between input methods at any time** — mouse, keyboard, touch, stylus, speech — without the page blocking or ignoring an input type.

---

## Intent

Modern devices support multiple input methods simultaneously. A user may start navigating with a keyboard, then reach out and touch the screen, then switch to voice commands. Content that detects one input type and locks out others creates barriers — particularly for users who need to switch modalities based on fatigue, task type, or environmental circumstance.

**What IS allowed:**
- An application that teaches keyboard typing restricting mouse input during a typing exercise (essential).
- A biometric prompt accepting only a specific sensor (security essential).

**What is NOT allowed:**
- Touch-only app on a touch-capable laptop that ignores a connected keyboard.
- Page that disables mouse when it detects touch capability.
- Interface that stops working when a user switches from mouse to keyboard mid-task.

---

## Benefits

| User Group | How They Benefit |
|---|---|
| Mobility impairments | Switch between mouse/keyboard/switch access based on fatigue |
| Power users | Use keyboard for speed, mouse for occasional precision tasks |
| Adaptive technology users | Voice + mouse, eye-gaze + keyboard combos all work |
| Situational disabilities | One hand occupied — switch to alternative input method |
| Touch + keyboard device users | Full functionality across all available inputs |

---

## Examples

| Scenario | Expected Behavior |
|---|---|
| User opens menu with mouse, navigates with arrow keys | Both inputs work without conflict |
| Touch laptop user types with keyboard, taps with finger | Both work concurrently |
| Speech user switches to mouse mid-task | Content accepts the switch seamlessly |
| Keyboard user connects a touch monitor | Touch immediately works without page reload |

---

## Pass / Fail Examples

### Failures (F98)

```tsx
// FAIL — locks interaction to touch only on touch device
if ('ontouchstart' in window) {
  // disable all mouse/keyboard event listeners
  document.removeEventListener('keydown', handleKey);
  document.removeEventListener('mousedown', handleMouse);
}

// FAIL — only registers touch events on touchscreen device
element.addEventListener('touchstart', handler);
// No corresponding pointerdown / mousedown / keydown registered
```

### Passes

```tsx
// PASS — input-agnostic: fires regardless of pointer type
element.addEventListener('click', handler);       // works for mouse, touch, keyboard Enter
element.addEventListener('focus', handleFocus);   // works for all input types
element.addEventListener('blur', handleBlur);

// PASS — register both pointer and keyboard handlers concurrently
element.addEventListener('pointerdown', handlePointer);
element.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') handleActivation();
});

// PASS — use pointer events (covers mouse, touch, stylus uniformly)
element.addEventListener('pointerup', handleActivation);
```

---

## Applicable Techniques

**Sufficient:**
- Using high-level, input-agnostic event handlers (`focus`, `blur`, `click`) in JavaScript.
- Registering event handlers for **both keyboard and pointer inputs** simultaneously rather than detecting device type and restricting.

**Failures:**
- **F98** — Limiting interactions to touch-only on touchscreen devices (or any equivalent single-modality lock-in).

---

## How to Apply This Skill

### Quick Audit Checklist

- [ ] No code detects input modality (touch vs. mouse vs. keyboard) and then **removes** handlers for other modality types.
- [ ] All interactive controls respond to `click`, `keydown` (Enter/Space), and pointer events.
- [ ] Touch-detection logic (e.g., `'ontouchstart' in window`) does not disable keyboard or mouse listeners.
- [ ] No UI state is set that permanently hides controls based on detected input type.
- [ ] Switching input method mid-task (e.g., keyboard → mouse) does not reset or break the interaction.
- [ ] Feature detects for pointer support still leave keyboard handlers active.

---

## Power Platform / React Specific Guidance

### Preferred: Use Pointer Events (Input-Agnostic)

```tsx
// Pointer events cover mouse, touch, and stylus uniformly
<div
  onPointerDown={handleStart}
  onPointerUp={handleEnd}
  onKeyDown={(e) => { if (e.key === 'Enter') handleEnd(); }}
  role="button"
  tabIndex={0}
>
  Activate
</div>
```

### Avoid Device-Type Branching That Removes Handlers

```tsx
// FAIL — removes keyboard access on touch devices
useEffect(() => {
  if (isTouchDevice()) {
    registerTouchHandlers();
    // keyboard handlers never registered
  } else {
    registerKeyboardHandlers();
  }
}, []);

// PASS — register all handlers always
useEffect(() => {
  registerTouchHandlers();
  registerKeyboardHandlers();
  registerMouseHandlers();
}, []);
```

### Fluent UI

Fluent UI components handle concurrent input natively — keyboard, mouse, and touch all work on `Button`, `Menu`, `Dialog`, etc. Avoid custom overrides that patch out event types.

### Custom Drag-and-Drop (React DnD / dnd-kit)

Ensure the library you use supports pointer events (not touch-only or mouse-only APIs). `dnd-kit` uses Pointer Events API by default — preferred. Add keyboard sensor explicitly:

```tsx
import { useSensor, useSensors, PointerSensor, KeyboardSensor } from '@dnd-kit/core';

const sensors = useSensors(
  useSensor(PointerSensor),       // mouse + touch + stylus
  useSensor(KeyboardSensor),      // keyboard users
);
```

### Power Apps Canvas Apps

Canvas Apps route all input through their internal engine. Multi-modal input is controlled at the platform level. PCF controls should use Pointer Events rather than touch-specific or mouse-specific APIs.

### Power Pages / Custom JavaScript

Audit all `addEventListener` calls. If code paths branch on `'ontouchstart' in window` or similar, ensure branching adds handlers rather than substituting them:

```js
// FAIL
if (touchDevice) {
  el.addEventListener('touchstart', handler);
} else {
  el.addEventListener('mousedown', handler);
}

// PASS
el.addEventListener('pointerdown', handler);  // covers both
el.addEventListener('keydown', (e) => e.key === 'Enter' && handler());
```

---

## Related Criteria

- **2.1.1 Keyboard (A)** — All functionality must be operable via keyboard; 2.5.6 ensures keyboard is not blocked when other inputs are present.
- **2.5.1 Pointer Gestures (A)** — Pointer gesture alternatives must exist alongside gesture support.
- **2.5.4 Motion Actuation (A)** — Motion input must have UI alternatives; must not restrict other inputs.
