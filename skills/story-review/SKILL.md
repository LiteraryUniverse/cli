---
name: story-review
description: Review a story, chapter or scene for structure, stakes, pacing, motivation and payoff. Quote each finding and rewrite only on request.
---

# Story review

## Before reading

If the writer asks what an edit breaks, use **Revision impact** in
`continuity-check`. Otherwise, check whether they want the whole story,
a chapter or a passage reviewed. Ask if unclear.

- **Local review** — Run `lu-workspace status`. Read `Story.md`, chapter notes and
  supplied material. Skip sync. Say you left out the hosted Overview.
  If it could change your advice, offer once to read it.
- **Hosted sources** — Only on request, use `get-story` through MCP or
  `lu-workspace story notes <story-id>` for the Overview. Find `lu_id` in `Story.md`.

Use the writer’s stated goals to judge the draft. Look for their concept,
theme, intended effect and ending, audience and pitch.

## Read each scene

- What changes by the end? Flag scenes where nothing changes.
- Can the reader tell what the viewpoint character risks?
- What causes each event? Where do events simply follow one another?
- Which moments get the most space? Do they matter most?
- Can the reader understand each character’s choices?
- What does the story promise the reader? Does it deliver?

## Give feedback

For each finding, quote the passage and compare what it tells the reader
with the writer’s intent. Separate errors from questions and stylistic
choices. Ask about missing explanations or deliberate repetition.
Never invent plot, names or world facts to fill gaps.

Group findings by priority.

- **Obvious** — Readers will notice, as with a broken promise or a choice
  with no apparent motive.
- **Worth a look** — The writer’s intent may explain it.
- **Detail** — Polish that can wait.

Say what you skipped or couldn’t access. Recommend what to tackle first.
Stop here unless the writer asks for fixes.

## Make requested fixes

List the findings the writer chose and the passages you would change.
Wait for approval. Rewrite only those passages. After two unsuccessful
attempts at a passage, give the writer both versions and the unresolved issue.

When you write chapter text, set `ai_model: <your exact model id>` in the
note’s frontmatter before `lu-workspace sync`. Replace any previous ID and keep
the field. For CLI or MCP saves, pass `--ai-model` or `aiModel`.
