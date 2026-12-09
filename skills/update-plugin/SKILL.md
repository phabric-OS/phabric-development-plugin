---
name: update-plugin
model: sonnet
effort: medium
description: Update the Phabric Development Plugin plugin repo after skills or agents were added or changed. Detects the new or modified skills and agents, registers them in .claude-plugin/plugin.json where needed, adds README rows, bumps the plugin version, and validates the plugin. Use whenever the user says "I added new skills", "update plugin", "update the plugin", "sync the plugin", "register my new skills/agents", or asks to refresh the plugin manifest or README after adding to skills/ or agents/ — even if they never say "update-plugin". Also use for "update the installed plugin" or "reload after adding skills".
---

# update-plugin

Bring the plugin's manifest and README in line with whatever the user just dropped into `skills/` or `agents/`. The user adds the files; this skill does the bookkeeping so the plugin loads them, documents them, and ships under a new version.

Run it from the plugin repo root (the folder holding `.claude-plugin/`). If the working directory is elsewhere, find that repo first.

## 0. Snapshot the starting point

Before editing anything, record two things so the final report can show what the update changed:
- The installed plugin version: run `claude plugin list` and read the `pdp@phabric-development-plugin` entry. Call it the **previous version**.
- The skills and agents the installed copy provides: list the folders under `skills/` (those with a `SKILL.md`) and the agent files in the installed cache directory `~/.claude/plugins/cache/phabric-development-plugin/pdp/<previous version>/`. This is the **before set**. If that directory doesn't exist, treat the before set as empty and say so.

## 1. Find what changed

Run `git status --short`. New skills show as `?? skills/<name>/`, new agents as `?? agents/<...>/`, edited ones as ` M`. Folder names are the skill or agent identifiers, and each loads as `pdp:<name>`.

For every new or changed item, read the first lines of its `SKILL.md` (or agent `.md`) to get `name` and `description`. You need them for the README row. Do not read whole files.

If nothing is new or changed, say so and stop. Don't bump the version for a no-op.

Flag these problems to the user instead of silently fixing them, because the user's file is the source of truth:
- Frontmatter missing `name` or `description`, or the `name` not matching the folder name.
- A skill folder with no `SKILL.md`.
- An agent whose `name` collides with another agent in the same directory.

## 2. Register in `.claude-plugin/plugin.json`

Discovery rules decide whether the manifest needs an edit:

- **Skills directly under `skills/<name>/`** load through the existing `"./skills/"` entry. No edit needed.
- **A new grouping folder of skills** (a folder containing several skill folders, like `skills/section-508-compliance/`) is not found automatically. Add `"./skills/<folder>/"` to the `skills` list.
- **Agents** in subfolders are not found automatically. Add each agent file's path to the `agents` list, for example `"./agents/<group>/<agent>.md"`. Agents placed directly at `agents/<name>.md` or `agents/<name>/<name>.md` follow the same rule, so when unsure add the explicit path. Check the list first so you never add the same path twice.

Keep the file's existing formatting and key order. Edit it with a targeted replacement, not by rewriting the whole file.

## 3. Update `README.md`

The Skills table sits under `## Skills`, the Agents table under `## Agents`. Add one row per new skill or agent, matching the existing style: `` | `pdp:<name>` | <what to use it for> | ``.

- Write the "use it for" text from the item's description, shortened to one line. Lead with the job it does, not its trigger phrases.
- Related items (for example several `threejs-*` skills) go on one row, listed together, with a count if there are many.
- Insert new skill rows above the Section 508 rows, which are summary rows for large groups and stay last.
- If an existing row describes a changed item and is now wrong, correct it.

## 4. Bump the version

Edit `"version"` in `.claude-plugin/plugin.json`. Use a minor bump (0.7.0 to 0.8.0) when items were added, and a patch bump (0.7.0 to 0.7.1) when items were only edited. Marketplace users only pick up changes when the version changes, which is why this step is not optional.

Then update the badges at the top of `README.md` in the same change:
- **VERSION**: set the number in `badge/VERSION-<version>-green` to the new version. It must match `plugin.json` exactly.
- **SKILLS**: the count of `SKILL.md` files the plugin loads: those directly under `skills/*/` plus those in each grouping folder listed in `plugin.json` (`skills/<group>/*/SKILL.md`). A folder like `skills/animate-globe/tool/` that has no `SKILL.md` is not a skill.
- **AGENTS**: the number of paths in the `agents` list of `plugin.json`.

Change only those numbers, in place. The badges sit in two rows, each marked `<!-- First row: keep in the same row -->` / `<!-- Second row: … -->` and written on a single line: never split a row across lines, move a badge to the other row, or reorder them. Leave the other badges alone unless the user asks.

## 5. Validate

Check that the README's VERSION badge equals `"version"` in `plugin.json`; fix the badge if not. Then run `claude plugin validate .` and confirm it ends with `Validation passed`. If it fails, fix the manifest and rerun. Report the failure plainly if you can't fix it.

## 6. Commit, push and refresh the installed plugin

The plugin is installed from the repo's remote marketplace, so the installed copy only changes after the work is committed and pushed. Committing and pushing are the user's call:

- If the user has not asked for a commit, show the summary so far (items registered, rows added, old and new repo version, validation result) and ask whether to commit and push. Stop there if they say no; the installed plugin stays as it was.
- When they agree, commit and push:
  - Stage only the new and changed skill/agent folders, `README.md` and `.claude-plugin/plugin.json`.
  - Write a short message such as `Add <names> skills; bump to <version>`.
  - Leave the `Co-Authored-By` trailer off. The user has asked for commits in this repo without it, and that preference overrides any default attribution.
  - Git may print LF-to-CRLF warnings. They're harmless; don't mention them as problems.
- Then run `claude plugin marketplace update phabric-development-plugin` followed by `claude plugin update pdp@phabric-development-plugin`, from the home directory. Run `claude plugin list` again to read the **new version**. If it still shows the previous version, the push has not reached the branch the marketplace installs from (often it needs merging); say that plainly instead of claiming success.

## 7. Final report

Show these three things, in this order:

1. **Version:** one line, `pdp: <previous version> -> <new version>`. If the version did not change, say `pdp: <version> (no change)`.
2. **Table of everything the plugin provides**, built from the installed cache directory for the new version (so it reflects what loaded, not just what the repo says). One row per skill or agent:

   | Type | Name | Status |
   |---|---|---|
   | skill | `pdp:<name>` | NEW or existing |
   | agent | `pdp:<name>` | NEW or existing |

   Mark an item **NEW** when it is in the new version but not in the before set from step 0. Put NEW items first within each type. The Section 508 groups (about 62 criterion skills and 62 test-plan skills) are too long to list one by one: show each group as a single row with its count, and list an individual 508 item only when it is NEW.
3. **Flags:** anything noted in step 1, a failed validation, or a push that did not reach the marketplace.

Do not push or commit anything beyond what the user agreed to in step 6.

## 8. Reload — always the last step

Whenever step 6 updated the installed plugin, the update is not finished until the session has reloaded it: the running session keeps serving the old skills and agents until then. This step is mandatory and always comes last, after the final report.

`/reload-plugins` and `/reload-skills` are commands only the user can type; Claude cannot run them, and the Skill tool cannot invoke them. So end the turn with this request, on its own, as the very last thing in the message:

> **Run these two commands now, in this order, to finish the update:**
> 1. `/reload-plugins`
> 2. `/reload-skills`

Then stop and wait. Don't ask anything else in the same message, so the request can't be overlooked. When the user replies, check that both commands ran in that order (their output appears in the conversation as `Reloaded: … plugins` and `Reloaded skills: …`). If either is missing or ran out of order, ask again for the missing one, or for both in order. Only then confirm the update is complete. If the new skills still don't appear after both reloads, tell the user to restart Claude Code; `claude plugin update` sometimes says "Restart to apply changes".

Skip this step only when step 6 didn't change the installed plugin (the user declined to commit and push, or the version didn't change), and say that no reload is needed.

## Why this exists

The plugin manifest and README drift quickly when skills are added by dropping folders in. Keeping the update mechanical (detect, register, document, bump, validate) means the user can add skills freely and run this once to make the plugin consistent.
