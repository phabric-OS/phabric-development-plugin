---
name: prototype-erd
description: Turn a schema into a picture — prototype DDL, a Snowflake database/schema, Dataverse tables, or a saved diagram id become an ERD Visualizer URL that draws the diagram — or read an existing link back and explain what view it carries. Works from any project. Use when the user wants to visualise, prototype, diagram, review, share, send, or hand off a data model, schema, or DDL, or asks what an ERD share link contains.
user-invocable: true
allowed-tools: Read, Write, Grep, Glob, Bash, PowerShell, AskUserQuestion
---

# /prototype-erd — draw a schema, from any project

The ERD Visualizer draws a schema from a URL. The link **carries the view rather than pointing at
one**: the source, a prototype's whole DDL, bridged Dataverse tables, the toggles, optionally the
arrangement and the selection. Nothing has to be saved anywhere first.

That is what makes this useful outside the Visualizer's own repo. **Any project that produces DDL can
hand over a picture of it** — the `docs/sql/` script a session just wrote, a proposed
`docs/DATA_MODEL.md`, a migration in a PR. Reach for this whenever a schema is the thing being
discussed and a diagram would land better than a wall of `CREATE TABLE`.

**The highest-value moment is the data-model approval gate.** `/setup-project` step 6 and any later
schema change require the user to approve a model before anything is created — a link here means they
approve a diagram instead of reading DDL. Offer one every time you present a data model.

**Never hand-assemble one of these URLs.** Percent-encoding multi-line DDL, `deflate-raw`, base64url
and the field vocabulary all have to be exactly right, and a wrong link fails silently by opening the
wrong view. Always use the CLI below: it holds the app's real codec and round-trip-verifies its own
output before printing it.

## The command

The CLI is **vendored into this skill folder** — plain JavaScript, only `node:` builtins, no
TypeScript, no `npm install`, any Node ≥ 18, any working directory. From a project root:

```bash
node .claude/skills/prototype-erd/prototype-erd.mjs --help
```

```powershell
node .claude\skills\prototype-erd\prototype-erd.mjs --help
```

Resolve it in this order and use the first that exists:

1. `scripts/share-link.mjs` — **only inside the `scx_aer_us_erd-visualizer` repo.** Same CLI run
   against the live TypeScript, so it reflects codec changes not yet re-vendored.
2. `.claude/skills/prototype-erd/prototype-erd.mjs` — the vendored copy. **This is the normal path**
   in every generated project.
3. `~/.claude/skills/share-link/share-link.mjs` — a machine-global install, if the developer has one.

**The CLI still self-identifies as `share-link`** in `--help` and `--version`, and its optional
config file is `share-link.config.json` beside the script. Same tool; only the skill was renamed. Do
not hand-edit the `.mjs` — it is a generated bundle, and edits are lost on the next re-vendor.

**Staleness:** the vendored copy is a point-in-time bundle of the app's `shareCodec.ts` /
`ShareState.ts`. `--version` prints its `field-set` and build date. It is refreshed by copying
`scripts/share-link.mjs` from the ERD Visualizer repo over
`.claude/skills/prototype-erd/prototype-erd.mjs` — a PR to `tka-sol-master`, not something to do from
a generated project.

## 1. Where does it point?

**At the Prod app, always — there is nothing to set up.** The Prod environment and app ids are built
into the script, so a link is sendable the moment it is printed, from any project and on any machine.

`--version` shows it and **which rule chose it**:

```
base URL   https://apps.powerapps.com/play/e/e65315ef-…/a/81e6dd07-…  [Prod app (built in)]
```

Resolution order: `--base` → `$ERD_VISUALIZER_URL` → `share-link.config.json` beside the script →
**the Prod app**. The first three exist for a deliberate Dev or localhost link, and each one makes the
script warn that the link does not open Prod.

**Treat that warning as a stop sign.** `this link does NOT open the Prod app` means the recipient will
most likely get an error instead of a diagram — drop the override (unset `$ERD_VISUALIZER_URL`, or
clear `baseUrl` from `share-link.config.json`) and regenerate before handing anything over.
`--set-base` repoints this copy permanently and is almost never what you want now that Prod is the
default.

Sharing a Dev-only prototype on purpose? Pass `--base` explicitly and **say in your message that the
link opens Dev**, so nobody forwards it to someone who cannot open it.

## 2. What are they visualising?

| They have | Flags |
|---|---|
| DDL in a file (`docs/sql/03_orders.sql`) | `--sql <file>` (path is relative to the current directory) |
| DDL in the conversation, or one you just generated | `--sql-text "<ddl>"` |
| a Snowflake schema | `--db TKDEV_POWERAPPDB --schema CORE` |
| the whole Dataverse environment | `--dataverse` |
| one Dataverse table and what it relates to | `--table scx_shipment` |
| a saved diagram | `--diagram <guid>` |
| a saved diagram, kept short | `--diagram <guid> --pointer` |

**The prototype case is the one that travels.** `--sql`/`--sql-text` needs no saved diagram, no
database access, and no prior visit to the app — which is exactly the situation in another project,
and exactly the situation at an approval gate where the tables do not exist yet. For a long DDL,
write it to a file and use `--sql`; shells mangle multi-line arguments.

**Never invent a diagram id** — they are GUIDs from the app. If the user names a diagram instead of
giving an id, ask for it.

## 3. Make the link land

| Want | Flag |
|---|---|
| Bridge live Dataverse tables onto a prototype **or a Snowflake schema** | `--bridge systemuser,scx_shipment` |
| Point at one table or column | `--select ENTITY` / `--select ENTITY::COLUMN` |
| Open on the DDL editor, the bridge panel, or fold the rail away | `--rail prototype` / `--rail bridge` / `--rail closed` |
| Show audit columns, mute lineage | `--audit`, `--no-lineage` |
| Carry an arrangement | `--pos "ENT:x,y;ENT:x,y"` |

`--select` is the highest-value option and the most under-used: it is the difference between "here's
the schema" and "look at this column". Offer it whenever the request names a specific table or column.

**Entity ids differ per source:**

| Source | Entity id | Example |
|---|---|---|
| Snowflake | `DATABASE.SCHEMA.TABLE` | `TKDEV_POWERAPPDB.ERD_VISUALIZER.DIAGRAM` |
| Dataverse | the logical name | `systemuser` |
| Prototype | the table name **exactly as the DDL writes it**, schema-qualified only if the DDL is | `ORDER_HEADER` |

For a prototype, read the id out of the `CREATE TABLE` statement — and let the script check you. It
parses the DDL with the app's own parser and warns *before printing* when the link would quietly do
nothing:

- `--select` or `--pos` naming a table the DDL does not declare (it lists the ids that *are* there)
- `--select` naming a column that table does not have
- **`--select` on an audit column** (`CREATED_BY`, `MODIFIED_ON`, `CAPTURED_BY`, …) without `--audit`
  — those are hidden by default, so the highlight lands on a row that is not on the card
- DDL that parses to zero tables, or statements the parser could not draw
- a `--bridge` value not shaped like a Dataverse logical name

Fix and re-run rather than passing these on with the link.

**`draws N table(s), M edge(s)` is a free check on your DDL.** Per `SNOWFLAKE.md`, foreign keys are
`VARCHAR(36)` GUIDs — but only a declared `REFERENCES` / `FOREIGN KEY` clause draws an edge. A model
you believe is related coming back with `0 edge(s)` usually means the constraints are missing from the
script, not that the diagram is wrong. Say so rather than shipping the link.

## 4. Length: usually not your problem

**A big `.sql` file does not need special handling.** Past 8,000 characters the script minifies the
DDL by itself — comments and indentation out, everything the diagram is drawn from intact — and says
so. A ~22-table schema goes from ~8,300 characters to ~3,200 that way. Hand the link over.

Only reach for a flag when the default is wrong for the situation:

| Situation | Flag |
|---|---|
| Going into a work item or a chat message — compact regardless of length | `--minify` |
| The DDL's `--` banners are the point (a migration note, an ADR) and length is fine | `--no-minify` |
| Still too long, and a structural picture is enough | `--no-docs` — **lossy**, drops `COMMENT` clauses, so the cards lose their descriptions |

`--no-docs` is a real loss here: `SNOWFLAKE.md` requires a `COMMENT` on every column, so the comments
*are* the column documentation. Prefer `--json` over dropping them.

When it minifies, **say so when you hand the link over**: the recipient's DDL editor shows the compact
form. `--json` always carries the DDL as authored, and is the right answer when someone needs the text
rather than the picture.

## 5. Report honestly

The script prints the URL, then `format`, `base` (**and where it came from**), `verified`, and what the
link carries — including how many tables and edges the DDL actually draws. Relay that, and act on the
length rather than forwarding the warning:

| Length | Do |
|---|---|
| under 2,000 | Nothing. Hand it over. |
| 2,000 – 8,000 | Mention it wraps in some mail clients but works pasted whole. |
| **over 8,000 even minified** | **Do not just hand it over.** Offer `--no-docs`, or send `--json` (the state document — the app's *Open a shared view* box accepts it). Do **not** offer `--diagram --pointer` for a prototype: prototypes cannot be saved as diagrams yet. |

`verified` means the script decoded its own output back and got the requested view — and when the DDL
was minified, that it **parses to the same map**. If `verified` is missing, something is wrong and the
link should not go out.

Other flags: `--quiet` prints the URL alone for piping; `--json` prints the state document;
`--format readable` forces the long legible form for someone who wants to edit the parameters.

## 6. Reading a link back

```bash
node .claude/skills/prototype-erd/prototype-erd.mjs --decode "https://…?erd=z…"
```

Takes a URL, a bare query string, a state JSON document, a bare `erd=` value, or `@file`. Use it
whenever someone asks what a link shows, pastes one they were sent, or says a link "opens the wrong
thing". The DDL is elided by default; `--full` prints it.

## Guardrails

- **A link is not approval, and it is not execution.** DDL in a link is parsed, never run — not by the
  app, not by this script. Making a prototype real is a numbered script in `docs/sql/` that **a human
  reviewed and approved**, run with the `snow` CLI (`SNOWFLAKE.md` rule 6). Sending a diagram is not
  that approval; say so if the user seems to expect the link to create anything.
- **A link is not an access grant.** It carries no credentials and no data rows. The recipient still
  signs in, still passes the app's role gate, and still reads Snowflake and Dataverse under their own
  access — a link into a schema they cannot see draws nothing. Never offer a link as a way around a
  permission someone lacks.
- **Do not encode anything sensitive.** A URL travels through mail servers, chat logs and link
  scanners. Table and column names are documentation; credentials, data rows and personal data are
  not, and none of them belong in a `COMMENT` either. Check DDL that came from somewhere else before
  encoding it.
- **Do not edit a generated URL by hand.** Re-run with different flags. The one safe manual edit is
  appending a readable parameter to override a packed base (`&erdAudit=1`) — a documented feature of
  the format.

Full URL contract: `docs/SHARE_LINKS.md` in the `scx_aer_us_erd-visualizer` repo.
