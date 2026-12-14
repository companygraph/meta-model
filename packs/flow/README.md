# CompanyGraph — the flow pack

> Vocabulary for a company that describes its processes step by step: which step follows which, where the path splits and on what answer, who does each step, what it reads and writes and which message goes to whom, based on the BPMN™ 2.0 specification. Level 1, refining core's level 0 for that kind of company.

An instance takes it with `companygraph init --pack flow`. Every edge from these types to core's is optional, and no core type names one of these (R20).

`companygraph flow [<folder>] --name <flow> --out <file>` writes one of the instance's flows as a BPMN 2.0 file with its diagram, to the terminal where no file is named, and with no name lists the instance's flows.

| Type | What it is | Owned by |
| --- | --- | --- |
| `flow` | One participant's process from what starts it to what ends it, a BPMN process and the pool around it in one | nothing |
| `step` | One thing on the path of a flow: a task, an event or a call to another flow | its flow |
| `flow-data-object` | Something a flow's steps read and write, a document, a list or a record in the form it has at that point of the work | its flow |
| `step-kind` | What sort of step a company has, in its own words, and which BPMN element a step of that kind is | nothing |

A flow owns its steps and its data objects. A step names its kind, the steps it leads to in `## Leads to`, the data objects it reads and writes in `## Data`, the flow it calls in `calls` and the step or flow it sends a message to in `## Sends`. Its kind is a page in the company's words that carries the BPMN element once; a split is the `question` or the `split` on the step before it, and a join the `join` on the step the paths meet at, so a gateway has no page. Every relation is written on one side: the step a path leaves names the step it leads to, the sender names the receiver of its message, and the flow names the phase it realizes. A flow may be the inside of one of core's phases or the whole of a process, named in `## Realizes`, and a flow that realizes a phase is held against the seats and the deliverables the phase names.

The pack names core's `phase`, `process`, `feature`, `seat` and `concept`, and nothing from another pack. So a lane that is a system or an organizational unit stays a name, since those are the landscape and organization packs' types, and whether a step is built yet is the requirements pack's to say. Where the packs meet is core's feature: a flow names the features it runs on, a system of the landscape pack the features it realizes and a use case of the requirements pack the features it asks something of, so a company that takes them reads from a flow to the systems under it and to the use case above it through the feature, and no pack names another.

## Sources

The elements and what each means come from the specification. How a flow is written so that people can read it comes from Jakob Freund and Bernd Rücker's book *Real-Life BPMN* and from the two best-practice pages their company publishes.

| What | URL |
| --- | --- |
| Object Management Group, the BPMN 2.0.2 specification | https://www.omg.org/spec/BPMN/2.0.2/ |
| Camunda, best practices on naming BPMN elements | https://docs.camunda.io/docs/components/best-practices/modeling/naming-bpmn-elements/ |
| Camunda, best practices on creating readable process models | https://docs.camunda.io/docs/components/best-practices/modeling/creating-readable-process-models/ |

## The name and the license

The Object Management Group's usage guidelines for its marks allow one without permission in objectively truthful, factual references to its specifications, and the pack uses the mark only so: to say which specification its types are based on and which BPMN element a kind of step is. The mark stands in no name, so the pack is `flow` and no type, field or file carries it; it is written in capitals and as an adjective, a BPMN process, the BPMN specification; and nothing here suggests the Object Management Group's sponsorship or approval.

The specification's license grants the use of the specification to create and distribute software and special purpose specifications based upon it, and asks that the specification itself be neither modified nor copied or posted on a network. So the pack names the elements in its own words, reproduces no part of the specification and none of its figures, bundles none of its schema files, and links to the specification where the Object Management Group publishes it.

The pack is written so that each flow corresponds to one BPMN 2.0 process within the elements the mapping lists. Its checks hold the structure of a flow, a start and an end, a path between them, a question on every split and a step that receives every message; they do not hold every rule of the specification, so the pack does not say that a file made from a flow is valid. The pack says it is based on the BPMN 2.0 specification and claims nothing more: the license and the specification's conformance clause keep any stronger claim for software that fully matches the applicable compliance points, a tool may claim a conformance sub-class only where it supports every element of it, and one that draws diagrams uses the specification's shapes. The pack defines no notation of its own; the tooling writes a flow as a BPMN 2.0 file with its diagram, which it lays out itself, and what draws that file uses the standard's shapes.

BPMN and Business Process Model and Notation are either registered trademarks or trademarks of Object Management Group, Inc. in the United States and/or other countries.

## Mapping to the BPMN 2.0 specification

What the tooling applies when it writes a flow as a BPMN 2.0 file, and, for whatever reads such a file into pages one day, what would not come back, which is what this table says is not held. Nothing reads a file back into pages today.

| BPMN 2.0 specification | Here |
| --- | --- |
| Process, and the Participant (pool) it belongs to | a `flow` |
| Documentation of a process and of each of its elements | the tagline of the `flow` and of each `step` |
| Participant whose process is not shown | a `flow` with no steps, or a name in `message-to` or `message-from` |
| Lane | the `lane` of each step in it; nested lanes are not held |
| Task, User Task, Service Task | a `step` whose kind's `element` names the one it is |
| Sub-Process whose inside is not modeled | a `step` whose kind's `element` is `sub-process` |
| Sub-Process with its inside, Call Activity | a `step` whose `calls` names the flow that holds the inside; the element is the one its kind names, and `calls` names the called process of a call activity |
| Start, intermediate and end events, plain, message, timer and terminate | a `step` whose kind's `element` names the event with its trigger or result |
| Sequence Flow | a row of `## Leads to`; its name or condition is the row's `When` |
| Exclusive Gateway that splits | the `question` of the step before it, and the `When` of each row |
| Exclusive Gateway that merges | a step several steps lead to, with no `join` |
| Exclusive Gateway with no name that splits | a step with more than one row in `## Leads to` and neither `question` nor `split`, which the checks refuse and the tooling still draws so |
| Parallel Gateway that splits | `split` on the step before it |
| Parallel Gateway that joins | `join` on the step after it |
| A gateway straight after a gateway, and one that joins and splits at once | not held |
| Message Flow | a row of `## Sends` on the sending step; to or from a party outside the model, `message-to` or `message-from` |
| Message | its name only: the `Message` of a `## Sends` row, or the `message` of the step that sends or receives it, written as the Message Flow's name; no Message element is written, and what a message carries is not held |
| Data Object | a `flow-data-object` |
| Data Association | a row of `## Data`, `Access` as `reads` or `writes`; a read on an event that catches and a write on one that throws have no association in the specification and are not drawn |
| A data object's state | not held; a name may carry it |
| Data Store, and a process's own data inputs and outputs | not yet |
| Text Annotation, Group | not yet; what an annotation says belongs in the page's prose |
| Inclusive, event-based and complex gateways, boundary events, loop and multi-instance markers, conditional and default flows, send and receive tasks, and every other event | not yet |
| Shapes and positions, the diagram interchange | the pages hold none; the tooling's layout gives them when it writes the file |
| Choreography, Conversation | not held |

## Where it departs from its sources

1. **A gateway is not an element.** It is fields on the step before it, or `join` on the step after it, and it decides nothing: the step before it is the work that finds the answer its question asks.
2. **A sequence flow is a row.** It has no identity of its own, and its condition is words, not an expression.
3. **A pool and its process are one thing.** A participant whose inside is not written is a flow without steps or a name.
4. **A lane is a field on the step.** Lanes do not nest, and a lane with no step in it does not exist.
5. **A data object is `flow-data-object`,** reading and writing are rows, and a process's data inputs, its outputs and data stores are not told apart from it.
6. **A message is written on the sender only,** or on the step that receives it from a party outside the model, by its name, and has no page of its own.
7. **An embedded sub-process and a call activity are one thing,** a step that calls a flow.
8. **The kind of step is the company's,** where the BPMN elements are a closed list; each kind names the element it is.
9. **The pages hold no position.** The tooling lays a diagram out when it writes a flow's file.
10. **The checks require what the practice advises:** a start and an end on every flow and one plain start at most, a question on every exclusive split and an answer on every row leaving it, a split only where the path leads to more than one step, and no message within one flow.
11. **An end may say the flow succeeded there.** The specification has no such mark, and the file carries none.

## What the checks hold

Each check reads a step's element through its kind, and each ships with the pack, since it spans pages or is the pack's own:

- A flow that has steps has at least one start and one end; every step is reached from a start along `## Leads to`, and from every step an end is reached.
- A flow has at most one step whose element is `start-event`; starts by a message or a timer are not counted with it.
- Nothing leads to a start, and an end leads nowhere: it has no `## Leads to`, no `question` and no `split`.
- `join` stands only on a step that more than one step leads to.
- `calls` stands on every step whose element is `call-activity`, and on no other; a flow nobody has written yet is called as a flow with no steps.
- `outcome` stands only on a step whose element is `end-event`, `message-end-event` or `terminate-end-event`; no flow has to carry it.
- A row of `## Sends` names another flow than the step's own, or a step of one, and a named step's element is `message-start-event` or `message-catch-event`.
- `## Sends` and `message-to` stand only on a task, a `message-throw-event` or a `message-end-event`, and those two events carry at least one of them; `message-from` stands only on a `message-start-event` or a `message-catch-event`, and such an event either carries it or is named by a `## Sends` row.
- A kind is named by at least one step.
- A flow data object is named by at least one `## Data` row of its flow.
- Where a flow that has steps realizes a phase, every `lane` that is a seat is one the phase names, as `owner` or `escalation-authority` or in `executed-by`, `supported-by` or `gate-approvers`, and every seat in `executed-by` is the lane of at least one step.
- Where a flow that has steps realizes a phase, each row of the phase's `## What it produces` is the name of a flow data object that a step of the flow writes.
- A step with more than one row in `## Leads to` carries `question` or `split` and never both, and either stands only where the rows name more than one step; with either, no two rows name the same step; with `question`, every row carries a `When` and no two are alike, and without it no row carries one.
- `message` stands only on a step that carries `message-to`, `message-from` or a row of `## Sends`.
- `## Realizes` holds at most one row.

The repository's tests hold the file the tooling writes from every flow of its example and its fixtures to bpmnlint, the linter under Camunda's modeler, with its recommended rules but for the size of a task, where the layout's is wider and lower to hold a longer name. Each of those rules a page can break is one of the checks above, so an instance is held to it without installing the linter.

What else a single page says is held by the grammar: `element`, `split`, `join`, `Access` and the `Type` of a `## Realizes` or `## Sends` row by R8, `kind`, `calls`, `realizes`, `features` and every row's reference by R4, and `lane` by R4 where it resolves.

One norm is held by no check yet: where a flow realizes a phase, each activity in that phase's `## Activities` is done by at least one step, and no step does work the list does not name. It needs the phase's page and every step's, and no program can compare a sentence with a step, so until something reads the two together, whoever reviews a change to such a flow reads it against the phase; [issue 385](https://github.com/companygraph/meta-model/issues/385) holds the check open.

## Left for later

Data stores, text annotations, groups and nested lanes, which with a notation and the embedded sub-process told apart from a call are among what the specification's smallest conformance sub-class would still ask for; the rest of its Analytic sub-class, inclusive and event-based gateways, boundary events, loops, conditional and default flows, send and receive tasks; a party outside the model as an entity; a message as an entity, for an instance whose messages carry a payload worth a page; a data object's state as a column; a timer's schedule as a field; a step naming a track, which a step in a top-level flow cannot reach in a field; an owner on the flow, since a flow that realizes a phase has that phase's; a feature on the step, for a step done by a system, since the flow names its features once; a direct edge between a flow and a system, which would need a pack to depend on another (R20), so a system that realizes no feature is out of a flow's reach; a check that the pairs of steps a `## Leads to` row joins are ones the BPMN specification allows beyond what the checks hold; a kind's own notation; reading a file into pages; positions kept in the pages.
