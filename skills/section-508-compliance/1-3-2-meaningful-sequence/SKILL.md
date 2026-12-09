---
name: 1-3-2-meaningful-sequence
description: When the sequence in which content is presented affects its meaning, a correct reading sequence can be programmatically determined.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# UI Design — 508 / WCAG 2.2 Accessibility Skill

## Purpose

Apply WCAG 2.2 success criteria and Section 508 standards when reviewing, designing, or auditing UI components. Section 508 requires conformance to WCAG 2.0 Level AA at minimum; this skill targets WCAG 2.2 Level AA as the current best practice.

## How to Use This Skill

1. Use the criteria index below to identify relevant success criteria for the task.
2. For full technique guidance on a specific criterion, fetch its Understanding page:
   `https://www.w3.org/WAI/WCAG22/Understanding/<criterion-slug>/`
   Example: `https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum/`
3. Apply Level A and AA criteria by default. Flag AAA criteria as enhancements.
4. When auditing a component, check against all applicable criteria for its category (e.g., forms → 1.3.5, 3.3.x; buttons → 2.5.8, 4.1.2).

---

## WCAG 2.2 Success Criteria Index

`A` = Required (Level A) | `AA` = Required for 508 (Level AA) | `AAA` = Enhancement (Level AAA)

### Principle 1 — Perceivable

**1.1 Text Alternatives**
| # | Criterion | Level |
|---|-----------|-------|
| 1.1.1 | Non-text Content | A |

**1.2 Time-based Media**
| # | Criterion | Level |
|---|-----------|-------|
| 1.2.1 | Audio-only and Video-only (Prerecorded) | A |
| 1.2.2 | Captions (Prerecorded) | A |
| 1.2.3 | Audio Description or Media Alternative (Prerecorded) | A |
| 1.2.4 | Captions (Live) | AA |
| 1.2.5 | Audio Description (Prerecorded) | AA |
| 1.2.6 | Sign Language (Prerecorded) | AAA |
| 1.2.7 | Extended Audio Description (Prerecorded) | AAA |
| 1.2.8 | Media Alternative (Prerecorded) | AAA |
| 1.2.9 | Audio-only (Live) | AAA |

**1.3 Adaptable**
| # | Criterion | Level |
|---|-----------|-------|
| 1.3.1 | Info and Relationships | A |
| 1.3.2 | Meaningful Sequence | A |
| 1.3.3 | Sensory Characteristics | A |
| 1.3.4 | Orientation | AA |
| 1.3.5 | Identify Input Purpose | AA |
| 1.3.6 | Identify Purpose | AAA |

**1.4 Distinguishable**
| # | Criterion | Level |
|---|-----------|-------|
| 1.4.1 | Use of Color | A |
| 1.4.2 | Audio Control | A |
| 1.4.3 | Contrast (Minimum) — 4.5:1 text, 3:1 large text | AA |
| 1.4.4 | Resize Text — up to 200% without loss | AA |
| 1.4.5 | Images of Text | AA |
| 1.4.6 | Contrast (Enhanced) — 7:1 text | AAA |
| 1.4.7 | Low or No Background Audio | AAA |
| 1.4.8 | Visual Presentation | AAA |
| 1.4.9 | Images of Text (No Exception) | AAA |
| 1.4.10 | Reflow — single column at 320px | AA |
| 1.4.11 | Non-text Contrast — 3:1 for UI components | AA |
| 1.4.12 | Text Spacing — no loss with overrides | AA |
| 1.4.13 | Content on Hover or Focus | AA |

---

### Principle 2 — Operable

**2.1 Keyboard Accessible**
| # | Criterion | Level |
|---|-----------|-------|
| 2.1.1 | Keyboard | A |
| 2.1.2 | No Keyboard Trap | A |
| 2.1.3 | Keyboard (No Exception) | AAA |
| 2.1.4 | Character Key Shortcuts | A |

**2.2 Enough Time**
| # | Criterion | Level |
|---|-----------|-------|
| 2.2.1 | Timing Adjustable | A |
| 2.2.2 | Pause, Stop, Hide | A |
| 2.2.3 | No Timing | AAA |
| 2.2.4 | Interruptions | AAA |
| 2.2.5 | Re-authenticating | AAA |
| 2.2.6 | Timeouts | AAA |

**2.3 Seizures and Physical Reactions**
| # | Criterion | Level |
|---|-----------|-------|
| 2.3.1 | Three Flashes or Below Threshold | A |
| 2.3.2 | Three Flashes | AAA |
| 2.3.3 | Animation from Interactions | AAA |

**2.4 Navigable**
| # | Criterion | Level |
|---|-----------|-------|
| 2.4.1 | Bypass Blocks | A |
| 2.4.2 | Page Titled | A |
| 2.4.3 | Focus Order | A |
| 2.4.4 | Link Purpose (In Context) | A |
| 2.4.5 | Multiple Ways | AA |
| 2.4.6 | Headings and Labels | AA |
| 2.4.7 | Focus Visible | AA |
| 2.4.8 | Location | AAA |
| 2.4.9 | Link Purpose (Link Only) | AAA |
| 2.4.10 | Section Headings | AAA |
| 2.4.11 | Focus Not Obscured (Minimum) | AA |
| 2.4.12 | Focus Not Obscured (Enhanced) | AAA |
| 2.4.13 | Focus Appearance | AAA |

**2.5 Input Modalities**
| # | Criterion | Level |
|---|-----------|-------|
| 2.5.1 | Pointer Gestures | A |
| 2.5.2 | Pointer Cancellation | A |
| 2.5.3 | Label in Name | A |
| 2.5.4 | Motion Actuation | A |
| 2.5.5 | Target Size (Enhanced) — 44×44px | AAA |
| 2.5.6 | Concurrent Input Mechanisms | AAA |
| 2.5.7 | Dragging Movements | AA |
| 2.5.8 | Target Size (Minimum) — 24×24px | AA |

---

### Principle 3 — Understandable

**3.1 Readable**
| # | Criterion | Level |
|---|-----------|-------|
| 3.1.1 | Language of Page | A |
| 3.1.2 | Language of Parts | AA |
| 3.1.3 | Unusual Words | AAA |
| 3.1.4 | Abbreviations | AAA |
| 3.1.5 | Reading Level | AAA |
| 3.1.6 | Pronunciation | AAA |

**3.2 Predictable**
| # | Criterion | Level |
|---|-----------|-------|
| 3.2.1 | On Focus | A |
| 3.2.2 | On Input | A |
| 3.2.3 | Consistent Navigation | AA |
| 3.2.4 | Consistent Identification | AA |
| 3.2.5 | Change on Request | AAA |
| 3.2.6 | Consistent Help | A |

**3.3 Input Assistance**
| # | Criterion | Level |
|---|-----------|-------|
| 3.3.1 | Error Identification | A |
| 3.3.2 | Labels or Instructions | A |
| 3.3.3 | Error Suggestion | AA |
| 3.3.4 | Error Prevention (Legal, Financial, Data) | AA |
| 3.3.5 | Help | AAA |
| 3.3.6 | Error Prevention (All) | AAA |
| 3.3.7 | Redundant Entry | A |
| 3.3.8 | Accessible Authentication (Minimum) | AA |
| 3.3.9 | Accessible Authentication (Enhanced) | AAA |

---

### Principle 4 — Robust

**4.1 Compatible**
| # | Criterion | Level |
|---|-----------|-------|
| 4.1.1 | Parsing | Obsolete (removed in WCAG 2.2) |
| 4.1.2 | Name, Role, Value | A |
| 4.1.3 | Status Messages | AA |

---

## Quick Reference: Common UI Patterns

| Component | Key Criteria |
|-----------|-------------|
| Buttons / Links | 2.1.1, 2.4.4, 2.5.3, 2.5.8, 4.1.2 |
| Forms / Inputs | 1.3.5, 3.3.1, 3.3.2, 3.3.7, 3.3.8 |
| Images / Icons | 1.1.1, 1.4.11 |
| Color / Contrast | 1.4.1, 1.4.3, 1.4.11 |
| Navigation / Focus | 2.4.1, 2.4.3, 2.4.6, 2.4.7, 2.4.11 |
| Modals / Overlays | 2.1.2, 2.4.3, 1.4.13 |
| Tables | 1.3.1, 4.1.2 |
| Video / Audio | 1.2.1–1.2.5 |
| Animation / Motion | 2.3.1, 2.3.3 |
| Responsive / Zoom | 1.4.4, 1.4.10, 1.4.12 |

---

## References

- Full criteria index: https://www.w3.org/WAI/WCAG22/Understanding/
- Individual criterion detail (fetch on demand): `https://www.w3.org/WAI/WCAG22/Understanding/<criterion-slug>/`
- Section 508 standards: https://www.access-board.gov/ict/
- WCAG 2.2 specification: https://www.w3.org/TR/WCAG22/
