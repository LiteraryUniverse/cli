# Literary Universe CLI

Command line tools for authors and local agents using [Literary Universe](https://literaryuniverse.com).
Sign in from the browser, turn a story or a whole universe into a folder of
Markdown notes that `lu sync` keeps in step with Literary Universe in both
directions, create chapters, stories and universes, and publish or schedule an
edition. The folder is the same format the Obsidian plugin uses, and
`lu init` sets it up for Claude Code, Codex or T3 Code too, with writing skills
and an MCP server (`lu mcp`) for the same operations. Image preparation and authorized
uploads are also supported. Blog posts, pages and menus can be read and authored with JSON requests. Document
imports remain to build.

The CLI uses the [TypeScript SDK](https://github.com/LiteraryUniverse/sdk-typescript)
and the same permissions as the web workshop. It targets Node 26 or later and Bun
on Linux, macOS and Windows.

Read the [documentation in our feedback knowledge base](https://literaryuniverse.com/feedback/help)
for Literary Universe help. The command examples below describe the implemented CLI.
Report CLI bugs in [this repository](https://github.com/LiteraryUniverse/cli/issues).

## Install

The CLI is published to npm as
[`@literary-universe/cli`](https://www.npmjs.com/package/@literary-universe/cli)
under the MIT license. Install it globally to get the `lu` command:

```sh
npm install --global @literary-universe/cli
lu --help
```

With Bun, use `bun add --global @literary-universe/cli`. To try it without
installing, run `npx @literary-universe/cli --help`. The package brings the
[SDK](https://www.npmjs.com/package/@literary-universe/sdk) and the image engine
with it; no Literary Universe source checkout is needed.

To update, run `lu update`. It compares the installed version with the
`latest` tag on npm (or the registry in `npm_config_registry`). When a newer
release is out, it shows the install command to copy and asks whether to run it
now. `lu update --yes` installs without asking, which suits scripts and agents.
Without a terminal and without `--yes`, it only reports the versions and the
command. A Bun global install updates with `bun add --global`.

The CLI uses the published `@literary-universe/sdk` 0.5.2 package.

To build from source instead, clone this repository, run `npm ci && npm pack`,
and install the resulting tarball with `npm install --global`.

During development, run `npm run build`, then use `node dist/main.js` or
`bun dist/main.js` in place of `lu`.

If your Windows installation path contains `&`, use `lu.ps1` from PowerShell.
npm's generated `lu.cmd` wrapper does not quote that path correctly. Running the
installed `dist/main.js` directly with Node also works.

## Authentication and first sync

Sign in from the browser:

```sh
lu login
lu identity
```

`lu login` opens Literary Universe in your browser and prints the URL in case
the browser does not open. Allow the CLI there and it stores a session in the
OS credential store for the selected deployment. The access token lasts
a day and is refreshed on demand; the session itself lasts 90 days of use. The
CLI appears under Settings → API keys as a connected app, where you can revoke
it. `lu logout` revokes the session and removes it locally. Set `LU_BROWSER`
(or `BROWSER`) to a command that should receive the URL instead of the system
opener.

Concurrent CLI commands and MCP calls share a deployment-specific refresh lock.
The lock contains only the owner's process ID. If a process is force-killed
while refreshing, later calls report `AUTH_BUSY` with the lock path. Check its
`pid` file and remove the lock only after confirming that no LU process owns it.

API keys still work and suit automation. Create a personal API key in your Literary Universe account. Reads need
`story:read`; saving or creating chapters also needs `story:write`. Publication
requires the separate `story:publish` scope. Scopes do not grant access beyond
your current permissions or the key's selected resources.

An organization admin can instead create an organization key in the
organization's settings. With work scopes it acts as the organization on the
organization's own stories and universes, as an organization admin would, and
on nothing else; with `organization:read` alone it only reads the public
catalogue. Store it the same way.

Supply LU_TOKEN for automation. For interactive use, lu auth store reads a key
from that environment variable or stdin and saves it in the selected deployment's
OS credential store. Keys never belong in command arguments or project files.
Linux uses Secret Service through secret-tool, macOS uses Keychain, and Windows
uses Credential Manager. A missing/locked store reports KEYSTORE_UNAVAILABLE;
there is no automatic plaintext fallback. lu auth remove removes the local
entry; revoke the key on LU to invalidate it server-side.

In Windows PowerShell, use `$env:LU_BASE_URL` for the deployment. Read a key
without putting it in command history:

```powershell
$env:LU_BASE_URL = 'https://literaryuniverse.com'
$key = Read-Host 'LU API key' -AsSecureString
[System.Net.NetworkCredential]::new('', $key).Password | lu auth store
Remove-Variable key
lu identity
```

Save JSON as UTF-8. UTF-8 BOM and CRLF files are accepted. For a policy file in
Windows PowerShell, use `lu image policy | Out-File -Encoding utf8 .\policy.json`.

```sh
export LU_BASE_URL=https://literaryuniverse.com
lu identity
lu stories
lu init story STORY_ID --directory ./my-story
lu status --directory ./my-story
lu sync --directory ./my-story
```

`lu stories`, `lu universes` and `lu comics` list the works you write that
belong to no organization. An organization's works are listed only when you
name it with `--organization ORGANIZATION_ID`, or name the universe with
`--universe UNIVERSE_ID` (stories and comics). An organization key lists
its organization's stories and universes. Page with `--first` and `--after`.

Run `lu` after installing the package, or substitute
`node dist/main.js` or `bun dist/main.js` during development. Output is
JSON on stdout except for help, version and interactive skill diffs. Change summaries and errors use newline-delimited JSON on stderr;
failed or partially successful commands exit with status 1.

## Local folders

```sh
lu init story STORY_ID --directory ./my-story
lu init universe UNIVERSE_ID --directory ./my-universe
cd my-universe
claude        # or codex, or open the folder in T3 Code or Obsidian
```

`lu init story` sets up a folder for one story; `lu init universe` for a whole
universe: its details and translations, every story in it with all chapters in
every language, the encyclopedia with its translations, the series and the
comics. `--directory` defaults to the current folder and `--language` syncs
only that language's editions. A bare `lu init` or `lu init ID` asks in a
terminal whether to set up a story or a universe; without a terminal it fails
with `INIT_KIND_REQUIRED`.

`lu init` works in a folder that already has files, such as an Obsidian vault.
It writes `.lu/vault.json` (the deployment and the story or universe), runs the
first sync, and then writes the agent files below that are missing. It refuses
a folder bound to another story, universe or deployment. Running it again
syncs and writes only what is still missing; the report lists the sync result
and the files written.

A universe folder looks like this. A story folder is the content of one
`Stories/<title>/` folder at the root.

| Path | Content |
| --- | --- |
| `Universe.md`, `Universe.<lang>.md` | Universe details: frontmatter `title`, `genre`, `rating`, `license`; the body is the description. One file per translation. |
| `Series.md` | The reading orders. Read only. |
| `Stories/<title>/Story.md` | Story details: `title`, `genres`, `tags`, `rating`, `license`; the body is the description. |
| `Stories/<title>/01 Title.md`, `01 Title.<lang>.md` | One note per chapter and language. `title` renames the chapter, `sequence` (from 1) moves it. |
| `Encyclopedia/<category>/<name>.md`, `<name>.<lang>.md` | Entries: the summary, then a `## Field` section per text field (`## Field (private)` for private ones). `parent` and `related` are `[[wikilinks]]`; the folder is the category. |
| `Comics/<title>.md` | Comic details. Read only. |
| `Universe.webp`, `Stories/<title>/Story.webp` | The covers, named by `cover` in their note. |
| `Encyclopedia/<category>/<name>.webp`, `<name> - <field>.png` | An entry's cover and its image fields, named by `cover` and `images` in the entry's note. |

Notes keep their sync state in `lu_*` frontmatter fields, which nobody should
edit; the body and the other fields are the author's. Notes can be renamed and
moved. Notes without `lu_kind` are left alone.

A story's overview notes and a universe's notes (concept, theme, pitch,
foundation, story hooks and the like) are not in the folder. Read and change
them with `lu story notes` and `lu universe notes`, described under
[Curation](#curation).

```sh
lu sync [--directory FOLDER]
lu status [--directory FOLDER]
```

`lu sync` pulls, then pushes, and prints `{created, updated, pushed,
conflicts, failures}` as JSON. Draft saves check the version you edited.
A rename can succeed with an empty `pushed` list. A reorder has a separate
`Chapter order of …` line. The command exits
with status 1 when the report holds conflicts or failures. `lu status` lists
pending notes (`edited`, `new`, or `conflict`) without
contacting the server.

- A new note with `lu_kind: chapter` and a `title` in a story folder becomes a
  new chapter; one with `lu_kind: entry` in `Encyclopedia/<category>/` becomes
  a new draft entry.
- A note edited locally while its item changed on Literary Universe stays as
  it is; the server's version is written beside it as
  `<name> (Literary Universe).md`. Merge by hand and delete the copy; the note
  is not pushed while the copy exists.
- Deleting a note deletes nothing on Literary Universe; the next sync brings
  it back. The same goes for an image file.
- A new or changed image file named in a note is uploaded: `cover: "[[file]]"`
  for a cover, `images: { <field title>: "[[file]]" }` for an entry's image
  fields. Name the model under `ai_images: { <file>: <model> }` when an AI made
  an entry's image; story and universe covers take no such line. The line
  stays with the file name: when you replace an image, remove it for one a
  person made, or name the other model. `lu_images` keeps each file's ID and URL on Literary Universe, so an
  image stays attached there whatever happens to the file. Sync never removes
  an image; use `lu entry image --remove`.
- Image lines belong in an entry's original note. A translation shows the
  original's images, and sync ignores image lines in a translation's note
  without saying so. A translation can hold its own copy of an image, made
  when the translation was created or saved on Literary Universe; replacing
  or removing the original's image leaves that copy for the translation's
  readers. Open that translation on Literary Universe, set the image there
  and save it.
- An entry's image is fitted to the upload limits. A story or universe cover
  goes as it is and is refused over 5 MiB; fit it first with
  `lu image prepare --file <source> --purpose story-cover --output <new-file>`
  (`universe-cover` for a universe), adding `--crop <left>,<top>,<width>,<height>`
  for an image that is not 2:3 (1:1 for a universe).
- `ai_model` identifies the model that wrote the text. Entry and universe
  translations cannot send this field. Sync can drop it from those notes.
- Sync saves chapter text as a draft. On published work, readers can see
  chapter renames, changes in reading order, story details and new covers
  as soon as they sync.

`lu init` also writes the files a writing agent needs:

| File | Purpose |
| --- | --- |
| `AGENTS.md` | The folder layout, the sync, edit, status, sync loop, the AI disclosure rule (set `ai_model` where supported), and the rule that the agent publishes nothing without the author's go-ahead. There is one version for story folders and one for universe folders. |
| `CLAUDE.md` | `@AGENTS.md`, so Claude Code reads the same instructions. |
| `RULES.md`, `HISTORY.md` | Not written by `lu init`: `AGENTS.md` asks the agent to keep them. `RULES.md` holds what you have settled (viewpoint, tense, voice, naming); `HISTORY.md` is a dated log of what was done, decided and left open. A new session reads both, so sessions can stay short. Sync leaves them alone. |
| `.claude/skills/*/SKILL.md` | Local writing and review skills, including revision impact in `continuity-check`. The `writing-feedback` skill can also request hosted instructions. The `encyclopedia-check` skill compares local text by default and can check saved LU drafts on request. |
| `.mcp.json` | Starts `lu-workspace mcp` for Claude Code and T3 Code. |
| `.claude/settings.json` | Pre-approves the `literary-universe` MCP server for Claude Code (merged into an existing file). |
| `.codex/config.toml` | The same MCP server for Codex in a trusted folder. |
| `.gitignore` | Ignores `.lu/lock`. |

A new, empty folder becomes a git repository with an initial commit when
`git` is available and it is not already inside one. An existing folder, such
as an Obsidian vault, is left without one: its `.obsidian/` settings can hold
plugin keys. Both generated MCP configurations
include the deployment selected by `--url` or `LU_BASE_URL`. `lu sync` refuses
a folder set up for another deployment, so use that same option for CLI
commands in the folder. For existing configurations, include
`--url <deployment>` in the `lu mcp` arguments.

Agent setup:

- Claude Code and T3 Code read `.mcp.json`. Claude Code asks once to trust the
  folder; `.claude/settings.json` then enables the server without a prompt.
- Codex reads `.codex/config.toml` once the folder is trusted. For an untrusted
  folder, register the server globally: `codex mcp add literary-universe -- lu-workspace mcp`.
- For any other MCP client, run `lu mcp` as a stdio server. `--tools` or
  `LU_MCP_TOOLS` selects categories and tools, for example
  `lu mcp --tools stories,stories-write,publish`; `publish` is opt-in. The server
  logs to stderr only and answers tool calls with a sign-in hint until
  `lu login` has run (or `LU_TOKEN` is set).

### Use the workspace CLI when another copy of lu is installed

The package installs both `lu` and `lu-workspace`. They run the same code.
New story and universe folders use `lu-workspace` so an older system `lu`
cannot take over the agent's MCP connection. Each collaborator needs the
updated CLI on the agent's PATH. Check `lu-workspace --version` in the
agent's environment. If the command is missing, add the installation's bin
directory to PATH and restart the agent. On Omarchy the writer edition
installs it in `~/.local/bin`.

For an existing workspace, run these from its root or add `--directory <folder>`.

```sh
lu-workspace mcp upgrade         # preview
lu-workspace mcp upgrade --yes   # apply
```

The upgrade works offline and leaves drafts alone. It uses the deployment
recorded in the folder. Add `--url <deployment>` to check that it matches
before making changes. The upgrade changes only the command in
unmodified `.mcp.json` and `.codex/config.toml` files generated for this
deployment. Missing files stay missing. For files listed under `customized`,
check the Literary Universe server entry yourself. Change its command from
`lu` to `lu-workspace` and keep the arguments, including `--url`. Restart the
agent to pick up the change. To update the agent's shell instructions too,
review the writing guidance as described below, using `lu-workspace` in place
of `lu`.

### Update writing skills without syncing drafts

After upgrading the CLI, run these in a story or universe folder, or add
`--directory <folder>` to either command.

```sh
lu skills diff
lu skills update
```

Both commands work offline with the guidance bundled in the installed CLI.
They do not require a login or Git. Repeating `lu init` runs a two-way sync
and leaves existing skills in place.

- `diff` shows a patch for each changed file. Redirect or pipe its output for
  JSON with the CLI version and patches. These can include your private
  instructions. Keep them local.
- `update` shows a summary and asks before writing. Without a terminal it
  only previews. Pass `--yes` to apply the safe changes without prompting.
  The `updated` list names files actually written.
- Missing files are added. Outdated copies of released guidance are
  replaced. Customized or unrecognized files stay untouched, even with
  `--yes`. Review their patches and merge the parts you want by hand.
  An empty `changes` list means the guidance already matches.
- Only `AGENTS.md` and the bundled `.claude/skills/*/SKILL.md` files
  are eligible. Your own skills, notes, settings, covers and drafts stay
  in place. Start a new agent session to pick up the changes.

### Resume a writing session

Ask the writing agent in your project folder “Where did we leave Ivo in
the English draft of Tides?” The `session-handoff` skill checks the latest
matching history against the current chapter and points to one passage to
reread. It reports what changed, the next open decision and any pending
local edits. A recap or review alone leaves the folder untouched.

After editing, the agent appends one entry to `HISTORY.md` unless you opt
out. For example, “Ivo booked a room. Keep the silence at the counter.
Check who told him about the cancellation. Held locally.” The handoff
includes the story, chapter, edition and note location. A confirmed draft
save and an uncertain save are recorded separately.

`RULES.md` holds your standing choices. Both files live at the project
root and stay outside LU sync. They can still be shared through Git,
folder sharing or your agent's model provider. A held draft will be sent
by the next sync. The handoff records your choice without changing how
sync works.

For an existing folder use `lu skills diff` and `lu skills update`. If
you maintain custom instructions, merge the handoff references manually.

### Check the impact of a revision

In a writing agent with access to the project folder, try asking

> Use continuity-check. Compare chapters 3 and 7 with my last commit.
> I moved the ferry cancellation. Which decisions in chapters 1–8 of the
> English draft need another look? Review only.

You can also paste before and after excerpts, select files, or describe a
hypothetical move. The agent traces what changed to dependent passages,
quotes the evidence, checks for other explanations and tells you what still
works. With only one version, it can check current continuity but cannot
verify what changed.

This is a local skill for your writing agent. It instructs the agent to
leave the folder unchanged and skip LU sync. Your agent may still send
the text to its model provider. Ask for hosted feedback explicitly to
review drafts saved on Literary Universe.

## Claude plugin

The `plugin/` folder is a Claude plugin for writing on Literary Universe from
Claude: on claude.ai, in the desktop app and in Claude Code. It needs neither
the CLI nor a local folder. It connects Claude to the hosted MCP server at
`https://literaryuniverse.com/mcp` and adds these skills:

| Skill | Use |
| --- | --- |
| `setup-project` | Connect the account, choose or create the story or universe, and in Claude Code make a local folder with `lu init story` or `lu init universe`. |
| `manuscript` | Create a story, bring text in as chapter drafts, save revisions, reorder chapters, publish. |
| `encyclopedia-edit` | Create universes; add, change, translate and release encyclopedia entries; universe translations and series. |
| `comics` | Comics, manga and webtoons: chapters, page order, alt text, lettering. |
| `blog` | Blog posts on personal, organization and universe blogs: write, translate, publish. Pages and menus through the `lu` CLI in Claude Code. |
| `writing-feedback` | Proofreading, tone, consistency, developmental, dialogue and worldbuilding feedback. |
| `encyclopedia-check` | Compare an entry with your chapters. Only the hosted check requires a plan with the universe assistant. |
| `persona` | A role for the conversation: line editor, story editor, continuity checker, brainstorming partner, character coach or worldbuilder. In Claude Code: `/literary-universe:persona brainstorm`. |

Outside a local project, both feedback skills use the in-app assistant
by default (`load-writing-skill` and `load-universe-skill`). In a project
folder, ask for a hosted review to use those tools. Wherever you work,
`persona` loads its instructions with `load-persona`. Skills that save
changes show you what will change and wait for approval.

Install in Claude Code:

```
/plugin marketplace add LiteraryUniverse/cli
/plugin install literary-universe@literary-universe
```

On claude.ai or in the desktop app, open Customize → Plugins, add the
marketplace `LiteraryUniverse/cli` and install Literary Universe.

Then sign in: in Claude Code run `/mcp` and choose `literary-universe`;
elsewhere connect the plugin's Literary Universe connector. Literary Universe
opens in the browser and lists what Claude may do. The connection appears
under Settings → Integrations → API & Service Keys, where you can revoke it.

The plugin asks the server for every tool it has (`?tools=all,assistant`),
including `publish-chapter` and `publish-comic-chapter`. Those do nothing
without `confirm: true`, and the skills call them only on your go-ahead for
that chapter. Story creation and comic tools appear once the hosted server
runs an SDK release that has them.

For a local project, ask Claude Code to set one up (the `setup-project` skill
runs `lu login` and `lu init story` or `lu init universe`). In that folder the plugin's hosted server and
the folder's `lu mcp` server run side by side: the hosted one has the feedback
skills, the local one reads files for covers and comic pages. Reviews in
a project folder use local text by default. Ask for hosted feedback to
check the drafts saved on LU. A hosted check leaves local edits out.

For AI-written text, the skills use the disclosure fields available for
each type of content. Entry and universe translation tools have no model field.

## Legacy `lu pull` folders

```sh
lu pull STORY_ID --directory ./my-story
lu status --directory ./my-story
lu push --directory ./my-story
lu refresh --directory ./my-story
```

Folders made by `lu pull`, or by an earlier version of `lu init`, keep working with these
commands. In a folder set up for `lu sync`, `lu pull`, `lu push` and
`lu refresh` fail with `VAULT_FOLDER`; `lu status` shows the sync status there.
To switch a `lu pull` folder to notes, push its changes, then run
`lu init story STORY_ID` in it. The old `chapters/` folder stays and is no
longer synced. After migration, use `lu skills diff` and `lu skills update`
to refresh older guidance, including the original project guide.

The Markdown files are the server's own Markdown form of each draft. Pushing a
changed `.md` sends Markdown and the server converts it with the editor's
extensions; pushing a changed `.json` sends Tiptap JSON as before. A chapter
whose `.md` and `.json` both changed is reported with `source: "both"` by
`lu status` and refused by `lu push` as `AMBIGUOUS_CHANGE`; revert one file.
`lu refresh` re-pulls every chapter into an existing project and reports
added, updated and removed chapters; it refuses with `LOCAL_CHANGES` while
anything is unpushed.

Chapters contain canonical Tiptap JSON in chapters/chapter-ID.LOCALE.json and
their Markdown mirror in chapters/SEQ-TITLE.LOCALE.md.
The .lu directory holds the manifest, pulled snapshots and pending write intents.
Chapter filenames must be distinct ignoring case. Pull and project validation
reject collisions that would overwrite files on Windows or macOS.
Pull uses a new directory so it cannot overwrite existing local edits. Status is
offline and does not require credentials. Select the same deployment for push
that was used for pull; project metadata cannot silently redirect credentials.

Push validates every changed draft before writing. Each save uses its last-pulled
version and an operation ID persisted before dispatch. A lost response can be
resumed with the same command. Known rejected inputs can be corrected locally;
stale remote versions require another pull and resolution. The command reports
each successful save and any failure, preserving successful work and local edits.
Edits made locally while a request is in flight are retained for the next push.

For a single explicit edit:

```sh
lu draft CHAPTER_ID
lu save CHAPTER_ID --file chapter.json --expected-version VERSION --operation-id UNIQUE_ID [--ai-model MODEL]
lu recovery CHAPTER_ID --recovery-id RECOVERY_ID
```

The default draft write ceiling is 900,000 serialized UTF-8 bytes and the HTTP
request ceiling is 1 MiB. Larger drafts remain readable within SDK read limits.
Ordinary edit pushes use summaries/version checks; future import replacements
will use the separately approved replacement-plan workflow.

## Creation and publication

```sh
lu create STORY_ID --title "New chapter" --file chapter.json --operation-id CREATE_ID
lu publish CHAPTER_ID --expected-version VERSION --operation-id PUBLISH_ID
lu publish CHAPTER_ID --expected-version VERSION --operation-id PUBLISH_ID --at 2027-01-01T12:00:00Z
lu publish CHAPTER_ID --expected-version VERSION --operation-id BETA_ID --audience beta
```

Create appends a draft; the source file stays untouched. Omit --file to create an
empty draft and --title to use LU's localized title. --ai-generated marks the
new chapter; `--ai-model MODEL` marks it as written by that model. New translations are a later workflow; publication can select an
existing edition with --language.

Publishing requires a separately granted story:publish scope. It uses the exact
server version and a caller-supplied operation ID. Retry lost replies with the
same arguments and ID. Reader publication respects account/work restrictions;
beta publication preserves existing reader release dates. --at requires a time
with an explicit timezone. Chapter creation never publishes content.

The first original chapter publishes/schedules its story. Publish the parent
universe separately in LU; a story credential does not change universe visibility.
Revisions, listing updates and durable notification jobs commit together.
Publication uses the key's scope and the author's current work permissions.
Organization keys also require the organization's API feature and plan; no
deployment settings or actor allowlist is required.

## Curation

```sh
lu universe create --title "Deep Sea" --slug deep-sea --genre fantasy --rating teen --license cc-by --language en --description "An ocean world." [--ai-model MODEL]
lu story update STORY_ID --license cc-by-sa --universe UNIVERSE_ID
lu story update STORY_ID --title "Title" --genres fantasy,myth --standalone
lu story hide STORY_ID
lu story show STORY_ID
lu story notes STORY_ID
lu story notes update STORY_ID --concept "A keeper signals ships that no longer come." --audience-age-group 18to20
lu story notes update STORY_ID --file notes.json [--expected-version VERSION]
lu chapter rename CHAPTER_ID --title "Chapter One" [--language cs]
lu chapter reorder STORY_ID --chapters ID3,ID1,ID2
lu chapter remove CHAPTER_ID
lu universe update UNIVERSE_ID --title "Title" --slug title --genre myth
lu universe notes UNIVERSE_ID
lu universe notes update UNIVERSE_ID --overview "Tides rule the coast." --key-locations="- The Lamp"
lu universe notes update UNIVERSE_ID --file notes.json [--expected-version VERSION]
lu entries UNIVERSE_ID [--after CURSOR]
lu entry ENTRY_ID [--language en]
lu entry create UNIVERSE_ID --file entry.json
lu entry update ENTRY_ID --file changes.json --expected-version VERSION
lu entry translate ENTRY_ID --language en --file translation.json --expected-version VERSION
lu entry publish ENTRY_ID [--audience readers|beta] [--language cs] [--at 2027-01-01T12:00:00Z] [--expected-version VERSION] [--operation-id ID]
lu entry unpublish|delete ENTRY_ID
lu series UNIVERSE_ID
lu series save UNIVERSE_ID --title "Reading order" --stories ID1,ID2 --expected-version 0 [--series SERIES_ID]
```

Story and chapter changes need `story:write`; universe, encyclopedia and series
changes need `universe:write`, translations `universe:translate`.

`lu universe create` needs a verified account and a personal key without
resource restrictions; it creates an unpublished universe and returns its ID
and slug. Read the choices with `lu story creation-options`. It is never
retried: after a lost response, look for the slug with `lu universes` before
trying again.

`--ai-model MODEL` on `lu save`, `lu create`, `lu story update`,
`lu universe update`, `lu entry create` and `lu entry update` marks the text as
written by that model; readers see the disclosure. The API only sets the mark;
removing it is done in the workshop. Agents must pass it whenever they wrote
the text.

`--expected-version` on `lu story update`, `lu universe update`,
`lu entry update` and `lu entry translate` takes the `version` from `lu story`,
`lu universe` or `lu entry` (an entry has one per edition, listed in
`editions`). The write fails with `VERSION_CONFLICT` when the item changed
since. Only the
options you give change. Renames and reordering reach readers at once;
`--chapters` lists every chapter exactly once. Only a chapter that was never
published can be removed.
A story whose arcs or free preview count chapters keeps its structure.

`lu story notes` prints a story's overview notes and `lu universe notes` a
universe's notes: the planning notes of the workshop's Overview and Universe
notes pages, which the AI Assistant reads as the author's intent. They are not
part of a synced folder. Each note is Markdown, `null` when empty:

| Command | Notes |
| --- | --- |
| `lu story notes` | `concept`, `settings`, `theme`, `impact`, `outcome`, `audience`, `pitch`, `notes`, and the plain values `audienceAgeGroup` (`unknown`, `to12`, `12to17`, `18to20`, `21to29`, `30to39`, `40to49`, `50to64`, `65to84`, `above85`) and `audienceSex` (`male`, `female`) |
| `lu universe notes` | `overview`, `foundation`, `society`, `conflicts`, `keyLocations`, `storyHooks`, `notes` |

`notes update` changes only the notes it is given, as options
(`--concept`, `--audience-age-group`, `--key-locations`, `--story-hooks`, ...)
or as a JSON object in `--file`; an option wins over the file. Markdown or plain
text replaces a note, and an empty text (or `null` in the file) empties it. A
text that starts with a dash, such as a Markdown list, needs the
`--option=value` form or the file. The
file can be the output of `lu story notes` or `lu universe notes`, edited: its
`version` becomes the expected version unless `--expected-version` names one,
and the write fails with `VERSION_CONFLICT` when the notes changed since. A
note sent back exactly as it was printed is left as stored, so formatting
Markdown cannot carry (alignment, ruby) survives; a note you change is stored
as its Markdown reads. The Markdown is the editor's own: a literal `&`, `<` or
`>` prints as `&amp;`, `&lt;` or `&gt;`, and either form is accepted. Reading needs `story:read` or `universe:read`, and the
rights to edit the story or to read the universe's drafts.

```sh
lu story notes STORY_ID > notes.json
# edit notes.json
lu story notes update STORY_ID --file notes.json
```

Encyclopedia input is a JSON object, as the SDK's encyclopedia methods take it:

```json
{
  "name": "Captain Nemo",
  "categoryTitle": "Characters",
  "summary": "Commander of the Nautilus.",
  "fields": [{ "title": "Biography", "text": "Born a prince in India." }],
  "relatedAdd": ["Nautilus"]
}
```

Readers see released revisions of an entry, not the draft. `lu entry publish`
releases one edition (the original, or the translation given by `--language`)
to readers or, with `--audience beta`, to beta readers, now or at `--at`, which
needs a time with a timezone. Without `--expected-version` it reads the entry
and releases the edition's current version; the printed plan says so. Without
`--operation-id` it makes a new one and prints it in the plan; retry a lost
response with that ID. `lu entry unpublish` returns the entry and all its
translations to a draft.

New entries are drafts until released. A taken name fails with
CONFLICT. A translation names fields by their original titles and needs the
universe translated into that language first. An image field takes only a
`translatedTitle`, its caption and alt text in that language. The edition's
image is left as it is: the original's, unless the translation holds its own
copy (see image lines above):

```json
{
  "name": "The Ark of the Covenant",
  "fields": [
    { "title": "חומר", "translatedTitle": "Material", "text": "Acacia wood" },
    { "title": "הארון בציור", "translatedTitle": "The Ark, painted" }
  ]
}
```

`lu series save` takes the version `lu series` reported, 0 for a new series,
and fails with VERSION_CONFLICT when the series changed meanwhile.

Every write prints its plan as JSON on stderr before sending it. Removals,
deletions, entry creation and series saves are never retried; run them again
only after checking the result.

## AI Assistant skills

The in-app AI Assistant's feedback instructions stay on Literary Universe.
`lu assistant` loads them with fresh story context, so a local agent can review
saved drafts with those instructions:

```sh
lu assistant writing STORY_ID --skill proofreading [--chapter CHAPTER_ID] [--language LOCALE]
lu assistant universe UNIVERSE_ID --entry ENTRY_ID [--chapter-offset N]
```

`--skill` is `proofreading` (grammar, spelling, punctuation and repetition in
the manuscript language), `tone`, `consistency`, `developmental`, `dialogue`
or `worldbuilding`. `lu assistant universe` checks one encyclopedia entry
against the chapters that name it, a page at a time: run it again with the
`nextChapterOffset` it returns. That check needs a plan that includes the
universe assistant. Both need a personal sign-in (`lu login` or a personal
key). Organization keys cannot load them. In folders made by `lu init`,
`writing-feedback` uses the writing command for hosted feedback on request.
`encyclopedia-check` uses the universe command on request.

## Development

```sh
npm ci
npm run typecheck
npm test
bun test test
```

The tests exercise CLI subprocesses, local files, lost replies, rejected/stale
writes, deployment/path guards, browser sign-in against a fake OAuth server
(`LU_BROWSER` points at a script that follows the authorization URL),
`lu init story` and `lu init universe` in a non-empty temporary folder,
`lu sync` and `lu status` against a fake server, the `lu mcp` handshake over stdio, and
installation into a clean packed consumer.
Live LU checks run from the [monorepo](https://github.com/StorytellerCZ/Literary-Universe)
with `node --experimental-strip-types app/scripts/testApiReadContract.mjs` and a
separate local replica-set database ending in `_test`. Draft writes use the
[SDK permission checks](https://github.com/LiteraryUniverse/sdk-typescript#versioned-draft-writes)
without deployment settings or an actor allowlist.

## Images

```sh
lu image policy > current-policy.json
lu image prepare --file original.png --purpose story-cover --output prepared.png --policy-file current-policy.json
lu image prepare --file original.png --purpose universe-cover --output square.webp --crop 0,100,800,800 --format webp
lu image upload CHAPTER_ID --file scene.png --purpose chapter-image --policy-version 1 --operation-id ASSET_ID
lu image cover story STORY_ID --file prepared.png
lu image download https://files.example/author/abc.webp --output abc.webp
lu entry image ENTRY_ID --file portrait.png
lu entry image ENTRY_ID --file map.png --field "Map" --ai-model MODEL_ID
lu entry image ENTRY_ID --remove --field "Map"
```

Preparation can run offline without a key, using the bundled policy when
--policy-file is omitted. It emits inspectable JSON with size, dimensions, digest
and warnings. The output path must be new; existing outputs and original files
are never overwritten. Crop coordinates refer to the oriented source image. A
required ratio mismatch fails until an explicit crop is supplied. Sharp runs in
a bounded subprocess on Node/Bun and preserves transparency.

Upload sends the exact prepared bytes. Keep that file, policy version, target and
operation ID to resume an interrupted upload. LU checks the current policy and
authorization; fetch a changed policy and prepare a new operation when required.
Uploads create public assets; changing published content is a separate
operation. `lu image cover story|universe|comic` replaces a cover directly; the server
crops it to the cover shape. `lu entry image` fits the file to the encyclopedia image limits, uploads it and
sets it as the entry's cover, or with `--field` as that image field (a new
title adds a public image field). `--ai-model` names the model that made the
image, which readers see. `lu entry ENTRY_ID` lists the cover and each image
field with its `fileId` and `url`; `lu image download` saves one to a new file.
In a synced folder, `lu sync` uploads, downloads and sets the image files
beside the notes; it never removes an image. Purpose/target mapping and finite quotas are documented in
the [SDK image reference](https://github.com/LiteraryUniverse/sdk-typescript#images). Body/decode limits apply in addition to the HTTP request timeout.

## Create a story

Read the deployment's supported languages, genres, ratings and licenses before
choosing metadata:

```sh
lu story creation-options
lu story create --title "Voyages" --slug voyages --description "At sea." --language en --genres fantasy --rating universal --license cc-by
```

Creation needs unrestricted personal `story:write` access and a verified account.
It creates an unpublished story and returns its ID and slug. Add `--universe ID`
to place it in a universe you may write into. AI-generated text requires
`--ai-generated --ai-model MODEL`; without `--ai-generated`, the story is recorded
as human-written. The deployment validates the metadata and placement rules.

Creation is never automatically retried. If the response is lost, find the chosen
slug with `lu stories` or in the workshop before trying again. `lu create STORY_ID`
still creates a chapter; use it with a stable operation ID to add manuscript text.
Publishing remains a separate command.

MCP clients can select `lu mcp --tools creation,stories,stories-write` for the
`get-story-creation-options` and `create-story` tools alongside chapter authoring.

## Comics

Comics, manga and webtoons need a key with `comic:read`, `comic:write` and,
to publish, `comic:publish`. Sign in again with `lu login` if your session
predates these permissions.

```sh
lu comic create --title "Skyward" --description "A girl climbs the tower." --format webtoon --license cc-by --genres fantasy
lu comic chapter create COMIC_ID --title "Chapter 1"
lu comic upload CHAPTER_ID --directory ./chapter-1
lu comic upload CHAPTER_ID cover-page.png 01.png 02.png
lu comic pages CHAPTER_ID
lu comic page replace PAGE_ID --chapter CHAPTER_ID --file corrected-page.png
lu comic page alt PAGE_ID --alt "A tower rising above the clouds"
lu comic layer create PAGE_ID --file bubbles.json
lu image cover comic COMIC_ID --file cover.png
lu comic publish CHAPTER_ID --audience beta
```

`--format` is `manga` (right to left), `webtoon` (vertical) or `comic` (left to
right). `--license` is `lu-e`, `lu-ne` or a Creative Commons license such as
`cc-by`. Pages of `lu-e`, `lu-ne`, paid and private comics are stored securely
and served only to readers with access.

`lu comic upload` fits each image to the comic page limits (5 MB, at most 8192
wide and 20000 tall), uploads it, and appends the pages in order. Listed files
keep their order. A `--directory` uploads its PNG, JPEG and WebP files by name,
with numbers in natural order, so `2.png` comes before `10.png`. Running it
again appends the pages again. Upload at most 300 pages per command; each source
image must be a regular file of at most 50 MB.

`lu comic page replace` uploads corrected art to the page's chapter and replaces
its image, keeping its order, alt text and layers. Supply the chapter the page
belongs to. After a lost response, inspect the page before retrying.

For additional SDK metadata, `lu comic create --file metadata.json` accepts fields
such as `contentWarnings`, `relatedStoryIds` and `aiModel` alongside the required
creation flags. `lu comic update COMIC_ID --file changes.json` accepts the SDK's
comic update fields; flags override file fields. Use
`lu comic chapter update CHAPTER_ID --file changes.json` for chapter metadata,
for example `{"isAIGenerated": true, "aiModel": "model-name"}`. JSON input must
be an object no larger than 1 MiB. The deployment validates allowed fields.

A layer file holds `kind` (`text`, `sfx` or `encyclopedia`), `language` for
text and sound effects, and `items` positioned in fractions of the page:

```json
{ "kind": "text", "language": "en", "items": [{ "x": 0.1, "y": 0.05, "w": 0.4, "h": 0.1, "text": "Up we go!" }] }
```

`lu mcp` offers the same through the `comics` and `comics-write` tools, and
`publish-comic-chapter` with `--tools publish`.

## Blog posts

`blog:read` lists the blogs you may post to or manage and reads their posts,
drafts included; `blog:write` saves them as you, under the same rules as the web
editor. That covers your own blog, organization blogs where you hold the blog
post permission, the blogs of universes you edit, and blogs delegated to you.
Reading posts needs the same
permission as writing them: blog management alone covers pages and menus.

An organization key reads and writes the posts of its organization's own blog
and of the blogs of the universes the organization owns, as the organization.
A post it creates is signed by the organization: readers see the organization
as the byline, linked to its page, and the post keeps that byline when anyone
edits it. The post is held by the universe's owner (or the organization's owner
on its own blog), who hears about its comments.

```sh
lu blogs
lu blog posts BLOG_ID --first 25 [--after LAST_POST_ID]
lu blog post POST_ID
lu blog mutate-post BLOG_ID --file post.json
```

Each post comes back with `id`, an opaque `version` and `data`, where title,
intro and tags are plain text and `markdown` holds the body (`i18n.<code>` for
translations). Create a draft with:

```json
{
  "action": "save",
  "expectedVersion": null,
  "post": {"title": "Launch day", "slug": "launch-day", "markdown": "We are **live**."}
}
```

Every action needs `expectedVersion`: `null` for a new post, otherwise the
`version` from your latest read.

| Action | Fields |
| --- | --- |
| `save` | `post`; for edits, `postId` |
| `translate` | `postId`, `language`, `post` (a new translation needs `title`) |
| `publish` | `postId`, optional `publishAt` (ISO 8601 with a timezone, such as `2027-01-01T12:00:00Z`), optional `language` for one translation |
| `unpublish` | `postId`, optional `language` |

`post` takes `title`, `slug` (lowercase letters, digits, `-` and `_`), `intro`, the body as either `markdown` or Tiptap JSON
`content` (not both), `tags`, `language`, `coverFileId` (a `blog-image` upload for this blog; null
removes it), `isAIGenerated` and `aiModel`. Omitted fields keep their value. A
translation takes its language at the top level and its cover cannot be set
here, so its `post` leaves out `language` and `coverFileId`. Readers reach a
translation at the original's slug with `?lang=<code>`.
A new post whose slug the blog already uses fails with `CONFLICT`, so
retrying a create that already saved does not post twice. Fan-club tiers, podcasts and literary
commentary stay in the web editor.

`lu mcp` offers the same through the `blogs` and `blogs-write` tools, and
`publish-blog-post` and `unpublish-blog-post` with `--tools publish`;
`create-blog-post` takes the body as Markdown only.

## Blog pages and menus

Use `blog:read` to read private pages (including drafts and translations) and
menus of blogs you manage. Writes need `blog:write` and current blog-management
permission. Organization keys are limited to their own enabled organization blog;
story/universe-restricted keys cannot access blogs.

```sh
lu blog pages BLOG_ID --first 25
lu blog pages BLOG_ID --first 25 --after LAST_PAGE_ID
lu blog menus BLOG_ID
lu blog mutate BLOG_ID --file mutation.json
```

Read commands return JSON documents with `id`, opaque `version` and stored `data`.
Page listing sorts by ID; continue with the last ID until a short or empty batch.
The mutation file holds the action and its inputs; `blogId` comes from the command.
Create a page with this file:

```json
{
  "action": "savePage",
  "operationId": "author-page-1",
  "expectedVersion": null,
  "page": {"title": "Author", "slug": "author", "language": "en"}
}
```

Supported actions are:

| Action | Additional fields |
| --- | --- |
| `savePage` | `page: {title, slug, content?, language?}`; `pageId` for edits |
| `translatePage` | `pageId`, `language`, `page: {title, slug, content?}` |
| `publishPage` | `pageId`, `published` (`false` unpublishes; the home section stays published) |
| `saveMenu` | `location`, `items`, optional `settings` |
| `translateMenu` | `location`, `language`, `entries` keyed by item/child IDs |

Every write needs an `operationId` and an explicit `expectedVersion`. Use null
only for a new page/menu. For edits, translations and publication, copy the latest
returned version into the next request and use a new operation ID. Preserve the
entire file unchanged for a lost-response retry. `VERSION_CONFLICT` means read
again and review the changes before writing.

Content uses the editor's Puck JSON format. Translation languages use content codes
such as `cs`, not UI locales such as `cs-CZ`. Menus use `top`, `left` or `right`;
retain readback item/child IDs to preserve their translations. Page and post
links must target published content in the same blog. Empty `items` clears a menu.
Use the existing `lu image policy`, `prepare` and `upload` commands for `blog-image`
and `blog-logo` assets; use the returned file ID as the image handle.

Menus and edits to published pages are live immediately. System pages (About,
News and the other seeded sections) take `savePage` with their `pageId` for the
title and intro; their slug is ignored. Deletion and homepage changes remain
web-editor actions. Mutation plans go to
stderr and results go to stdout; the plan omits the file's page/menu content.
