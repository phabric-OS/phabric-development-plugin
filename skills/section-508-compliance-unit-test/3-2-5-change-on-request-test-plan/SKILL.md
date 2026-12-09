---
name: 3-2-5-change-on-request-test-plan
description: Unit test plan for WCAG 2.2 SC 3.2.5 Change on Request — verify changes of context are initiated only by user request, or a mechanism is available to disable automatic changes. Level AAA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# Unit Test Plan — SC 3.2.5: Change on Request (Level AAA)

## Test Objective

Verify that no automatic change of context occurs without explicit user initiation — including auto-redirects, page refreshes, auto-advancing carousels, and automatic pop-ups — and that any unavoidable automatic behavior provides a user-accessible mechanism to disable or postpone it.

## Skill Reference

→ [`skills/section-508-compliance/3-2-5-change-on-request/SKILL.md`](../section-508-compliance/3-2-5-change-on-request/SKILL.md)

## Prerequisites

| Item | Requirement |
|---|---|
| Application state | Deployed to test environment; all timed and dynamic content components rendered |
| Tools — Automated | axe-core 4.x with `meta-refresh` rule enabled; Playwright for time-based detection |
| Tools — Screen Reader | NVDA + Firefox or JAWS + Chrome (Windows); VoiceOver + Safari (macOS/iOS) |
| Tools — Visual | Browser DevTools — Network panel, Console; page source inspection for `<meta http-equiv="refresh">` |
| Test data | Pages with carousels, rotating banners, session timeout dialogs, auto-refresh data panels, and any redirect logic |

---

## Test Cases

### TC-1: No meta refresh Redirect Tags Present

**Method:** Automated
**Platform:** Power Pages / all HTML pages

**Steps:**
1. Run axe-core with the `meta-refresh` rule enabled on every page template.
2. Inspect the page source for `<meta http-equiv="refresh" content="...">` tags.
3. If a meta refresh exists with a non-zero time value (delay), flag as a violation.
4. Confirm no JavaScript `setTimeout(() => window.location.href = ..., delay)` auto-redirects are present without user initiation.

**Pass Criteria:**
- No `<meta http-equiv="refresh">` tags with non-zero delay are present.
- axe `meta-refresh` rule reports no violations.

**Fail Criteria:**
- `<meta http-equiv="refresh" content="30; url=/timeout">` or similar is present.
- axe reports a `meta-refresh` violation.

---

### TC-2: Auto-Advancing Carousels Provide a Pause/Stop Mechanism

**Method:** Manual / Keyboard
**Platform:** Power Pages / Canvas App

**Steps:**
1. Identify any carousels, rotating banners, or slideshow components on the page.
2. Observe whether the carousel advances automatically without user input.
3. If auto-advancing, verify a Pause, Stop, or Hide control is available and keyboard accessible.
4. Activate the Pause control; confirm the carousel stops advancing.
5. Verify the pause control retains its state on keyboard refocus (does not auto-resume).

**Pass Criteria:**
- Auto-advancing carousel has an accessible Pause/Stop control operable by keyboard.
- Activating the control stops automatic advancement and does not restart without explicit user action.

**Fail Criteria:**
- Carousel advances automatically with no pause mechanism.
- Pause button exists but is not keyboard accessible or has no visible focus indicator.

---

### TC-3: Session Timeout Warning Is User-Initiated Extension, Not Auto-Redirect

**Method:** Manual / Timed Observation
**Platform:** Power Pages / Canvas App

**Steps:**
1. Allow the session to approach the timeout threshold (or simulate by reducing the timeout value in a test environment).
2. Verify a warning dialog appears before automatic logout occurs.
3. Confirm the warning provides a "Stay Logged In" or "Extend Session" button operable by keyboard.
4. Verify the automatic logout/redirect only occurs if the user takes no action OR after the extended warning period.

**Pass Criteria:**
- A warning is displayed before auto-logout; user can extend the session.
- Auto-logout/redirect only occurs after the user has had opportunity to extend and has not done so.
- Warning dialog is keyboard accessible and announced by screen readers.

**Fail Criteria:**
- Session auto-redirects to login page without any prior warning.
- Warning exists but the "Stay Logged In" button is not keyboard accessible.

---

### TC-4: Real-Time Data Panels Do Not Auto-Reload Page Context

**Method:** Manual / Automated
**Platform:** PCF / Canvas App / Power Pages

**Steps:**
1. Identify any real-time data panels, dashboards, or auto-refreshing lists.
2. Observe whether data updates are fetched and displayed in-place (without page reload) or cause a full page or context reload.
3. If full-page reload occurs, verify an opt-out or manual-refresh mechanism is offered.
4. Confirm in-place updates do not disrupt keyboard focus or scroll position.

**Pass Criteria:**
- Real-time data updates occur in-place without changing the page URL or reloading the page.
- If full reload is unavoidable, a manual-refresh button is provided and auto-refresh can be disabled.
- In-place updates do not move keyboard focus or jump the scroll position.

**Fail Criteria:**
- Auto-refresh causes a full page reload that loses user's current focus position.
- No mechanism exists to disable auto-refresh of a data panel.

---

### TC-5: Pop-ups and New Windows Open Only on User Action

**Method:** Manual / Automated
**Platform:** Power Pages / Canvas App

**Steps:**
1. Load the page and wait 60 seconds without any interaction.
2. Observe whether any pop-up dialogs, new browser windows, or overlays appear automatically.
3. Navigate through the page using keyboard only; verify no pop-up appears without an explicit user activation event (click, Enter, Space).
4. If a pop-up appears automatically (e.g., newsletter signup, cookie consent), verify it can be dismissed by keyboard and does not block access to page content until dismissed.

**Pass Criteria:**
- No unsolicited pop-ups, windows, or overlays appear without user action (except cookie consent on first visit, which is an exception).
- Any automatic pop-up can be dismissed by keyboard (Escape key) and does not permanently block content.

**Fail Criteria:**
- A marketing pop-up appears after a timed delay without user interaction.
- An automatic context change opens a new browser window/tab without user activation.

---

## Automated Test Pattern

```tsx
// axe-core + Playwright — SC 3.2.5 Change on Request
import { axe, toHaveNoViolations } from 'jest-axe';
import { render } from '@testing-library/react';
import App from './App';

expect.extend(toHaveNoViolations);

describe('SC 3.2.5 — Change on Request', () => {
  it('passes axe meta-refresh rule', async () => {
    const { container } = render(<App />);
    const results = await axe(container, {
      rules: { 'meta-refresh': { enabled: true } },
    });
    expect(results).toHaveNoViolations();
  });
});

// Playwright — verify no auto-navigation occurs during idle period
import { test, expect } from '@playwright/test';

test('SC 3.2.5: no auto-redirect occurs during 30s idle', async ({ page }) => {
  await page.goto('https://your-app.example.com/dashboard');
  const initialUrl = page.url();
  await page.waitForTimeout(30000);
  expect(page.url()).toBe(initialUrl);
});

test('SC 3.2.5: carousel has accessible pause button', async ({ page }) => {
  await page.goto('https://your-app.example.com/home');
  const pauseBtn = page.locator('[aria-label*="ause"], [aria-label*="top"]').first();
  if (await pauseBtn.isVisible()) {
    await expect(pauseBtn).toBeFocusable();
  }
});
```

---

## Acceptance Criteria Summary

| TC ID | Title | Method | Pass | Fail |
|---|---|---|---|---|
| TC-1 | No meta refresh Redirect Tags Present | Automated | [ ] | [ ] |
| TC-2 | Auto-Advancing Carousels Have Pause/Stop Mechanism | Manual/Keyboard | [ ] | [ ] |
| TC-3 | Session Timeout Warning Is User-Extendable | Manual/Timed | [ ] | [ ] |
| TC-4 | Real-Time Data Panels Do Not Auto-Reload Context | Manual/Automated | [ ] | [ ] |
| TC-5 | Pop-ups and New Windows Open Only on User Action | Manual/Automated | [ ] | [ ] |

---

## Common Failure Patterns — Power Platform

- **Canvas Apps:** Canvas App Timer controls set to `AutoStart: true` with `OnTimerEnd` calling `Navigate()` create auto-redirects that fire without user input; disable AutoStart or gate navigation behind a user-visible prompt.
- **Model-Driven / Power Pages:** Power Pages pages with `<meta http-equiv="refresh">` injected via liquid templates for "live" dashboards auto-redirect users; replace with client-side AJAX data refresh.
- **PCF / React:** PCF components using `setInterval` to auto-fetch and re-render data may unmount and remount in a way that shifts focus, or trigger parent form dirty-state detection causing a context change.

---

## Remediation on Failure

- Remove all `<meta http-equiv="refresh">` tags from Power Pages templates; replace page-reload-based data refresh with AJAX/fetch calls that update the DOM in-place (Technique G110 reversal).
- For Canvas App Timer-based navigation, replace `OnTimerEnd: Navigate()` with a user-visible countdown + "Continue" button; move the Timer's `AutoStart` to `false` until user confirms.
- Implement a Pause button on all auto-advancing carousels, conforming to the ARIA Authoring Practices carousel pattern; ensure the button is keyboard reachable and clearly labeled.
- For session timeout, implement a warning dialog at T-2 minutes that focuses the "Stay Logged In" button and gives users keyboard control over extending their session (Technique SCR16).
