# A flow shows its success path

A picture of a flow shows every way through it alike: the path that does what the flow is for, and the loops, the declines and the ways out beside it, in the same gray line. A reader who wants to know how the flow goes when it goes well has to trace it by hand from the start, choosing at each split. The owner asked for that path to stand out: its lines green and heavier, the steps on it with a green border, and a switch in the flow's full-screen view that turns it off and on.

Status: proposed on December 14, 2026, from four choices the owner made: the mark sits on the end step (A of three places weighed), the path is drawn as a green line with green step borders (B of three looks shown on a served page), a switch in the full-screen view turns it off and on, and where a flow marks several ends, the way to each is green. Read against this repository at `9d07e79` (v0.103.0), robertblust/design at its main of the same day, and companygraph/mental-model at its main of the same day.

## What is there today

- **No page says which end is a success.** A flow ends at one or more steps whose kind's element is an end event, and nothing in the pack tells them apart. In companygraph/mental-model, ten flows have one end and twelve have two or more, one of them five; a flow such as Review a change ends at Findings ruled on or at Change declined, the same number of steps from its split.
- **Shortest alone cannot find it.** Shortest to any end picks the decline wherever the decline is nearer. The first row of each split is the forward branch in nearly every flow of the instance by habit, not by rule, and is not in two: in Implement a change, Decide on the findings leads first back to Work the brief, and in Carry a decision, Carry out the decision leads first on its `no`.
- **The picture.** `steps` in `lib/diagram.mjs` answers with Mermaid source, `path` (each row of each step's `## Leads to`), `asks`, `splits`, `joins` and `messages`, and with `file` the flow's file as `flowFileOf` writes it, as `xml`, and `elements`, the file's element for each entity. The file names the standard's namespaces only, and its header says a consumer that wants colors adds them when it draws.
- **The widget.** robertblust/design's `assets/chat.js` draws a flow's file with the vendored viewer, in the column held still and in the full-screen dialog with the viewer's zoom and pan. In the dialog the modal's zoom bar, shown for other pictures, is hidden for a flow.

## What was weighed and not chosen

- **The mark on the step kind.** The instance would split its End kind into, say, Done and Stopped, and the kind would carry the mark: fewer files touched, but a kind says what sort of step a step is, not how the flow turned out, and every instance would remodel its kinds to gain the mark.
- **The mark on the flow.** `success: <end step>` on the flow's page, one per flow. It allows a single good end, and the fact sits away from the step it is about.
- **The first row of each split, no mark.** No change to the pack, and wrong today in two flows of the instance, silently.
- **A green band behind the path.** Shown on the served page beside the chosen look; the owner found it noisier than the green line with green borders.
- **Colors in the file.** The file stays the standard's alone, as its writer promises, so a file saved from the chat and opened in a modeler shows no color it did not ask for.

## The decisions

### The mark

A step takes a new optional field, `outcome`, an enum of one value, `success`, written as `split: parallel` is: on an end step where the flow has done what it is for. Its schema row in `packs/flow/step-schema.md`: “`outcome` | No | enum | `success`. The flow has done what it is for when it ends here. Written only on a step whose kind's `element` is `end-event`, `message-end-event` or `terminate-end-event`.” A flow may mark more than one end, as a flow whose two ends are both good ways out does, and may mark none: no flow has to mark an end, and a flow with a single end is not taken as a success unless that end is marked, since a page that says nothing is not read as saying yes. A flow with no marked end draws as it does today, with no green and no switch.

The pack's checks refuse `outcome` on a step whose kind's element is not an end event, in the declarative form `calls` already has in `lib/checks.mjs` (`via: "kind", by: "element", in: [...]`), with no `always`: no flow has to mark an end. A writing rule joins the step schema's: an end is marked a success where the flow's tagline says it ends having done what it is for, and an end that stops, declines or gives up is never marked.

### The path

Each marked end has its way: the shortest way from a start to that end, read from the flow graph `flowGraphOf` returns. Shortest counts the steps passed and not the gateways, which the pages do not write. Ties are broken by the order the pages write: the starts in the flow graph's order of nodes, then at each step the rows of `## Leads to` in their order. Where a way passes a parallel split, every branch from that split to its join is on it, since a parallel split takes every row. The success path of a flow is every way together, each step, gateway and line on any of them once: a flow whose two ends are both good shows both, and neither looks like a dead end. A marked end no start reaches has no way, and a flow with no way has no success path. A way holds the steps and gateways it passes, as node keys, and the sequence flows between them, as flow keys.

`lib/flow.mjs` gains `successPathOf(flowGraph)`, exported from `./flow` beside the other three, returning `{ ways: { end: string, nodes: string[], flows: string[] }[], nodes: string[], flows: string[] }`: one way per marked end a start reaches, in the order the flow graph lists the ends, and the union of their nodes and flows; all empty where there is no path. `FlowNode` gains `outcome: "success" | null`, read from the field. `flowLayoutOf` and `flowFileOf` do not change: the path changes neither the layout nor the file.

### The answer

`steps` gains `success`: `{ ways: { end: string, steps: string[] }[] }`, for each way the entity id of its end and of the steps on it in the order walked, always present and an empty list where there is no path, so a client that cannot draw can still say each way through in words. With `file`, `success` also carries `elements: string[]`, the file's element id of every node and sequence flow on the path, each once, which is what a drawing colors. The Mermaid source does not change: other MCP clients draw it as before.

Two readers between this repository and the widget pass only what they know, so each learns the field. companygraph/mcp-server declares the diagram tool's answer as a strict object (`answer` in `lib/schemas.mjs`) and checks every answer against it (`checkAnswer` in `lib/contract.mjs`), so it would refuse `success` until its schema names it, with a test. companygraph/chat-server passes a `steps` picture's listed fields to the widget (`lib/loop.mjs`) and takes the drawing's ids out of the text its model reads; it adds `success` to what it passes, and takes `success.elements` out of what the model reads, as it does `elements`. The model reads `success.ways` as it reads `path`; the chat server's prompt does not change (my call).

### The look

The widget draws the path as the served page's B: each sequence flow on it in green and three pixels wide, its arrowhead green, and each step, gateway and event on it with a green border two and a half pixels wide. Data associations, messages, data references, the pool and the lanes keep their look. The green is the terminal's `--t-good`, the green of an answer's rail, read where the picture stands, as the viewer's other colors are read: in the column from the panel, in the dialog from the modal, so a change of theme redraws it in the other theme's green. It is applied after the viewer has drawn, by classes on the drawn elements and a green copy of the arrowhead's marker, as `linkFlow` already adds links after the drawing; the viewer's script and stylesheets stay unmodified.

### The switch

In the full-screen dialog, where the modal's zoom bar stands for other pictures and is hidden for a flow, a toggle button, “Success path” in English, with `aria-pressed`, turns the path off and on. It is shown only for a flow whose answer has a success path. On by default, and its state kept in the browser's local storage, as the widget keeps the panel's size and the visitor's model and backend, so the next flow, the next page and the next visit open as the visitor left it (the owner's word); the key sits beside `chat-size` in the widget's names. My calls, for the owner to correct: the picture in the column follows the same state, since the column has no room for a switch of its own; the key `s` in the dialog does the same, beside `-`, `+` and `0`, and its tip says so. The reading line under a flow gains a second sentence where a path is drawn, saying a green line is the shortest way to an end that does what the flow is for.

The German of the button, its tip and the sentence is made by the Translator after the owner has read the English, with the term in `conventions/GLOSSARY.md`; a glossary row for success path is owed to robertblust/conventions if the flow pack's rows there lack it.

## Goals, non-goals and anti-goals

The goal is a reader who sees at once how a flow goes when it goes well, and a page that says so rather than a picture that guesses. Not in scope: a Mermaid picture showing the path, the chat server's prompt wording the path, the Obsidian plugin drawing anything, and a check that a flow with several ends marks one. It would be a failure if the path were drawn for a flow nobody marked, if the file gained a color or a vendor's attribute, if the path moved a shape of the layout, or if the drawing turned noisy enough that the gray paths beside it stopped reading.

## The order

1. **This repository.** The field, the check and the writing rule in the pack; `successPathOf` and `outcome` in `lib/flow.mjs`; `success` in `steps`; the example's flows marked where they end well, so the tests and the kept fixtures carry a path; the pack's README. A release, its number the owner's, then the npm publish run.
2. **companygraph/mcp-server.** The pin of this repository moves, the answer's schema names `success`, and its fixtures are refreshed; `steps` itself is this repository's. A release, then the npm publish run.
3. **companygraph/chat-server.** It passes `success` to the widget and keeps `success.elements` from its model, with tests. A release, then the npm publish run.
4. **robertblust/design.** The look, the switch, the words, the reading line; its fixtures refreshed to the server's release. A release.
5. **companygraph/mental-model.** It takes the release in its manifest and marks the ends: each flow's proposal set before the owner, the ten with one end and the twelve with more, one commit per flow on his word, as the flows themselves were added.
6. **The sites and the hosts.** companygraph.io takes the design release and the instance's commit; the two companygraph hosts take the server's and the chat server's releases and the instance's commit. blust.ch and guestgraph.io hold no flows and take the design release when the owner moves them.

## What is left to the builder

How `successPathOf` walks the graph and breaks ties within the rule above; how a parallel split with no join before the marked end is read, so long as every branch the split takes toward that end is on the path and a test holds it; where the classes and the marker copy live in `chat.js`; the storage key's exact name, following the widget's own keys; the tests at each step, including a flow with two marked ends whose ways share steps, one with none, a marked end no start reaches beside one a start reaches, and a tie broken by row order.
