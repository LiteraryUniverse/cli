---
name: chapter-draft
description: Drafts or rewrites chapter text with the author. A brief names the encyclopedia entries involved, a sample settles the voice, the chapter is reviewed in three levels, and fixes stay inside a written scope. Use when the author asks you to write or rewrite a chapter or scene.
---

# Chapter draft

Write what the author asked for, one chapter per request. Each step is done when its last line says so.

## 1. Brief

Before any prose, write the brief and show it to the author:

- What changes between the chapter's start and its end.
- Viewpoint, tense and voice, from `RULES.md` and the chapters already written.
- Every encyclopedia entry the chapter touches, by name: characters, places, objects, world rules. Read each one (the notes under `Encyclopedia/` in a universe folder, otherwise `get-encyclopedia-entry` through the MCP server) and quote the facts the chapter depends on. An entry that should exist and does not is a question for the author.
- Where the previous chapter left each character involved, and the open threads in `HISTORY.md`.
- The length the author wants.

Done when the author has agreed to the brief.

## 2. Sample

When the story has no chapter in this voice yet, or the author wants the voice changed, write one scene of about 300 words as a sample and wait for the author's verdict. Record what they settle in `RULES.md`, in their words.

Done when a sample is approved, or the existing chapters already set the voice.

## 3. Draft

Write the chapter from the brief. A fact the brief does not hold is a gap: mark it `[?]` in the text and list it for the author.

Set `ai_model: <your exact model id>` in the note's frontmatter before `lu sync`, or pass `--ai-model` / `aiModel` when you save through the CLI or MCP. Keep an `ai_model` that is already there.

Done when the chapter covers the brief's change from start to end.

## 4. Review

Read the draft against the brief, `RULES.md` and the entries named in the brief. Sort every finding into three levels, each with the passage quoted:

- **Obvious**: a reader would notice. A fact that contradicts an entry or an earlier chapter, a broken rule from `RULES.md`, a wrong name, a scene where nothing changes.
- **Worth a look**: probably a problem, depending on what the author intends.
- **Detail**: polish that can wait.

Done when every entry and rule from the brief has been checked against the draft and the findings are shown to the author.

## 5. Fix

Write the scope first: which findings you will fix and which passages they touch. The author may cut the scope down. Change those passages and leave every other sentence as it is.

A passage gets two attempts. When the second still fails its finding, stop and give the author both versions and the finding.

Done when each finding in the scope is fixed or handed back.

## 6. Close

Append an entry to `HISTORY.md`: the date, what was drafted, what the author decided, what is open. The next chapter starts in a new session, which reads `RULES.md` and `HISTORY.md` instead of this conversation.
