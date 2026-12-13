# A flow is drawn

The flow pack lets a company write a process step by step, and nothing shows it. A reader of the chat who asks how a change is built gets sentences, and a colleague who works in a modeling tool cannot take a flow there. This spec adds a picture of a flow that reads like a process diagram, lanes as strips, events as circles, tasks as boxes, splits as diamonds, and a file of the same flow in the BPMN™ 2.0 interchange format, which a modeling tool opens. It spans five repositories: the meta-model writes the file, the MCP server serves it, the chat server words it, the design system's chat widget draws it, and the Obsidian plugin takes the pack.

Status: decided by the owner on December 12, 2026, from a page that drew one flow of the example three ways. Chosen: bpmn-js, the open-source library under Camunda's modeler, draws; a layout of our own writes the file with its coordinates; Mermaid stays as the text other clients read; and the writer lives in the meta-model. This reverses one sentence of the flow pack's spec, which put a generator, its layout and any library of the standard out of scope. It does not reverse the decision that the pages are the master: the file is made from the pages and never read back. The owner amended two rules of the layout on December 12, 2026, after looking at the drawn flows: a step may share the column of the step before it, and a first party stands above the pool. On December 13, 2026, after looking at the drawn flows again, the owner added one rule: two lines that would pass for one stand a track further apart.

## Why this way

Three ways were drawn and shown on one page in the family's own colors and fonts.

- **Mermaid, as every picture is drawn today.** Cheapest, and it runs. But Mermaid lays the picture out itself: it cannot keep one frame per lane when the path leaves a lane and comes back, so a lane appears twice; small event circles lose their names; and the example's flow comes out two to three thousand pixels wide. Kept as the fallback, not chosen as the picture.
- **A renderer of our own.** The true look, in the family's line style, with no third party. It needs a layout, lanes and right-angled lines routed around the steps, and on top of that the drawing of every element of the standard.
- **bpmn-js over a file with coordinates.** The same look, since it needs the same layout, with the standard's shapes drawn correct and complete by a library built for it. Its license asks that its logo stay in the drawing. Chosen, because the layout is the real cost of either and the file is worth having in itself.

Where the writer lives was the second question. The pack's README holds the mapping from pages to the standard's elements, and the code that applies the mapping belongs beside the table. The MCP server, the plugin and the command line can then all call one function. The MCP server alone was the alternative: it builds every picture today and would have saved a release, but neither the plugin nor the command line could have used it.

## What it is not

- Not a round trip. Nothing reads a BPMN file into pages.
- Not an editor. The viewer shows a flow; changing it is editing the pages.
- Not a claim of conformance. The pack and its tooling stay “based on the BPMN 2.0 specification”. The file is written so that tools that read the interchange format open it, and a test holds that with one such tool.
- Not a failure if the layout is plain. The page the owner chose from was placed by hand. The automatic layout keeps its lanes, its right angles and its path back over the top, and is simpler in one way the owner should expect: a data object is drawn once beside each step that names it, where the hand-made page shared one between neighbors.

## The name in code

The mark stands in no identifier, as the pack's own rule has it: no module, function, command, argument, output field, shape name, test name or caption in an interface carries it. The module is `flow`, the shape is `steps`, the output field is `xml`. Prose says what the file is, a BPMN 2.0 file, and its extension is the standard's, `.bpmn`. BPMN and Business Process Model and Notation are either registered trademarks or trademarks of Object Management Group, Inc. in the United States and/or other countries.

## Part 1: the meta-model writes the file

A new module, `lib/flow.mjs`, exported as `./flow`, with its types as JSDoc and built declarations like every module. It has no dependency. Three pure functions, each a step a consumer can stop at:

- `flowGraphOf(graph, id)` reads one flow out of a parsed instance (`parseInstance`'s result) and returns a plain description: the flow, its lanes, its nodes, its sequence flows, its data objects and which step reads or writes each, the other parties, and the messages. This is the mapping of the pack's README, applied.
- `flowLayoutOf(flowGraph)` gives every node, lane, line and label its place.
- `flowFileOf(flowGraph, layout)` writes the BPMN 2.0 file as a string.

### The mapping, applied

A node is a step or a gateway. A step's element is its kind's `element`. Gateways are derived, since the pages have none:

- A step with a `question` and more than one row in `## Leads to` is followed by an exclusive gateway named by the question; the gateway's outgoing flows are named by each row's `When`.
- A step with `split` and more than one row is followed by a parallel gateway.
- A step with `join` is preceded by a parallel gateway that takes every flow leading to it.
- A step that more than one step leads to, with no `join`, is preceded by an unnamed exclusive gateway, the merge.
- A step with one row leads straight on, and a `When` on that row names the flow.

A lane is each distinct `lane` of the flow's steps, in the order the path first reaches it, and carries the seat where the name is one. A step that names no lane sits in the lane of the step that leads to it, and a start in the lane of the step it leads to; a gateway after a step sits in that step's lane, and one before a step in that step's. A flow none of whose steps names a lane has a pool and no lanes.

The other parties are every flow this one exchanges a message with and every outside party it names in words. A `## Sends` row to a step of another flow is a message from the sender to that flow's pool, named by the receiving step; a row to a flow, the same without a name. `message-to` and `message-from` name an outside party as a pool of its own. A `## Sends` row on a step of another flow that names a step of this one, or this flow, is a message from that flow's pool to the step, or to this flow's pool.

A step whose element is `call-activity` names the called flow as its called element. A sub-process is drawn collapsed. Each step's `## Data` rows give one reference to the data object per step and object, an input where the step reads it and an output where it writes it.

The writer draws what the pages say and leaves judging them to the checks. It refuses, with an error that says which, only where it cannot read the path: a flow with no steps; a step whose kind names nothing or carries no listed element; a `## Leads to` row that names no step of the flow.

### The layout

The layout is a grid. Its rules are few, and what it must guarantee is stated as invariants a test holds on every flow of the example and of the fixtures.

- **Columns.** A node's column is its longest distance from a start along the sequence flows, a flow that closes a circle left out. Which flow closes a circle is decided by one walk from the starts in the order of the steps' addresses, so the same pages always give the same picture. A node whose only way in, the flows that close a circle left out, comes from a node in another lane may stand in that node's column, above or below it, where that place is free, nothing stands between the two, and the straight line leaves the one and enters the other by sides nothing else holds; a step with data never stands under the node before it, since its references stand above it. The flow then runs straight between them, and where two nodes could take one node's column the same way, one that leads back takes it before one that leads on.
- **Rows.** A lane is a horizontal band, in lane order. Nodes of one lane that share a column take rows of their own inside the band, and a node keeps its predecessor's row where that row is free, so a straight path stays straight.
- **Data.** A step's data references sit in a band above the step's row, inside the step's column, so their dotted lines are short and cross nothing. A column is as wide as its widest content.
- **Lines.** Right angles only. Vertical travel happens in the gaps between columns, and long horizontal travel in a band between rows; both hold no boxes, so no line can pass through one. A flow that closes a circle runs back above its row, as the path back does on the page the owner chose from. Lines that share a gap or a band take tracks of their own. Where two lines turn in one gap or one band, or two messages turn between two pools or beside the parties' pools, and a stretch of each lies on one straight line, the two turns stand two tracks apart or more, so that the two are not read as one line.
- **Parties.** A flow with one other party has it as a closed pool below the flow's pool, the full width. A flow with more has the first party the path meets above its pool and the others below, in the order the path meets them. A message runs to or from the edge of its party's pool that faces the flow's pool.
- **Labels.** An event's name and a gateway's question stand outside the shape, and a flow's name beside where it leaves the gateway. Every label has its place in the file.

The invariants: the same input gives the same output, byte for byte; no two shapes overlap; every line is made of horizontal and vertical segments only; no segment of a sequence flow, a message or a data association enters a shape other than its two ends; no two lines run along each other, a message and a data association among them, and where a message and a data association end on one node they end a track apart or more; no two sequence flows or messages have stretches on one straight line whose facing ends stand less than two tracks apart; every node lies inside its lane, and the lanes fill the pool; every sequence flow that closes no circle ends right of where it starts, or straight above or below it as one vertical stretch; no label overlaps a shape.

Sizes of shapes, gaps and tracks are the builder's, starting from those of the hand-made page, with one bound: every name of the example fits its shape as bpmn-js draws it.

### The file

A collaboration with the flow as a participant and its process, a lane set where the flow has lanes, each other party as a participant with no process, and the message flows; the diagram interchange with a shape for every node, lane, pool and data reference, an edge with waypoints for every line, and the bounds of every label. Tasks, events and gateways are the standard's elements with the event definitions their `element` names, and data associations are written the way Camunda's modeler writes them. The flow's and each step's tagline is the element's documentation. Sequence flows carry a name and no condition expression; the process is not executable.

An element's id is made from its entity's id, so two runs and two releases give the same ids. The file names no version of the tooling and holds no color: a consumer that wants the family's colors applies them when it draws. Namespaces are the standard's own and no vendor's.

### The command line

`companygraph flow [<folder>]` with `--name <flow>` and `--out <file>`: it writes the named flow's file, to the terminal when no file is given, and with no name lists the instance's flows. An instance that does not take the pack is told so.

### What an owner must hold

The plugin tells whoever makes a new owner that it needs its first owned page, and whoever makes an owned page to add it where its owner lists what it owns. Both sentences are guessed from ownership alone, and the guess is wrong wherever owning is optional: a flow may have no steps, a profile no experiences and a bounded context no aggregates, and none of the three lists what it owns. The fact is in the schemas already. An owner must hold an owned type exactly where its schema has a required table whose column names that type, as a process has `## Phases` and `## Tracks`, and the checks read that table to hold the listing complete and in order.

So the meta-model says it once, where a consumer can ask: a function beside the parser's other readers of a schema, `listingsOf(schemas)`, that gives for each owner type each owned type with the section and column that list it, whether that section is required, or nothing where the owner lists none. The checks' own reading of an owner's listing goes through it, so there is one reader. No schema changes and no declaration is added: mandatory and optional are what the required table already says. The check that an owner's folder holds what it owns asks the same: a folder for an owned type must be there only where the listing is required, a change the owner decided on December 13, 2026, when the plugin's part was planned.

### Where a name stands as plain text

One check of the flow pack holds a plain-text cell to an entity's name: where a flow realizes a phase, each deliverable of the phase is the name of a data object a step of the flow writes. The cell is text, because core's phase knows no flow, so nothing that follows references sees it. The plugin's rename rewrites every reference to the page it renames and leaves this cell, and the vault turns red by the plugin's own act.

The meta-model says where such cells are, so that a consumer rewrites them without knowing the rule: a function, `nameCellsOf(graph, types, id)`, that takes a parsed instance and the types it is held to and gives for one entity each cell a check holds to its name, as the page, the section, the column and the row. It reads the same row key the check reads and names no type. For a data object it gives the deliverable cell of the phase its flow realizes, where the cell carries the object's name; for every other entity today it gives nothing. Where a second flow realizes the same phase and writes a data object of that name, the cell is not given, since the phase then still names what that flow writes.

### The texts that change

The flow pack's README says the pack draws nothing; it now says that the pack defines no notation of its own, that the tooling writes a flow as a BPMN 2.0 file and that what draws it uses the standard's shapes. The flow pack's spec keeps its sentence on a generator as decided on its day, with a line pointing here. The root README names the command. A pack's README is vendored, so core's number moves with the release.

### Tests

Unit tests of the three functions on the example's three flows and on a fixture that holds what the example does not: a parallel split and join, a call, a timer, messages in both directions, an outside party, a flow with no lanes, and a path that comes back across lanes. The invariants run over all of them. Whole-file comparisons pin the example's flows. The repository takes no new dependency, so that a real tool opens the file is tested downstream, in Part 2.

## Part 2: the MCP server serves it

A new shape of `diagram`, `steps`. It takes the `id` of a flow, or of a phase or a process, and for those draws the flow whose `## Realizes` names it, the first by name where several do; a phase or process no flow realizes is refused, and the caller answers in words or with the `process` shape. The shape named `flow` is the software pack's picture of an aggregate's commands and events and keeps its name; renaming it would break every caller.

The answer carries what every shape carries, with these meanings and additions. It is one contract across the server, the chat server and the widget, so it is fixed here.

- `mermaid`, the fallback every other client reads: a flowchart from left to right written from the same flow graph, lanes as frames, one frame for each run of steps in a lane, events as circles with their names inside, tasks as rounded boxes, gateways as diamonds, a dashed arrow to one box per other party, and no data objects.
- `nodes`, as in every shape the entities drawn in the Mermaid picture: one per step, each with its `lane` where it has one, and one per other flow that is a party. A gateway and an outside party named in words are boxes of the picture and no entity, so they are no node, as the stop of a process picture is none today.
- `links`, as in every shape the arrows of the Mermaid picture; an arrow into or out of a gateway has an end that is no node.
- `path`, one entry for each `## Leads to` row: the step it leaves, the step it leads to, and the row's `When` where it has one, by entity id. `asks`, each step with a `question` and the question. `splits` and `joins`, the steps that carry `split` and `join`. `messages`, each message with its two ends, an entity id for a step or a flow and the words for an outside party, and its name where it has one. These are what a client words the picture from, as a scenario's `steps` and a lifecycle's `transitions` are today.
- `xml`, the file, from the meta-model's three functions, only where the call passes `file: true`. The file runs to many thousand characters, and a client that reads the answer into a model's context, as every outside client does, should not pay for a file it cannot draw. The family's chat asks for it.
- `elements`, with the file: each element of the file that stands for an entity, as its id in the file and the entity's id, the pool for the flow, a step, a data reference for its data object, another flow's pool, and a lane whose name is a seat. It is what lets a client link what it draws.

The limit of fifty counts the boxes in the lanes, steps and gateways, and neither data references nor parties.

It refuses as other shapes do: past the limit, a flow with no steps, and, new, a flow whose path cannot be read, with the reason the writer gave, and a phase or process no flow realizes. The tool's description is at its word limit and is reworded to make room. `bpmn-moddle`, the reader bpmn-js is built on, joins the development dependencies for one test: the `xml` of every flow of the example parses with no warning.

The move to meta-model 0.100.0 is its own pull request, already open, and goes first.

## Part 3: the chat widget draws it

In the design system, in the `chat` group, beside Mermaid: bpmn-js's navigated viewer, its two stylesheets and its license, loaded on the first picture that needs it, as Mermaid is.

- A picture that carries `xml` is drawn by the viewer; one that does not, or a viewer that fails to load or to open the file, falls back to the Mermaid source, drawn as today.
- Colors are the page's tokens, read when the picture is drawn and applied to the renderer and to each element, and the picture is drawn again when the theme changes. The file itself is not changed.
- An element listed in `elements` is a link into the model, as a node is in every picture today, and its name takes the link color.
- In the chat's column the picture is fitted to its box. Expand opens it in the shared dialog, where the viewer's own zoom and pan take the place of the picture's.
- A picture is kept for the session as its file and nodes and drawn again, where today's pictures keep their drawing.
- A link under the picture saves the file under the flow's name with the extension `.bpmn`. Its words name no mark: “Save the file”.
- The library's logo stays where the library puts it, unchanged. On a dark page it is faint against the picture's ground, so there the widget lays a light plate behind it, which changes nothing of the logo and covers none of it. A test holds that the logo is in the picture, is the library's own and stands out from what is behind it in both themes.
- The caption is “Flow” and, in German, the glossary's word for a flow. The software pack's picture, which carries those two words today, becomes “Commands and events” and its German. A reading line says how to read the picture: left to right, a diamond where the path splits or comes together, a dashed line for a message.
- A row among the questions to try appears where the site's model holds a flow, and asks for one by name, in both languages. The row that asks for a process promises its steps as a flow today; it now promises its phases, so the word keeps one meaning.

Tests draw the example's flows in a real browser: the picture appears, elements link, the theme switch recolors it, the logo is visible, the file saves, the fallback draws when the file is withheld, and the viewer reports no warning. Whether the sites' content security policy lets the viewer's own styles through is checked first, on a served page, before anything else is built.

A flow on a site's model page, drawn at build as the team and process pictures are, is left for later.

## Part 4: the chat server words it

- The rule that tells the model which shape to ask for gains `steps`: a flow by its name, or how a phase runs step by step, is `steps` with that entity's id. A process as a whole stays `process`, a use case's steps stay `scenario`, and `flow` stays an aggregate's commands and events; the rule says which is which by the type of the entity asked about. Where `steps` refuses a phase or a process because no flow realizes it, the model answers as it does today.
- The note the model words a picture from gains a branch for `steps`, written from `path`, `asks`, `splits`, `joins`, `messages` and the nodes' lanes: who does which step, what follows what and on which answer, and which message goes where. The model states only what the note lists, as for every picture.
- The chat asks for the file, and the `diagram` event carries `xml` and `elements` through to the widget.
- The change to the prompt is measured as prompt changes are here: by hand, on a local host over the example, in English and in German, with a question for a flow by name, one for how a phase runs, and as controls one for a process as a whole and one for an aggregate's commands. The measurement needs a working key for the model provider on the machine it runs on.

## Part 5: the Obsidian plugin takes the pack

The move to meta-model 0.100.0 is open and changes no source; with it the plugin checks, completes, links, creates and renames the pack's pages. One change follows the meta-model's next release: the two notices New entity shows are worded from `listingsOf`, since the plugin implements no rule of its own. A new owner is told it needs its first page of an owned type only where its schema requires the listing, and a new owned page is told where to add itself only where its owner lists it, by the section's name. So a new process is still told of its first phase and track, and a new flow, step, data object, profile or bounded context is told nothing that is not so. And Rename entity rewrites the cells `nameCellsOf` gives with the references it already rewrites, so renaming a data object that a phase names as a deliverable renames the deliverable with it and leaves the checks clean.

No picture in Obsidian yet. When there is one, it calls the same three functions.

## The order

Each part is its own pull request, opened and left for the owner's word, and each release is the owner's.

1. The meta-model, then its release.
2. The MCP server, then its release and the four hosts.
3. The design system, then its release and the sites.
4. The chat server, then its release and the four deployments, after their sites have the widget: an older widget draws the Mermaid it is sent and ignores what it does not know.
5. The plugin's two pull requests at any point, since nothing else waits on them.

No instance of the family takes the flow pack yet, so nothing of this shows on a live site when it ships: the row to try stays hidden, and the hosts serve no flow. Everything is verified against the example on a local host. The reference instance takes the pack next, as the flow pack's decisions have it, and that is its own work.

## What was left out

A flow on a model page and in Obsidian. Reading a BPMN file into pages. One data reference shared by neighboring steps. An expanded sub-process. Nested lanes, which the pages do not hold. Positions kept in the pages, so that a person could correct the layout. Colors in the file.

## What it costs

A module of a few hundred lines with a layout in it, which is the part that can go wrong: the invariants hold on every flow, and whether a dense flow also reads well is seen only by looking, so the example's and the fixture's flows are shown to the owner on a served page before the meta-model is released. One file of about two hundred kilobytes more for a site's chat, loaded only when a flow is drawn, with a third party's logo in the picture. A shape, a field and a rule in three interfaces, each additive. And a release in each of five repositories with the re-pins that follow.
