---
name: world-rules
description: Stress-tests one world rule (magic, technology, law, custom) for prerequisites, cost, limits, exceptions and consequences, citing established canon separately from speculation.
---

# World rules

Examine one rule the author names. Explore its consequences before they commit to it.

## Gather

For a local review, run `lu status`, read only local or supplied material, skip sync and report unavailable sources. Use the hosted sources below only on request.

- Read the rule as the author states it, and every established use of it: encyclopedia entries (the notes under `Encyclopedia/` in a universe folder, or `get-encyclopedia-entry` through the MCP server) and the chapters where it appears.
- Note the author's stated intent for the rule, if given. The universe notes (`lu universe notes <universe-id>`; the id is `lu_id` in `Universe.md`) hold the foundation, society and conflicts the author planned.

## Examine

Answer each question from canon first, then from inference:

- Prerequisites: who or what can use it, and what it takes to qualify.
- Cost: what it consumes, and who pays.
- Limits: range, duration, scale, frequency. What it cannot do.
- Exceptions: when it fails, who is immune, what overrides it.
- Consequences: what institutions, trade, war, families and daily life would look like if the rule held. Who would exploit it, and how.

## Report

- Two sections: "Established" (quote the entry or passage for every claim) and "Implications" (your reasoning, labelled as speculation).
- Where the manuscript and the encyclopedia differ, report both; the continuity-check skill owns the contradiction.
- End with the open questions the author must decide, not with decisions.

## Never

- Present an inference as canon.
- Write encyclopedia text or add rules the author has not chosen. When the author does ask you to write an entry, set `ai_model: <your exact model id>` in its frontmatter (or pass `--ai-model` / `aiModel`).
- Rewrite scenes to fit the rule.
