---
name: 1-3-3-sensory-characteristics-test-plan
description: Unit test plan for WCAG 2.2 SC 1.3.3 Sensory Characteristics — verify that instructions do not rely solely on shape, color, size, visual location, or sound. Level A.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# Unit Test Plan — SC 1.3.3: Sensory Characteristics (Level A)

## Test Objective

All instructions for understanding or operating content must be expressible without relying solely on sensory attributes such as shape, color, size, spatial position, orientation, or sound. Each instruction must include a non-sensory identifier (text label, heading reference, or numeric step) so that users who cannot perceive color, position, or shape still understand the instruction.

## Skill Reference

→ [`skills/section-508-compliance/1-3-3-sensory-characteristics/SKILL.md`](../section-508-compliance/1-3-3-sensory-characteristics/SKILL.md)

## Prerequisites

| Item | Requirement |
|---|---|
| Application state | Deployed to test environment with representative instructional content, error messages, help text, and UI documentation |
| Tools — Automated | None — manual content review required; axe-core cannot detect sensory-only language |
| Tools — Screen Reader | NVDA + Firefox (Windows); VoiceOver + Safari (macOS) |
| Tools — Visual | Browser DevTools; Grayscale simulation (DevTools Rendering > Emulate vision deficiencies) |
| Test data | All help text, error messages, instructional copy, tooltips, onboarding flows, and user-facing documentation strings |

---

## Test Cases

### TC-1: Color-Only Instructions Are Supplemented with Text

**Method:** Manual — Content Review
**Platform:** All / Canvas App / Power Pages

**Steps:**
1. Collect all instructional strings in the application (help text, field descriptions, validation messages, onboarding tooltips).
2. Search for phrasing that relies solely on color: "click the red button", "fields shown in green are complete", "highlighted items require action".
3. Enable DevTools grayscale simulation (Rendering > Emulate vision deficiencies > Achromatopsia); re-read the instructions and verify they still unambiguously identify the target.
4. Confirm each color reference is supplemented with a text label, icon, or other non-color identifier.

**Pass Criteria:**
- No instruction relies solely on color to identify a UI element or required action.
- Instructions remain unambiguous when the application is viewed in grayscale.

**Fail Criteria:**
- An instruction says "click the green Save button" where the only distinguishing mark of that button is its green color.
- Validation messages say "correct the fields marked in red" without naming the fields or providing an inline error text.

---

### TC-2: Shape and Icon-Only Instructions Include Text Labels

**Method:** Manual — Content Review
**Platform:** All / PCF / Power Pages

**Steps:**
1. Identify any instruction referencing shape: "click the round button", "use the square icon to attach files", "select the triangle expand control".
2. Verify the instruction also provides a text name or label for the control: "click the round Attach button" or "click the triangle (Expand) icon".
3. Activate NVDA; navigate to the referenced control and confirm its accessible name matches the textual reference used in the instruction.
4. Confirm that shape alone is never the sole identifier.

**Pass Criteria:**
- Shape references in instructions are always paired with a text label that uniquely identifies the control.
- The accessible name of the referenced control matches or closely corresponds to the text label in the instruction.

**Fail Criteria:**
- Instruction says "press the circular button at the top" with no text label; the button has no visible text or accessible name beyond its shape.

---

### TC-3: Positional Instructions Include Non-Positional Identifiers

**Method:** Manual — Content Review
**Platform:** All / Power Pages

**Steps:**
1. Search all user-facing text for positional language: "the panel on the right", "the section below", "the menu at the top", "items listed above".
2. For each positional reference, verify it is accompanied by a named landmark, section title, or control label (e.g., "the Filters panel on the right", "see the Summary section below").
3. Resize the browser to a narrow viewport (320px); verify positional references still make sense when layout reflows to a single column (the "right panel" may now be below the main content).
4. Test with screen reader; confirm the user can locate the referenced element without relying on its position.

**Pass Criteria:**
- Positional references always include a text identifier so users who cannot perceive layout can still locate the target.
- Instructions remain valid at all responsive breakpoints.

**Fail Criteria:**
- "Click the button on the right side of the toolbar" where the toolbar button has no visible label and the position changes at mobile breakpoints.

---

### TC-4: Size-Only Instructions Include Text Labels

**Method:** Manual — Content Review
**Platform:** All / Power Pages / PCF

**Steps:**
1. Search instructional content for size-based language: "the large button", "the small icon", "the big red X", "the tiny checkbox".
2. For each size reference, confirm a text label also identifies the control uniquely.
3. Test at 200% browser zoom; verify that relative size relationships change and that size-only instructions become ambiguous.

**Pass Criteria:**
- Every size reference is paired with a text label that works independent of size perception.

**Fail Criteria:**
- "Click the large button to submit the form" where there are multiple large buttons and no other text identifier distinguishes them.

---

### TC-5: Error Messages Identify Fields by Name, Not by Color or Position

**Method:** Manual + Screen Reader
**Platform:** All / Canvas App / Model-Driven / Power Pages

**Steps:**
1. Trigger form validation errors (submit an empty required form).
2. Review each error message: confirm it names the field explicitly (e.g., "Email Address is required") rather than describing it by color ("the red field") or position ("the field at the top").
3. Activate NVDA; listen to the error summary or inline messages; confirm each error unambiguously identifies which field is in error and why.
4. Enable grayscale simulation; verify error messages remain actionable without color cues.

**Pass Criteria:**
- Each validation error names the field by its label text and describes the required correction.
- Error messages are fully understandable in grayscale mode and without visual context.

**Fail Criteria:**
- Error summary reads "Please correct the highlighted fields" with no field names listed.
- Inline error indicates only a red border color change with no error text.

---

## Automated Test Pattern

```tsx
// jest — 1.3.3 Sensory Characteristics: validate error messages include field names
import { render, fireEvent, screen } from '@testing-library/react';
import { ContactForm } from './ContactForm';

it('error messages identify fields by name, not by color or position (1.3.3)', async () => {
  render(<ContactForm />);
  // Submit without filling in required fields
  fireEvent.click(screen.getByRole('button', { name: /submit/i }));

  // Each error message should reference the field name explicitly
  const errors = await screen.findAllByRole('alert');
  errors.forEach((error) => {
    // Error text must not rely solely on sensory language
    expect(error.textContent).not.toMatch(/^(the red|the highlighted|the field above|the box on the)/i);
    // Error text must contain actionable, label-based content
    expect(error.textContent?.length).toBeGreaterThan(10);
  });
});

it('required field indicator uses text in addition to color', () => {
  const { container } = render(<ContactForm />);
  // Required fields should have aria-required or required attribute, not only a color class
  const requiredInputs = container.querySelectorAll('[aria-required="true"], [required]');
  expect(requiredInputs.length).toBeGreaterThan(0);
});
```

---

## Acceptance Criteria Summary

| TC ID | Title | Method | Pass | Fail |
|---|---|---|---|---|
| TC-1 | Color-Only Instructions Are Supplemented with Text | Manual | [ ] | [ ] |
| TC-2 | Shape and Icon-Only Instructions Include Text Labels | Manual | [ ] | [ ] |
| TC-3 | Positional Instructions Include Non-Positional Identifiers | Manual | [ ] | [ ] |
| TC-4 | Size-Only Instructions Include Text Labels | Manual | [ ] | [ ] |
| TC-5 | Error Messages Identify Fields by Name, Not by Color | Manual + Screen Reader | [ ] | [ ] |

---

## Common Failure Patterns — Power Platform

- **Canvas Apps:** Validation messages generated by `Notify()` or inline label controls often reference field position ("the field above") rather than the field's `AccessibleLabel` value. Review all `Notify()` call strings and Label error text.
- **Model-Driven / Power Pages:** Auto-generated error messages from Dataverse field validation rules may output generic messages; customize the messages in the form editor to include the field display name.
- **PCF / React:** Help text strings passed as props are rarely reviewed for sensory language; add a content style linting rule or content audit checklist to the PCF component library review process.

---

## Remediation on Failure

- Replace color-only, shape-only, or position-only instruction language with text labels that identify the control by name (technique G96).
- Update error messages to explicitly name each field in error and describe the required correction, removing all positional or color-only references.
- For Power Pages Dataverse forms, override the field-level validation message text in the form editor to include the field label (e.g., "First Name is required" instead of "This field is required").
- Establish a content review checklist that flags sensory-only language patterns during copywriting and UX review, before content reaches development.
