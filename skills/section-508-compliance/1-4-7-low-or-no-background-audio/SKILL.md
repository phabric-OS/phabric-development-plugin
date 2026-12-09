---
name: 1-4-7-low-or-no-background-audio
description: Prerecorded audio-only content containing primarily speech has no background sounds, allows background audio to be turned off, or background sounds are at least 20 dB lower than the foreground speech. Level AAA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# WCAG 2.2 — Success Criterion 1.4.7: Low or No Background Audio (Level AAA)

## What This Criterion Requires

For **prerecorded audio-only content** where the primary content is **speech**, one of the following must be true:

1. There are **no background sounds**, OR
2. The background sounds can be **turned off** by the user, OR
3. Background sounds are **at least 20 decibels (dB) quieter** than the foreground speech (approximately 4× quieter in perceived loudness).

**Exceptions:**
- Audio CAPTCHAs and audio logos.
- Musical performances where background sound (music, ambiance) is the primary content.
- Vocalizations that are not primarily speech (singing, rapping).

---

## Intent

People who are hard of hearing struggle to separate speech from background noise. The 20 dB threshold is derived from assistive listening system research and hearing aid design — it represents the minimum separation needed for intelligibility. Unlike SC 1.4.2 (which covers auto-play), this criterion targets the **audio mixing quality** of speech recordings.

---

## Benefits

| User Group | How They Benefit |
|---|---|
| Hard of hearing | Sufficient SNR (signal-to-noise ratio) allows speech comprehension |
| Hearing aid users | Background noise at system volume competes with speech; lower background reduces interference |
| Cognitive disabilities | Clear audio without distractions improves comprehension |

---

## The 20 dB Rule

20 dB of separation means background audio is roughly **10× lower in amplitude** and perceived as approximately **4× quieter** than the foreground speech.

| Situation | Compliant? |
|---|---|
| Podcast with no background music | Yes — no background |
| Webinar recording with faint room noise below -20 dB relative to speech | Yes — within threshold |
| Training video with background music at -15 dB relative to voice | No — music too loud |
| Tutorial with background music that can be muted in a separate audio track | Yes — user can turn it off |
| Audio logo jingle at the start of a podcast | Exempt |

---

## Applicable Techniques

**Sufficient:**
- Mix audio files so non-speech background sounds are at least 20 dB lower than foreground speech.
- Provide a version of the audio with no background sounds.
- Provide separate audio tracks so users can disable background audio independently.

**No explicit failure codes** — violations are implied by any audio recording that fails the three conditions above.

---

## How to Apply This Skill

This criterion is Level AAA — apply it for full WCAG conformance or where the application includes audio training content, recorded announcements, or podcasts.

1. **Identify all prerecorded audio-only content** — podcasts, recorded announcements, training narrations.
2. **Check for background audio** — music beds, ambient noise, sound effects under speech.
3. **Measure levels** — use an audio editor (Audacity, Adobe Audition) to verify the speech track peaks and background track peaks differ by ≥ 20 dB.
4. **If mixing cannot be adjusted** — provide an alternative version with background audio removed, or provide separate audio track controls.

### Quick Audit Checklist

- [ ] All prerecorded speech-primary audio files are reviewed for background audio presence.
- [ ] Where background audio exists, the level difference is verified to be ≥ 20 dB below speech.
- [ ] If background audio cannot be reduced, a no-background version is provided.
- [ ] If background audio is on a separate track, user controls exist to disable it.
- [ ] Audio logos and musical performances are noted as exceptions and excluded from measurement.

---

## Power Platform / React Specific Guidance

### Audio Recording Standards

When producing narration or training audio for Power Platform apps or Power Pages:

- Record speech in a quiet environment or with noise reduction applied.
- If background music is added, keep it at least 20 dB below the speech peak level.
- Deliver two versions if possible: one with music bed, one voice-only — let the player choose.

### Audio Player with Track Toggle

```tsx
const DualTrackPlayer = () => {
  const [showMusic, setShowMusic] = useState(true);

  return (
    <div>
      <audio controls src={showMusic ? '/audio/with-music.mp3' : '/audio/voice-only.mp3'} />
      <label>
        <input
          type="checkbox"
          checked={showMusic}
          onChange={e => setShowMusic(e.target.checked)}
        />
        Include background music
      </label>
    </div>
  );
};
```

### Power Pages Embedded Audio

```html
<!-- Provide both versions and let users choose -->
<audio controls>
  <source src="/audio/narration-clean.mp3" type="audio/mpeg" />
  Your browser does not support audio playback.
</audio>
<p>
  <a href="/audio/narration-with-music.mp3">Download version with background music</a>
</p>
```

### Verifying Audio Levels (Audacity)

1. Open the audio file in Audacity.
2. Select the speech track — use **Analyze > Contrast** to measure average foreground RMS.
3. Select the background music section — measure its RMS.
4. Verify the difference is ≥ 20 dB.
5. If not, apply **Effect > Amplify** to reduce the background track.

---

## Related Criteria

- **1.4.2 Audio Control (A)** — Auto-playing audio must be stoppable; this criterion covers the audio quality of speech recordings.
- **1.2.1 Audio-only and Video-only (A)** — Prerecorded audio-only content must have a text transcript.
- **1.2.6 Sign Language (AAA)** — Prerecorded synchronized media must provide sign language interpretation.
