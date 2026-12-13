---
id: 01a269fc-e021-7d16-91bf-bc1478267749
---

# Flow Data Object Schema

> Required structure for flow data object files.

**Owner:** flow

## File Location

`model/flows/<flow>/flow-data-objects/*.md`

A flow data object is a working form of something the flow passes along, a list, a template, a record at one stage, and means nothing outside the flow, so it is owned by its flow and nests inside it (R5, R10), as a process scopes its data objects in the standard the pack is based on. Its name is unique within that flow (R2), and two flows that hand the same thing along each have their own.

## Frontmatter

| Field | Required | Type | Description |
| --- | --- | --- | --- |
| `id` | Yes | string | What identifies this entity for as long as it exists, in the format `model/identifier.md` declares (R18) |
| `source` | Yes | ref → source | Where this page's facts are mastered, the H1 of a file in `sources/` |
| `source-id` | No | string | The identifier this page has in its source, an element's id in a modeling tool. Absent when the source has none. |
| `realizes` | No | ref → concept | The concept this object is a form of, where the company has one, the H1 of a file in `concepts/` |

## Sections

| Section | Required | Description |
| --- | --- | --- |
| `# [Flow data object]` | Yes | The canonical name, as the people who handle it name it |
| `> [What it is]` | Yes | One-paragraph statement of what it holds and in what form |
| `## References` | No | Table. What a reader can open to learn more about the data object; its columns are declared below. |

`## References` is a table with these columns:

| Column | Required | Type | Description |
| --- | --- | --- | --- |
| `What` | Yes | string | The kind of document, a template, a sample of the form |
| `URL` | Yes | string | Where it is |

## Purpose

A flow data object answers “what does this step need, and what does it leave behind?” It is a document, a list or a record in the form it has at that point of the work. A flow may write its own objects with no concept behind them, a working list that means nothing outside the flow, or say which concept an object is a form of; two flows that hand the same thing along each have their own object, and the concept both realize is what links them.

## Writing rules

- The H1 is a noun for the thing itself, `Review findings`, and never the name of a system or of a field.
- `realizes` is left out rather than pointed at a concept that only resembles it.
- The page lists no fields.
