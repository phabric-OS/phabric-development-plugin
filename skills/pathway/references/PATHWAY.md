# Pathway — MANDATORY rules

**Read this file before writing, reviewing, or generating any code that raises or reads Pathway
tickets** — the support button and dialog, `src/services/pathway.ts`, or the Pathway data source and
the shared connection reference behind it. The tk accelis design system's GUIDELINES.md §15
points here for the wiring: if a Pathway form is being built and this file is missing, **stop and
ask** — never invent endpoints, ids or keys.

Pathway is the SCX support and ticketing service. Every Code App lets its users raise a **Change
Request** or **Solution Support** ticket against the app itself, from anywhere in the app, through the
**SCX Pathway Tickets** custom connector (Pathway Ticket API v1).

## Non-negotiables at a glance

| # | Rule | How it fails when broken |
| - | --- | --- |
| 1 | Only the **PROD** base URL, `https://scxpathway.com/api` — never `/api/test` or `/api/dev` | Tickets land in a Pathway environment nobody works, or every call fails `401 KEY_ENV_MISMATCH` |
| 2 | Every Code App uses the **one shared connection reference `tmx_SCXPathwayTicketsGeneral`** (solution `SCX_AER_US_CustomConnectors`), already bound to a connection in DEV, TEST and PROD. **Never create a per-app connection, connection reference or API key**, and never add the shared reference to the project solution | Per-app connections, keys and deployment-settings mappings to set up in every stage, for every solution — the setup this rule retired |
| 3 | **API keys never enter the project** — not in code, config, `.env`, deployment settings, environment variables, docs or chat. They live only in the shared reference's **connections**, which the platform admin maintains | A key in the repo can raise tickets as anyone in the company (Pathway's own warning) |
| 4 | Setup only **adds the data source** against the shared reference. Nothing is provisioned per app, Test/Prod imports need **no deployment-settings entry** for it, and **Claude never handles a key** | Imports asking for a connection nobody owns; Claude-handled secrets |
| 5 | **Claude Design projects** build the Pathway form from the design system's `templates/pathway-support/` (GUIDELINES.md §15) — copy it, don't rebuild it | Off-brand, inconsistent support forms across apps |

Reference implementation (copied into each project at setup):
`src/services/pathway.ts` · `src/features/pathway-support/`

---

## 1. One base URL: PROD

The Ticket API has a base URL per Pathway environment (`/api`, `/api/test`, `/api/dev`). Code Apps use
**only `https://scxpathway.com/api`**, from every Power Platform stage — a Code App's TEST stage is
still a real app with real users raising real tickets.

The URL is not in the app at all: it is the **backend URL of the SCX Pathway Tickets custom
connector**, which is the same in all three SCX AER environments. The app calls connector operations,
never a URL — so there is nothing to switch per stage and nothing to get wrong in code. Code Apps run
with CSP `connect-src 'none'`; a raw `fetch` to Pathway would fail anyway.

## 2. Keys: one per stage, shared by every Code App

| Environment | Connection behind `tmx_SCXPathwayTicketsGeneral` | Key |
| --- | --- | --- |
| SCX AER DEV | the DEV connection | not used by apps — a deployed DEV build hides the support button (§4) |
| SCX AER TEST | the TEST connection | the shared TEST key (`pwk_live_…`) |
| SCX AER PROD | the PROD connection | the shared PROD key (`pwk_live_…`) |

- Both keys are `pwk_live_` keys, because only the PROD Pathway URL is used (rule 1).
- **The keys and connections belong to the platform admin who owns `SCX_AER_US_CustomConnectors`**,
  not to app developers. Setting up an app involves no key at all.
- A shared key loses nothing per app: each ticket names its app through `solutionId` (§4) and its
  requester through `requesterUpn` (§5).
- Keys are created in Pathway under **Admin Centre > API > API keys** with the **Create tickets**
  scope, and pasted **straight from Pathway into the connection** (make.powerapps.com → the
  environment → Connections → Edit) as the whole header value: `Bearer pwk_live_<secret>`. It is shown
  once; nothing else should ever hold it.
- **Expiry**: keys last at most 12 months. Pathway emails the owner 14 days before. Rotate by creating a
  new key, editing the connection, then revoking the old key — every Code App picks up the new key at
  once and none of them changes.

## 3. The connector and the connection reference

| Thing | Value |
| --- | --- |
| Custom connector | **SCX Pathway Tickets** (Dataverse connector `new_scx-20pathway-20tickets`, solution-aware) |
| Connector API name | **different in each environment** (`shared_new-5fscx-20pathway-20tickets-5f<hash>`) — registered per stage in the master repo's `environments.json` (`<stage>.pathway.apiName`); never hardcode it in app code |
| Connection reference | **`tmx_SCXPathwayTicketsGeneral`** (display name `SCX Pathway Tickets - General`) — the same logical name in every stage; in `project.config.json` → `pathway.connectionReference` |
| Owning solution | **`SCX_AER_US_CustomConnectors`** — with the connector itself. Unmanaged in DEV (solution id `641fc4d6-cdbd-f111-aaae-70a8a5665c6c`), managed in TEST and PROD |
| Connections | one per stage, already bound to the reference, maintained by the platform admin. The **DEV** one (`SCX Pathway Tickets - General`) must be **shared with every Code App developer**, as the Snowflake connections are |
| Operations | `ListTicketTypes`, `GetTicketType`, `ListTicketTypeFields`, `ListSolutions`, `CreateTicket` |

The whole block is registered in the master repo's `environments.json` (`dev.pathway`: API name, data
source name, connection, reference id and logical name, owning solution). Setup (`/setup-project`
step 7b) provisions nothing. Like Snowflake, it injects that block into `power.config.json` and runs
`npx pa app refresh data-source` to generate `SCXPathwayTicketsService`. So every new project is born
bound to the shared reference.

**The block must carry `sharedConnectionId`**
(`/providers/Microsoft.PowerApps/apis/<dev apiName>/connections/<dev connection>`). `npx pa app push`
doesn't send the reference's logical name; the platform finds the reference through the shared
connection. Without `sharedConnectionId` the deployed app depends on the connector, not on
`tmx_SCXPathwayTicketsGeneral`, and the solution doesn't list the reference as a dependency. The CLI
never writes it for this API-key connector, so every `npx pa app add data-source --connection-ref …`
for Pathway is followed by putting it back — part of the same sanctioned hand-edit.
`npx pa app refresh data-source` keeps it.

The CLI reads the connector's schema **through the DEV connection**. A developer it isn't shared with
gets `HTTP error status: 403 for GET …/connections/<id>`, on the refresh and on
`npx pa app add data-source --connection-ref tmx_SCXPathwayTicketsGeneral` alike. The fix is a share
from the connection's owner — never a per-app connection.

The reference never needs to be (and must not be) in the project solution: the project solution only
**depends** on it. That dependency is met in TEST and PROD, because `SCX_AER_US_CustomConnectors` is
already there.

**Test/Prod need no mapping**, the same as Snowflake: the reference is pre-bound in every stage, so
`deployment-settings/{test,prod}.json` carry no Pathway entry, and a Power Platform Pipelines
deployment has no Pathway connection to pick.

Adding the data source regenerates shared codegen, so a Snowflake project re-runs
`node scripts/split-snowflake-datasources.mjs --check` afterwards (`SNOWFLAKE.md` rule 7).

## 4. Which solution a ticket is filed against

The design system's rule: **never ask the user which solution a ticket is about** — the host app is
the solution. Pathway's catalogue has one entry per Power Platform environment the app lives in, so
the app keeps one id per stage in `project.config.json`:

```json
"pathway": {
  "connectionReference": "tmx_SCXPathwayTicketsGeneral",
  "testSolutionId": "",
  "prodSolutionId": ""
}
```

- The ids are Pathway `tkscx_solutionid` GUIDs. A solution can only enter the catalogue **once the
  Power Platform solution exists in that environment**, so both start empty at setup and are filled
  by the developer after the first promotion to TEST and to PROD.
- Find them with the Pathway MCP (`list_solutions` with `search` = the app name — add
  `includeHidden: true` for the TEST entry — then `get_solution` to confirm the environment), or with the
  connector's `ListSolutions` / `GET /solutions` (PROD solutions only).
- `src/services/pathway.ts` picks the id by comparing `getContext()`'s `environmentId` with
  `project.config.json` → `environmentSet.test/prod.environmentId`. **DEV, an unknown environment or
  an empty id = Pathway unavailable**, and the support button is hidden.

## 5. Raising a ticket

In-app forms offer only **Change Request** and **Solution Support** (GUIDELINES §15.2). Other ticket
types stay in the Pathway portal.

| Type | Ticket type id | Required question (field id) |
| --- | --- | --- |
| Change Request | `23173570-1bbb-f011-bbd2-7c1e5235aa84` | `851bed23-1cbb-f011-bbd2-7ced8d3fa05e` — "Please describe the proposed change" |
| Solution Support | `d44582c8-1bbb-f011-bbd2-7ced8d3fa05e` | `d8f9ea42-1cbb-f011-bbd2-7ced8d3fa05e` — "Please describe the issue, if possible describing steps on how to replicate" |

Both types also have an optional **file** question, which v1 of the API cannot accept — it is left out
(GUIDELINES 3.0.0 removed attachments from Pathway forms). Neither type uses a location, urgency or
impact.

The form's `onSubmit({ type, solution, title, answers })` maps to `CreateTicket`:

| Body property | Value |
| --- | --- |
| `requesterUpn` | the signed-in user's UPN from `getContext()` — never typed, never shown |
| `ticketTypeId` | the type's id (table above) |
| `subject` | the Title, trimmed, 1–100 characters |
| `solutionId` | this stage's id (§4) |
| `fields` | `[{ fieldId: <required question>, value: <the markdown answer> }]` |

It returns `{ ref: ticketNumber, url }`; show the number and give the user the `url`.

- **Copy matches the portal word for word** (GUIDELINES §15.4): `pathway.ts` reads the live
  description and question label (`GetTicketType` + `ListTicketTypeFields`) and falls back to the
  table above when it can't.
- **Timeout 60 s, no automatic retry.** Creating a ticket usually takes 15–20 s, and v1 has no
  idempotency key — a retried POST after a timeout can raise a duplicate. On a timeout, tell the user
  to check their Pathway email before submitting again.
- **Branch on `error.code`, never the message.** `mapPathwayError()` in `pathway.ts` turns each code
  into a sentence the user can act on; `TEST_ACCESS_REQUIRED` (the requester has no access to the TEST
  solution) and `REQUESTER_NOT_FOUND` are the ones users actually hit. Keep the `requestId` in the
  console log — it is what the Pathway team asks for.
- **Rate limit**: about 20 requests per 10 s per IP. The ticket-type reads are cached for the
  session; never poll Pathway.

## 6. Local development

DEV builds (`npm run dev`) use an in-memory mock: the button is always shown, the static copy is
used, and a submit returns a fake ticket number after a short delay. `getContext()` never resolves
on localhost, so the mock never calls it. To test the error states:

```js
window.__simulatePathwayError('TEST_ACCESS_REQUIRED') // next submit fails with this code
window.__simulatePathwayError(null)                   // back to success
```

## 7. The UI

- **Claude Design route**: setup step 11a ports `templates/pathway-support/PathwaySupport.dc.html`
  to `src/features/pathway-support/components/PathwaySupportDialog.tsx` — entry point, anatomy,
  questionnaire and motion exactly per GUIDELINES §15 — and wires its `onSubmit` to
  `usePathwaySupport`. Record the port in `src/ui/VERSIONS.local.json`.
- **Every other route**: the plain `PathwaySupport.tsx` fallback (same questionnaire, no design-system
  dependency) is mounted instead.
- Either way, mount it **once** in the app shell, inside `AuthBootstrap` and `QueryClientProvider`.
  It calls `useUpdateHold(open)` and `useUpdatePause(dirty)`, so a version-polling reload never
  discards a ticket the user is still writing.

## 8. Enforcement

- `pipelines/validate-pr.yml` fails any PR containing a `pwk_live_`/`pwk_test_`/`pwk_dev_` key.
- If a key may have leaked anyway, **tell the platform admin at once**: they revoke it in Pathway,
  create a new one and edit the shared connection — removing it from git history is not enough. Every
  Code App on that stage fails `KEY_REVOKED` until the connection holds the new key.
- `/compliance-review` (rule P5) flags a project still bound to a per-app reference.
- `/compliance-review` (rule P6) flags a Pathway data source without `sharedConnectionId` (§3).

## 9. Moving an app off its per-app reference

Apps set up before the shared reference have their own `Pathway | <app_name>` connection reference
(`<publisherPrefix>_Pathway<Acronym>`), connections in DEV, TEST and PROD, their own keys, and an
entry in `deployment-settings/{test,prod}.json`. Re-point them in this order. **The old connections
must keep working until TEST and PROD run the re-pointed version.**

1. Swap the data source (the generated `SCXPathwayTicketsService` keeps its name, so `pathway.ts` does
   not change). `remove` needs the **data source name** in `--name` — `environments.json` →
   `dev.pathway.dataSource`, the entry in the Pathway block's `dataSources`. Without it the CLI looks
   for a data source named after the connector and fails (`Data source 'shared_new-…' was not found`):
   ```bash
   npx pa app remove data-source --connector <dev apiName> --name <dev dataSource> --force
   npx pa app add data-source --connector <dev apiName> --connection-ref tmx_SCXPathwayTicketsGeneral --solution-id 641fc4d6-cdbd-f111-aaae-70a8a5665c6c
   ```
   Run the `add` only once the `remove` reports `… deleted successfully`. An `add` beside the old data
   source doesn't replace it: the CLI adds a second one, `<dev dataSource>_1`
   (`SCXPathwayTickets_1Service`), and `pathway.ts` keeps calling the old one on the per-app reference.
   Check: one Pathway block in `power.config.json`, bound to `tmx_SCXPathwayTicketsGeneral`, with
   `dataSources` = `<dev dataSource>`, and no `_1` file under `src/generated/` or `.power/schemas/`.

   **Already got a `_1`?** If it isn't committed, `git restore -- power.config.json .power src/generated`
   and `git clean -fd -- .power src/generated` put back what the CLI last wrote; then run the two
   commands above. If it is committed, remove both through the CLI — the duplicate first — then run
   them:
   ```bash
   npx pa app remove data-source --connector <dev apiName> --name <dev dataSource>_1 --force
   npx pa app remove data-source --connector <dev apiName> --name <dev dataSource> --force
   ```
   Never fix it by editing `power.config.json` or by importing the `_1` service in `pathway.ts`.

   Then add `sharedConnectionId` to the new Pathway entry in `power.config.json` —
   `"/providers/Microsoft.PowerApps/apis/<dev apiName>/connections/<dev pathway.connection>"` (§3). The
   CLI leaves it out, and without it the push binds the connector, not the reference.

   Snowflake projects: `node scripts/split-snowflake-datasources.mjs`, then `--check` (`SNOWFLAKE.md`
   rule 7).
2. Set `project.config.json` → `pathway.connectionReference` to `tmx_SCXPathwayTicketsGeneral`.
3. Remove the old reference's entry from `deployment-settings/test.json` and `prod.json`
   (`ConnectionReferences[]`).
4. `npm run build`, then `/deploy-dev`.
5. In DEV, remove the old `Pathway | <app_name>` reference from the project solution, then delete it.
   The next managed promotion, imported as an upgrade, removes it from TEST and PROD.
6. Once TEST and PROD run that version, the developer deletes the old `Pathway | <app_name>`
   connections in all three stages and **revokes the app's own TEST and PROD keys in Pathway**.
   Claude never touches a key.
