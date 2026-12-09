---
name: 2-5-3-label-in-name-test-plan
description: Unit test plan for WCAG 2.2 SC 2.5.3 Label in Name — verify the accessible name of controls with visible text labels contains that visible text. Level A.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# Unit Test Plan — SC 2.5.3: Label in Name (Level A)

## Test Objective

Verify that for every UI component with a visible text label, the component's accessible name either contains the visible text or begins with it, so voice control users who speak the visible label can activate the control reliably without having to discover a hidden accessible name that differs from what is shown on screen.

## Skill Reference

→ [`skills/section-508-compliance/2-5-3-label-in-name/SKILL.md`](../section-508-compliance/2-5-3-label-in-name/SKILL.md)

## Prerequisites

| Item | Requirement |
|---|---|
| Application state | Deployed with all interactive control types visible: buttons with text, icon+text buttons, labeled form inputs, links with visible text |
| Tools — Automated | axe-core 4.x (`label-content-name-mismatch` rule) |
| Tools — Screen Reader | NVDA + Firefox or JAWS + Chrome (Windows); Dragon NaturallySpeaking (voice control testing) |
| Tools — Visual | Browser DevTools (Chrome/Edge) accessibility tree; `getComputedAccessibleName` review |
| Test data | Page with icon+text buttons; form with labeled inputs; nav bar with text links; card grid with visible card titles and action links |

---

## Test Cases

### TC-1: aria-label Contains or Starts With the Visible Button Text

**Method:** Automated + Manual  
**Platform:** All / PCF / Power Pages

**Steps:**
1. Run axe-core with `label-content-name-mismatch` rule enabled.
2. Query all elements with both visible text content and an `aria-label` attribute.
3. For each element, compare the `aria-label` value against the element's visible `innerText`.
4. Verify `aria-label` either matches the visible text exactly (case-insensitive), contains it, or begins with it.

**Pass Criteria:**
- axe reports zero violations for `label-content-name-mismatch`.
- Every `aria-label` value starts with or contains the element's visible text.

**Fail Criteria:**
- `aria-label` completely replaces the visible text with different text (e.g., visible: "Save", `aria-label`: "Submit form" — different text, voice control user saying "Save" fails).
- `aria-label` prepends contextual information before the visible text (e.g., visible: "Save", `aria-label`: "Account record Save" — visible text not at start).

---

### TC-2: Icon + Text Buttons Include the Visible Text in Accessible Name

**Method:** Manual  
**Platform:** PCF / Power Pages / React App Shell / Model-Driven

**Steps:**
1. Identify all buttons that render both an icon and visible text (e.g., a pencil icon followed by "Edit").
2. Inspect each button's accessible name via DevTools accessibility tree.
3. Verify the accessible name contains the visible text portion ("Edit").
4. Test with Dragon NaturallySpeaking: say "Click Edit" and verify the button activates.

**Pass Criteria:**
- Accessible name contains the visible text label.
- Voice control user can activate the button by saying its visible text label.

**Fail Criteria:**
- `aria-label` is set to only the icon's description ("pencil icon") without the visible text ("Edit").
- `aria-labelledby` points only to a visually-hidden element that replaces rather than includes the visible text.

---

### TC-3: Form Input Labels Match the Expected Visible Label Text

**Method:** Manual  
**Platform:** All / Power Pages / Canvas App

**Steps:**
1. Load a form page and identify all visible form labels.
2. For each input, inspect the accessible name via DevTools accessibility tree.
3. Compare the accessible name with the visible `<label>` text.
4. Verify the accessible name is identical to or begins with the visible label text.

**Pass Criteria:**
- Form input accessible names match the visible label text exactly or incorporate it.
- No input has an `aria-label` that substitutes completely different text for the visible label.

**Fail Criteria:**
- Visible label reads "Email Address" but `aria-label` is "Enter email" — the visible text is not included in the accessible name.
- `aria-label` provides only the field type ("Text input") without the visible label content.

---

### TC-4: Links With Visible Text Have Accessible Names Including That Text

**Method:** Automated + Manual  
**Platform:** All / Power Pages / PCF

**Steps:**
1. Run axe-core `label-content-name-mismatch` on anchor elements.
2. Identify all links with both visible `innerText` and an `aria-label` override.
3. For each, verify `aria-label` starts with the visible link text.
4. Specifically check card "Learn more" links where `aria-label` adds card title context: verify it starts with "Learn more" or contains "Learn more" (as SC 2.5.3 requires the visible text be present in the accessible name, not the other way around).

**Pass Criteria:**
- All link `aria-label` values contain the link's visible text.
- Additional context can be appended: `aria-label="Learn more about Annual Report 2025"` — contains "Learn more" ✓.

**Fail Criteria:**
- `aria-label="Annual Report 2025 details"` where visible text is "Learn more" — visible text not in accessible name ✗.

---

### TC-5: Voice Control Can Activate Controls by Visible Label

**Method:** Manual — Voice Control  
**Platform:** All

**Steps:**
1. Open the application with Dragon NaturallySpeaking or Windows Voice Access enabled.
2. For each button, link, and labeled input visible on the page, speak its visible label to attempt activation.
3. Example: say "Click Save", "Click Edit Account", "Click Learn More", "Click Search".
4. Verify each command successfully activates the corresponding control.

**Pass Criteria:**
- Speaking the exact visible text label activates the corresponding control.
- No control requires the user to discover an alternate voice command that differs from the visible label.

**Fail Criteria:**
- Voice control cannot activate a button by its visible text because the accessible name differs.
- User must say an invisible alternative label to activate the control.

---

## Automated Test Pattern

```tsx
// axe-core — 2.5.3 Label in Name
import { axe } from 'jest-axe';
import { render } from '@testing-library/react';
import { ActionToolbar } from './ActionToolbar';

it('passes axe label-content-name-mismatch for SC 2.5.3', async () => {
  const { container } = render(<ActionToolbar />);
  const results = await axe(container, {
    rules: { 'label-content-name-mismatch': { enabled: true } }
  });
  expect(results).toHaveNoViolations();
});

it('aria-label on icon+text buttons contains visible text', () => {
  const { container } = render(<ActionToolbar />);
  const buttons = container.querySelectorAll('button[aria-label]');
  buttons.forEach(button => {
    const ariaLabel = (button.getAttribute('aria-label') || '').toLowerCase();
    const visibleText = (button.textContent || '').toLowerCase().trim();
    if (visibleText.length > 0) {
      expect(ariaLabel).toContain(visibleText);
    }
  });
});
```

---

## Acceptance Criteria Summary

| TC ID | Title | Method | Pass | Fail |
|---|---|---|---|---|
| TC-1 | aria-label Contains the Visible Text | Automated + Manual | [ ] | [ ] |
| TC-2 | Icon + Text Buttons Include Visible Text in Name | Manual | [ ] | [ ] |
| TC-3 | Form Input Labels Match Visible Label Text | Manual | [ ] | [ ] |
| TC-4 | Links With Visible Text Include It in Accessible Name | Automated + Manual | [ ] | [ ] |
| TC-5 | Voice Control Activates Controls by Visible Label | Manual (Voice Control) | [ ] | [ ] |

---

## Common Failure Patterns — Power Platform

- **Canvas Apps:** The `AccessibleLabel` property in Canvas Apps is used to set the accessible name. Developers often set `AccessibleLabel` to a fully different descriptive string instead of incorporating the visible `Text` property value. Best practice: set `AccessibleLabel = Text & " — " & additionalContext` so the visible text is preserved as a prefix.
- **Model-Driven / Power Pages:** Dataverse form command bar buttons may have `aria-label` values set by the platform that differ from the visible button label text when localization is involved. Test in the deployment locale and verify `aria-label` values match the rendered text.
- **PCF / React:** PCF icon buttons that render text via a `<span aria-hidden="true">` for visual purposes and provide `aria-label` as the sole name often set `aria-label` to a completely different description. Ensure `aria-label` includes the rendered visible span text or set `aria-hidden="false"` on the span.

---

## Remediation on Failure

- Ensure `aria-label` starts with the visible text and appends context: `aria-label="Save changes for Contoso account"` where visible text is "Save" (Technique G211).
- For icon+text buttons, do not use `aria-label` to replace visible text; instead use `aria-describedby` to add supplementary context while the button's accessible name is derived from visible text content (Technique G211).
- In Canvas Apps, use `AccessibleLabel = Self.Text & " — " & recordContext` pattern to ensure the visible button label is always the start of the accessible name (Power Platform: Canvas App accessibility).
- Run the `label-content-name-mismatch` axe rule in CI/CD for all component builds; treat violations as blocking failures in the accessibility gate (Technique G211).
