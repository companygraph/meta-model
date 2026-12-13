# A flow passes the lint

An instance that took the flow pack wrote fifteen flows of a website from the site's code, wrote each as a BPMN 2.0 file with `companygraph flow`, and held the files to two tools from outside the family: the standard's schema files, read by an XML validator, and bpmnlint, the linter under Camunda's modeler, with its recommended rules. Every file was valid, and the lint found nothing but the size of the tasks. Two requests came out of it. The lint should hold without someone running it by hand, and a message should carry a name: the files' message flows were unnamed, but for those the tooling names after the step that receives them.

Status: decided by the owner on December 13, 2026. Chosen: bpmnlint is a development dependency that a test runs on every flow of the example and of the fixtures, and each rule a page can break becomes an instance check of the pack's own, so `check` still takes no dependency; a step names its message in an optional `message` field and a `## Sends` row in an optional `Message` column, and a message stays without a page; the rule `standard-size` stays off, and the layout keeps its 128 by 64 task.

## Why this way

- **bpmnlint inside `check`.** It would hold every instance's files exactly as the linter does. But `check` takes no dependency, and the workflow an instance calls installs nothing; bpmnlint brings bpmn-moddle and four packages more. Rejected.
- **bpmnlint as a test only.** It holds the writer and the layout, on the flows the repository has. A page that makes a file the linter refuses would still pass `check`. Kept, and not alone.
- **Each rule a page can break as a check.** Which rules those are was found by writing the restaurant fixture's flow in each way the pages allow and linting the file. The checks the pack has already hold most of the rules: `start-event-required`, `end-event-required`, `no-disconnected`, `no-implicit-start` and `no-implicit-end` are the path's; `no-implicit-split` and `fake-join` are the gateways the writer derives; `label-required` is the required H1 and the question. The writer never writes what eight more look for: conditional flows, complex, inclusive and event-based gateways, links, ad-hoc and event sub-processes, and multi-instance. `no-bpmndi` and `no-overlapping-elements` are the layout's, and the test holds them. Three rules are left that a page breaks and no check refuses, and each becomes one:
  - `single-blank-start-event`: two steps of one flow whose element is `start-event`.
  - `superfluous-gateway` and `superfluous-label`: a step that asks a `question` or says `split` and leads to one step. With a question the file keeps the answer on a sequence flow that leaves no gateway, which the linter flags.
  - `no-duplicate-sequence-flows`: two rows of `## Leads to` that name one step under `split`. The writer draws one sequence flow, so the file passes, and the page says one thing twice. Under `question` a check already refuses it.
- **A message as an entity.** Its own page, named by the sender and the receiver, would carry a payload and a description. The pack's README leaves it for later, for an instance whose messages are worth a page, and nothing here needs more than a name. Not now.
- **A name on the step and on the row.** A step that sends or receives one message writes its name once, in `message`. A step whose `## Sends` rows carry different messages names each in its row. Chosen.
- **`standard-size`.** It asks a task to be 100 by 80. The layout's 128 by 64 holds a longer name on two lines, and a modeling tool opens either. Off, in the test's configuration.

## The step's message

The step schema gains a field and a column.

| Field | Required | Type | Description |
| --- | --- | --- | --- |
| `message` | No | string | What the step sends or receives, in words, `Payment request`: the message of its `message-to` or `message-from`, and of each row of `## Sends` that names none of its own. Written only beside one of them. |

`## Sends` gains a column after `Owner`:

| Column | Required | Type | Description |
| --- | --- | --- | --- |
| `Message` | No | string | What this row sends, where it is not the step's `message` |

A writing rule says how a message is named: by what it carries, a noun and what qualifies it, `Payment request` or `Order confirmation`, and never by what the step does with it. Where the step is an event whose name already says what is sent, the field may be left out.

A table is read only under the schema's header, so every `## Sends` table an instance holds takes the new column, blank where the row names no message of its own, when the instance moves to the release; the release notes say so. One instance takes the pack today, and the example and the fixtures take the column in this change.

A receiving step writes `message` only with `message-from`: a message from another flow is named by its sender, as the receiver writes nothing of a message today.

## What the tooling writes

`flowGraphOf` gives each message its name in this order: the `Message` of the row that sends it, else the sending step's `message`, else, for a message to a step of another flow, that step's name, as today. A message from a party outside the model takes the receiving step's `message`. A message from a step of another flow takes the same name its sender's file gives it, from the row or the sender's `message`, and none where neither is written, as today. So a message the pages name carries one name in both flows' files.

The name is the message flow's `name`. No Message element is written, and no event's definition refers to one: a modeling tool shows the message flow's name, and the pages hold no payload a Message element would carry. The layout already stands a message's name beside the pool of its party, and now does so for every message that has one.

## The checks

Each is an instance check of the pack's own and is declared on the step's row, as the others are, so no type is named in the code.

- A flow has at most one step whose element is `start-event`. Starts by a message or a timer are counted apart from it, as the linter counts them.
- `question` and `split` stand only on a step whose `## Leads to` names more than one step.
- With `split`, as with `question`, no two rows of `## Leads to` name the same step.
- `message` stands only on a step that carries `message-to`, `message-from` or a row of `## Sends`.

Each has a fixture that breaks it in `verify/flow.test.mjs`, and the restaurant and the example pass them.

## The test that lints

`verify/flow-lint.test.mjs`, run by `test:flow`, writes every flow the layout and file tests read, the example's three and the restaurant's three, and holds each to two things: bpmn-moddle, the reader under bpmn-js, reads it with no warning; and bpmnlint, with its recommended rules and `standard-size` off, reports nothing, warnings included. A linter is made for each file, since a rule keeps what it has seen from one file to the next.

bpmnlint 12.2.0 and bpmn-moddle 10.4.0 join the development dependencies, pinned exactly as the others are. Nothing in `lib/` or `bin/` imports them, and the sentence in `AGENTS.md` that lists the development dependencies says what they are for.

## The texts that change

- The step schema: the field, the column and the writing rule.
- The pack's README: the mapping's row for a Message names the field and the column; departure 6 says a message is written where it leaves or enters the model and has no page; the checks list gains the four.
- The example: its steps that send or receive name their messages where the step's name does not already say it, and the whole files the tests keep are written anew.

## What was left out

A Message element and its payload. A message's name on the receiving step of another flow. A check that compares a file with the linter at `check` time. The instance whose flows started this takes the field after the release, by its own pull request.
