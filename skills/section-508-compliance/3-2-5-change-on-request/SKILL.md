---
name: 3-2-5-change-on-request
description: Context changes must only occur at the user's explicit request, or a mechanism must exist to turn off automatic changes. Level AAA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# WCAG 2.2 — Success Criterion 3.2.5: Change on Request (Level AAA)

## What This Criterion Requires

**Changes of context** are initiated **only by user request**, OR a mechanism is provided to turn off automatic context changes. This is the strictest level of the "predictable" guideline — it closes all the gaps left by 3.2.1 (On Focus) and 3.2.2 (On Input).

A **change of context** includes: opening a new window/tab, navigating to a different page, submitting a form, or moving keyboard focus to a different element.

| Behavior | Compliant? |
|---|---|
| New window opened only when user clicks a link labeled "opens new window" | Yes |
| Auto-refresh that updates content in place | Yes — content change, not context change |
| Meta refresh with a time delay causing a redirect | **No** |
| Auto-submit form on last field entry | **No** |
| Pop-up on page load (not user-triggered) | **No** |
| Instant server-side redirect (301/302) | Yes — transparent to user |

---

## Intent

3.2.5 provides the highest protection against unexpected context shifts. Users who cannot perceive the entire viewport simultaneously — including blind users, low-vision users, and those with cognitive disabilities — are most harmed when context changes happen without their command. This criterion ensures the user is always the initiator.

---

## Benefits

| User Group | How They Benefit |
|---|---|
| Blind / screen reader users | Never lose context to unsolicited page or window changes |
| Low-vision users | Spatial orientation is not disrupted by automatic redirects |
| Cognitive disability users | No disorientation from auto-refresh or unprompted navigation |
| Motor-impaired users | Cannot be trapped by context shifts they cannot reverse quickly |
| Single-switch / scanning users | System-animated transitions can optionally be enabled per their preference |

---

## Pass / Fail Examples

### Failures

```html
<!-- FAIL — meta refresh redirects after delay -->
<meta http-equiv="refresh" content="10; url=/new-page" />

<!-- FAIL — auto-submitting form after last field blur -->
<input type="text" id="zip" onblur="checkAndSubmit()" />

<!-- FAIL — new window opens on page load, not user request -->
<script>window.open('/promo', '_blank');</script>

<!-- FAIL — select element navigates without user pressing a button -->
<select onchange="window.location = this.value">
  <option value="/en">English</option>
  <option value="/fr">Français</option>
</select>
```

### Passes

```html
<!-- PASS — new window only on user click, link text warns user -->
<a href="/report.pdf" target="_blank">
  Download report (opens in new tab)
</a>

<!-- PASS — live region updates content in place; no context change -->
<div aria-live="polite" id="stock-ticker">$MSFT 420.00</div>
<button onclick="refreshTicker()">Refresh quotes</button>

<!-- PASS — instant server-side redirect (transparent) -->
<!-- 301 Moved Permanently — server redirects before page renders -->

<!-- PASS — select + explicit go button -->
<select id="lang-select">
  <option value="/en">English</option>
  <option value="/fr">Français</option>
</select>
<button onclick="window.location = document.getElementById('lang-select').value">
  Switch language
</button>
```

---

## Applicable Techniques

**Sufficient:**
- **G76** — Provide an "Update now" button instead of auto-refreshing content.
- **SVR1** — Use server-side redirects (instant, not timed) rather than client-side meta refresh.
- **H83** — Use `target` attribute to open new windows only on user request; indicate this in link text.
- **SCR19** — Use `onchange` on `<select>` only for content changes that do not alter context.
- **G201** — Provide advance warning before opening new windows.

**Failures to avoid:**
- **F22** — Opening new windows that are not requested by the user.
- **F41** — Using meta refresh with a time-out to reload or redirect a page.
- **F52** — Opening a new window when a user enters text into an input field.

---

## How to Apply This Skill

### Quick Audit Checklist

- [ ] No `<meta http-equiv="refresh">` with a non-zero delay.
- [ ] No `window.open()` called outside of a direct user event handler (click, keydown Enter/Space).
- [ ] Auto-refreshing dashboards provide an "Update now" button and allow the user to pause.
- [ ] `<select>` elements that navigate use an explicit submit button, not `onchange`.
- [ ] Links opening new tabs/windows include visible text warning (e.g., "opens in new tab") or an icon with an accessible label.
- [ ] Page-load scripts do not open dialogs, pop-ups, or redirects.

---

## Power Platform / React Specific Guidance

### React — Safe Window Opening

```tsx
// FAIL — window opens outside user interaction
React.useEffect(() => {
  window.open('/promo', '_blank');
}, []);

// PASS — window opens only on user click
const OpenPromo = () => (
  <button
    onClick={() => window.open('/promo', '_blank', 'noopener,noreferrer')}
  >
    View promotion (opens in new tab)
  </button>
);
```

### Auto-Refreshing Dashboards

```tsx
// PASS — user controls refresh; no automatic context change
const Dashboard = () => {
  const [data, setData] = React.useState(null);
  const refresh = async () => setData(await fetchData());

  return (
    <>
      <button onClick={refresh}>Refresh data</button>
      <div aria-live="polite">{data ? <DataTable data={data} /> : 'Loading…'}</div>
    </>
  );
};

// If auto-refresh is required, provide a pause control
const AutoDashboard = () => {
  const [paused, setPaused] = React.useState(false);
  React.useEffect(() => {
    if (paused) return;
    const id = setInterval(fetchAndUpdate, 30_000);
    return () => clearInterval(id);
  }, [paused]);

  return (
    <button onClick={() => setPaused(p => !p)}>
      {paused ? 'Resume auto-refresh' : 'Pause auto-refresh'}
    </button>
  );
};
```

### Fluent UI — Link Target

```tsx
import { Link } from '@fluentui/react';

// PASS — new window with user warning
<Link href="/report.pdf" target="_blank" rel="noopener noreferrer">
  Download report{' '}
  <span aria-label="opens in new tab">
    <Icon iconName="OpenInNewTab" aria-hidden />
  </span>
</Link>
```

### Power Pages

- Remove any JavaScript that calls `window.open()` on page load or on a timer.
- Replace meta refresh snippets with proper server-side redirects in the site settings.
- Configure portals' session timeout warning as a dialog with "Extend session" button, not an automatic redirect.

### Power Apps Canvas Apps

Avoid using `Navigate()` or `Launch()` in `OnVisible` or `Timer.OnTimerEnd` without a user-controlled trigger. Use `Timer.AutoStart = false` and connect `Timer.OnTimerEnd` only to non-context-changing actions (e.g., refreshing a collection).

---

## Exceptions

Single-switch users or users with specific motion preferences may benefit from auto-advancing slide shows or carousels. When such features exist:
- Provide a pause/stop mechanism (see 2.2.2 Pause, Stop, Hide).
- Ensure the user can configure auto-advance as a preference rather than a system default.

---

## Related Criteria

- **3.2.1 On Focus (A)** — Focus events must not trigger context changes.
- **3.2.2 On Input (A)** — Input setting changes must not auto-trigger context changes.
- **2.2.2 Pause, Stop, Hide (A)** — Auto-updating content must be pausable.
- **1.3.1 Info and Relationships (A)** — Warnings about new windows must be programmatically associated with the link.
