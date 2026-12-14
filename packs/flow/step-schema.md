---
id: 01a269fc-dfe9-7038-8120-0a070b187ea9
---

# Step Schema

> Required structure for step files.

**Owner:** flow

## File Location

`model/flows/<flow>/steps/*.md`

A step is one thing on the path of a flow, a task, an event or a call to another flow, and is owned by its flow, so its name is unique within that flow (R2) and two flows may each have a step called `Request received`. A step owns nothing, so it is a file in its flow's folder (R5, R10).

## Frontmatter

| Field | Required | Type | Description |
| --- | --- | --- | --- |
| `id` | Yes | string | What identifies this entity for as long as it exists, in the format `model/identifier.md` declares (R18) |
| `source` | Yes | ref → source | Where this page's facts are mastered, the H1 of a file in `sources/` |
| `source-id` | No | string | The identifier this page has in its source, an element's id in a modeling tool. Absent when the source has none. |
| `kind` | Yes | ref → step-kind | What sort of step this is, the H1 of a file in `step-kinds/`; its `element` says which BPMN™ element a step of this kind is |
| `lane` | No | ref? → seat | Who does the step: a seat, by the H1 of a file in `seats/`, where the company has one, and otherwise a name that stays a name, a customer, a system, a desk |
| `calls` | No | ref → flow | The flow this step hands the work to and waits for, the H1 of a flow's own file. Written on every step whose kind's `element` is `call-activity`, and on no other. |
| `question` | No | string | The question the path splits on after this step, answered by what the step found. With it, every row of `## Leads to` carries its answer and one of them is taken. |
| `split` | No | enum | `parallel`. Every row of `## Leads to` is taken at once. |
| `join` | No | enum | `parallel`. The step waits for every step that leads to it. Absent, a step that several steps lead to goes on when any one of them arrives. |
| `outcome` | No | enum | `success`. The flow has done what it is for when it ends here. Written only on a step whose kind's `element` is `end-event`, `message-end-event` or `terminate-end-event`. |
| `message-to` | No | string | A party outside the model that this step sends a message to, in words |
| `message-from` | No | string | A party outside the model whose message this step receives, in words |
| `message` | No | string | What the step sends or receives, in words, `Payment request`: the message of its `message-to` or `message-from`, and of each row of `## Sends` that names none of its own. Written only beside one of them. |

## Sections

| Section | Required | Description |
| --- | --- | --- |
| `# [Step]` | Yes | The canonical name of the step, unique within its flow |
| `> [What happens]` | Yes | One-paragraph statement of what is done or what has happened |
| `## Leads to` | No | Table. The steps that follow this one; its columns are declared below. Absent on a step that ends the flow. |
| `## Data` | No | Table. The data objects of the flow this step reads or writes; its columns are declared below. |
| `## Sends` | No | Table. The steps or flows this step sends a message to; its columns are declared below. |
| `## References` | No | Table. What a reader can open to learn more about the step; its columns are declared below. |

`## Leads to` is a table with these columns:

| Column | Required | Type | Description |
| --- | --- | --- | --- |
| `Step` | Yes | ref → step | The step that follows, a step of the same flow, by its canonical name |
| `When` | No | string | The answer to the step's `question` that takes this row |

`## Data` is a table with these columns:

| Column | Required | Type | Description |
| --- | --- | --- | --- |
| `Data object` | Yes | ref → flow-data-object | A data object of the same flow, by its canonical name |
| `Access` | Yes | enum | `reads` or `writes`. What the step does with the data object. |

`## Sends` is a table with these columns:

| Column | Required | Type | Description |
| --- | --- | --- | --- |
| `Type` | Yes | enum | `step` or `flow`. The type of the entity this row names, as its schema is named. |
| `Entity` | Yes | ref → by Type in Owner | The step that receives the message, or a flow whose inside is not written, by its canonical name |
| `Owner` | No | string | For a step, the flow that owns it, by its canonical name; blank for a flow |
| `Message` | No | string | What this row sends, where it is not the step's `message` |

`## References` is a table with these columns:

| Column | Required | Type | Description |
| --- | --- | --- | --- |
| `What` | Yes | string | The kind of document, a work instruction, a recording of the step |
| `URL` | Yes | string | Where it is |

## Purpose

A step answers “what is done here, by whom and what comes next?” It is a page and not a row because the step before it has to name it, and only an entity can be named (R2, R3); a gateway has no page, since an exclusive split is the `question` on the step before it and the `When` of each row leaving it, a parallel split is `split` and a parallel join is `join` on the step the paths meet at; a step that several steps lead to without `join` is where alternative paths come together again. A message between two flows is a row of `## Sends` on the step that sends it, which names it, and the receiving step writes nothing. BPMN and Business Process Model and Notation are either registered trademarks or trademarks of Object Management Group, Inc. in the United States and/or other countries.

## Writing rules

- The H1 names the step by what it is: a task by its object and a verb, `Check the invoice`; an event by an object and the state reached, in the words of the business result, `Invoice paid` and not `Invoice processed`; a call by its object and the activity as a noun, `Invoice review`, with `calls` naming the flow; and a timer by when, `Two days after the request`. It never names who does the step or the system it is done in; those are `lane` and the tagline.
- `question` is a question the step can answer from what it found, and each `When` is one answer: `yes`, `no` or the thing found. A split is never decided by a step that comes after it, and a gateway decides nothing: where no step's work answers the question, the step that does is written before the split, in the lane of whoever finds it.
- `lane` names a responsibility or a system, never a person; where the company has a seat for it, the seat's name exactly.
- `message` and `Message` name a message by what it carries, a noun and what qualifies it, `Payment request` or `Order confirmation`, and never by what the step does with it. Where the step is an event whose name already says what is sent, the field may be left out.
- `outcome` marks an end where the flow's tagline says it ends having done what it is for; an end that stops, declines or gives up is never marked, and a flow with one end marks it only where that end is such an end.
- `## Data` gives a step that changes a data object two rows, one that `reads` and one that `writes`; a step that creates one takes the second only.
- The page describes what the business does. A retry, a queue and what an engine does on failure are not steps.
- The page writes names in sentence case and in the model's language (R14), without abbreviations or technical terms.
