---
name: 1-4-2-audio-control-test-plan
description: Unit test plan for WCAG 2.2 SC 1.4.2 Audio Control — verify that any audio playing automatically for more than 3 seconds has a mechanism to pause, stop, or independently reduce volume. Level A.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# Unit Test Plan — SC 1.4.2: Audio Control (Level A)

## Test Objective

If any audio plays automatically for more than 3 seconds when a page loads, the user must have a keyboard-accessible mechanism to pause or stop it, or to reduce its volume independently of the system volume. Failure to provide this control prevents screen reader users from hearing their assistive technology over the auto-playing audio.

## Skill Reference

→ [`skills/section-508-compliance/1-4-2-audio-control/SKILL.md`](../section-508-compliance/1-4-2-audio-control/SKILL.md)

## Prerequisites

| Item | Requirement |
|---|---|
| Application state | Deployed to test environment; all audio-capable pages accessible including dashboards, landing pages, and media-rich portal pages |
| Tools — Automated | axe-core 4.x (`no-autoplay-audio` rule) |
| Tools — Screen Reader | NVDA + Firefox (Windows); VoiceOver + Safari (macOS/iOS) — used to verify audio interferes with AT before control is activated |
| Tools — Visual | Browser DevTools (Network tab to detect audio/video resource loads); Chrome Media panel |
| Test data | All pages that may contain embedded audio, video with audio tracks, background music, notification sounds, or media players |

---

## Test Cases

### TC-1: No Audio Auto-Plays for More Than 3 Seconds Without a Stop/Pause Control

**Method:** Automated + Manual
**Platform:** All / Power Pages / Canvas App

**Steps:**
1. Load the page with browser audio unmuted; immediately start a timer.
2. Listen for any audio that begins playing automatically within the first 3 seconds of page load.
3. Run axe-core with `no-autoplay-audio` rule enabled; review violations.
4. If audio is detected playing beyond 3 seconds, verify a keyboard-accessible pause or stop control appears at or near the top of the page (reachable within one or two Tab keypresses from page load).
5. Activate NVDA; confirm the auto-playing audio does not drown out the screen reader announcements before the user can reach the stop control.

**Pass Criteria:**
- No audio auto-plays beyond 3 seconds, OR a keyboard-accessible stop/pause control is present and reachable before the audio begins to interfere with assistive technology.

**Fail Criteria:**
- Audio plays automatically for more than 3 seconds with no stop/pause mechanism.
- axe reports a `no-autoplay-audio` violation.
- A stop control exists but is only mouse-accessible (no keyboard focus path).

---

### TC-2: Volume Control Is Independent of System Volume

**Method:** Manual
**Platform:** All / Power Pages / PCF

**Steps:**
1. Locate any embedded audio or video player that auto-plays or can be started by the user.
2. Verify the player exposes a volume slider or mute button that controls the media volume independently — without requiring changes to the OS/system volume.
3. Test the volume control with keyboard only: Tab to the volume slider or mute button; confirm it is focusable and operable via keyboard.
4. Reduce volume to zero via the in-page control; verify system volume remains unchanged (checked via system tray or OS volume indicator).

**Pass Criteria:**
- In-page volume control adjusts audio volume without affecting system volume.
- Volume control is keyboard-accessible (focusable, operable via arrow keys or Enter/Space).

**Fail Criteria:**
- No in-page volume control is provided — only the OS system volume can control the audio.
- Volume slider is present but only mouse-operable; no keyboard interaction is possible.

---

### TC-3: Auto-Playing Video With Audio Track Provides Pause/Stop Control

**Method:** Automated + Manual
**Platform:** All / Power Pages / PCF

**Steps:**
1. Identify any `<video>` elements with the `autoplay` attribute and an audio track.
2. Run axe-core with `no-autoplay-audio` enabled; note violations on video elements.
3. Verify the video player has visible pause and stop controls reachable via keyboard (native HTML5 controls or a custom accessible player).
4. Confirm the video does not use `autoplay` combined with audio unless `muted` is also set (muted autoplay is acceptable).
5. If `muted` is set, verify the user can unmute but is not forced to hear audio on page load.

**Pass Criteria:**
- `<video autoplay>` elements either include `muted` attribute, or a keyboard-accessible pause control is present and reachable within the first two Tab stops.

**Fail Criteria:**
- `<video autoplay>` without `muted` and without a keyboard-accessible pause control.
- axe reports `no-autoplay-audio` on a video element.

---

### TC-4: Notification and Alert Sounds Are Controllable

**Method:** Manual
**Platform:** Canvas App / PCF / Model-Driven

**Steps:**
1. Identify any application sounds triggered by events: record save confirmations, error alerts, notification pings, chat message sounds.
2. Verify a user preference or settings panel exists to disable notification sounds independently.
3. Test that disabling notification sounds in settings persists across page navigations and sessions.
4. Confirm that if a sound plays, it does not loop and does not exceed 3 seconds without a stop mechanism.

**Pass Criteria:**
- Notification sounds can be disabled via application settings.
- No notification sound loops beyond 3 seconds without a stop mechanism.

**Fail Criteria:**
- Notification sounds loop indefinitely with no application-level control to disable them.
- Sound settings exist but do not persist between sessions.

---

### TC-5: Screen Reader Announcements Are Not Masked by Auto-Playing Audio

**Method:** Screen Reader — Functional
**Platform:** All / Power Pages

**Steps:**
1. Activate NVDA with browser audio enabled.
2. Load a page with auto-playing audio (if present); allow both NVDA and the page audio to play simultaneously.
3. Attempt to read the page title and first focusable element via NVDA.
4. Verify NVDA speech is audible and intelligible over the page audio.
5. Locate and activate the audio stop/pause control using keyboard only; confirm NVDA can be heard clearly after stopping the audio.

**Pass Criteria:**
- Either no audio auto-plays (so NVDA is never masked), or the stop control is reachable and NVDA announces it clearly before the user is required to navigate the full page.

**Fail Criteria:**
- Auto-playing audio at high volume drowns out NVDA speech and the stop control is not the first or second Tab stop from page load.

---

## Automated Test Pattern

```tsx
// axe-core automated scan — 1.4.2 Audio Control
import { axe, toHaveNoViolations } from 'jest-axe';
import { render } from '@testing-library/react';
import { MediaPage } from './MediaPage';

expect.extend(toHaveNoViolations);

it('passes axe no-autoplay-audio check (1.4.2)', async () => {
  const { container } = render(<MediaPage />);
  const results = await axe(container, {
    rules: {
      'no-autoplay-audio': { enabled: true },
    },
  });
  expect(results).toHaveNoViolations();
});

it('video elements with autoplay are muted by default', () => {
  const { container } = render(<MediaPage />);
  const autoplayVideos = container.querySelectorAll('video[autoplay]');
  autoplayVideos.forEach((video) => {
    // autoplay without muted is only acceptable if a pause control is provided
    // Here we assert the safest implementation: muted autoplay
    expect((video as HTMLVideoElement).muted).toBe(true);
  });
});

it('audio elements do not have autoplay without a corresponding control', () => {
  const { container } = render(<MediaPage />);
  const autoplayAudio = container.querySelectorAll('audio[autoplay]');
  // If autoplay audio exists, a stop/pause control must be present
  if (autoplayAudio.length > 0) {
    const pauseControl = container.querySelector('[aria-label*="pause"], [aria-label*="stop"]');
    expect(pauseControl).not.toBeNull();
  }
});
```

---

## Acceptance Criteria Summary

| TC ID | Title | Method | Pass | Fail |
|---|---|---|---|---|
| TC-1 | No Audio Auto-Plays > 3s Without Stop/Pause Control | Automated + Manual | [ ] | [ ] |
| TC-2 | Volume Control Is Independent of System Volume | Manual | [ ] | [ ] |
| TC-3 | Auto-Playing Video With Audio Provides Pause/Stop | Automated + Manual | [ ] | [ ] |
| TC-4 | Notification and Alert Sounds Are Controllable | Manual | [ ] | [ ] |
| TC-5 | Screen Reader Announcements Not Masked by Audio | Screen Reader | [ ] | [ ] |

---

## Common Failure Patterns — Power Platform

- **Canvas Apps:** Canvas App `Audio` controls can be set to auto-play; verify the `AutoStart` property is `false` unless a keyboard-accessible stop control is added as the first focusable element on the screen.
- **Model-Driven / Power Pages:** Embedded YouTube, Vimeo, or SharePoint video iframes may use `autoplay=1` query parameters; review all embedded media `src` URLs and replace with `autoplay=0` or add `muted` parameter.
- **PCF / React:** Custom PCF media player components may not implement keyboard-accessible transport controls; verify the Fluent UI `MediaPlayer` or equivalent exposes keyboard-accessible pause and volume controls.

---

## Remediation on Failure

- Remove `autoplay` from `<audio>` and `<video>` elements, or add `muted` to video autoplay (technique G60) — muted video autoplay does not violate this criterion.
- If audio must auto-play, add a visible and keyboard-accessible "Pause audio" or "Stop audio" button as the first focusable element on the page, before any other navigation (technique G170).
- Provide an in-page volume control in all media players that allows users to reduce audio volume independently of the operating system (technique G171).
- For Canvas Apps, set `AutoStart = false` on all Audio controls and provide a play button as the primary interaction model.
