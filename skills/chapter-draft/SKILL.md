---
name: chapter-draft
description: Draft or rewrite a chapter or scene with the writer, from agreeing on the brief and voice through review, fixes and saving.
---

# Chapter draft

Work on one chapter per request. In a local project, use `session-handoff`
to resume the right story and edition before editing. Read `RULES.md` for
the writer’s preferences. Keep session notes local and skip logging if asked.

Follow `AGENTS.md` before editing. If the writer wants local work only,
skip hosted lookups and sync. Use local or supplied material, flag missing
sources and record the draft as local.

## 1. Agree on the brief

Before drafting, show the writer a brief that covers these points.

- What changes from the start of the chapter to the end.
- Relevant story goals from the overview (`lu-workspace story notes <story-id>`
  or `get-story`).
- Viewpoint, tense and voice from `RULES.md` and earlier chapters.
- Where the previous chapter left each character and which threads
  remain open in `HISTORY.md`.
- The writer’s target length.
- Each character, place, object or world rule with an encyclopedia entry.
  Read each entry and quote the facts the chapter needs.

Find entries in `Encyclopedia/` in a universe folder. Elsewhere, use
`list-encyclopedia-entries` and `get-encyclopedia-entry` through MCP.
Ask about missing entries. For a story without a universe, explain in
the brief that you’ll use earlier chapters as the source of facts.

Wait for the writer to approve the brief.

## 2. Settle the voice

If the writer wants a new voice or no chapter uses this voice yet,
draft a sample scene of about 300 words and wait for approval. Otherwise
keep the agreed voice.

With permission, record the writer’s choice in their own words in the
local project’s plain `RULES.md`. Leave unrelated, linked or synced files alone.

## 3. Draft

Draft the chapter from the approved brief. Draw facts from the brief,
the entries it names and earlier chapters. Mark gaps `[?]` in the text and
list them for the writer. Never invent canon to fill a gap.

Set `ai_model: <your exact model id>` in the note’s frontmatter before
`lu-workspace sync`, or pass `--ai-model` / `aiModel` when saving via CLI or MCP.
Replace the previous model’s ID with yours. Never delete the field.

## 4. Review

Check the whole brief, every entry it names and each relevant rule in
`RULES.md`. Quote the passage for each finding and show the writer the
findings in these groups.

- **Obvious** — A reader would notice a wrong name, a broken rule, a
  scene where nothing changes or a contradiction that affects the plot.
- **Worth a look** — The writer’s intent could explain the issue.
- **Detail** — Polish or a discrepancy that changes nothing else,
  such as a passing mention of eye colour.

## 5. Fix

List the findings you plan to fix and the passages you would change.
Wait for approval. Edit only those passages the writer approves.

Try each passage at most twice. If the problem remains, give the writer
both versions and the unresolved finding.

## 6. Close

Review each `[?]` with the writer. Write in their answers and leave
unanswered questions marked. Warn that the chapter isn’t ready to
publish while any markers remain.

### Decide whether to save

Show every change across the notes in `lu-workspace status`. One `lu-workspace sync` can
send them all. Chapter text saves as a draft. On published work, warn
that chapter titles, reading order, story details and covers can change
for readers immediately.

Run `lu-workspace sync` only if the writer approves the full list. If they hold
back any draft, skip sync and explain that the next sync will send it.

### Check the sync report

Check each change separately. A chapter path under `pushed` confirms
a draft save. A reorder appears as `Chapter order of …`. A title change
can succeed even when `pushed` is empty.

- **Conflict** — Leave it unresolved until the writer chooses a copy.
- **Failed, missing or unclear result** — Mark the save unconfirmed.
  Before editing or syncing again, get permission to check LU. Retrying
  too soon can create a duplicate.

Verify titles and order with `lu-workspace chapters <story-id>`. It lists the first
25 chapters. For longer stories, page through `list-chapters` via MCP.
Check uncertain text saves with `lu-workspace draft <chapter-id>`. For translations,
use `--language <locale>` on both commands and `language` on MCP calls.

### Leave one handoff

Unless the writer opts out, follow **Leave a handoff** in `session-handoff`
once after the save decision. Include the save outcome and every remaining
`[?]`. Outside a local project, give the recap in chat only.
