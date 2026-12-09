---
name: pathway
description: Wire, build, review, or troubleshoot Pathway support tickets in Power Apps code apps — the in-app "raise a Change Request / Solution Support ticket" button and dialog, `src/services/pathway.ts`, the SCX Pathway Tickets custom connector, and the one shared connection reference `tmx_SCXPathwayTicketsGeneral`. Covers the mandatory rules (PROD base URL only, shared reference, API keys never in the project), adding the data source and its `sharedConnectionId`, per-stage Pathway solution ids in project.config.json, CreateTicket mapping and error codes, the support dialog UI, and migrating an app off its old per-app Pathway reference. Use whenever the user mentions Pathway, scxpathway.com, support tickets or a support/help-desk button in a code app, `pwk_live_` keys, `SCXPathwayTicketsService`, `KEY_ENV_MISMATCH` / `TEST_ACCESS_REQUIRED` / `REQUESTER_NOT_FOUND` / `KEY_REVOKED`, a `_1` duplicate Pathway data source, or a 403 refreshing the Pathway connector — even if they never say "skill".
---

# Pathway tickets in code apps

Pathway is the SCX support and ticketing service. Every code app lets its users raise a **Change Request** or **Solution Support** ticket about the app itself, from anywhere in the app, through the **SCX Pathway Tickets** custom connector (Ticket API v1). The work almost never involves writing new integration code: the service, hooks and UI are reference implementations copied in at setup. What goes wrong is **wiring** — the wrong connection reference, a missing `sharedConnectionId`, a duplicate data source — and **secrets**: an API key that wanders into a repo can raise tickets as anyone in the company.

Paths below (`references/…`) are relative to this skill's directory, not the project.

## STOP — read the rules before touching Pathway code or config

`references/PATHWAY.md` is the **mandatory** ruleset — the canonical copy from `tka-sol-master`. Read the section for your task (router below) before writing, reviewing or generating anything that raises or reads Pathway tickets. If you are building a Pathway form and can't find the rules or the reference implementation, **stop and ask** — never invent endpoints, ids or keys.

| # | Rule | How it fails when broken |
| - | --- | --- |
| 1 | Only the **PROD** base URL `https://scxpathway.com/api` — from every stage. It lives in the connector, never in app code | Tickets land where nobody works, or `401 KEY_ENV_MISMATCH` |
| 2 | Every app uses the **one shared reference `tmx_SCXPathwayTicketsGeneral`** (solution `SCX_AER_US_CustomConnectors`). Never a per-app connection, reference or key; never add the shared reference to the project solution | Per-app plumbing to provision in every stage — the setup this rule retired |
| 3 | **API keys never enter the project** — not code, config, `.env`, deployment settings, env vars, docs or chat | A leaked key raises tickets as anyone |
| 4 | Setup only **adds the data source**. No per-app provisioning, no deployment-settings entry, **Claude never handles a key** | Imports asking for a connection nobody owns |
| 5 | Claude Design projects port the design system's `templates/pathway-support/` (GUIDELINES §15) — copy, don't rebuild | Off-brand, inconsistent support forms |

**These rules aren't up for negotiation in a session.** If someone asks to hardcode `/api/test`, create "just a quick" per-app connection, or paste a key into `.env` or this chat "to test", say which rule it breaks and give the compliant route. A different rule comes only from a reviewed PR to `PATHWAY.md` in `tka-sol-master`.

### If a key shows up

If a `pwk_live_…` / `pwk_test_…` / `pwk_dev_…` value appears anywhere — pasted in chat, in a diff, in a file — **don't use it, copy it, echo it, or write it anywhere**. Treat it as leaked: tell the user it must be reported to the platform admin, who revokes it in Pathway, creates a new key and edits the shared connection. Removing it from git history is not enough; until the connection holds the new key every app on that stage fails `KEY_REVOKED`. Keys are pasted by the admin straight from Pathway into the connection (`Bearer pwk_live_<secret>`) and nowhere else.

## Task router

| Task | Read |
| --- | --- |
| Wiring Pathway into a project / fixing the data source | [Wiring the data source](#wiring-the-data-source) below + `PATHWAY.md` §3 |
| Filling in `testSolutionId` / `prodSolutionId`, or "the support button is hidden" | `PATHWAY.md` §4 |
| Writing or reviewing ticket-raising code, error handling, copy | `PATHWAY.md` §5 |
| Local dev, mocking, rehearsing error states | `PATHWAY.md` §6 |
| Building or mounting the dialog | `PATHWAY.md` §7 |
| Moving an older app off its `Pathway \| <app_name>` reference | `PATHWAY.md` §9 — follow it in order |
| Connector API names, connection, reference ids per stage | `references/environments.md` |

## Wiring the data source

Nothing is provisioned per app. The connector, the shared reference and a connection in each of DEV/TEST/PROD already exist and belong to the platform admin. Wiring is:

1. **Inject the Pathway block** from `environments.json` → `dev.pathway` into `power.config.json` (the sanctioned hand-edit, like Snowflake's), then `npx pa app refresh data-source`. This generates `SCXPathwayTicketsService`. Values are in `references/environments.md`.
   - Fallback: `npx pa app add data-source --connector <dev apiName> --connection-ref tmx_SCXPathwayTicketsGeneral --solution-id 641fc4d6-cdbd-f111-aaae-70a8a5665c6c`.
2. **Make sure the block has `sharedConnectionId`**: `/providers/Microsoft.PowerApps/apis/<dev apiName>/connections/<dev connection>`. `npx pa app push` doesn't send the reference's logical name, so the platform finds the reference through that shared connection. Without it the deployed app depends on the connector rather than `tmx_SCXPathwayTicketsGeneral`, and the solution has no dependency on the reference. **`add data-source` always drops it for this API-key connector.** Put it back after every `add`. `refresh` keeps it.
3. **Don't add the reference to the project solution.** The project solution only *depends* on it; TEST and PROD satisfy that because `SCX_AER_US_CustomConnectors` is already there. `deployment-settings/{test,prod}.json` get **no** Pathway entry.
4. **Snowflake projects: re-check the split.** Adding a data source regenerates shared codegen. Run `node scripts/split-snowflake-datasources.mjs --check` (and the full split if it reports drift) — see the `snowflake` skill, rule 7.
5. Set `project.config.json` → `pathway.connectionReference` to `tmx_SCXPathwayTicketsGeneral`, and leave `testSolutionId` / `prodSolutionId` empty until the app has been promoted to those stages (`PATHWAY.md` §4).
6. `npm run build`.

The connector's API name is **different in every environment**. It belongs in `environments.json` and `power.config.json`, never in app code. The app calls connector operations (`ListTicketTypes`, `GetTicketType`, `ListTicketTypeFields`, `ListSolutions`, `CreateTicket`), never a URL; code apps run with CSP `connect-src 'none'`, so a raw `fetch` to Pathway fails anyway.

## Working with the reference implementation

`src/services/pathway.ts` and `src/features/pathway-support/` are copied from `tka-sol-master/templates/` at setup. Read them before changing anything — they already do what the rules require:

- `getPathwayAvailability()` picks this stage's solution id by matching `getContext()`'s environment id against `project.config.json` → `environmentSet`. **DEV, an unknown environment, or an empty id → unavailable, and the button is hidden.** That's by design, not a bug to "fix" by falling back to another stage's id.
- `getTicketTypeForm(kind)` reads live copy (`GetTicketType` + `ListTicketTypeFields`) so the dialog matches the portal word for word, falling back to static copy. Session-cached.
- `raiseTicket(input)` maps the form to `CreateTicket`: `requesterUpn` from `getContext()` (never typed or shown), `ticketTypeId`, trimmed `subject` (1–100 chars), this stage's `solutionId`, and `fields: [{ fieldId: <required question>, value: <markdown answer> }]`. Returns `{ ref, url }` — show the number and link the URL.
- **60 s timeout, no automatic retry.** Tickets take 15–20 s and v1 has no idempotency key, so a retry after a timeout can create a duplicate. On timeout, tell the user to check their Pathway email before resubmitting. Don't add retry logic.
- **Branch on `error.code`, never the message.** `mapPathwayError()` turns codes into actionable sentences; keep the `requestId` in the console log for the Pathway team.
- No polling — about 20 requests per 10 s per IP.
- Only **Change Request** and **Solution Support** are offered in-app. Ticket types have an optional file question that API v1 can't accept, so leave it out. Never ask the user which solution the ticket is about — the host app is the solution.

Mount the dialog **once** in the app shell, inside `AuthBootstrap` and `QueryClientProvider`. It holds/pauses version-polling reloads while open or dirty, so an update never discards a half-written ticket.

## Troubleshooting

| Symptom | Cause → fix |
| --- | --- |
| `HTTP error status: 403 for GET …/connections/<id>` on refresh or `add data-source` | The DEV connection isn't shared with this developer. Ask the connection's owner (platform admin) for a share — never create a per-app connection |
| Deployed app/solution doesn't list `tmx_SCXPathwayTicketsGeneral` as a dependency | `sharedConnectionId` missing from the Pathway block in `power.config.json`. Add it back (`/compliance-review` P6) |
| A second data source `<dataSource>_1` / `SCXPathwayTickets_1Service` | `add` ran beside the old data source instead of after a successful `remove`. Uncommitted: `git restore -- power.config.json .power src/generated` + `git clean -fd -- .power src/generated`. Committed: `remove` the `_1` then the original via the CLI, then re-add (`PATHWAY.md` §9). Never hand-edit it away or import the `_1` service |
| `Data source 'shared_new-…' was not found` on `remove` | `--name` needs the **data source name** (`dev.pathway.dataSource`), not the connector name |
| Support button never appears | DEV build, an unknown environment, or empty `testSolutionId`/`prodSolutionId` for this stage. Fill the id from the Pathway MCP (`list_solutions`, `search` = app name, `includeHidden: true` for TEST) |
| `401 KEY_ENV_MISMATCH` | Something points at `/api/test` or `/api/dev`. Only the PROD URL is valid (rule 1) — a connector/admin issue, not app code |
| `TEST_ACCESS_REQUIRED` / `REQUESTER_NOT_FOUND` | User-side: no access to the TEST solution in Pathway, or the UPN isn't a Pathway user. `mapPathwayError` already explains it; don't paper over it |
| `KEY_REVOKED` across every app on a stage | Key revoked or expired (12-month max). Platform admin creates a new key and edits the shared connection — no app changes |
| Project still bound to `Pathway \| <app_name>` / `<prefix>_Pathway<Acronym>` | Pre-shared-reference app (`/compliance-review` P5). Migrate per `PATHWAY.md` §9, in order; old connections keep working until TEST and PROD run the re-pointed version, and the developer — not Claude — revokes the old keys |

Local dev (`npm run dev`) uses an in-memory mock: the button is always shown and submits return a fake number. Rehearse errors with `window.__simulatePathwayError('TEST_ACCESS_REQUIRED')`, and reset with `null`.
