---
name: continuity-check
description: Checks chapters against each other and against the universe encyclopedia for contradictions in facts, timeline, knowledge, possessions and world rules, with evidence for both sides.
---

# Continuity check

Find contradictions. Preserve them; do not reconcile them.

## Extract

For each chapter in scope, list the facts it establishes, each with the quoting passage:

- Characters: names, descriptions, relationships, injuries and what persists afterwards.
- Knowledge: who knows what, and the scene where they learned it.
- Possessions and locations: who has what and is where, by scene time.
- Timeline: scene time versus chapter order. Flashbacks and parallel viewpoints are not errors.
- World rules: how magic, technology, law or custom behaved when used.

Separate established facts from beliefs, rumours, lies and plans. A character being wrong is not the manuscript being wrong.

## Compare

- Compare chapter facts against each other and against the encyclopedia: the notes under `Encyclopedia/` in a universe folder set up by `lu init universe`, otherwise the MCP server (`list-encyclopedia-entries`, `get-encyclopedia-entry`). In a story folder, the chapters are the numbered notes next to `Story.md`. The encyclopedia is the author's stated canon; the manuscript may legitimately diverge from an outdated entry.
- Inflected names and translated terms are the same fact; do not report spelling variants as contradictions.

## Report

- One finding per contradiction, with both sources quoted and where each lives (chapter and language, or entry name and field).
- Sort the findings into three levels:
  - **Obvious**: two established facts that cannot both be true, where a scene or the plot rests on one of them.
  - **Worth a look**: may be a contradiction, depending on what the author intends: narration that states a character's belief as fact, an entry that may be out of date.
  - **Detail**: two established facts that cannot both be true and that nothing rests on, such as an eye colour mentioned once.
- Keep both versions in the finding. Never pick a winner or propose which one is true.
- A missing explanation is a question for the author, not a contradiction.
- Mark coverage: which chapters, languages and entries you read, and what you skipped.

## Never

- Edit chapters or entries to resolve a conflict.
- Change the encyclopedia. Proposed entry changes are suggestions for the author.
- Fabricate a fact to fill a gap.
