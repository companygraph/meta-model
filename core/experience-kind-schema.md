---
id: 01a06385-9d00-7eef-86a5-d2218d053998
---

# Experience Kind Schema

> Required structure for experience kind files.

## File Location

`model/experience-kinds/*.md`

A kind owns nothing and nothing owns it: many experiences claim the same few, and what each kind means lives here rather than being restated on every period. It sits at the container root beside `skills/` rather than inside a profile, because the same kinds are claimed by every profile in the instance.

The set is deliberately the instance's own. A career acquires categories — a self-directed period, an advisory seat, a board — and a kind arriving later is one file here, not a change to this metamodel and a release of it.

## Frontmatter

| Field | Required | Type | Description |
| --- | --- | --- | --- |
| `id` | Yes | string | What identifies this entity for as long as it exists, in the format `model/identifier.md` declares (R18) |
| `source` | Yes | ref → source | Where this page's facts are mastered — the H1 of a file in `sources/` |
| `source-id` | No | string | The identifier this page has in its source, as the page of that source says what one is: a directory id, a record key, the reference of a document, or the module or package of code. Absent when the source issues none. |

## Sections

| Section | Required | Description |
| --- | --- | --- |
| `# [Label]` | Yes | The canonical name. Every experience references this exact string. |
| `> [Summary]` | Yes | One-paragraph summary of what the kind covers |
| `## What it means` | Yes | Which periods belong to this kind, and which do not |
| `## References` | No | Table. What a reader can open to learn more about the kind; its columns are declared below. |

`## References` is a table with these columns:

| Column | Required | Type | Description |
| --- | --- | --- | --- |
| `What` | Yes | string | The kind of document — a classification, a standard |
| `URL` | Yes | string | Where it is |

## Purpose

A kind answers "what sort of period is this?" — the question a reader cannot otherwise ask of a folder that holds a degree, a conference talk and a decade of employment side by side. Its value is that the answer is a reference rather than a word: two experiences of the same kind mean the same thing, the kinds are visible in the graph as nodes, and changing what a kind covers is one edit rather than a scan of every period.

## Writing rules

- `## What it means` says what the kind excludes as well as what it covers. The boundary between
  a role and a project, or a project and a community entry, is where every disagreement will be.
- `## What it means` is about the sort of period, never about how it went, how long it lasted or
  how senior it was. Those belong to the period.
- The H1 names what the period *is*, not the type it belongs to: `Role`, not `Experience`.
- `## What it means` says which one `organization` means under this kind — an employer, a
  client, a host, an awarding body — since the field means a different thing under each kind.
  That sentence has nowhere else to live.
- `## What it means` carries no dates and governs none. How a date on an experience reads is the
  experience's business whatever kind it is, and a kind claiming otherwise would make an absent
  `end` mean two things and resolve it by a label.
