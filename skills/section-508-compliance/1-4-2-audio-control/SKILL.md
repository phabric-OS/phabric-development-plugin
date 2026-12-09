---
name: 1-4-2-audio-control
description: If any audio plays automatically for more than 3 seconds, a mechanism must be available to pause, stop, or control its volume independently from system volume.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# WCAG 2.2 — Success Criterion 1.4.2: Audio Control (Level A)

## What This Criterion Requires

If audio plays **automatically** on a page and lasts **more than 3 seconds**, the user must have at least one of:

1. A mechanism to **pause or stop** the audio, OR
2. A mechanism to **control the audio volume independently** from the system volume.

The W3C strongly recommends avoiding auto-playing audio entirely and using user-initiated playback instead.

---

## Intent

Screen reader users hear synthesized speech through the same audio output as the page. Auto-playing background audio drowns out the screen reader, making the page effectively unusable without muting the entire system — which would also silence the AT.

---

## Benefits

| User Group | How They Benefit |
|---|---|
| Screen reader users | Can hear synthesized speech without competing audio |
| Hard of hearing (using amplified system volume) | Can silence background audio without affecting their AT volume |
| Cognitive / attention disabilities | Removes distracting audio that breaks focus |
| All users | Control over unexpected audio |

---

## Pass / Fail Examples

### Failures

| Scenario | Why It Fails |
|---|---|
| Background music auto-plays on page load with no controls | No pause/stop/volume mechanism |
| HTML5 `<audio autoplay>` with no `controls` attribute | Auto-play with no user control |
| Video with audio auto-plays > 3 seconds, no mute button visible | No volume/stop control |
| Audio stops after exactly 3 seconds — but plays again on loop | Effectively continuous auto-play |

### Passes

| Scenario | Why It Passes |
|---|---|
| Audio auto-plays but stops within 3 seconds and does not loop | Under time threshold |
| Page has a prominent "Stop audio" link near the top | Pause/stop mechanism present |
| Audio player has visible play/pause and volume controls | Controls present |
| Audio only plays when the user explicitly clicks Play | User-initiated, not auto-play |

---

## Applicable Techniques

**Sufficient:**
- Auto-stop audio within 3 seconds (G60).
- Place a control to pause/stop audio prominently near the top of the page (G170).
- Play audio only on user request — no autoplay (G171).

**Failures:**
- `<audio>` or `<video>` with `autoplay` attribute and no accessible control mechanism.
- Auto-playing media lasting over 3 seconds without pause/stop/volume control.

---

## How to Apply This Skill

1. **Identify all auto-playing media** — `<audio autoplay>`, `<video autoplay>`, JavaScript-initiated playback on page load.
2. **Check duration** — if it exceeds 3 seconds and loops, it must have controls.
3. **Verify control accessibility** — pause/stop/volume controls must be keyboard-accessible and screen-reader-announced.
4. **Preferred fix** — remove `autoplay` and require user action to start playback.

### Quick Audit Checklist

- [ ] No `autoplay` attribute on `<audio>` or `<video>` elements for content > 3 seconds.
- [ ] No JavaScript `audio.play()` called on page load for content > 3 seconds without controls.
- [ ] If auto-play exists, a pause/stop button is present near the top of the page.
- [ ] Volume control is accessible independently from system volume.
- [ ] All audio/video controls are keyboard-focusable and labeled for screen readers.
- [ ] Auto-playing sounds that stop within 3 seconds do not loop.

---

## Power Platform / React Specific Guidance

### HTML Audio Element

```html
<!-- FAIL — auto-plays with no controls -->
<audio autoplay src="background.mp3"></audio>

<!-- PASS — user-initiated only -->
<audio controls src="background.mp3"></audio>

<!-- PASS — auto-plays but provides accessible stop control -->
<audio id="bg-audio" autoplay src="background.mp3"></audio>
<button onclick="document.getElementById('bg-audio').pause()">
  Stop background audio
</button>
```

### React Media Component

```tsx
// FAIL
<audio autoPlay src="/audio/intro.mp3" />

// PASS — user-initiated
const AudioPlayer = () => {
  const audioRef = useRef<HTMLAudioElement>(null);
  return (
    <>
      <audio ref={audioRef} src="/audio/intro.mp3" />
      <button onClick={() => audioRef.current?.play()}>Play intro</button>
      <button onClick={() => audioRef.current?.pause()}>Pause</button>
    </>
  );
};
```

### Power Apps Canvas Apps

- Canvas Apps do not natively support auto-playing audio on load in a compliant way.
- Use the **Audio** control with `AutoStart = false` and provide visible Play/Pause buttons.
- Never set `AutoStart = true` on an Audio control unless audio stops within 3 seconds.

### Power Pages

- Avoid embedding auto-playing `<audio>` or `<video>` in Power Pages templates.
- If a background video is used for aesthetics, mute it (`muted` attribute) — muted video does not trigger this criterion.
- Provide a visible, keyboard-accessible pause button using JavaScript if auto-play is required.

```html
<!-- Power Pages — muted background video is exempt -->
<video autoplay muted loop playsinline aria-hidden="true">
  <source src="hero-bg.mp4" type="video/mp4" />
</video>
```

---

## Related Criteria

- **1.4.7 Low or No Background Audio (AAA)** — Extends audio control to prerecorded speech content with background sound requirements.
- **2.1.1 Keyboard** — All audio controls must be keyboard operable.
- **4.1.2 Name, Role, Value** — Audio control buttons must have accessible names.
