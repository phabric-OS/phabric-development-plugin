---
name: 1-1-1-non-text-content
description: All non-text content presented to users must have a text alternative that serves the equivalent purpose, with specific exceptions for controls, time-based media, tests, sensory experiences, CAPTCHAs, and decorative content.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# WCAG 2.2 — Success Criterion 1.1.1: Non-text Content (Level A)

## What This Criterion Requires

Every non-text element — images, icons, charts, audio, video, animations, CAPTCHAs, and interactive controls — must have a **text alternative** that conveys the same information or function. The required type of alternative varies by content type.

---

## Intent

Text alternatives are the primary bridge between visual/auditory content and assistive technologies. A text alternative can be rendered as speech (screen readers), braille (refreshable displays), or translated into sign language — making it the most universally adaptable format. The goal is **equivalent information**, not a literal description.

---

## Benefits

| User Group | How They Benefit |
|---|---|
| Blind / low vision | Screen readers announce text alternatives for images and controls |
| Deaf-blind | Braille display renders text alternatives |
| Cognitive disabilities | Descriptions help users who struggle to interpret charts or complex images |
| Deaf / hard of hearing | Text alternatives for audio content provide equivalent access |
| All users | Alt text improves searchability and content reuse across formats |

---

## Content Types & Required Alternatives

### Situation A — Short Description Is Sufficient

Images, icons, and simple graphics where a brief phrase captures the full meaning.

| Content | Required Alternative |
|---|---|
| Informative image | `alt` describing what the image communicates (not what it depicts) |
| Linked image | `alt` describing the link destination |
| Icon-only button | `aria-label` or `aria-labelledby` naming the action |
| Emoticon / ASCII art | `alt` or `aria-label` with the text equivalent |

### Situation B — Short + Long Description Needed

Charts, graphs, diagrams, and complex images where a short `alt` isn't sufficient.

| Content | Required Alternative |
|---|---|
| Data chart | Short `alt` (chart type + key finding) + adjacent table or `aria-describedby` long description |
| Infographic | Short `alt` + linked long description (`aria-describedby`, `<figure>/<figcaption>`) |
| Complex diagram | Brief label + `longdesc` or adjacent text with full explanation |

### Situation C — Controls / Interactive Content

Form elements and interactive widgets where the alternative must describe **purpose**, not appearance.

| Content | Required Alternative |
|---|---|
| Image submit button | `alt` describing the button's action (e.g., "Search") |
| Image map `<area>` | `alt` on each `<area>` describing its purpose |
| Icon-only input | `<label>`, `aria-label`, or `title` |
| Custom widget | ARIA role + `aria-label` / `aria-labelledby` |

### Situation D — Time-Based Media

Audio-only and video-only content.

| Content | Required Alternative |
|---|---|
| Prerecorded audio-only | Full text transcript |
| Prerecorded video-only | Audio description or text description |
| Live audio-only | Descriptive label identifying the content |

### Situation E — Tests & Sensory Experiences

Content where showing the alternative would defeat the purpose (hearing tests, vision tests, sensory art).

| Content | Required Alternative |
|---|---|
| Visual skill assessment | Label stating the purpose, not the content |
| Hearing test audio | Label identifying the test; no audio transcript |
| Sensory artwork / performance | Descriptive identification; additional context optional |

### Situation F — CAPTCHAs

CAPTCHAs must not require a single modality.

| Requirement | Detail |
|---|---|
| Minimum | Provide at least two modalities (visual + audio) |
| Better | Offer three or more modality options |
| Best | Human bypass alternative or exemption for authenticated users |

### Situation G — Decorative / Irrelevant Content

Content that adds no information and should be ignored by AT.

| Content | Required Alternative |
|---|---|
| Decorative image | `alt=""` with no `title` attribute |
| CSS background image conveying decoration | No action needed (CSS images are invisible to AT) |
| Spacer image | `alt=""` |

---

## Pass / Fail Examples

### Failures

| Scenario | Why It Fails |
|---|---|
| `<img src="chart.png">` with no `alt` | Missing text alternative entirely |
| `alt="chart.png"` (filename as alt) | Filename is not a meaningful alternative |
| `alt="image"` placeholder text | Generic, non-descriptive |
| CSS background image with key data | AT cannot access CSS background images |
| `<input type="image">` with no `alt` | Submit button has no accessible name |
| CAPTCHA with only visual challenge | Single-modality CAPTCHA excludes blind users |
| Alt text omits information conveyed by color in the image | Partial alternative |

### Passes

| Scenario | Why It Passes |
|---|---|
| `<img alt="Q3 revenue up 12% vs Q2, bar chart">` | Communicates the finding, not just "bar chart" |
| Chart + adjacent data table with `aria-describedby` | Long description links short alt to full data |
| `<input type="image" alt="Search">` | Button purpose is clear |
| `<img alt="">` on a decorative separator | Null alt hides decorative image from AT |
| Traffic cam: `alt="Traffic camera – I-95 northbound"` + live travel-time table | Label + supplemental live data |
| CAPTCHA: visual image + audio clip alternative | Two distinct modalities provided |

---

## Applicable Techniques

### Sufficient Techniques

**Short description (Situation A):**
- **H37** — `alt` attribute on `<img>` elements
- **H86** — Text alternatives for emoji, emoticons, ASCII art
- **ARIA6** — `aria-label` on images
- **ARIA10** — `aria-labelledby` referencing visible text
- **G94** — Short text alternative conveying the same information
- **PDF1** — Alt entries in PDF Tag tree

**Short + long description (Situation B):**
- **G73** — Long description in adjacent content
- **G74** — Long description in another location with link
- **ARIA15** — `aria-describedby` pointing to description element
- **H53** — `<object>` body as long description

**Controls (Situation C):**
- **G82** — Text alternative identifying purpose of non-text control
- **H24** — `alt` on `<area>` elements in image maps
- **H36** — `alt` on `<input type="image">`
- **H44** — `<label>` element for form controls
- **H65** — `title` attribute when `<label>` cannot be used
- **ARIA6 / ARIA9** — `aria-label` / `aria-labelledby` on custom controls

**Decorative (Situation G):**
- **H67** — `alt=""` with no `title` on decorative `<img>`
- **C9** — CSS background images for decoration
- **PDF4** — Artifact tagging in PDFs

### Advisory Techniques
- **C18** — CSS `margin`/`padding` instead of spacer images
- Provide redundant text links alongside image maps

### Failures
- **F3** — CSS background images used to convey information
- **F13** — Alt text that omits color-conveyed information
- **F20** — Alt text not updated when non-text content changes
- **F30** — Filename or placeholder used as alt text
- **F38** — Null alt on non-decorative `<img>` in `<noscript>`
- **F39** — Null alt on `<img>` that is the only content of a link
- **F65** — Missing `alt` on `<img>`, `<area>`, or `<input type="image">`
- **F67** — Null alt on an image that conveys content
- **F71** — Text look-alikes used without alternatives

---

## How to Apply This Skill

1. **Identify every non-text element** — images, icons, charts, audio, video, animations, CAPTCHAs, interactive controls.
2. **Classify it** — informative, functional, decorative, complex, CAPTCHA, or sensory.
3. **Apply the matching technique** from the Situations table above.
4. **Test the alternative** — hide images and read the alt; does the page still make sense?

### Quick Audit Checklist

- [ ] Every `<img>` has an `alt` attribute (null is valid for decorative).
- [ ] Alt text conveys meaning/purpose, not just a description of appearance.
- [ ] Filenames, "image", or "photo" are never used as alt text.
- [ ] Complex images (charts, diagrams) have a short `alt` plus a long description.
- [ ] `<input type="image">` has `alt` describing the action, not the image.
- [ ] Each `<area>` in an image map has a purpose-describing `alt`.
- [ ] Icon-only buttons have `aria-label` or `aria-labelledby`.
- [ ] Decorative images use `alt=""` with no `title` attribute.
- [ ] CSS background images do not convey required information.
- [ ] CAPTCHAs offer at least two modality options.
- [ ] Audio-only and video-only content have transcripts or descriptions.
- [ ] Alt text is updated when the non-text content changes dynamically.

---

## Power Platform / React Specific Guidance

### Canvas Apps

```
// FAIL — Image control with no accessible name
Image1.AccessibleLabel = ""

// PASS — Image control describes content
Image1.AccessibleLabel = "Contoso company logo"

// PASS — Decorative image
Image1.AccessibleLabel = ""  // Empty is correct for decorative
Image1.Role = "presentation"  // Set via accessibility settings
```

### PCF Components (React)

```tsx
// FAIL — missing alt
<img src={chartUrl} />

// FAIL — filename as alt
<img src={chartUrl} alt="chart.png" />

// PASS — informative alt
<img src={chartUrl} alt="Q3 revenue increased 12% over Q2" />

// PASS — decorative
<img src={decorativeDivider} alt="" role="presentation" />

// PASS — complex chart: short alt + linked long description
<figure>
  <img
    src={chartUrl}
    alt="Sales by region, Q3 2025 — see table below for data"
    aria-describedby="chart-desc"
  />
  <figcaption id="chart-desc">
    Northeast: $4.2M, Southeast: $3.1M, Midwest: $2.8M, West: $5.0M
  </figcaption>
</figure>
```

### Icon-Only Buttons

```tsx
// FAIL — no accessible name
<button><SearchIcon /></button>

// PASS — aria-label names the action
<button aria-label="Search contacts">
  <SearchIcon aria-hidden={true} />
</button>
```

### Image Submit Buttons

```tsx
// FAIL — no alt on image input
<input type="image" src="search-btn.png" />

// PASS — alt describes the action
<input type="image" src="search-btn.png" alt="Search" />
```

### Dynamic Alt Text

```tsx
// FAIL — static alt on dynamic chart
<img src={liveChartUrl} alt="Chart" />

// PASS — alt updates when data changes
const altText = `${metric} trend: ${trend} over ${period}`;
<img src={liveChartUrl} alt={altText} />
```

### Fluent UI

```tsx
import { Image, Avatar, Button } from '@fluentui/react-components';

// PASS — Fluent Image with alt
<Image src={photoUrl} alt="John Smith, Engineering Manager" />

// PASS — Avatar: explicit name surfaces to AT
<Avatar name="John Smith" image={{ src: avatarUrl }} />

// PASS — Icon button with aria-label
<Button icon={<SearchRegular />} aria-label="Search contacts" />
```

### Power Pages (HTML/Liquid)

```html
<!-- FAIL -->
<img src="/images/hero.jpg" />

<!-- PASS — informative -->
<img src="/images/hero.jpg" alt="Support agent helping a customer via chat" />

<!-- PASS — decorative -->
<img src="/images/divider.png" alt="" role="presentation" />

<!-- PASS — complex: short alt + visible caption -->
<figure>
  <img src="/charts/q3.png" alt="Q3 KPI summary — details in table below"
       aria-describedby="kpi-table-caption" />
  <figcaption id="kpi-table-caption">
    <table><!-- data table --></table>
  </figcaption>
</figure>
```

---

## Special Cases

| Case | Rule |
|---|---|
| **Language matching** | Alt text must be in the same human language as the surrounding content |
| **Tests / assessments** | Provide a label identifying the purpose — do not describe the test content |
| **Sensory art** | Identification plus optional context; words need not fully capture the experience |
| **Live media** | Descriptive label sufficient; real-time full transcription is not required |
| **CAPTCHA** | Never require a single modality; always offer at least audio + visual |

---

## Related Criteria

- **1.2.1 Audio-only and Video-only (Prerecorded)** — Full alternatives for prerecorded time-based media.
- **1.2.3 Audio Description or Media Alternative** — Extended media alternatives for synchronized video.
- **1.4.5 Images of Text** — Avoid using images of text where real text achieves the same visual result.
- **4.1.2 Name, Role, Value** — Interactive controls must have accessible names — aligns with Situation C above.
