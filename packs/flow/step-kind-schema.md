---
id: 01a269fc-e058-76ef-be29-7908beaaca61
---

# Step Kind Schema

> Required structure for step kind files.

## File Location

`model/step-kinds/*.md`

A kind owns nothing and nothing owns it: steps of every flow claim one of the same few, and what each kind covers lives here rather than being restated on every step. It sits in the container beside `flows/`, since no one flow owns it.

The set is the instance's own. A kind arriving later is one file here, not a change to this meta-model and a release of it.

## Frontmatter

| Field | Required | Type | Description |
| --- | --- | --- | --- |
| `id` | Yes | string | What identifies this entity for as long as it exists, in the format `model/identifier.md` declares (R18) |
| `source` | Yes | ref → source | Where this page's facts are mastered, the H1 of a file in `sources/` |
| `source-id` | No | string | The identifier this page has in its source, as the page of that source says what one is: a directory id, a record key, the reference of a document, or the module or package of code. Absent when the source issues none. |
| `element` | Yes | enum | `task`, `user-task`, `service-task`, `sub-process`, `call-activity`, `start-event`, `message-start-event`, `timer-start-event`, `intermediate-event`, `message-catch-event`, `message-throw-event`, `timer-catch-event`, `end-event`, `message-end-event` or `terminate-end-event`. The BPMN™ element a step of this kind is, with its trigger or result where an event has one. |

## Sections

| Section | Required | Description |
| --- | --- | --- |
| `# [Label]` | Yes | The canonical name. Every step references this exact string. |
| `> [Summary]` | Yes | One-paragraph summary of what sort of step this kind holds |
| `## What it means` | Yes | What a step of this kind is, and which steps are not of it |
| `## References` | No | Table. What a reader can open to learn more about the kind; its columns are declared below. |

`## References` is a table with these columns:

| Column | Required | Type | Description |
| --- | --- | --- | --- |
| `What` | Yes | string | The kind of document, a classification, a standard |
| `URL` | Yes | string | Where it is |

## Purpose

A kind answers “what sort of step is this?” in the company's words, `Approval`, `Handover`, `Deadline`, and carries once the one fact a tool and the checks need, which BPMN element it is. A company that wants no words of its own writes one kind per element it uses and names it as the standard does. A kind no step names is vocabulary nobody uses, once the instance holds a step. BPMN and Business Process Model and Notation are either registered trademarks or trademarks of Object Management Group, Inc. in the United States and/or other countries.

## Writing rules

- The H1 names what the step is to the people doing it.
- `## What it means` says what the kind excludes as well as what it covers.
- The page writes names and prose in the model's language (R14), as every page does.
