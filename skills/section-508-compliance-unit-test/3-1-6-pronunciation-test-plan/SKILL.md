---
name: 3-1-6-pronunciation-test-plan
description: Unit test plan for WCAG 2.2 SC 3.1.6 Pronunciation — verify a mechanism is available for identifying pronunciation of words where meaning is ambiguous without it. Level AAA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# Unit Test Plan — SC 3.1.6: Pronunciation (Level AAA)

## Test Objective

Verify that for any word whose meaning cannot be determined without knowing its specific pronunciation (e.g., heteronyms such as "wind", "lead", "tear", "bass"), a mechanism is available to identify the correct pronunciation — through IPA notation, phonetic spelling, ruby annotation, or an accessible audio link.

## Skill Reference

→ [`skills/section-508-compliance/3-1-6-pronunciation/SKILL.md`](../section-508-compliance/3-1-6-pronunciation/SKILL.md)

## Prerequisites

| Item | Requirement |
|---|---|
| Application state | Deployed to test environment with content containing ambiguous or industry-specific terms |
| Tools — Automated | axe-core 4.x (general scan); no direct axe rule for this criterion |
| Tools — Screen Reader | NVDA + Firefox or JAWS + Chrome (Windows); VoiceOver + Safari (macOS/iOS) |
| Tools — Visual | Browser DevTools; content inventory of heteronyms and ambiguous terms |
| Test data | Pages containing heteronyms, homographs, or industry terms with pronunciation-dependent meaning; IPA or phonetic notations; audio pronunciation links |

---

## Test Cases

### TC-1: Heteronyms Near Meaning-Critical Decision Points Have Pronunciation Mechanisms

**Method:** Manual / Content Review
**Platform:** Power Pages / documentation portals

**Steps:**
1. Compile an inventory of heteronyms and pronunciation-sensitive terms used in the page content (e.g., "wound" in a medical context, "lead" in an environmental report, "wind" in an energy portal).
2. For each term, verify context makes pronunciation unambiguous OR a pronunciation mechanism is present.
3. Check for phonetic spelling in parentheses, IPA notation, or a linked audio pronunciation.
4. Confirm the mechanism is visible in the rendered page, not only in metadata.

**Pass Criteria:**
- Each heteronym with pronunciation-dependent meaning has a pronunciation mechanism, or the surrounding context unambiguously disambiguates the pronunciation.

**Fail Criteria:**
- A heteronym appears where its meaning could be misunderstood, with no pronunciation mechanism.
- Pronunciation guidance is present in source comments or metadata only, not visible to the user.

---

### TC-2: IPA or Phonetic Notation Is Programmatically Associated

**Method:** Manual / Automated
**Platform:** Power Pages / PCF

**Steps:**
1. Locate any IPA or phonetic notation used on the page (e.g., `/wɪnd/` or `/waɪnd/`).
2. Verify that the notation is programmatically associated with the target word using `<ruby>`, `aria-describedby`, or an adjacent parenthetical within the same sentence or element.
3. Confirm the notation does not rely solely on visual placement to convey its association.

**Pass Criteria:**
- IPA/phonetic notation is in a programmatically related element (`<ruby>`, `aria-describedby`, or inline parenthetical).
- Screen reader announces both the word and its pronunciation notation.

**Fail Criteria:**
- IPA notation appears as a floating tooltip accessible only on hover.
- Notation is in a separate section of the page with no programmatic link to the word it annotates.

---

### TC-3: Audio Pronunciation Links Are Keyboard Accessible

**Method:** Manual / Keyboard Navigation
**Platform:** Power Pages / PCF

**Steps:**
1. Identify any audio pronunciation links (e.g., speaker icon buttons next to technical terms).
2. Navigate to the audio link using Tab key only.
3. Activate the audio using Enter or Space.
4. Verify the audio plays and announces the correct pronunciation.
5. Confirm the audio control has an accessible name (e.g., `aria-label="Pronounce: [word]"`).

**Pass Criteria:**
- Audio pronunciation link is reachable and activatable by keyboard.
- Audio control has a descriptive accessible name including the target word.
- Audio plays the correct pronunciation on activation.

**Fail Criteria:**
- Audio pronunciation is only triggered by mouse click.
- Audio button accessible name is generic (e.g., "Play" with no word reference).
- Audio does not play on keyboard activation.

---

### TC-4: ruby Annotation Renders and Is Accessible

**Method:** Manual / Automated
**Platform:** Power Pages / PCF / React

**Steps:**
1. Identify any `<ruby>` elements used for pronunciation annotation.
2. Verify the `<ruby>` structure: `<ruby>word<rt>pronunciation</rt></ruby>`.
3. Test with VoiceOver + Safari and NVDA + Firefox: navigate to the `<ruby>` element and confirm the screen reader announces both the base text and the ruby text (`<rt>`).
4. Visually confirm the ruby annotation is rendered correctly across Chrome, Firefox, and Safari.

**Pass Criteria:**
- `<ruby>` elements are correctly structured with `<rt>` children.
- Screen readers announce the base word and the ruby pronunciation annotation.
- Ruby annotation renders visually in all target browsers.

**Fail Criteria:**
- `<ruby>` is used but `<rt>` content is visually hidden or not announced by screen readers.
- Ruby renders broken or as inline text without visual distinction on any target browser.

---

### TC-5: Multilingual Portal Industry Terms Have Pronunciation Guidance

**Method:** Manual / Content Review
**Platform:** Power Pages (multilingual portals)

**Steps:**
1. Identify industry-specific terms in the portal content whose pronunciation differs significantly between language variants (e.g., English vs. en-AU, es vs. es-MX).
2. Verify each such term has a pronunciation mechanism appropriate to the language variant in use.
3. Confirm pronunciation guidance switches correctly when the user changes portal language.

**Pass Criteria:**
- Pronunciation mechanisms match the active portal language variant.
- Changing portal language updates pronunciation guidance to the correct variant.

**Fail Criteria:**
- Pronunciation guidance uses English IPA for Spanish-language portal content.
- Pronunciation mechanisms are static HTML not updated on language switch.

---

## Automated Test Pattern

```tsx
// jest-dom check — SC 3.1.6 Pronunciation
import { render, screen } from '@testing-library/react';
import PronunciationTerm from './PronunciationTerm';

describe('SC 3.1.6 — Pronunciation', () => {
  it('renders ruby annotation with rt element for heteronym', () => {
    const { container } = render(
      <PronunciationTerm word="wind" phonetic="wɪnd" meaning="moving air" />
    );
    const ruby = container.querySelector('ruby');
    const rt = container.querySelector('rt');
    expect(ruby).toBeInTheDocument();
    expect(rt).toHaveTextContent('wɪnd');
  });

  it('audio pronunciation button has accessible name including the word', () => {
    render(<PronunciationTerm word="lead" phonetic="lɛd" meaning="metal element" useAudio />);
    const audioBtn = screen.getByRole('button', { name: /pronounce.*lead/i });
    expect(audioBtn).toBeInTheDocument();
  });

  it('IPA notation is linked to word via aria-describedby', () => {
    const { container } = render(
      <PronunciationTerm word="tear" phonetic="tɪr" meaning="drop from eye" useAriaDescribedBy />
    );
    const wordEl = container.querySelector('[aria-describedby]');
    const notationId = wordEl?.getAttribute('aria-describedby');
    const notationEl = container.querySelector(`#${notationId}`);
    expect(notationEl).toHaveTextContent('tɪr');
  });
});
```

---

## Acceptance Criteria Summary

| TC ID | Title | Method | Pass | Fail |
|---|---|---|---|---|
| TC-1 | Heteronyms Near Decision Points Have Pronunciation Mechanisms | Manual/Content Review | [ ] | [ ] |
| TC-2 | IPA/Phonetic Notation Is Programmatically Associated | Manual/Automated | [ ] | [ ] |
| TC-3 | Audio Pronunciation Links Are Keyboard Accessible | Manual/Keyboard | [ ] | [ ] |
| TC-4 | ruby Annotation Renders and Is Accessible | Manual/Automated | [ ] | [ ] |
| TC-5 | Multilingual Portal Industry Terms Have Pronunciation Guidance | Manual/Content Review | [ ] | [ ] |

---

## Common Failure Patterns — Power Platform

- **Canvas Apps:** Canvas Apps rarely present content where pronunciation is meaning-critical; this criterion primarily applies to Power Pages documentation and terminology portals.
- **Model-Driven / Power Pages:** Industry-specific Power Pages portals (energy, healthcare, legal) use technical heteronyms without any pronunciation guidance; content authors are unaware of this requirement.
- **PCF / React:** PCF components rendering terminology data from Dataverse do not include a pronunciation field mapping; adding a pronunciation metadata column to the Dataverse terminology table and rendering it via `aria-describedby` addresses this.

---

## Remediation on Failure

- Implement `<ruby>` annotations for heteronyms and pronunciation-sensitive terms in Power Pages content, or add an IPA phonetic spelling in parentheses immediately after the term (Technique G120, G121).
- For terms appearing in PCF components, add an optional `pronunciationHint` property that renders an `aria-describedby`-linked phonetic span when provided.
- Build an audio pronunciation library (MP3/OGG files served from Power Pages web files) and implement accessible audio buttons with `aria-label="Pronounce: [word]"` for high-value terminology.
- Provide content authors with a heteronym inventory for their domain and authoring guidance on when pronunciation annotation is required.
