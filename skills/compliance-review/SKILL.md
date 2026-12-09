---
name: compliance-review
description: Review this Code App against the rules and contracts it carries — CLAUDE.md (the project constitution), the `pdp:snowflake` and `pdp:pathway` skill rules, the design-system rules and .plans/DATA_MODEL.md — find where the code has drifted out of compliance, and propose an ordered action plan to bring it back, fixing only what the developer picks. Use when the user wants a compliance review, a rules check, a pre-PR review against the project's conventions, or asks whether the project still follows the Snowflake / Pathway rules or CLAUDE.md.
user-invocable: true
allowed-tools: Read, Edit, Write, Grep, Glob, Bash, PowerShell, AskUserQuestion, TodoWrite, Agent
---

# /compliance-review — is this project still following its own rules?

The project carries its rules as markdown: `CLAUDE.md` (the constitution), the rules in the `pdp:snowflake` and
`pdp:pathway` skills, the design system's `CLAUDE.md`, `.plans/DATA_MODEL.md`. They are binding, and code drifts
away from them one reasonable-looking commit at a time. This skill answers three questions, in order:

1. **Where does the code break a rule?** — every finding names the rule (file + section/number),
   the file:line, and what is wrong.
2. **What does it take to get compliant again?** — an ordered action plan, blockers first, each step
   with the command that proves it worked.
3. **What does the developer want fixed now?** — asked, then applied only for what they pick.

**Reporting is read-only. Nothing is edited before the developer chooses.**

## The command

A self-contained scanner is installed beside this file: plain JavaScript, only `node:` builtins, any
Node ≥ 18, no `npm install` of its own.

```bash
node .claude/skills/compliance-review/compliance-scan.mjs --json > "<scratchpad>/compliance.json"
node .claude/skills/compliance-review/compliance-scan.mjs --list-rules
```

It detects the project's surfaces (Snowflake, Pathway, Claude Design) from `project.config.json` and
`power.config.json` and runs ~35 rules against `src/`, `docs/sql/` and `roles.json`. Flags:
`--only SF7,U1`, `--skip D4`, `--max-per-rule N`, `--strict` (exit 1 on any blocker), `--project <dir>`.

**Every hit is a candidate, not a verdict.** The scanner pattern-matches. It cannot tell a
`toISOString()` written to Snowflake from one written to a log, or know that a `fetch()` reads a
bundled asset. Confirming each candidate by reading the code is the job, and this step is where the
skill earns its keep.

## Step 1 — Scope

Read `project.config.json` and `power.config.json` (never edit either) and say which rule files
apply:

| Rule file | Applies when |
| --- | --- |
| `CLAUDE.md` | always |
| `pdp:snowflake` skill | Snowflake is a data source (or `docs/sql/` holds Snowflake DDL) |
| `pdp:pathway` skill | `power.config.json` has the Pathway data source / `pathway.connectionReference` is set |
| `.claude/skills/design-system/CLAUDE.md` + `SKILL.md` | the Claude Design route, once the design system is pulled |
| `.plans/DATA_MODEL.md` | always, as the source of truth for tables, columns and the privilege matrix |
| any other root `*.md` stating rules | read it and include its rules |

**Read every applicable rule file in full before judging anything** — for Snowflake and Pathway,
invoke the `pdp:snowflake` / `pdp:pathway` skill and read its rules; for the rest, the copy
in the project is the one that binds. If the user named a rule file, a folder or a rule
(`/compliance-review pdp:snowflake`, `/compliance-review src/features/invoices`), narrow to that and
say so.

## Step 2 — Run the deterministic checks

These already exist; reuse them, don't reimplement them. Run whichever the project has, and record
pass/fail with the output:

```bash
node scripts/check-packages.mjs                      # approved-packages.json allowlist (CI runs it)
node scripts/split-snowflake-datasources.mjs --check # pdp:snowflake rule 7 — read/write/delete split
git grep -nIE 'pwk_(live|test|dev)_[A-Za-z0-9]{6,}' -- . ':!node_modules'   # pdp:pathway rule 3
npm run build
npm run lint:ds                                      # design-system adherence, if the script exists
```

A Pathway key hit is a stop. Report it at once, tell the developer to **revoke the key in Pathway**
(removing it from the file is not enough: it is in git history), and never echo the key.

## Step 3 — Run the scanner

Parse the JSON. Note `rulesNotRun` (surfaces absent) and `truncated` (more hits than listed; rerun
with `--only <id> --max-per-rule 500` for the full list when it matters).

## Step 4 — Confirm, then sweep what the scanner can't see

**Confirm each candidate.** Open the file and decide: real violation, or false positive with a reason.
Drop false positives from the report but count them ("12 candidates dropped: toISOString in
log payloads"). A whole category of false positives is worth a one-line note, so the next run's
reader doesn't redo it.

**Then sweep each rule file section by section** for what no regex finds. Examples:
- pdp:snowflake rule 5 (UPN user columns, display through the `systemuser` resolver)
- rule 9's day-bucketing via `CONVERT_TIMEZONE`
- a `queryAll` read left unbounded in its SQL
- rule 10's other compute costs: rows fetched to filter, count or sum in the browser, a function
  wrapped around a filtered column, Snowflake reads with no `staleTime`, search without a debounce.
  A pattern carrying a `// pdp:snowflake rule 10 — accepted: …` comment is a recorded decision, not a
  finding, unless the reason no longer holds
- generated code under `src/generated/` hand-edited. Use `git log --stat -- src/generated .power power.config.json`: a commit touching them that wasn't a CLI regeneration is suspect.
- the constitution's design rules (no unprompted subtext, design-system components before home-grown ones)
- the `.plans/DATA_MODEL.md` privilege matrix against `roles.json`

On a large codebase, fan out with the Agent tool: one Explore agent per rule file, each given that
file's rules and told to return confirmed file:line findings, not file dumps.

Severity:
- **Blocker** — breaks least privilege, security, data correctness or a MANDATORY section. Examples: wrong
  connection, hard-coded prefix, missing gate, Pathway key, PROD task impersonating DEV.
- **Major** — a binding rule broken without immediate harm. Examples: SQL outside `sql.ts`, missing column
  `COMMENT`, raw `fetch`.
- **Minor** — hygiene. Examples: a missing `useUpdatePause`, a raw hex colour, a missing package script.

## Step 5 — Report and plan

First a summary line: `N blockers · N major · N minor — <surfaces> — <rule files reviewed>`. Then a
compact table, blockers first:

```
Sev      Rule                      Where                               What's wrong → fix
BLOCKER  pdp:snowflake rule 7       src/features/tasks/api.ts:41        DELETE via execute() without role → { role: 'delete' }
BLOCKER  CLAUDE.md §App updates    src/permissions/roles.json          "Team Lead" lacks CanvasApp read → add row, re-provision
MAJOR    pdp:snowflake rule 3       src/features/report/Report.tsx:88   inline SELECT → move to sql.ts builder
```

Then the **action plan**: ordered steps grouped by rule, blockers first. Each step says what to
change, which files, and how to verify (the command above that should now pass, or the grep that
should now be empty). Call out steps that are **not code**:
- **DDL fixes** are new numbered scripts in `docs/sql/`, run only after a human approves that exact
  script (pdp:snowflake rule 6).
- **Role changes** need `scripts/provision-roles.ps1` re-run.
- **Data-source changes** need `node scripts/split-snowflake-datasources.mjs` after them.

End with **what wasn't checked**: rules not run, surfaces absent, truncated lists not expanded, rule
sections judged only by sampling.

If the user will share it (a PR, a team review), offer to write it to
`docs/COMPLIANCE_REVIEW.md` or as an artifact page. Never write either unasked.

## Step 6 — Fix what the developer picks

Ask with `AskUserQuestion`:
- *Fix all blockers now (Recommended)*
- *Choose items individually*
- *Plan only — fix nothing*

For more than four separable items, ask per rule group rather than per finding. Then fix, and re-run
**Step 2 and the scanner** to prove each fix. Report what changed, what was deliberately left, and
what still fails.

## Non-negotiables

1. **No edit before an explicit choice.** The review is read-only until the developer picks.
2. **Cite the rule.** Every finding names the rule file and section/number it breaks. A finding that
   can't cite a rule is an opinion, so leave it out or label it as a suggestion.
3. **Confirm before reporting.** Scanner hits are leads. Never paste the raw candidate list as the
   review.
4. **Never run DDL.** Fixes to tables, schemas or tasks are proposed as scripts for human approval
   (pdp:snowflake rule 6).
5. **Never hand-edit `power.config.json`, `.power/` or `src/generated/`.** The fix for a collapsed
   Snowflake codegen is `node scripts/split-snowflake-datasources.mjs`.
6. **Never handle a Pathway key.** Don't echo it, don't move it, don't put it anywhere. The developer
   revokes it.
7. **Say what you didn't check.**
