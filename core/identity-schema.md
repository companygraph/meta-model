---
id: 01a04c7b-6b80-73dc-8007-6a193b1138d3
---

# Identity Schema

> Required structure for the identity file — who the company is.

## File Location

`model/identity.md`

A company has one identity, so the type is a file directly in the container rather than a folder (R6, R13). The filesystem carries the cardinality: there is nowhere to put a second one. The file is named for the type, not for the slug of its H1 (R12), which leaves the H1 free to be the company's name.

The file is the graph's root as well as its subject: every other file in the instance is about the company it names, and none has to say so. A page names the identity only where the company is itself the fact, as an experience does when the period was spent there.

## Frontmatter

| Field | Required | Type | Description |
| --- | --- | --- | --- |
| `id` | Yes | string | What identifies this entity for as long as it exists, in the format `model/identifier.md` declares (R18) |
| `source` | Yes | ref → source | Where this page's facts are mastered — the H1 of a file in `model/sources/` |
| `source-id` | No | string | The identifier this page has in its source, as the page of that source says what one is: a directory id, a record key, the reference of a document, or the module or package of code. Absent when the source issues none. |
| `email` | No | string | Where to reach the company — a role address such as `info@` serves. No commit is judged by it: a person commits under their profile's `email`. |
| `location` | No | string | Where the company works from |
| `url` | No | string | The company's own address on the web |

## Sections

| Section | Required | Description |
| --- | --- | --- |
| `# [Name]` | Yes | The company's canonical name |
| `> [Tagline]` | Yes | One-paragraph statement of what the company is |
| `## What it is` | Yes | What the company does, and for whom |
| `## Also at` | No | Table. One row per presence the company maintains elsewhere; its columns are declared below. |
| `## References` | No | Table. What a reader can open to learn more about the company; its columns are declared below. |

`## Also at` is a table with these columns:

| Column | Required | Type | Description |
| --- | --- | --- | --- |
| `Where` | Yes | string | The place, in plain words — GitHub, LinkedIn |
| `URL` | Yes | string | The company's own page there |

A presence is a place the company maintains a page on, named by the place and addressed by that page — never a single post, an article or a recording, which document an experience and belong in that experience's `## References`.

`## References` is a table with these columns:

| Column | Required | Type | Description |
| --- | --- | --- | --- |
| `What` | Yes | string | The kind of document — a register entry, articles of association |
| `URL` | Yes | string | Where it is |

## Purpose

Identity is the company itself: the entity every other file in the instance is about. It answers "whose model is this?" — which nothing else does, because a repository folder's name is a path, and R2 and R3 exist to keep a canonical name out of a path. Without it an instance describes a company it never names. A fact lives in one place: where identity and a profile would state the same thing, an address, identity holds it and the profile carries its own only where it differs, and a mail address is two facts, the company's here and a person's own on their profile.

## Writing rules

- The H1 is the company's name as the company writes it, not a description of it. A company of
  one may name a person, and then a profile of the same person carries the same name — that is
  expected, not a collision to resolve: the types are different, and a reference carries the
  type it resolves under (R4), so the shared name sends no reader to the wrong page.
- The tagline says what the company is, not what it aspires to. Where it is going is the
  vision's business.
- `## What it is` says what the company does and for whom, in the company's own voice. It is
  not a history and not a pitch; an achievement belongs to a profile's experience.
- One row per place in `## Also at`, and a place the company no longer maintains has no row:
  the table is what a reader will follow.
- `URL` in `## Also at` is the page that is the company's own on that place, not a search, a
  feed or a post. What a reader lands on has to be the company.
