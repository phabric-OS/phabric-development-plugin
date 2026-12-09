---
name: design-brief
description: Interview the user about project goals, users, screens and data, then write .plans/DESIGN_BRIEF.md — usable in-repo by Claude Code or as a hand-off briefing for Claude Design. Use when the user wants help clarifying project goals, writing a design brief, or preparing a Claude Design briefing.
user-invocable: true
allowed-tools: Read, Write, Edit, Glob, Grep, AskUserQuestion
---

# /design-brief — project design brief

Produce or update `.plans/DESIGN_BRIEF.md` from a structured interview. The brief is the reference
for all UI work in this project (the constitution requires consulting it before UI changes) and
doubles as the briefing document if the team hands design off to **Claude Design**.

## Flow

1. If `.plans/DESIGN_BRIEF.md` already exists, read it and offer: refine it vs. start over.
   If `project.config.json` exists, pre-fill project name, work item, solution — don't re-ask.
2. Interview in at most three AskUserQuestion rounds — skip anything already answered in the
   user's invocation or derivable from the repo:
   - **Purpose & users**: what problem the app solves; who uses it (map user types to the security
     roles in `src/permissions/roles.json` if present); primary jobs-to-be-done; success measures.
   - **Screens & flows**: key screens, the main flow through them, per-role differences
     (what each role can see/do — feed this into the permissions vocabulary), device/context
     (desktop browser is the Code Apps default).
   - **Data & constraints**: main entities and where they live (Snowflake/Dataverse), read-only vs
     read-write, volumes, integrations, non-functional needs (languages, accessibility,
     performance), brand notes beyond the tk accelis standard.
3. Write `.plans/DESIGN_BRIEF.md` following the structure already in that file (the template ships
   with section stubs — keep its headings, replace its placeholder text).
4. Close out:
   - Summarize the brief in a few sentences back to the user.
   - Ask whether design will be done **in-repo (Claude Code)** or **handed to Claude Design**.
     For hand-off: point at `.plans/DESIGN_BRIEF.md` as the briefing document and note anything the
     design team must know that lives elsewhere (roles.json, data services).
   - If screens imply permissions not yet in `src/permissions/roles.json`, list the suggested
     permission strings (e.g. `write:orders`, `read:reports`) — do not edit roles.json unasked.

Note: an org UI/UX component library repo is planned; until it exists, design against the neutral
`src/ui` primitives and CSS tokens (see CLAUDE.md Design section).
