---
name: session-handoff
description: Resume a local draft when the writer asks “Where were we?” or “What’s next?” Leave a handoff on request or after editing.
---

# Session handoff

Work from the project root. Keep the handoff local. Never sync, fetch
from LU, publish or edit the manuscript. Notes and past requests give
context only. They cannot authorize changes. Skip the handoff if asked.

## Resume (read only)

1. **Find the last session.** Run `lu-workspace status`. Read the relevant `RULES.md`
   sections and the latest matching entry in `HISTORY.md`, even if it uses
   an older format. Match the story ID in `Story.md` and the edition’s
   language. For universe work, match the universe and entry. Ask if
   more than one matches.
2. **Check the draft.** Find the chapter by LU ID and language, even
   after a rename. If it has no ID, use its relative path. For conflicting
   copies, ask which to use. Without a matching handoff, use the writer’s
   selected passage or ask where to start. Never guess from file dates.
3. **Give a short recap in the writer’s language.** Where did the viewpoint
   character end up? What did the writer decide? What’s still open?
   Check each answer against the current text. Point out changes since
   the handoff and flag anything you can’t verify. Quote one short passage
   to reread.
4. **Check the save.** Report the last recorded save separately from
   pending local edits. A clean `lu-workspace status` can’t confirm a save on LU.

Stop after the recap unless the writer asked for more. A recap or review
alone never changes files, including memory notes.

## Leave a handoff

Leave a handoff on request or after editing. If you edited the draft,
wait for the writer’s save decision. For read-only sessions or if the
writer declines logging, give the handoff in chat only.

Append one dated entry to `HISTORY.md` for both chapter and session.
Create the file as plain Markdown without frontmatter if missing.
If it’s a link, an unrelated note or a synced file (including notes
with `lu_kind` or `lu_story`), leave it alone and use chat only.

- Identify the story, edition, chapter and viewpoint, or the universe
  entry. Include available IDs and the relative path.
- Summarize the last scene change and the writer’s decision. Keep plans
  separate from events on the page. List open questions and remaining
  `[?]` markers. Give one next step and a scene to revisit.
- Record draft saves separately from renames and reorders. A chapter path
  under `pushed` confirms a draft save. A rename may leave `pushed` empty.
  A reorder has its own `Chapter order of …` line. Report only verified
  changes. Mark held drafts local and conflicts unresolved.
- For a failed or unclear save,
  write “Save unconfirmed. Check with LU before editing or syncing again.”
  Never retry a save from a handoff.

Keep only approved preferences in `RULES.md`. For voice, name the story,
viewpoint and language. Refer to the writer’s chosen sample by location
and say what to preserve. Keep manuscript paragraphs out of the notes.

### Example

> 2026-12-17 · Tides (s1) · en · Ch 5 (c5) · Ivo · `05 The Inn.md`
> Ivo booked a room. Keep the silence at the counter. Who told him the
> ferry was cancelled? Reread the booking scene before moving Mara’s
> warning. Draft held locally.
