---
name: 3-2-2-on-input-test-plan
description: Unit test plan for WCAG 2.2 SC 3.2.2 On Input — verify that changing a UI component setting does not automatically cause a change of context unless the user has been advised in advance. Level A.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# Unit Test Plan — SC 3.2.2: On Input (Level A)

## Test Objective

Verify that changing the value of any UI component (selecting a dropdown option, checking a checkbox, entering text, toggling a switch) does not automatically initiate a change of context — such as page navigation, form submission, or window opening — unless the user has been explicitly informed that the change will cause such a context switch before they interact with the component.

## Skill Reference

→ [`skills/section-508-compliance/3-2-2-on-input/SKILL.md`](../section-508-compliance/3-2-2-on-input/SKILL.md)

## Prerequisites

| Item | Requirement |
|---|---|
| Application state | Deployed to test environment; all form controls and input components rendered with data |
| Tools — Automated | axe-core 4.x (general); Playwright/Cypress for onChange interaction automation |
| Tools — Screen Reader | NVDA + Firefox or JAWS + Chrome (Windows); VoiceOver + Safari (macOS/iOS) |
| Tools — Visual | Browser DevTools — Network panel, Console, Event Listeners |
| Test data | Pages with select elements, radio buttons, checkboxes, custom dropdowns, toggle switches, and search filters |

---

## Test Cases

### TC-1: Select Dropdown onChange Does Not Auto-Navigate

**Method:** Manual / Automated
**Platform:** All / Power Pages / PCF

**Steps:**
1. Identify all `<select>` elements and custom dropdown components on the page.
2. For each, change the selected option using the keyboard (arrow keys + Enter) or mouse.
3. Observe whether changing the selection causes a page reload, URL change, or navigation to a different page.
4. If a context change occurs, verify there is advance user notification (e.g., instructional text stating "Selecting a region will reload the page").

**Pass Criteria:**
- Changing a dropdown selection does NOT cause navigation, OR
- Advance notification is present AND clearly associated with the dropdown before the user interacts.

**Fail Criteria:**
- Dropdown `onChange` triggers immediate navigation without prior user notification.
- The advance notification exists but is only visible after the user has already changed the selection.

---

### TC-2: Checkbox and Radio Inputs Do Not Auto-Submit on Change

**Method:** Manual / Keyboard
**Platform:** All / Canvas App / Power Pages

**Steps:**
1. Identify all checkboxes and radio button groups on forms.
2. Using keyboard (Space to toggle checkbox; arrow keys for radio), change the state of each control.
3. Monitor the Network panel for any form POST or GET requests triggered by the change event.
4. Confirm no form submission occurs until an explicit Submit button is activated.

**Pass Criteria:**
- Toggling checkboxes or selecting radio buttons does not submit the form or trigger a page reload.
- Form submission only occurs when the user explicitly activates a submit control.

**Fail Criteria:**
- A radio button selection immediately submits the form or navigates to a result page.
- A checkbox change triggers a background save that reloads the page.

---

### TC-3: Advance Warning Is Present and Associated When Context Change Is Intentional

**Method:** Manual / Visual Inspection
**Platform:** Power Pages / Canvas App

**Steps:**
1. Identify any components where onChange intentionally causes a context change (e.g., language selector, region selector that reloads content).
2. Verify that advance warning text is present immediately before or as part of the component's label or instructions (not after the component).
3. Verify the warning text is programmatically associated with the control (via `aria-describedby` or grouped with the label).
4. Confirm the warning is visible to sighted users and accessible to screen reader users before they change the value.

**Pass Criteria:**
- Advance warning is visible and programmatically associated with the control.
- Warning clearly describes the expected context change (e.g., "Changing this selection will reload the page").

**Fail Criteria:**
- Warning text appears only after the context change has occurred (too late).
- Warning exists but is not associated with the control via accessible markup.

---

### TC-4: Canvas App Dropdown OnChange Does Not Call Navigate Without Confirmation

**Method:** Manual / Code Review
**Platform:** Canvas App

**Steps:**
1. Open the Canvas App in Power Apps Studio.
2. Review all Dropdown and ComboBox controls for `OnChange` property formulas.
3. Identify any `OnChange` that calls `Navigate()` or `Launch()`.
4. Verify each such control has an associated screen-level label or hint text warning users that selecting a value will navigate away.
5. Test the control in Play mode: change the selection; confirm any navigation is preceded by visible warning.

**Pass Criteria:**
- No Dropdown/ComboBox `OnChange` calls `Navigate()` without a preceding warning label on the same screen.
- If navigation is required on input, the control label says "Select an option to go to that section".

**Fail Criteria:**
- `OnChange` calls `Navigate()` with no advance warning to the user.
- Warning is present but not visible to assistive technology (e.g., it is a decorative image with no alt text).

---

### TC-5: Filter Components on Power Pages Do Not Auto-Navigate on Change

**Method:** Manual / Keyboard
**Platform:** Power Pages

**Steps:**
1. Locate filter dropdown or radio-group filter components on search results or list pages.
2. Change filter values using keyboard and mouse.
3. Observe whether changing a filter immediately navigates to a new URL or reloads the page.
4. If auto-filtering with page reload occurs, verify a prior warning is present or a "Apply Filters" button is provided instead.

**Pass Criteria:**
- Filters either require an explicit "Apply" action, OR auto-filtering reloads only the results list (not a full context change with URL change), OR advance notification is present.

**Fail Criteria:**
- Filter dropdown changes immediately navigate to a completely new page URL without advance warning.
- Auto-reload causes the user to lose their place in the page with no return mechanism.

---

## Automated Test Pattern

```tsx
// jest + Testing Library — SC 3.2.2 On Input
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import FilterForm from './FilterForm';

const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => mockNavigate,
}));

describe('SC 3.2.2 — On Input', () => {
  beforeEach(() => mockNavigate.mockClear());

  it('changing dropdown selection does not auto-navigate', async () => {
    render(<FilterForm />);
    const select = screen.getByRole('combobox', { name: /region/i });
    await userEvent.selectOptions(select, 'west');
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it('checking a checkbox does not submit the form', async () => {
    const onSubmit = jest.fn();
    render(<FilterForm onSubmit={onSubmit} />);
    const checkbox = screen.getByRole('checkbox', { name: /active only/i });
    await userEvent.click(checkbox);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('advance warning is associated with context-changing dropdown', () => {
    render(<FilterForm autoNavigate />);
    const select = screen.getByRole('combobox', { name: /region/i });
    const describedById = select.getAttribute('aria-describedby');
    expect(describedById).toBeTruthy();
    const warning = document.getElementById(describedById!);
    expect(warning?.textContent).toMatch(/selecting.*will reload|change.*navigates/i);
  });
});
```

---

## Acceptance Criteria Summary

| TC ID | Title | Method | Pass | Fail |
|---|---|---|---|---|
| TC-1 | Select Dropdown onChange Does Not Auto-Navigate | Manual/Automated | [ ] | [ ] |
| TC-2 | Checkbox and Radio Inputs Do Not Auto-Submit | Manual/Keyboard | [ ] | [ ] |
| TC-3 | Advance Warning Present and Associated When Needed | Manual/Visual | [ ] | [ ] |
| TC-4 | Canvas App Dropdown OnChange Does Not Navigate Without Warning | Manual/Code Review | [ ] | [ ] |
| TC-5 | Power Pages Filters Do Not Auto-Navigate on Change | Manual/Keyboard | [ ] | [ ] |

---

## Common Failure Patterns — Power Platform

- **Canvas Apps:** Developers use Dropdown `OnChange` to call `Navigate()` as a convenience shortcut; this is the most common SC 3.2.2 violation in Canvas Apps. Replace with an explicit navigation button or add a descriptive label.
- **Model-Driven / Power Pages:** Power Pages liquid-rendered filter dropdowns use JavaScript `onchange="this.form.submit()"` to auto-submit filter forms, causing page reloads without advance notice.
- **PCF / React:** Custom PCF select components call `notifyOutputChanged` then trigger parent form actions on every change event, which in Model-Driven apps can trigger auto-save and a context-shifting notification.

---

## Remediation on Failure

- Replace `OnChange` navigation calls in Canvas Apps with a visible "Go" or "Continue" button that the user explicitly activates, keeping the Dropdown purely for value selection (Technique G13).
- For Power Pages filter forms, replace `onchange` auto-submit with an "Apply Filters" submit button; if auto-filtering via AJAX is preferred, ensure no URL/page context change occurs — only the results list updates.
- When auto-context-change on input is unavoidable, add instruction text immediately before the control using `aria-describedby` to warn users (Technique G201).
- Audit all JavaScript Web Resources in Model-Driven apps for `change` event listeners that call `Xrm.Navigation.navigateTo()` or `window.location` assignment.
