---
name: codeapp-hidenavbar
model: claude-sonnet-5-5
effort: medium
description: Use when the user wants a Power Apps code app to hide the Power Apps player navigation bar on launch (redirect the player URL to include hidenavbar=true). Finds the code app(s) in the local project, asks the developer to confirm the correct one, then adds src/lib/hide-navbar.ts and wires forceHideNavBar() into the entry file.
---

# codeapp-hidenavbar

Adds a launch-time redirect so the Power Apps player is reloaded with `hidenavbar=true`, hiding its nav bar. `hidenavbar` is a *player* parameter; the code app runs one iframe below the player, so the only lever is navigating `window.top`. The bundled `hide-navbar.ts.template` (next to this file) is the reference implementation, copied from Member Registry.

## Step 1 — Find the code app(s)

A code app is a directory containing `power.config.json` with `"appType": "CodeApp"`.

```bash
find . -name power.config.json -not -path "*/node_modules/*" -not -path "*/dist/*" -not -path "*/.git/*"
```

Keep only those with `"appType": "CodeApp"`. For each, read `appDisplayName`, `appId`, `environmentId`, and note its directory.

- **Zero found:** stop and tell the user no code app exists under the current directory.
- **One or more found:** go to Step 2. Never skip confirmation, even for a single match — a project folder may hold several code apps and the developer must verify the target.

## Step 2 — Confirm the target (REQUIRED, before any edit)

Use AskUserQuestion. Show each candidate with enough to tell them apart:

```
Code app found: <appDisplayName>
  Path:          <relative dir>
  App ID:        <appId>
  Environment:   <environmentId>
  Entry file:    <src/main.tsx or detected>
```

Options: one per candidate (label = `appDisplayName` + path), plus the automatic "Other" for a different path. State plainly: "hidenavbar will be added to the app selected here." Do not modify any file until the user selects one. If the user picks "Other", re-run Step 1 against that path.

## Step 3 — Preflight on the confirmed app

In the confirmed directory:

1. `package.json` must list `@microsoft/power-apps` (it supplies `getContext()`). If missing, tell the user and stop — do not install without asking.
2. Find the entry file: read `index.html` for the `<script type="module" src=...>` (usually `/src/main.tsx`). 
3. If `src/lib/hide-navbar.ts` already exists or the entry file already references `forceHideNavBar`/`hidenavbar`, report that the feature is present, show a diff against the template, and ask before changing anything.
4. Check import-path style used by the entry file (e.g. `./App.tsx` with explicit extensions) and match it.

## Step 4 — Implement

1. Copy `hide-navbar.ts.template` to `<app>/src/lib/hide-navbar.ts` (create `src/lib` if needed). Do not edit the logic. Adjust only the `ATTEMPTED_KEY` prefix (`"dcma.hidenavbar.attempted"`) to something app-specific, e.g. `"<kebab-appDisplayName>.hidenavbar.attempted"`, and remove the "see the esbuild recipe in CLAUDE.md" sentence if the app has no such file.
2. In the entry file, add the import and call it **before** `createRoot(...).render(...)`, not awaited:

   ```ts
   import { forceHideNavBar } from "./lib/hide-navbar.ts";

   // Before render: if this load is going to bounce the player, the sooner it
   // starts the less of the app the user watches get built and thrown away.
   forceHideNavBar();
   ```
3. Keep these safety properties intact (they are why the code fails closed):
   - skip in `import.meta.env.DEV`;
   - act only when `window.parent === window.top` (never yank a SharePoint/Teams host);
   - origin comes from `document.referrer`, never hard-coded;
   - one attempt per tab via `sessionStorage`, written *before* the redirect;
   - `top.location.replace`, and every failure path leaves the nav bar visible.

## Step 5 — Verify

From the app directory run the type check/build the project uses (`npx tsc -b` and/or `npm run build`, and `npm run lint` if defined). Fix errors in the new code only.

Optionally sanity-check the pure function with esbuild or tsx: for referrer `https://apps.gov.powerapps.us/` with ids and `queryParams {tenantId: "x"}` the result should be `https://apps.gov.powerapps.us/play/e/<env>/a/<app>?tenantId=x&hidenavbar=true`; with `queryParams {hidenavbar: "true"}` or an `http:`/empty referrer it must return `null`.

## Step 6 — Report

Tell the user: which app was modified (name + path), files created/changed, check results, and that the effect only shows in a deployed player (DEV/Local Play deliberately skips it) and causes one visible player reload on first launch per tab. Alternative with no code: append `&hidenavbar=true` to the launch link. Do not commit unless asked.
