---
name: 3-1-6-pronunciation
description: A mechanism must be available to identify the specific pronunciation of words where meaning is ambiguous without knowing how they are pronounced. Level AAA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# WCAG 2.2 — Success Criterion 3.1.6: Pronunciation (Level AAA)

## What This Criterion Requires

When the **meaning of a word is ambiguous without knowing its pronunciation**, a **mechanism must be available** to identify that pronunciation.

| Scenario | Requirement |
|---|---|
| Heteronyms (same spelling, different pronunciation and meaning) | Provide pronunciation mechanism |
| Characters with multiple valid pronunciations (kanji, etc.) | Provide pronunciation mechanism |
| Words where pronunciation clarifies context-critical meaning | Provide pronunciation mechanism |
| Words with unambiguous, single-pronunciation meaning | No mechanism required |

> **Classic English example:** "lead" (to guide, rhymes with "feed") vs. "lead" (the metal, rhymes with "bed"). Same spelling, different pronunciation, different meaning.

---

## Intent

Users who are blind, have low vision, or have reading disabilities rely on text-to-speech output. If a word has multiple valid pronunciations with different meanings, the wrong pronunciation — chosen by an uninformed TTS engine — communicates the wrong meaning. This criterion ensures users can always determine the intended pronunciation when it is meaning-critical.

This criterion is particularly important for:
- **Japanese** — kanji characters that have multiple readings (on'yomi vs. kun'yomi).
- **English** — heteronyms like "wound", "minute", "read", "live", "lead".
- **Any language** — where diacritical marks indicate pronunciation affecting meaning.

---

## Benefits

| User Group | How They Benefit |
|---|---|
| Blind users / screen reader users | Correct pronunciation communicated, not guessed by TTS |
| Reading / decoding disabilities | Pronunciation guidance resolves ambiguity directly |
| Cognitive disabilities | Context clarified without requiring inference |
| Non-native speakers | Pronunciation models aid language comprehension |
| Users of logographic scripts | Ruby annotations clarify character readings |

---

## Pass / Fail Examples

### Failures

```html
<!-- FAIL — "lead" ambiguous; TTS may mispronounce, changing meaning -->
<p>The pipes were made of lead and the contractor was told to lead the team.</p>

<!-- FAIL — "read" past/present tense ambiguous for TTS -->
<p>I read the report yesterday; you should read it too.</p>

<!-- FAIL — Japanese kanji with multiple readings, no ruby annotation -->
<p>日本語の発音</p>
```

### Passes

```html
<!-- PASS — pronunciation immediately following the word -->
<p>
  The pipes were made of lead (/lɛd/, the metal) and the contractor was told
  to lead (/liːd/, to guide) the team.
</p>

<!-- PASS — link to pronunciation resource -->
<p>
  The pipes were made of
  <a href="/pronunciation#lead-metal">lead</a>
  and the contractor was told to
  <a href="/pronunciation#lead-verb">lead</a> the team.
</p>

<!-- PASS — ruby annotation for Japanese kanji -->
<ruby>
  日本語
  <rt>にほんご</rt>
</ruby>

<!-- PASS — diacritical marks clarifying pronunciation -->
<p>The résumé was submitted; please résumé work after lunch.</p>
```

---

## Applicable Techniques

**Sufficient:**
- **G120** — Providing the pronunciation immediately following the word (IPA, respelling, or phonetic notation).
- **G121** — Linking to a pronunciation resource (audio clip, phonetic page, dictionary entry).
- **G62** — Providing a glossary that includes pronunciation information.
- **G163** — Using standard diacritical marks that can be turned off (e.g., via a user preference or separate stylesheet).
- **H62** — Using the `<ruby>` element to provide pronunciation for characters in languages that use them (Japanese, Chinese, Korean).

---

## How to Apply This Skill

### Quick Audit Checklist

- [ ] Identify all heteronyms and ambiguous-pronunciation words on the page.
- [ ] For each ambiguous word, a pronunciation mechanism is present (inline, linked, or via glossary).
- [ ] For languages using logographic scripts (Japanese, Chinese), `<ruby>` annotations are provided where pronunciation is meaning-critical.
- [ ] Diacritical marks used for pronunciation are standard and consistent.
- [ ] Pronunciation links/audio clips are keyboard accessible.
- [ ] Glossary entries include phonetic pronunciation (IPA or respelling) where applicable.

---

## Power Platform / React Specific Guidance

### Ruby Annotation (Japanese / CJK)

```tsx
// PASS — ruby element for kanji pronunciation
const RubyText = ({ base, reading }: { base: string; reading: string }) => (
  <ruby>
    {base}
    <rt>{reading}</rt>
  </ruby>
);

// Usage
<p>
  <RubyText base="日本語" reading="にほんご" />
  を話します。
</p>
```

### Inline Pronunciation Pattern

```tsx
// PASS — phonetic pronunciation immediately after ambiguous word
const WordWithPronunciation = ({ word, phonetic, meaning }: {
  word: string;
  phonetic: string;
  meaning: string;
}) => (
  <>
    {word}
    <span
      aria-label={`pronounced ${phonetic}, meaning ${meaning}`}
      title={`/${phonetic}/ — ${meaning}`}
      style={{ fontSize: '0.75em', color: '#666', marginLeft: '0.25em' }}
    >
      ({phonetic})
    </span>
  </>
);

// Usage
<p>
  The metal <WordWithPronunciation word="lead" phonetic="lɛd" meaning="a heavy metal" />
  {' '}and the verb <WordWithPronunciation word="lead" phonetic="liːd" meaning="to guide" />.
</p>
```

### Audio Pronunciation Link

```tsx
// PASS — link to audio clip for pronunciation
const PronunciationLink = ({ word, audioSrc, phonetic }: {
  word: string;
  audioSrc: string;
  phonetic: string;
}) => (
  <span>
    {word}
    {' '}
    <a
      href={audioSrc}
      aria-label={`Pronunciation of "${word}": ${phonetic}`}
      title={`Hear pronunciation: /${phonetic}/`}
    >
      🔊 <span className="sr-only">Pronunciation</span>
    </a>
  </span>
);
```

### Glossary with Pronunciation (Fluent UI Dialog)

```tsx
import { Dialog, DialogTrigger, DialogSurface, DialogBody } from '@fluentui/react-components';

// PASS — glossary entry shows word, phonetic, and audio
const GlossaryEntry = ({ term, phonetic, definition, audioSrc }: {
  term: string;
  phonetic: string;
  definition: string;
  audioSrc?: string;
}) => (
  <DialogTrigger disableButtonEnhancement>
    <button className="glossary-term">{term}</button>
  </DialogTrigger>
  // DialogSurface with phonetic + definition content
);
```

### Power Pages

Store pronunciation data (phonetic spelling, audio file URL) in a Dataverse glossary table and inject via Liquid:

```html
{% assign word_data = entities['cr123_glossary'] | where: 'cr123_term', 'lead' | first %}
<span>
  lead
  {% if word_data %}
    <a href="{{ word_data.cr123_audio_url }}" aria-label="Hear pronunciation of lead">
      🔊
    </a>
    <span class="phonetic">/{{ word_data.cr123_phonetic }}/</span>
  {% endif %}
</span>
```

### Power Apps Canvas Apps

Canvas Apps cannot render `<ruby>` elements or audio inline. Mitigate by:
1. Providing a **Pronunciation Guide screen** in the app navigation.
2. Using an **information icon (ⓘ)** next to ambiguous labels that opens a pronunciation modal.
3. For Japanese/CJK content, consider rendering the pronunciation via a PCF component that outputs proper `<ruby>` HTML.

---

## Phonetic Notation Reference

| System | Used For | Example |
|---|---|---|
| **IPA** (International Phonetic Alphabet) | Precise, multilingual | /liːd/, /lɛd/ |
| **Respelling** | General audience | lee-d, led |
| **Ruby** (`<rt>`) | CJK / logographic scripts | にほんご over 日本語 |
| **Diacritics** | Romance languages, academic | résumé, naïve |
| **Audio clip** | Any language | .mp3 / .ogg pronunciation |

---

## Related Criteria

- **3.1.1 Language of Page (A)** — Correct language declaration helps TTS choose the right pronunciation engine.
- **3.1.2 Language of Parts (AA)** — Per-passage language marking also guides pronunciation.
- **3.1.3 Unusual Words (AAA)** — Definitions for specialized terms that may also have pronunciation issues.
- **3.1.4 Abbreviations (AAA)** — Abbreviations often have ambiguous pronunciation (e.g., "SQL": "sequel" vs. "ess-queue-ell").
