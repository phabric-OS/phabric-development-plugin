---
name: 3-1-5-reading-level
description: Text requiring reading ability beyond lower secondary education level must have a supplemental accessible version. Level AAA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# WCAG 2.2 — Success Criterion 3.1.5: Reading Level (Level AAA)

## What This Criterion Requires

After removing proper names and titles, if text requires reading ability **beyond lower secondary education level** (approximately 7–9 years of schooling, ages 12–15), then **supplemental content** must be available to aid comprehension.

| Text Level | Requirement |
|---|---|
| Lower secondary education level or below | No supplemental content needed |
| Above lower secondary education level | Supplemental content **required** |
| Proper names and titles | **Excluded** from readability assessment |

> **UNESCO standard:** "Lower secondary education" corresponds to Grades 6–9 in the US system, approximately a 6th–9th grade reading level.

---

## Intent

Complex text — medical, legal, technical, or academic — creates a barrier for people with reading disabilities (e.g., dyslexia), cognitive disabilities, and users who are not fluent in the page language. This criterion does not require simplifying all content; it requires providing an **alternative** when complexity exceeds lower secondary level, so no user is excluded by readability alone.

---

## Benefits

| User Group | How They Benefit |
|---|---|
| Reading disabilities (dyslexia) | Plain-language or audio alternative removes decoding barrier |
| Cognitive / intellectual disabilities | Simplified summaries reduce cognitive load |
| Non-native speakers | Lower reading level or audio version improves comprehension |
| Low literacy users | Visual aids and plain summaries make content actionable |
| Screen reader users | Audio versions eliminate reliance on reading fluency |

---

## Pass / Fail Examples

### Failures

```
❌ A legal terms-of-service page written at a post-graduate reading level
   with no plain-language summary or audio alternative.

❌ A medical research abstract with dense clinical terminology and no
   patient-friendly summary or supplemental explanation.

❌ A government regulation page at a 14th-grade reading level with no
   simplified or audio version provided.
```

### Passes

```
✅ A medical website publishes a "Patient Summary" section alongside each
   research article, written at a 7th-grade reading level.

✅ A legal service provides an audio recording explaining contract terms
   in plain language alongside the formal contract text.

✅ A government agency provides visual infographics and a plain-language
   summary alongside complex regulatory documents.

✅ An insurance company rewrites policy documents to a 6th-grade reading
   level — no supplemental content needed because the threshold is not exceeded.
```

---

## Applicable Techniques

**Sufficient:**
- **G86** — Providing a text summary that can be understood by people with lower secondary education reading ability.
- **G103** — Providing visual illustrations, pictures, and symbols to help explain ideas, events, and processes.
- **G79** — Providing a spoken version of the text (audio recording or TTS).
- **G153** — Making the text easier to read (rewriting to lower the reading level directly).
- **G160** — Providing sign language versions of information, ideas, and processes.

> No advisory techniques or failure techniques are defined for this criterion.

---

## How to Apply This Skill

### Quick Audit Checklist

- [ ] Reading level of all significant text blocks has been assessed (Flesch-Kincaid, Gunning Fog, SMOG, or educator review).
- [ ] Proper names and titles are excluded from the readability calculation.
- [ ] For multilingual pages, each language constituting ≥5% of content is assessed separately.
- [ ] Text exceeding lower secondary level has at least one supplemental mechanism:
  - [ ] Plain-language summary
  - [ ] Audio version
  - [ ] Visual illustrations / infographics
  - [ ] Sign language version
- [ ] Supplemental content is as prominent and easy to find as the primary content.

---

## Measuring Reading Level

### Readability Formulas

| Formula | Best For | Output |
|---|---|---|
| **Flesch-Kincaid Grade Level** | English prose | US school grade (target: ≤9) |
| **Flesch Reading Ease** | English prose | Score 0–100 (target: ≥60) |
| **Gunning Fog Index** | Business/technical text | Grade level (target: ≤9) |
| **SMOG Index** | Health/medical text | Grade level (target: ≤8) |
| **Coleman-Liau** | General prose | Grade level (target: ≤9) |

> **Target:** Lower secondary = approximately Grade 6–9 / Flesch-Kincaid ≤9.0.

### Tools

- **Hemingway Editor** — hemingwayapp.com — highlights complex sentences and passive voice.
- **Readable.com** — multi-formula scoring with improvement suggestions.
- **Microsoft Word** — Tools → Spelling & Grammar → Readability Statistics (Flesch-Kincaid built in).
- **Plain Language Guidelines** — plainlanguage.gov (US federal standard).

---

## Power Platform / React Specific Guidance

### Plain Language Summary Pattern

```tsx
interface ReadingLevelSupportProps {
  complexContent: React.ReactNode;
  plainSummary: React.ReactNode;
  summaryLabel?: string;
}

// PASS — complex content with accessible plain-language summary
const ReadingLevelSupport = ({
  complexContent,
  plainSummary,
  summaryLabel = 'Plain Language Summary',
}: ReadingLevelSupportProps) => (
  <article>
    <section aria-label={summaryLabel}>
      <h2>{summaryLabel}</h2>
      {plainSummary}
    </section>
    <section aria-label="Full Text">
      <h2>Full Text</h2>
      {complexContent}
    </section>
  </article>
);
```

### Audio Alternative Pattern

```tsx
// PASS — audio version available alongside complex text
const AudioSupported = ({ audioSrc, transcript, children }: {
  audioSrc: string;
  transcript: string;
  children: React.ReactNode;
}) => (
  <div>
    <div aria-label="Audio version available">
      <audio controls aria-label="Audio version of this content">
        <source src={audioSrc} type="audio/mpeg" />
        <a href={audioSrc}>Download audio version</a>
      </audio>
      <details>
        <summary>Audio transcript</summary>
        <p>{transcript}</p>
      </details>
    </div>
    {children}
  </div>
);
```

### Power Pages CMS Integration

For content-managed pages, store both a `full_text` and `plain_summary` field in Dataverse. Render both with clear labels:

```html
{% if entity.cr123_plain_summary %}
<section class="plain-summary" aria-label="Plain language summary">
  <h2>In Plain Language</h2>
  {{ entity.cr123_plain_summary }}
</section>
{% endif %}
<section aria-label="Full document">
  {{ entity.cr123_full_text }}
</section>
```

### Power Apps Canvas Apps

For apps displaying complex policy or legal content:
1. Add a **"Simplified View" toggle** that swaps complex text for a plain-language version stored in a separate Dataverse field.
2. Provide a link to an accessible web version where audio and visual supplements are available.

---

## Supplemental Content Options — Comparison

| Mechanism | Best For | Effort |
|---|---|---|
| Plain-language rewrite (G153) | All audiences; removes the problem entirely | High — requires rewriting |
| Text summary (G86) | Long documents, legal, medical | Medium — parallel summary |
| Visual illustrations (G103) | Process explanations, step-by-step | Medium — design effort |
| Audio recording (G79) | Users with reading disabilities | Medium — recording + transcript |
| Sign language video (G160) | Deaf users with limited literacy | High — production cost |

---

## Related Criteria

- **3.1.3 Unusual Words (AAA)** — Definitions for jargon that contribute to high reading difficulty.
- **3.1.4 Abbreviations (AAA)** — Expanded forms reduce reading complexity.
- **1.4.8 Visual Presentation (AAA)** — Line length and spacing also affect readability.
