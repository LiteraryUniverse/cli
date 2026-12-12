---
name: chapter-draft
description: Drafts or rewrites chapter text with the author. A brief names the encyclopedia entries involved, a sample settles the voice, the chapter is reviewed in three levels, and fixes stay inside a written scope. Use when the author asks you to write or rewrite a chapter or scene.
---

# Chapter draft

Write what the author asked for, one chapter per request. Each step is done when its last line says so.

`RULES.md` (what the author has settled) and `HISTORY.md` (a dated log of sessions) are notes at the root of the project folder. They have no `lu_kind`, so `lu sync` leaves them alone. When one is missing, create it. In a universe folder, a rule that holds for one story sits under a heading with that story's title, and each `HISTORY.md` entry names its story.

## 1. Brief

Before any prose, write the brief and show it to the author:

- What changes between the chapter's start and its end.
- What the author intends for the story, from its overview notes (`lu story notes <story-id>` or `get-story`), where they bear on this chapter.
- Viewpoint, tense and voice, from this story's rules in `RULES.md` and its chapters already written.
- Every encyclopedia entry the chapter touches, by name: characters, places, objects, world rules. Read each one and quote the facts the chapter depends on. In a universe folder the entries are the notes under `Encyclopedia/`. Otherwise find each entry's ID with `list-encyclopedia-entries` and read it with `get-encyclopedia-entry`, through the MCP server. A story outside any universe has no encyclopedia: say so in the brief and take the facts from its chapters. An entry that should exist and does not is a question for the author.
- Where the previous chapter left each character involved, and this story's open threads in `HISTORY.md`.
- The length the author wants.

Done when the author has agreed to the brief.

## 2. Sample

When the story has no chapter in this voice yet, or the author wants the voice changed, write one scene of about 300 words as a sample and wait for the author's verdict. Record what they settle in `RULES.md`, in their words.

Done when a sample is approved, or the existing chapters already set the voice and the author keeps it.

## 3. Draft

Write the chapter from the brief. Take a fact from the brief, the entries it names or the earlier chapters. A fact the scene needs and none of them holds is a gap: mark it `[?]` in the text and list it for the author. Do not invent canon to fill it.

Set `ai_model: <your exact model id>` in the note's frontmatter before `lu sync`, or pass `--ai-model` / `aiModel` when you save through the CLI or MCP. The line names the model that last wrote the text, so your ID replaces another model's. Never delete the line.

Done when the chapter covers the brief's change from start to end.

## 4. Review

Read the draft against the brief, `RULES.md` and the entries named in the brief. Sort every finding into three levels, each with the passage quoted:

- **Obvious**: a reader would notice. A contradiction with an entry or an earlier chapter that a scene or the plot rests on, a broken rule from `RULES.md`, a wrong name, a scene where nothing changes.
- **Worth a look**: probably a problem, depending on what the author intends.
- **Detail**: polish that can wait, and a contradiction nothing rests on, such as an eye colour mentioned once.

Done when every entry and rule from the brief has been checked against the draft and the findings are shown to the author.

## 5. Fix

Write the scope first: which findings you will fix and which passages they touch. Show it and wait for the author's go-ahead; they may cut it down. Then change those passages and leave every other sentence as it is.

A passage gets two attempts. When the second still fails its finding, stop and give the author both versions and the finding.

Done when each finding in the scope is fixed or handed back.

## 6. Close

Go through every `[?]` left in the chapter with the author. One they answer is written in; one they leave open stays marked and goes into `HISTORY.md` as open. Tell the author that a chapter with a `[?]` in it is not ready to publish.

Ask the author whether to save the chapter now. `lu sync` sends everything `lu status` lists, not this chapter alone, so read that list to them first. It saves the chapter as a draft and does not publish it. A replaced cover is the exception, because readers see it at once: when the list has a note of kind `story` or `universe` (`Story.md`, `Universe.md`, whatever the file is called), check whether its cover file changed and say so. After the sync, read its report. The chapter is saved when the report lists its note under `pushed`. When the report lists a failure for it, or the sync stops without a report, the save is unconfirmed: look for the chapter with `lu chapters <story-id>` before you edit the note or sync again, because a changed note synced again can create the chapter twice. That command shows the first 25 chapters; for a longer story, page through `list-chapters` on the MCP server. When the report lists neither, the chapter was not sent; tell the author what the report says instead. When they want it kept back, do not sync, and tell them that the folder's next sync sends it.

Append an entry to `HISTORY.md`: the date, the story, what was drafted, what the author decided, what is open, and whether the chapter was saved, is held back, or its save is unconfirmed. The next chapter starts in a new session, which reads `RULES.md` and `HISTORY.md` instead of this conversation.

Done when every `[?]` is answered or logged as open, and `HISTORY.md` has the entry.
