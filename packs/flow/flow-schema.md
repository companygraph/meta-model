---
id: 01a269fc-dfb1-7d94-911a-f23687caabbb
---

# Flow Schema

> Required structure for flow files.

## File Location

`model/flows/<flow>/<flow>.md`

A flow is one participant's process from what starts it to what ends it, and owns its steps and its data objects, which mean nothing outside it, so it is a folder and they nest inside it (R5, R6). Nothing owns a flow, so a step of any other flow can call it or send it a message by its name.

## Frontmatter

| Field | Required | Type | Description |
| --- | --- | --- | --- |
| `id` | Yes | string | What identifies this entity for as long as it exists, in the format `model/identifier.md` declares (R18) |
| `source` | Yes | ref → source | Where this page's facts are mastered, the H1 of a file in `sources/` |
| `source-id` | No | string | The identifier this page has in its source, a process's id in a modeling tool. Absent when the source has none. |
| `features` | No | array of ref → feature | The features this flow runs on, each the H1 of a file in `features/` |

## Sections

| Section | Required | Description |
| --- | --- | --- |
| `# [Flow]` | Yes | The canonical name of the flow, as the people in it name the process |
| `> [What it does]` | Yes | One-paragraph statement of what starts the flow and what it has reached when it ends |
| `## Realizes` | No | Table. The phase or process this flow is the inside of, in one row at most; its columns are declared below. |
| `## References` | No | Table. What a reader can open to learn more about the flow; its columns are declared below. |

`## Realizes` is a table with these columns:

| Column | Required | Type | Description |
| --- | --- | --- | --- |
| `Type` | Yes | enum | `phase` or `process`. The type of the entity this row names, as its schema is named: a phase this flow is the inside of, or a process it is end to end. |
| `Entity` | Yes | ref → by Type in Owner | The phase or process, by its canonical name |
| `Owner` | No | string | For a phase, the process that owns it, by its canonical name; blank for a process |

`## References` is a table with these columns:

| Column | Required | Type | Description |
| --- | --- | --- | --- |
| `What` | Yes | string | The kind of document, a process description, a recording of the work |
| `URL` | Yes | string | Where it is |

## Purpose

A flow answers “what happens, in which order and who does it?” for whoever does the work, hands it to someone new or asks where it stalls. It is the operational level under core's process: the process says what the phases are and what each must deliver, and a flow says how one phase runs, how the whole process runs end to end or how a short process runs that core has no page for. A flow with no steps yet is a participant whose inside nobody has written, which other flows may still send messages to.

## Writing rules

- The H1 names the process as the people in it name it, `Review a change`, and never the system it runs on.
- The page describes one participant's process. Work another party does is another flow, or, where nobody will write its inside, a name on the step that sends to it or receives from it.
- The tagline says what starts the flow and what it has reached at its end, and claims nothing about how fast or how well.
- `features` names what the products the flow runs on let its people do, in the words of those features, and never a system; a flow done with no product names none.
