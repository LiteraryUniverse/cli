---
name: comics
description: Create or manage LU comics, manga and webtoons, including chapters, pages, alt text, lettering and publication.
---

# Comics

Follow `manuscript` for each change. Read the current state, show the
exact change, wait for approval and verify the result.

## Create

`create-comic` needs a title, description, `format` and the writer’s
choice of license and AI disclosure. Use `manga` for right to left,
`comic` for left to right or `webtoon` for vertical scrolling.
Each call creates a comic. If the result is unclear, check `list-comics`
before retrying. Append a draft with `create-comic-chapter`.

## Pages and lettering

- Upload with `lu comic upload CHAPTER_ID --directory ./pages`.
  Only a local `lu mcp` server offers `upload-comic-pages` and
  `replace-comic-page-image`. Without a shell, the writer uploads
  in the web workshop.
- Use `reorder-comic-pages` for order and `update-comic-page` for
  alt text describing the page.
- Read layers with `list-comic-pages`. Use `create-comic-layer` for
  `text` or `sfx` in one language. Position items in fractions of the
  page. `update-comic-layer` replaces all items. Send each item and ID.

## Publish or delete

Get explicit approval for that chapter before `publish-comic-chapter`
with `confirm: true`. The first chapter publishes the comic. Republish
to release later page edits.

`remove-comic-chapter`, `remove-comic-page` and `remove-comic-layer`
are permanent. Name everything each would delete before asking for approval.
