# The flow pack

Core says how a company's work is cut into phases: who owns each, what it takes and produces, the gate it ends at and where the work goes when the gate is not met. What happens inside a phase is a numbered list of sentences, and a short business process that has no phases, a booking, a complaint, a request for an offer, has no place in core at all. Nothing in the model says which step follows which, where the path splits and on what answer, who does each step, what it reads and writes, or which message goes to whom. That is what a process diagram says, and the public standard for it is the BPMN™ specification, Business Process Model and Notation™, which the Object Management Group publishes. This spec adds a pack, `flow`, with the types `flow`, `step`, `flow-data-object` and `step-kind`, so that a company describes a process in pages exactly enough that each flow corresponds to one valid BPMN process, and so that a flow which is the inside of a phase is held against that phase.

Status: decided by the owner on December 11 and 12, 2026, one question at a time. The pages are the master of a flow, and a diagram is something a tool may make from them, never the other way round; a pack and not core, built now on one company's evidence as the landscape pack was, and named `flow`, because the standard's name is a mark and `workflow` suggests an engine; `flow` at the top level, one BPMN process, owning its steps and its data objects, in place of a step owned by a phase, which was decided first and withdrawn when a second set of processes turned out to be phases of nothing; the scope read against the standard's Descriptive sub-class and widened by messages and timers mid-flow; no page for a gateway, the split written on the step before it; a data object as a type of the flow's own that may realize a core concept, as a concept design refines one, and named `flow-data-object`; the kind of step as a type, `step-kind`, in the company's words and naming its BPMN element, as a system's kind does; a message written on its sender and naming the step that receives it; no change to core or to the type grammar, with a flow that realizes a phase held against it by two checks and by one norm that waits for a check; `features` on the flow as the bridge to core, where a system of the landscape pack and a use case of the requirements pack meet it; and the claim “based on the BPMN 2.0 specification”, never “compliant”.

## Where this comes from

One company shows the types in full, in two sets drawn by different people, and three show them thinly. That is one kind of company, so a pack; one company would be a wait for the second, and the owner decided to build now, as the landscape pack was built on the same evidence.

A retailer the owner keeps a confidential instance for keeps its processes as BPMN diagrams in an architecture tool: a process drawn at several levels, from an overview that names its phases, to a flow with lanes for each phase, to flows for single steps of a phase, and beside nearly every activity the documents it reads and writes. Its lanes are organizational units. The same company's IT describes short business processes for a site it builds, each a flow of its own that is a phase of no process the instance has, with messages passing between a customer, the site and a party outside. The instance can hold neither set: a phase lists its activities as sentences, and a use case stops at the goal.

Three instances of the family show the same thing thinly. Each writes the inside of a phase as numbered sentences that name the seat doing the work, and a decision with several outcomes as one sentence. Nothing resolves the seat, and nothing says what follows each outcome.

Public practice gives the rest. The standard is [BPMN 2.0.2](https://www.omg.org/spec/BPMN/2.0.2/), published by the Object Management Group and adopted as ISO/IEC 19510:2013; its conformance clause names the Descriptive and Analytic sub-classes this pack's scope is read against. How a flow is written so that people can read it comes from Jakob Freund and Bernd Rücker's *Real-Life BPMN* and from the two best-practice pages their company publishes, on [naming BPMN elements](https://docs.camunda.io/docs/components/best-practices/modeling/naming-bpmn-elements/) and on [readable process models](https://docs.camunda.io/docs/components/best-practices/modeling/creating-readable-process-models/): a task named by its object and a verb, an event by an object and the state reached, an exclusive gateway by a question whose outgoing flows are the answers, a joining gateway with no name, a start and an end always drawn, and one process per participant with messages between them.

The process spec of September 16, 2026 left out “any process that branches rather than chains”, and the phase schema says that tracks are strands of one step and never alternative routes through it. No earlier spec rejected a flow, and no issue asks for one.

## Levels and edges

The pack is level 1, as every pack is: every edge it draws to core is optional, and no core schema names one of its types (R20). It names core's `phase`, `process`, `feature`, `seat` and `concept`, and nothing from another pack. So a lane that is a system or an organizational unit stays a name, since those are the landscape and organization packs' types, and whether a step is built yet is the requirements pack's to say. Where the packs meet is core's feature: a flow names the features it runs on, a system of the landscape pack the features it realizes and a use case of the requirements pack the features it asks something of, so a company that takes them reads from a flow to the systems under it and to the use case above it through the feature, and no pack names another.

```mermaid
flowchart TB
  subgraph L1["Level 1 · flow pack"]
    FL["flow"]
    ST["step"]
    DO["flow-data-object"]
    SK["step-kind"]
  end
  subgraph L0["Level 0 · core"]
    PH["phase"]
    PR["process"]
    F["feature"]
    S["seat"]
    C["concept"]
  end
  FL -- owns --> ST
  FL -- owns --> DO
  ST -- kind --> SK
  ST -- "Leads to" --> ST
  ST -- Data --> DO
  ST -- calls --> FL
  ST -- Sends --> ST
  ST -- Sends --> FL
  FL -. Realizes .-> PH
  FL -. Realizes .-> PR
  FL -. features .-> F
  ST -. lane .-> S
  DO -. realizes .-> C
```

A solid arrow is an edge within the pack and a dotted one an edge down to core. Every relation is written on one side: the step a path leaves names the step it leads to, the sender names the receiver of its message, and the flow names the phase it realizes.

## The flow

`flow` is one participant's process from what starts it to what ends it, a BPMN process and the pool around it in one. It is owned by nothing and owns its steps and its data objects, so it is a folder (R5, R6): `model/flows/<flow>/<flow>.md`.

```markdown
# Flow Schema

> Required structure for flow files.

## File Location

`model/flows/<flow>/<flow>.md`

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
| `## Realizes` | No | Table. The phase or process this flow is the inside of; its columns are declared below. |
| `## References` | No | Table. What a reader can open to learn more about the flow; its columns are declared below. |
```

`## Realizes` has the three columns core uses to name an entity that may be owned, with the type column an enum as the requirements pack writes it: `Type`, Yes, enum, `phase` or `process`; `Entity`, Yes, `ref → by Type in Owner`, the phase or process by its canonical name; and `Owner`, No, `string`, the process that owns the phase, blank for a process. It holds at most one row. A row of type `phase` says the flow is the inside of that phase, and the checks below hold the two together. A row of type `process` says the flow is that process end to end, the overview in which a phase usually appears as one step that calls the phase's own flow; nothing but R4 holds it, since what a process states about seats and deliverables it states on its phases. A flow that is a short process of its own, one core has no page for, has no such section. `## References` is the What and URL table every type carries.

Purpose, as the schema will say it: a flow answers “what happens, in which order, and who does it?” for whoever does the work, hands it to someone new or asks where it stalls. It is the operational level under core's process: the process says what the phases are and what each must deliver, and a flow says how one phase runs, how the whole process runs end to end, or how a short process runs that core has no page for. A flow with no steps yet is a participant whose inside nobody has written, which other flows may still send messages to.

Writing rules:

- The H1 names the process as the people in it name it, `Review a change`, and never the system it runs on.
- A flow is one participant's process. Work another party does is another flow, or, where nobody will write its inside, a name on the step that sends to it or receives from it.
- The tagline says what starts the flow and what it has reached at its end, and claims nothing about how fast or how well.
- `features` names what the products the flow runs on let its people do, in the words of those features, and never a system; a flow done with no product names none.

## The step

`step` is one thing on the path of a flow: a task, an event, or a call to another flow. It is owned by its flow, so its name is unique within that flow (R2) and two flows may each have a step called `Request received`. A step owns nothing and is a file: `model/flows/<flow>/steps/*.md`.

```markdown
# Step Schema

> Required structure for step files.

**Owner:** flow

## File Location

`model/flows/<flow>/steps/*.md`

## Frontmatter

| Field | Required | Type | Description |
| --- | --- | --- | --- |
| `id` | Yes | string | What identifies this entity for as long as it exists, in the format `model/identifier.md` declares (R18) |
| `source` | Yes | ref → source | Where this page's facts are mastered, the H1 of a file in `sources/` |
| `source-id` | No | string | The identifier this page has in its source, an element's id in a modeling tool. Absent when the source has none. |
| `kind` | Yes | ref → step-kind | What sort of step this is, the H1 of a file in `step-kinds/`; its `element` says which BPMN element a step of this kind is |
| `lane` | No | ref? → seat | Who does the step: a seat, by the H1 of a file in `seats/`, where the company has one, and otherwise a name that stays a name, a customer, a system, a desk |
| `calls` | No | ref → flow | The flow this step hands the work to and waits for, the H1 of a flow's own file. Written on every step whose kind's `element` is `call-activity`, and on no other. |
| `question` | No | string | The question the path splits on after this step, answered by what the step found. With it, every row of `## Leads to` carries its answer and one of them is taken. |
| `split` | No | enum | `parallel`. Every row of `## Leads to` is taken at once. |
| `join` | No | enum | `parallel`. The step waits for every step that leads to it. Absent, a step that several steps lead to goes on when any one of them arrives. |
| `message-to` | No | string | A party outside the model that this step sends a message to, in words |
| `message-from` | No | string | A party outside the model whose message this step receives, in words |

## Sections

| Section | Required | Description |
| --- | --- | --- |
| `# [Step]` | Yes | The canonical name of the step, unique within its flow |
| `> [What happens]` | Yes | One-paragraph statement of what is done or what has happened |
| `## Leads to` | No | Table. The steps that follow this one; its columns are declared below. Absent on a step that ends the flow. |
| `## Data` | No | Table. The data objects of the flow this step reads or writes; its columns are declared below. |
| `## Sends` | No | Table. The steps or flows this step sends a message to; its columns are declared below. |
| `## References` | No | Table. What a reader can open to learn more about the step; its columns are declared below. |
```

`## Leads to` has the columns `Step`, Yes, `ref → step`, a step of the same flow; and `When`, No, `string`, the answer to the step's `question` that takes this row. `## Data` has `Data object`, Yes, `ref → flow-data-object`, a data object of the same flow; and `Access`, Yes, enum, `reads` or `writes`. `## Sends` has the same three columns as the flow's `## Realizes`: `Type`, Yes, enum, `step` or `flow`; `Entity`, Yes, `ref → by Type in Owner`, the step that receives the message, or a flow whose inside is not written; and `Owner`, No, `string`, the flow that owns the receiving step, blank for a flow.

A gateway has no page. An exclusive split is the `question` on the step before it and the `When` of each row leaving it; a parallel split is `split`; a parallel join is `join` on the step the paths meet at; and a step that several steps lead to without `join` is where alternative paths come together again. A step that is reached twice and asks a question is both, a join before it and a split after it.

```markdown
---
id: 01a2b6f0-5c1e-7d3a-9b42-6e0f8a1c2d34
source: Local
kind: Task
lane: Reviewer
question: Change accepted?
---

# Review the change

> Read the change against its specification and say what must be fixed.

## Leads to

| Step | When |
| --- | --- |
| Write the draft page | yes |
| Fix the findings | no |

## Data

| Data object | Access |
| --- | --- |
| Review findings | writes |
```

A message between two flows is a row on the step that sends it, and the receiving step writes nothing:

```markdown
## Sends

| Type | Entity | Owner |
| --- | --- | --- |
| step | Release requested | Publish a release |
```

Purpose, as the schema will say it: a step answers “what is done here, by whom, and what comes next?” It is a page and not a row because the step before it has to name it, and only an entity can be named (R2, R3).

Writing rules:

- A task is named by its object and a verb, `Check the invoice`, and never by who does it or the system it is done in; those are `lane` and the tagline.
- An event is named by an object and the state reached, in the words of the business result: `Invoice paid`, not `Invoice processed`.
- A call is named by its object and the activity as a noun, `Invoice review`, and `calls` names the flow.
- `question` is a question the step can answer from what it found, and each `When` is one answer: `yes`, `no`, or the thing found. A split is never decided by a step that comes after it.
- `lane` names a responsibility or a system, never a person; where the company has a seat for it, the seat's name exactly.
- A step that changes a data object takes two rows in `## Data`, one that `reads` and one that `writes`; a step that creates one takes the second only.
- A timer says when in its name, `Two days after the request`, as an event names a state.
- The page describes what the business does. A retry, a queue and what an engine does on failure are not steps.
- Names are in sentence case and in the model's language (R14), without abbreviations or technical terms.

## The data object

`flow-data-object` is something a flow's steps read and write: a document, a list, a record in the form it has at that point of the work. It is owned by its flow, as the BPMN specification scopes a data object to its process and as the software pack's concept design is owned by its bounded context: `model/flows/<flow>/flow-data-objects/*.md`. Its frontmatter is `id`, `source`, `source-id` and `realizes` (No, `ref → concept`): the concept this object is a form of, where the company has one. Its sections are `# [Flow data object]`, named as the people who handle it name it, `> [What it is]`, one paragraph saying what it holds and in what form, and `## References`.

Purpose: a flow data object answers “what does this step need, and what does it leave behind?” A flow may write its own objects with no concept behind them, a working list that means nothing outside the flow, or say which concept an object is a form of. Two flows that hand the same thing along each have their own object, and the concept both realize is what links them. Writing rules: the H1 is the name the people in the flow use, `Review findings`; `realizes` is left out rather than pointed at a concept that only resembles it; the page lists no fields.

## The kind

`step-kind` is owned by nothing, so its files sit in the container, `model/step-kinds/*.md`, as `system-kinds/` does in the landscape pack. Its frontmatter is `id`, `source`, `source-id` and `element` (Yes, enum): `task`, `user-task`, `service-task`, `sub-process`, `call-activity`, `start-event`, `message-start-event`, `timer-start-event`, `intermediate-event`, `message-catch-event`, `message-throw-event`, `timer-catch-event`, `end-event`, `message-end-event` or `terminate-end-event`, the BPMN element a step of this kind is, with its trigger or result where an event has one. Its sections are `# [Label]`, `> [Summary]`, `## What it means` (Yes: what a step of this kind is, and which steps are not of it) and `## References`.

Purpose: a kind answers “what sort of step is this?” in the company's words, `Approval`, `Handover`, `Deadline`, and carries once the one fact a tool and the checks need, which element it is. A company that wants no words of its own writes one kind per element it uses and names it as the standard does. A kind no step names is vocabulary nobody uses, once the instance holds a step. Writing rules: the H1 names what the step is to the people doing it; `## What it means` says what the kind excludes; the page writes names and prose in the model's language (R14).

## The checks it owes

These norms span pages, so each is an instance check shipped with the pack, not a writing rule. Each reads a step's element through its kind.

- A flow that has steps has at least one start and one end. Every step is reached from a start along `## Leads to`, and from every step an end is reached.
- Nothing leads to a start, and an end leads nowhere: it has no `## Leads to`, no `question` and no `split`.
- `join` stands only on a step that more than one step leads to.
- `calls` stands on every step whose element is `call-activity`, and on no other. A flow nobody has written yet is called as a flow with no steps.
- A row of `## Sends` names another flow than the step's own, or a step of one, and a named step's element is `message-start-event` or `message-catch-event`.
- `## Sends` and `message-to` stand only on a task, a `message-throw-event` or a `message-end-event`, and those two events carry at least one of them. `message-from` stands only on a `message-start-event` or a `message-catch-event`, and such an event either carries it or is named by a `## Sends` row.
- A kind is named by at least one step, by the `gathers` check a system kind already uses.
- A flow data object is named by at least one `## Data` row of its flow.
- Where a flow realizes a phase, every `lane` that is a seat is one the phase names, as `owner` or `escalation-authority` or in `executed-by`, `supported-by` or `gate-approvers`, since the approval at the gate may be a step of the flow; and every seat in `executed-by` is the lane of at least one step.
- Where a flow realizes a phase, each row of the phase's `## What it produces` is the name of a flow data object that a step of the flow writes.

One norm is stated here and held by no check: where a flow realizes a phase, each activity in that phase's `## Activities` is done by at least one step, and no step does work the list does not name. It needs the phase's page and every step's, so it is no writing rule, which the agent pass reads one page at a time, and no program can compare a sentence with a step. Until something reads the two together, whoever reviews a change to such a flow reads it against the phase, and #385 holds the check open.

Three hold on one page and are checks of the pack's own: a step with more than one row in `## Leads to` carries `question` or `split` and never both; with `question`, every row carries a `When` and no two are alike, and without it no row carries one; and `## Realizes` holds at most one row. What else a single page says is held by the grammar: `element`, `split`, `join`, `Access` and the `Type` of a `## Realizes` or `## Sends` row by R8, `kind`, `calls`, `realizes`, `features` and every row's reference by R4, `lane` by R4 where it resolves, and a pack naming only core's types and its own by R20.

## The name and the claim

BPMN™ and Business Process Model and Notation™ are trademarks of the Object Management Group, on its list of trademarks and not among the registered ones. Its usage guidelines, read on December 12, 2026, allow a mark without permission in objectively truthful, factual references to the Object Management Group's specifications, and the pack uses it only so: to say which specification its types are based on and which BPMN element a kind of step is. From the same guidelines: the mark stands in no name, so the pack is `flow` and no type, field or file carries it; it is written in capitals and as an adjective, a BPMN process, the BPMN specification, never as a noun, a plural or a possessive; it takes its symbol at the first and most prominent place on a page; nothing is called certified or enabled, and nothing suggests the Object Management Group's sponsorship; and each document that uses the mark carries this line, which the pack's README carries too: BPMN and Business Process Model and Notation are either registered trademarks or trademarks of Object Management Group, Inc. in the United States and/or other countries.

The specification's license, read in the front matter of version 2.0.2, grants the use of the specification to create and distribute software and special purpose specifications based upon it, and asks that the specification itself be neither modified nor copied or posted on a network. So the pack names the elements in its own words, reproduces no part of the specification and none of its figures, bundles none of its schema files, and links to the specification where the Object Management Group publishes it.

The pack is written so that each flow corresponds to one BPMN 2.0 process within the elements the mapping lists. Its checks hold the structure of a flow, a start and an end, a path between them, a question on every split and a step that receives every message; they do not hold every rule of the specification, so the pack does not say that a file made from a flow is valid. The pack itself says it is based on the BPMN 2.0 specification and never that it is compliant or conformant with it. The license and the specification's conformance clause keep those words for software that fully matches the applicable compliance points; a tool may claim a conformance sub-class only where it supports every element of it, and one that draws diagrams uses the specification's shapes. The pack takes less than the smallest sub-class and draws nothing.

## The mapping to the BPMN 2.0 specification

The pack's README carries this table. It is what a tool reads that makes a BPMN file from pages or pages from one, and what never comes back is what the table says is not held.

| BPMN 2.0 specification | Here |
| --- | --- |
| Process, and the Participant (pool) it belongs to | a `flow` |
| Participant whose process is not shown | a `flow` with no steps, or a name in `message-to` or `message-from` |
| Lane | the `lane` of each step in it; nested lanes are not held |
| Task, User Task, Service Task | a `step` whose kind's `element` names the one it is |
| Sub-Process whose inside is not modeled | a `step` whose kind's `element` is `sub-process` |
| Sub-Process with its inside, Call Activity | a `step` whose `calls` names the flow that holds the inside; it comes back as a call activity |
| Start, intermediate and end events, plain, message, timer and terminate | a `step` whose kind's `element` names the event with its trigger or result |
| Sequence Flow | a row of `## Leads to`; its name or condition is the row's `When` |
| Exclusive Gateway that splits | the `question` of the step before it, and the `When` of each row |
| Exclusive Gateway that merges | a step several steps lead to, with no `join` |
| Parallel Gateway that splits | `split` on the step before it |
| Parallel Gateway that joins | `join` on the step after it |
| A gateway straight after a gateway, and one that joins and splits at once | not held |
| Message Flow | a row of `## Sends` on the sending step; to or from a party outside the model, `message-to` or `message-from` |
| Message | not held: the sending step's name says what is sent |
| Data Object | a `flow-data-object` |
| Data Association | a row of `## Data`, `Access` as `reads` or `writes` |
| A data object's state | not held; a name may carry it |
| Data Store, and a process's own data inputs and outputs | not yet |
| Text Annotation, Group | not yet; what an annotation says belongs in the page's prose |
| Inclusive, event-based and complex gateways, boundary events, loop and multi-instance markers, conditional and default flows, send and receive tasks, and every other event | not yet |
| Shapes and positions, the diagram interchange | not held; whatever draws the flow lays it out |
| Choreography, Conversation | not held |

## The decisions, and why

- **The pages are the master.** The other way round was offered: a BPMN file as the master, with a check holding it against the model. The owner chose pages, because a flow kept in the model names the same seats, concepts and phases everything else names, and has history in git where a modeling tool keeps copies. Making a BPMN file is not the goal; describing a process exactly enough that one could be made is.
- **A pack, built now, named `flow`.** A company of one has no flow worth drawing, and core's process spec left branching out on purpose. One company shows the types in full, which the rule reads as a wait; the owner decided to build, as for the landscape pack. `bpmn` is a mark that may not stand in a product's name and is not how the landscape pack is named either; `workflow` promises an engine.
- **A top-level `flow` that owns its steps.** First decided as a step owned by its phase, with the phase a folder. A second set of processes then showed flows that are phases of nothing, and wrapping each in a process and a phase would have asked for gate approvers and an escalation authority that a short process does not have. A flow at the top level needs no change to core, is optional toward core as every pack's edge is, and can be named from anywhere, which a message needs.
- **The scope is what the sources draw.** The Descriptive sub-class without data stores, annotations and groups, which neither source needs yet; from the Analytic sub-class a message caught or thrown mid-flow and a timer mid-flow; and from the full set a plain intermediate event, a state reached, which one source draws throughout. Messages were first left for later and brought in by the owner: the second set of processes runs between separate parties.
- **A gateway is not a page.** The practice says a splitting gateway asks a question about what the task before it found, and a joining gateway has no name. Written on the step, a question with no step to answer it cannot be written at all, and a join needs no invented name, which a page would (R2). The cost is two shapes that cannot be described, a gateway straight after a gateway and one that joins and splits at once; the practice advises against the second already.
- **A data object is the flow's own and may realize a concept.** First proposed as core's `concept` directly. The owner pointed at the software pack: a context writes its own terms and may refine a concept. The documents a flow passes along are working forms, a list, a template, a record at one stage, and not words the whole company means something exact by; making each a concept would flood the concepts, and leaving them out would drop most of what one source drew. `data-object` is the landscape pack's name and type names are shared across packs; `flow-object` is the standard's own word for tasks, events and gateways.
- **The kind of step is a type.** Proposed as a fixed list on the step, because the kinds are the standard's. The owner chose the landscape pack's shape: a kind in the company's words that names its element. The checks lose nothing, since they read the element through the kind.
- **A message names the step that receives it.** First proposed as naming the flow only. A flow that sends a request and waits for the reply has two receiving events, so the flow alone does not say where a message lands. The row takes core's three-column form because a step of another flow cannot be named in a field (R4). A flow alone is still allowed, for a participant whose inside is not written.
- **A lane is a seat or a name.** Most lanes in the sources are not seats: a customer, a system, a desk. The requirements pack met this for a use case's actor and typed it `ref? → seat`, and the step does the same. The practice advises against lanes for separate parties, which here are separate flows; a seat doing its part of one company's flow is the case the same advice allows.
- **A flow names features, not systems.** A flow mostly runs on one application, and the owner asked where that link is. A system is the landscape pack's type, which this pack may not name (R20), and the landscape pack may not name a flow. The packs meet in core as the requirements and software packs do: `features` on the flow, written as a use case writes it, reaches the systems that realize those features and the use case that names them. Changing R20 so that a pack may depend on another was not taken; it would touch the conventions and every pack.
- **A sub-process with its inside is a call.** The inside is a flow, so it can be named, checked and called from a second place; a step of a sub-process kind with no `calls` is one whose inside nobody has written.
- **Core and the grammar stay as they are.** A phase keeps its required `## Activities` as the summary and the flow holds the detail, two levels of one process as the practice keeps them. So that they do not drift, the owner added the checks on seats and deliverables, which run only where a flow realizes a phase, and the norm on the activities. That norm was first meant as a writing rule for a reviewing agent and left the schema because it needs more than one page, which this repository settled is a check's work and never a sentence's.
- **Based on the BPMN 2.0 specification, not compliant.** The owner's aim is processes that are valid BPMN processes, and the pack is written toward it: its checks hold the structure of a flow and not every rule of the specification, so it does not say that a file made from a flow is valid. The specification's license lets software claim compliance or conformance only where it fully matches the applicable compliance points, and otherwise only that it was based on the specification.

## Where this departs from its sources

1. **A gateway is not an element.** It is fields on the step before it, or `join` on the step after it.
2. **A sequence flow is a row.** It has no identity of its own, and its condition is words, not an expression.
3. **A pool and its process are one thing.** A participant whose inside is not written is a flow without steps or a name.
4. **A lane is a field on the step.** Lanes do not nest, and a lane with no step in it does not exist.
5. **A data object is `flow-data-object`,** reading and writing are rows, and a process's data inputs, its outputs and data stores are not told apart from it.
6. **A message is written on the sender only** and has no page of its own.
7. **An embedded sub-process and a call activity are one thing,** a step that calls a flow.
8. **The kind of step is the company's,** where the BPMN elements are a closed list; each kind names the element it is.
9. **Nothing holds a position.** A diagram is laid out by whatever draws it.
10. **The checks require what the practice advises:** a start and an end on every flow, a question on every exclusive split and an answer on every row leaving it, and no message within one flow.

## What was left out

Data stores, text annotations, groups and nested lanes, which with a notation and the embedded sub-process told apart from a call are among what the standard's smallest conformance sub-class would still ask for. The rest of the Analytic sub-class: inclusive and event-based gateways, boundary events, loops, conditional and default flows, send and receive tasks. A party outside the model as an entity. A message as an entity, for an instance whose messages carry a payload worth a page. A data object's state as a column. A timer's schedule as a field. A step naming a track, which a step in a top-level flow cannot reach in a field. An owner on the flow; a flow that realizes a phase has that phase's. A feature on the step, for a step done by a system; the flow names its features once. A direct edge between a flow and a system, which would need a pack to depend on another (R20), so a system that realizes no feature is out of a flow's reach. A check that the pairs of steps a `## Leads to` row joins are ones the BPMN specification allows beyond what is listed above. A kind's own notation.

## Out of scope

A generator that writes a BPMN file, its layout, and any library or schema file of the standard. Drawing a flow on a site, in the plugin or through the MCP server's diagram. Both were decided otherwise on December 12, 2026, in `2026-12-12-a-flow-is-drawn-design.md`, for the file and for the picture in the chat; a flow on a site's page and in the plugin is still left out. Importing either source's diagrams, which is that instance's own work in its own repository. The re-pins of the instances, and which of them takes the pack. A core change of any kind.

## What it costs

A new folder under `packs/` with a manifest, a README carrying the mapping table and the section on the name, and the schemas of `flow`, `step`, `flow-data-object` and `step-kind`, released with core under one tag; an entry in `PACKS`, with `flow` owning `step` and `flow-data-object` as a bounded context owns its types; and `init --pack flow` and `upgrade --pack flow`, which the software pack built. The instance checks listed above, one reusing `gathers` and the others the pack's own, each with a fixture that breaks it. The example takes the pack with three flows: one that realizes a phase of its delivery process, with a split, a path that comes back, a lane that is a seat and one that stays a name, and data objects that realize no concept; a second that realizes the next phase and that the first sends a message to; and a short process of its own, a phase of nothing, since the example's features and concepts are about billing and a flow about building a change runs on none of them, which names a feature a system of the example already realizes, holds a data object that realizes a concept and exchanges messages with a party outside the model. So every edge is proven on content but a call to another flow, a message to a flow whose inside is not written and a flow that realizes a whole process, which a fixture proves; the kinds it writes are a set an instance may copy. No change to core and none to an instance that does not take the pack, so it is a minor release.
