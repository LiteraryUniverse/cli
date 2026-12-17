---
name: setup-project
description: Connect Claude to Literary Universe, choose or create a story, comic or universe, and set up an optional local writing folder.
---

# Set up a writing project

1. **Connect.** Call `get-identity`. If sign-in fails, ask the writer to
   connect `literary-universe` through `/mcp` in Claude Code or connector
   settings elsewhere. Wait for a successful response. Keep passwords
   and keys out of chat.
2. **Choose the work.** Use `list-stories`, `list-comics` or `list-universes`
   and confirm the title. For a new work, use **New story** in `manuscript`,
   **New universe** in `encyclopedia-edit` or the `comics` skill.
3. **Choose where to write.** Without a shell, work on LU chapter drafts using
   `get-chapter-draft` and `save-chapter-draft`. With a shell, offer a
   local folder for a story or universe.
4. **Give the writer a brief.** Include the title, ID, manuscript language,
   workshop link and standing preferences such as voice and what to leave
   alone. For stories, link to `https://literaryuniverse.com/workshop/story/<story-id>`.
   Append the brief to `CLAUDE.md` in a local project. Otherwise give
   the writer text they can save as Claude Project instructions.

## Local folder

Get the writer’s consent before installing the CLI, signing in or
setting up a folder. Use Node 26 or later.
`lu login` opens a browser and signs in separately from Claude.

```sh
npm install --global @literary-universe/cli
lu login
```

Choose one command for an existing work. Add `--language` to sync one
language. An existing Obsidian vault works too. Setup adds missing files
and leaves unrelated notes alone.

```sh
lu init story STORY_ID --directory ./my-story
lu init universe UNIVERSE_ID --directory ./my-universe
```

- A story has `Story.md`, chapter notes like `01 Title.md` and translations
  like `01 Title.cs.md`.
- A universe has `Universe.md`, `Series.md`, all stories under
  `Stories/<title>/`, `Encyclopedia/<category>/<name>.md` and `Comics/<title>.md`.

## Work in the folder

Open Claude in the project folder. The folder’s `lu mcp` server adds local tools for
covers and comic pages. Follow `AGENTS.md` and edit the notes directly.

- **Review** — Skip sync and leave files untouched. Use the local
  continuity skill’s revision impact steps to compare versions.
- **Resume** — Use the folder’s session handoff skill. A recap is read-only.
  After editing, keep handoffs local and free of frontmatter.
- **Edit** — Run `lu status` first. Keep held drafts local. Get permission
  to check unconfirmed saves with LU before editing or syncing again. Follow
  `AGENTS.md` for `ai_model` and translation limits. Flag changes that
  readers can see immediately. Get approval for the full list before sync.
- **Update guidance** — Preview offline with `lu skills diff`. After
  approval, run `lu skills update --yes` and check `updated`. Custom
  files stay untouched. Rerunning `lu init` can send pending drafts.

## Planning notes

LU stores story goals and universe plans online. Read them as Markdown
in JSON with `lu story notes <story-id>` or `lu universe notes <universe-id>`.
For requested changes, `lu story notes update` and `lu universe notes update`
change only supplied fields, using options like `--concept` or `--file notes.json`.

## Older projects

Folders from older `lu init` or `lu pull` versions with a `chapters/`
directory still support `lu refresh`, `lu status` and `lu push`. Once
everything is pushed, `lu init story` for the same story switches to notes.
