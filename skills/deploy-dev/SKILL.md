---
name: deploy-dev
description: Deploy this Code App to the Dev environment — first deploy or subsequent updates. Runs the pre-deploy checklist (build, roles, gate, packages), builds, pushes into the solution, captures the app URL and verifies. Use when the user wants to deploy, push, or ship the app to Dev.
user-invocable: true
allowed-tools: Read, Edit, Write, Grep, Glob, Bash, PowerShell, AskUserQuestion, TodoWrite
---

# /deploy-dev — deploy to the Dev environment

Development happens locally on **mock providers**; this skill takes the app to Dev when it's ready
(first deploy of the working v1, and every Dev update after). Test/Prod are NEVER deployed this
way — that's managed solution promotion (see CLAUDE.md / `deployment.method` in `project.config.json`).

## Context

Read `project.config.json` for: solution unique name **and id** (`solution.id` — the push needs the
GUID), Dev environment ID/URL, app display name.
Read `power.config.json` (do not edit) to confirm `environmentId` matches the project's Dev
environment — if it doesn't, stop and reconcile before deploying anything.

## Pre-deploy checklist (all must pass — report failures with fixes and stop)

1. **Build**: `npm run build` exits 0.
2. **Packages**: `node scripts/check-packages.mjs` exits 0.
3. **Roles provisioned**: `src/permissions/roles.json` has ≥1 role with a non-empty
   `dataverseRoleId` and `dataverseProvisioned: true`. If not:
   `pwsh -File scripts/provision-roles.ps1 -EnvironmentUrl <devEnvUrl> -SolutionUniqueName <solution> -RolesFile src/permissions/roles.json -GrantBasePrivileges`.
4. **Gate wired**: `AuthBootstrap` wraps the app in `src/App.tsx` (grep for it). Never deploy
   without the gate.
5. **Version polling wired**: `power.config.json` lists the `canvasapp` data source, and every role
   in `roles.json` has `{ "table": "CanvasApp", "actions": ["read"], "depth": "Basic" }` (re-run
   `provision-roles.ps1` after adding it). Without either, the update check fails quietly and users
   stay on old builds. If `src/features/app-update/components/AppUpdateNotice.tsx` doesn't exist yet
   (only the `.template` — no design system with `UpdateNotice`), say so: users won't be told about
   new versions. That is a warning, not a stop.
6. **Pathway wired** (projects whose `power.config.json` has the Pathway data source — `PATHWAY.md`):
   `project.config.json` → `pathway.connectionReference` is the shared `tmx_SCXPathwayTicketsGeneral`,
   and the support button (`PathwaySupportDialog` or the `PathwaySupport` fallback) is mounted once
   in the app shell, and the Pathway entry in `power.config.json` has `sharedConnectionId` — without
   it the push binds the connector, not the reference (stop and fix per `PATHWAY.md` §3). A per-app `<prefix>_Pathway<Acronym>` reference still deploys, but say it is
   due for `PATHWAY.md` §9 — a warning, not a stop. Grep the working tree for
   `pwk_(live|test|dev)_[A-Za-z0-9]{6,}`: any hit is a stop, and the platform admin must revoke the
   key in Pathway. In Dev the button is **hidden by design** (no solution id) — that is not a
   failure.
7. **No forced mocks**: production builds use the real providers automatically
   (`import.meta.env.DEV` switches). Grep `src/` for any hardcoded mock overrides
   (e.g. forced `MockAuthProvider`, `localStorage` role overrides left enabled) — flag and remove.
8. **Uncommitted work**: warn if the working tree is dirty; recommend deploying from a committed
   state on a feature branch or `main`.

## Deploy

```bash
npx pa app get-settings --json
npm run build
npx pa app push --solution-id <solutionId>
```

`--solution-id` takes the solution **GUID** (`solution.id` in `project.config.json`), not the
unique name. Interactive browser auth on first run (`npx pa auth status` / `npx pa auth login`).
Capture the **app URL** from the output.

The push carries `appSettings` from `power.config.json`. `get-settings` must report
`"showHeader": false` (set at setup step 5); if it doesn't, run
`npx pa app set-setting --show-header false` (a CLI-owned write, not a hand-edit) before pushing.
That hides the default header controls; the purple Power Apps nav bar can still show — append
`hideNavBar=true` to the app URL to hide it.

If `npx pa` is not found or resolves to something else, the project-local CLI is missing: run
`npm install` (it is pinned in `devDependencies`). Never use `npx power-apps` — CLI 1.x ships only
the `pa` bin.

## Post-deploy

1. Verify the app appears **inside the solution** (make.powerapps.com → Solutions → the solution →
   Apps). If it landed outside the solution, investigate before continuing. Pathway projects: the
   app's dependencies list the connection reference `tmx_SCXPathwayTicketsGeneral`, not only the
   connector.
2. **First deploy only**: write the app URL into `README.md` (the "App (Dev)" line) and
   `project.config.json` (`appUrl`); commit via the normal feature-branch/PR flow.
3. Remind: users need one of the app's security roles (Power Platform admin center) to pass the
   gate — including the deploying developer.
4. **Update deploys** (not the first): anyone with the app open should see the update notice
   within about a minute of the push, counting down to a reload. If the notice is installed and
   nobody sees it, check the browser console for the `[useAppUpdate]` warning — usually the
   CanvasApp read privilege is missing.
5. Report: app URL, solution, environment, checklist results, and next steps (role assignment,
   promotion route per `deployment.method` when ready for Test).
