---
name: 1-4-7-low-or-no-background-audio-test-plan
description: Unit test plan for WCAG 2.2 SC 1.4.7 Low or No Background Audio — verify prerecorded speech audio has no background audio, or background is 20 dB quieter than speech, or can be turned off. Level AAA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# Unit Test Plan — SC 1.4.7: Low or No Background Audio (Level AAA)

## Test Objective

Prerecorded audio content that primarily contains speech must either contain no background audio, have background audio at least 20 dB quieter than the foreground speech, or provide a control to turn off background audio. This ensures users with hearing impairments and auditory processing difficulties can perceive speech content without interference.

## Skill Reference

→ [`skills/section-508-compliance/1-4-7-low-or-no-background-audio/SKILL.md`](../section-508-compliance/1-4-7-low-or-no-background-audio/SKILL.md)

## Prerequisites

| Item | Requirement |
|---|---|
| Application state | Deployed to test environment with all prerecorded audio and video content accessible |
| Tools — Automated | None — manual audio review and level measurement required |
| Tools — Screen Reader | Not required for this criterion |
| Tools — Visual | Audacity (free audio editor for waveform and dB level analysis); browser DevTools Network tab to identify audio/video assets |
| Test data | All prerecorded audio files, instructional videos with narration, training content, recorded webinars, demo videos, and any media where speech is the primary content |

---

## Test Cases

### TC-1: Prerecorded Speech Audio Has No Background Music or Noise

**Method:** Manual — Audio Review
**Platform:** All / Power Pages / Canvas App

**Steps:**
1. Identify all prerecorded audio and video files where speech is the primary content.
2. Open each audio/video in Audacity or a comparable audio editor.
3. Inspect the waveform: if a continuous music or ambient noise layer is visible beneath the speech waveform, a dB analysis is required.
4. Listen to the audio with headphones; identify any background audio that plays simultaneously with the primary speech track.
5. If no background audio is present, record the finding as a pass.

**Pass Criteria:**
- Prerecorded speech audio contains no background audio (music, ambient noise, sound effects running simultaneously with speech).

**Fail Criteria:**
- Background music runs continuously under a narrated instructional video with no way to turn it off.
- Ambient office noise or music is audible at a comparable volume to the speech in a recorded presentation.

---

### TC-2: Background Audio Is at Least 20 dB Quieter Than Speech

**Method:** Manual — Audacity Level Analysis
**Platform:** All / Power Pages

**Steps:**
1. For audio files where background audio is present, open the file in Audacity.
2. Select a 2-second segment of speech-only content; use Effects > Analyze > Contrast to measure the average RMS level of the speech.
3. Select a 2-second segment where only background audio is present (between speech); measure the average RMS level.
4. Calculate the difference in dB; verify the background is at least 20 dB lower than the speech (a 20 dB difference means the background is 10 times quieter in perceived loudness).
5. If the content cannot be easily measured, flag for an audio engineering review.

**Pass Criteria:**
- Background audio is ≥ 20 dB below the foreground speech level throughout the recording.

**Fail Criteria:**
- Background music measured at -12 dBFS while speech is at -18 dBFS — background is only 6 dB quieter, well below the 20 dB requirement.
- Background audio fluctuates and occasionally comes within 10 dB of the speech level.

---

### TC-3: Background Audio Turn-Off Control Is Keyboard-Accessible

**Method:** Manual — Functional Test
**Platform:** All / Power Pages / PCF

**Steps:**
1. For media players that include a background audio layer with speech content, verify a "Turn off background audio" or "Music off" control is present in the player UI.
2. Tab to the control using keyboard only; verify it receives focus and is activatable via Enter or Space.
3. Activate the control; verify background audio is silenced while speech continues to play.
4. Verify the background audio state persists when rewinding or restarting the media.

**Pass Criteria:**
- A keyboard-accessible background audio toggle is present and functional.
- Background audio remains off after activating the control, even when media is rewound.

**Fail Criteria:**
- Background audio toggle is present but not keyboard-focusable.
- Background audio restarts on every media play action.

---

### TC-4: Recorded Webinars and Training Videos Are Reviewed Before Publication

**Method:** Manual — Editorial Review Process
**Platform:** Power Pages / SharePoint-integrated content

**Steps:**
1. Verify a pre-publication checklist exists for audio/video content that includes a background audio review step.
2. Audit a random sample of 5 recently published training videos or webinar recordings.
3. For each, confirm: no intrusive background audio, or if present, it meets the 20 dB threshold, or a background audio control is provided.
4. Confirm the content management workflow flags files for audio review before they go live.

**Pass Criteria:**
- A documented review process exists and is followed.
- All sampled audio/video files meet the criterion.

**Fail Criteria:**
- No editorial review process for background audio exists; files are published without review.
- Multiple sampled files have audible background music at comparable volume to speech.

---

### TC-5: Captions or Transcripts Are Available as an Alternative to Audio With Background Interference

**Method:** Manual — Content Review
**Platform:** All / Power Pages

**Steps:**
1. For any prerecorded speech content that cannot be re-recorded to remove background audio, verify a full text transcript or synchronized captions are provided.
2. Confirm captions accurately represent all spoken content.
3. Verify captions are keyboard-accessible within the media player.
4. Note: captions do not replace the audio requirement but provide an alternative path for users who cannot parse speech over background noise.

**Pass Criteria:**
- All prerecorded speech-primary content with background audio has accurate captions or a full text transcript.
- Captions are reachable via keyboard within the media player.

**Fail Criteria:**
- A training video with background music has no captions and no transcript.
- Auto-generated captions are provided but have not been reviewed for accuracy.

---

## Automated Test Pattern

```tsx
// jest — 1.4.7 Low or No Background Audio: structural checks only
// Full audio level analysis requires manual Audacity review — this test verifies
// media player components expose a background-audio control when the flag is set

import { render, screen } from '@testing-library/react';
import { MediaPlayer } from './MediaPlayer';

it('renders background audio toggle when backgroundAudio prop is true (1.4.7)', () => {
  render(
    <MediaPlayer
      src="/assets/training-module-1.mp3"
      hasBackgroundAudio={true}
      speechPrimary={true}
    />
  );
  // When background audio is present in speech-primary content,
  // a control to disable it must be rendered
  const bgAudioToggle = screen.queryByRole('button', { name: /background audio|music off|turn off background/i });
  expect(bgAudioToggle).not.toBeNull();
});

it('does not render background audio toggle when no background audio exists', () => {
  render(
    <MediaPlayer
      src="/assets/voiceover-only.mp3"
      hasBackgroundAudio={false}
      speechPrimary={true}
    />
  );
  const bgAudioToggle = screen.queryByRole('button', { name: /background audio|music off/i });
  // No background audio = no toggle needed
  expect(bgAudioToggle).toBeNull();
});
```

---

## Acceptance Criteria Summary

| TC ID | Title | Method | Pass | Fail |
|---|---|---|---|---|
| TC-1 | Speech Audio Has No Background Music or Noise | Manual — Audio Review | [ ] | [ ] |
| TC-2 | Background Audio Is ≥ 20 dB Quieter Than Speech | Manual — Audacity | [ ] | [ ] |
| TC-3 | Background Audio Turn-Off Control Is Keyboard-Accessible | Manual — Functional | [ ] | [ ] |
| TC-4 | Recorded Webinars/Training Reviewed Before Publication | Manual — Process Audit | [ ] | [ ] |
| TC-5 | Captions/Transcripts Available as Fallback | Manual — Content Review | [ ] | [ ] |

---

## Common Failure Patterns — Power Platform

- **Canvas Apps:** Canvas App audio resources embedded via the `Audio` control may include third-party audio files with background music; verify all audio assets before embedding and require clean speech-only audio from content producers.
- **Model-Driven / Power Pages:** SharePoint-integrated or YouTube-embedded training content frequently includes background music added by content creators who are unaware of the 20 dB requirement; implement an editorial checklist in the content workflow.
- **PCF / React:** Custom PCF media players that wrap YouTube or Vimeo iframes cannot control the audio mix of the source content; escalate to content owners to re-record or re-edit source files to meet the criterion.

---

## Remediation on Failure

- Re-record or re-edit audio content to remove background audio, or mix it to at least 20 dB below speech levels using a tool such as Audacity (technique G56).
- Add a keyboard-accessible background audio on/off toggle to media players that present speech content with unavoidable background audio (technique G56).
- Provide accurate full-text transcripts or synchronized captions for all prerecorded speech content so that users who cannot parse speech over background noise have an equivalent alternative (technique G69, G78).
- Note: SC 1.4.7 is AAA level — not required for Section 508 compliance. Treat as advisory unless AAA conformance is contractually required.
