---
name: 3-2-1-on-focus-test-plan
description: Unit test plan for WCAG 2.2 SC 3.2.1 On Focus — verify that receiving keyboard or pointer focus on any component does not initiate a change of context. Level A.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# Unit Test Plan — SC 3.2.1: On Focus (Level A)

## Test Objective

Verify that focusing on any interactive element — via keyboard Tab, Shift+Tab, or pointer — does not automatically trigger a change of context (page reload, navigation, form submission, popup window, or major layout shift), and that focus events are handled without producing unexpected behavior.

## Skill Reference

→ [`skills/section-508-compliance/3-2-1-on-focus/SKILL.md`](../section-508-compliance/3-2-1-on-focus/SKILL.md)

## Prerequisites

| Item | Requirement |
|---|---|
| Application state | Deployed to test environment; JavaScript enabled; all interactive components rendered |
| Tools — Automated | axe-core 4.x (general scan); Playwright or Cypress for focus event automation |
| Tools — Screen Reader | NVDA + Firefox or JAWS + Chrome (Windows); VoiceOver + Safari (macOS/iOS) |
| Tools — Visual | Browser DevTools — Event Listeners panel; Network panel to detect unexpected requests |
| Test data | Pages with dropdowns, custom widgets, carousels, date pickers, navigation menus, and form fields |

---

## Test Cases

### TC-1: Tab Through All Interactive Elements — No Unexpected Context Change

**Method:** Manual / Keyboard
**Platform:** All

**Steps:**
1. Load the page under test; place focus at the browser address bar.
2. Press Tab repeatedly to move focus through every interactive element on the page.
3. After each Tab keystroke, observe whether:
   a. The page URL changes.
   b. A new window or tab opens.
   c. The user is navigated to a different page or section without input.
   d. A form is submitted.
4. Repeat using Shift+Tab to traverse in reverse.

**Pass Criteria:**
- Tab/Shift+Tab moves focus without triggering page navigation, form submission, window opening, or major layout changes.

**Fail Criteria:**
- Focus on any element causes a URL change, form submission, alert, or window.open call.
- Page scrolls to a completely different section or the DOM is significantly restructured on focus alone.

---

### TC-2: Custom Dropdown Menus Do Not Open or Navigate on Focus

**Method:** Manual / Keyboard
**Platform:** Canvas App / Power Pages / PCF

**Steps:**
1. Tab to a custom dropdown or select component.
2. Observe whether the dropdown opens automatically when the trigger element receives focus.
3. Verify the dropdown only opens on Enter, Space, or mouse click — not on focus alone.
4. Confirm no navigation occurs when the dropdown trigger is focused.

**Pass Criteria:**
- Dropdown trigger receives focus without opening the menu or navigating.
- Menu opens only when the user explicitly activates the trigger.

**Fail Criteria:**
- Dropdown menu opens automatically when the trigger element receives keyboard focus.
- Focusing the dropdown trigger initiates an onChange event that causes navigation.

---

### TC-3: No Auto-Submission on Form Field Focus

**Method:** Manual / Automated
**Platform:** Canvas App / Power Pages / PCF

**Steps:**
1. Tab into each form field (text input, checkbox, radio button, date picker).
2. Do not interact with the field — only focus and then Tab away.
3. Monitor the Network panel in DevTools for any POST requests triggered without user input.
4. Confirm no validation errors are prematurely triggered on focus-in or focus-out alone.

**Pass Criteria:**
- No form submissions, API calls, or validation messages are triggered by focusing a field without interacting with it.

**Fail Criteria:**
- A network request is made when a field receives or loses focus without user input.
- A form submission is triggered on focus of a submit button without user activation.

---

### TC-4: Canvas App Focus Event Handlers Do Not Change Screens

**Method:** Manual / Code Review
**Platform:** Canvas App

**Steps:**
1. Review all controls on Canvas App screens that have `OnFocus` property formulas set.
2. For each `OnFocus` formula, verify it does NOT call `Navigate()`, `Launch()`, `SubmitForm()`, or `ResetForm()`.
3. Test by tabbing to each control with an `OnFocus` handler; confirm no screen transition occurs.

**Pass Criteria:**
- All Canvas App `OnFocus` event handlers perform only non-context-changing operations (e.g., setting a variable, showing/hiding an element within the same screen).

**Fail Criteria:**
- `OnFocus` property of any control calls `Navigate()` or `SubmitForm()`.
- Screen transition is triggered when any control receives focus.

---

### TC-5: PCF Component Focus Callbacks Do Not Trigger Parent Context Changes

**Method:** Manual / Code Review
**Platform:** PCF

**Steps:**
1. Identify PCF components that implement the `notifyOutputChanged` or event handler for focus events.
2. Review component code for any `window.location`, `history.pushState`, or parent form submit calls within focus handlers.
3. Test the PCF component in a Model-Driven form: tab into the PCF control; confirm the form does not save, navigate, or reload.

**Pass Criteria:**
- PCF focus handlers (`onFocus`, `componentDidMount` focus side effects) do not trigger parent form saves, navigation, or context changes.

**Fail Criteria:**
- PCF `notifyOutputChanged` is called immediately on focus, triggering an auto-save or form dirty state change that prompts navigation.
- Focus event in PCF causes `window.location.href` assignment.

---

## Automated Test Pattern

```tsx
// Playwright — SC 3.2.1 On Focus — detect unexpected navigation on focus
import { test, expect } from '@playwright/test';

test('SC 3.2.1: tabbing through interactive elements causes no navigation', async ({ page }) => {
  await page.goto('https://your-app.example.com/page-under-test');
  const initialUrl = page.url();

  // Tab through up to 30 focusable elements
  for (let i = 0; i < 30; i++) {
    await page.keyboard.press('Tab');
    const currentUrl = page.url();
    expect(currentUrl).toBe(initialUrl); // No navigation should occur
  }
});

test('SC 3.2.1: custom dropdown does not open on focus alone', async ({ page }) => {
  await page.goto('https://your-app.example.com/form-page');
  const dropdown = page.locator('[data-testid="custom-dropdown"]');
  await dropdown.focus();
  // Menu should not be visible after focus alone
  await expect(page.locator('[role="listbox"]')).not.toBeVisible();
});
```

---

## Acceptance Criteria Summary

| TC ID | Title | Method | Pass | Fail |
|---|---|---|---|---|
| TC-1 | Tab Through All Interactive Elements — No Context Change | Manual/Keyboard | [ ] | [ ] |
| TC-2 | Custom Dropdowns Do Not Open or Navigate on Focus | Manual/Keyboard | [ ] | [ ] |
| TC-3 | No Auto-Submission on Form Field Focus | Manual/Automated | [ ] | [ ] |
| TC-4 | Canvas App Focus Event Handlers Do Not Change Screens | Manual/Code Review | [ ] | [ ] |
| TC-5 | PCF Focus Callbacks Do Not Trigger Parent Context Changes | Manual/Code Review | [ ] | [ ] |

---

## Common Failure Patterns — Power Platform

- **Canvas Apps:** `OnFocus` property on combo box or gallery controls inadvertently calls `Navigate()` when developers intend to pre-load data; the `Navigate()` call should be moved to `OnSelect` or triggered by an explicit user action.
- **Model-Driven / Power Pages:** Custom JavaScript injected via Web Resources listens to `focus` events on form fields and triggers saves or navigations that violate SC 3.2.1.
- **PCF / React:** React `useEffect` hooks that run on mount and are also triggered by focus events (due to focus-in causing a state update) can cause a re-render that navigates the parent shell.

---

## Remediation on Failure

- Move all context-changing operations (Navigate, SubmitForm, Launch) from `OnFocus` event handlers to `OnSelect` or `OnChange` handlers in Canvas Apps to ensure they only fire on deliberate user activation (Technique G107).
- Audit all Web Resource JavaScript files in Model-Driven apps for `onfocus` or `addEventListener('focus', ...)` handlers that call navigation or submission functions; replace with `onclick` or `onchange` listeners.
- In PCF components, ensure `notifyOutputChanged` is called only in response to user-initiated value changes (keypress, click), not on the component's focus events.
- Use browser DevTools Event Listeners panel to audit all elements for `focus` event listeners and verify each listener's callback does not initiate a context change.
