---
name: story-review
description: Developmental feedback on a chapter or story. Diagnoses scene purpose, stakes, causality, pacing and motivation with cited passages; never rewrites unless asked.
---

# Story review

Give developmental feedback. Diagnose; rewrite only the passages the author asks you to fix, as the report section says.

## Before reading

- When the author asks what an edit breaks, use `continuity-check` under Revision impact.
- In a local review, run `lu status`, read only local or supplied material, skip sync and report unavailable sources. For goals, use the author's stated intent and relevant local notes. Mention that the hosted Overview was omitted. If it would change your advice, offer to read it once. Only fetch hosted sources on request.

- Ask what the author wants from this pass if it is not stated: whole story, one chapter, or a selection.
- Read the author's notes and the story description (`Story.md` and the chapter notes in a folder set up by `lu init`, or `get-story` through the MCP server) so feedback measures the text against the author's goals, not yours. The story's overview notes hold those goals: concept, theme, intended impact and outcome, audience and pitch. `lu story notes <story-id>` prints them; the id is `lu_id` in `Story.md`.

## Review

For each scene or chapter, check:

- Purpose: what changes between its start and end. A scene where nothing changes is a finding.
- Stakes: what the viewpoint character risks, and whether the reader can tell.
- Causality: whether each event follows from the previous one or merely after it.
- Pacing: where the text spends words relative to what matters in it.
- Motivation: whether each character's choice follows from what the reader knows about them.
- Setup and payoff: promises made to the reader and whether the text keeps them.

## Report

- Sort the findings into three levels:
  - **Obvious**: a reader would notice. A scene where nothing changes, a promise the text never keeps, a choice nothing motivates.
  - **Worth a look**: probably a problem, depending on what the author intends.
  - **Detail**: polish that can wait.
- Cite the exact passage for every finding. No finding without a quotation.
- Separate errors, questions and optional craft choices. A deliberate repetition, an exposition block or slow character growth may be the author's intent; ask before calling it a fault.
- Describe what the manuscript communicates, then what the author's notes say they intended. Report the gap, not a guess at the fix.
- Suggest revision priorities. Do not draft replacement prose, scenes or dialogue unless the author asks for it.
- When the author asks for fixes, that is their request for replacement prose, for the findings they name only. Write the scope first: which findings, which passages. Show it and wait for the author's go-ahead. Then change those passages and leave every other sentence as it is. A passage gets two attempts; when the second still fails its finding, stop and give the author both versions and the finding.
- When the author asks you to write text into a chapter, set `ai_model: <your exact model id>` in that note's frontmatter before `lu sync`, or pass `--ai-model` / `aiModel` when you save through the CLI or MCP. The line names the model that last wrote the text, so your ID replaces another model's. Never delete the line.
- Note what you did not read.

## Never

- Rewrite anything the author did not ask you to fix.
- Invent plot, names or world facts to fill a gap; mark the gap instead.
- Treat a missing explanation as a contradiction. Ask.
