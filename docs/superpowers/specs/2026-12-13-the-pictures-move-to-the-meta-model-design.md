# The pictures move to the meta-model

The meta-model writes one kind of picture, a flow as a BPMN 2.0 file, in `lib/flow.mjs`. Every other picture of a model is drawn by the MCP server, in its `lib/diagram.mjs`: fifteen shapes in about 1,440 lines, from the concepts and their relations to a system in its landscape, each as Mermaid source with the entities it shows. The flow's spec put its writer here because the mapping it applies is the pack's, and because more than one client should call one function. This spec asks whether the same holds for the other fourteen, and answers that it does.

Status: decided by the owner on December 13, 2026, from the spec as first proposed and its three open points. Chosen: the module is `diagram`; a type node's link is a function the caller passes; and all fourteen shapes move in one release, `process` with them. Read against companygraph/mcp-server at `c64aad7` (v0.79.0), and against this repository at `2eef0cb` (v0.102.0), whose example the server's tests already run against.

## What is there today

- **The MCP server's `diagram`.** One function, `diagram(snapshot, request)`, answers the tool of the same name with a `Drawing`: a title, the Mermaid source, `nodes` naming the entity each node stands for, `links` naming the arrows, and the counts of edges drawn and left out. Its shapes are `concepts`, `process`, `neighborhood`, `schema`, `context`, `aggregate`, `flow`, `lifecycle`, `organization`, `system`, `holds`, `usecase`, `scenario`, `requirements` and `steps`. Nothing in it is worded in a language, so a client captions a picture in its reader's.
- **What it reads.** The server's snapshot, which is the parser's graph untouched, `parseSchemas`' vocabulary, `constraintsOf`' constraints, and where the model came from: a commit, a repository and the core's version. Every part a shape reads is the output of a function of this repository, but for the commit and the repository, which only make a type node's link to its schema file.
- **What it imports.** From this repository: `typeOfAddress`, `lastDayOf`, and the three functions of `./flow`, which `steps` calls. From the server: its error class, the list of shapes from its tool's schema, and eight helpers of its `model.mjs`: `provenance`, `allEdges`, `requireId`, `requireType`, `relationsOf`, `schemaOf`, `schemaUrl` and `place`. It takes no other package.
- **Who calls it.** The server's tool. The three sites' builds, which import `processDiagram` from `@companygraph/mcp-server/diagram` to draw each process on its page, so a site takes the server's package to draw a picture. companygraph.io's build of its talk's pictures, which calls `diagram` for each. The chat server and the widget read the `Drawing` the tool answers and call nothing.
- **Its tests.** `test/diagram.test.mjs`, about 1,350 lines, and `test/steps.test.mjs`, about 560, hold whole Mermaid sources against this repository's example at a pinned fixture.

## Why the pictures belong here

- **What a picture shows follows from the vocabulary.** Which edges make a team's picture, which a process's and which a bounded context's map is read off the schemas, as the flow's mapping is read off the pack's README. Today a change to a schema here that breaks a shape is seen only when the server re-pins, in another repository's tests.
- **More than one client draws.** Three sites draw processes, a site draws a talk's pictures, and the Obsidian plugin, which renders Mermaid natively, could show the same pictures with no server. A site should not take a server's package to draw a picture of its own model.
- **The flow already moved.** `steps` calls this repository's functions, and the other fourteen shapes live beside it in the server. One home for every picture is easier to read, to test and to keep in step with the schemas.
- **It costs no dependency.** Mermaid source is a string, as the BPMN file is.

## What was weighed and not chosen

- **Leave them in the server.** No release of this repository for a change to a picture, and nothing to move. But the reasons above stay, and the sites keep depending on the server.
- **Move only what each shape reads, and keep the Mermaid in the server.** A `Drawing` already carries the reading, its `nodes` and `links`, beside the source, so a second contract would be drawn between the two halves of one function for no reader that wants only one.
- **Move the server's snapshot with them.** The snapshot is the server's document: it carries the commit served, the rules and the checks' names. The pictures need only what this repository's functions produce, so that is what they take.

## What moves

A new module, `lib/diagram.mjs`, exported as `./diagram`, with its types as JSDoc and built declarations, and no dependency.

- `diagram(source, request, options)` and the shapes' own functions where a caller wants one, `processDiagram` first, since the sites call it. `request` is the server's today: `shape` and the one argument each shape takes, `id`, `domain`, `type` and `unit`, and `file` for `steps`.
- `source` holds what the shapes read: `root`, `rootId`, `types`, `entities` and `edges` from `parseInstance`, `schemas` and `schemaEdges` from `parseSchemas`, and `constraints` from `constraintsOf`, under the names the server's snapshot gives them, so the server and a site that holds a snapshot pass it as it is. `diagramSourceOf({ files, schemas, sub })` builds one from an instance's files, for a caller that holds none.
- `options.schemaUrl(schema)` gives a type node its link. Only the caller knows where the schema it read is published: the server links a file on GitHub at the commit it serves, under the folder its core sits in, and a site or the plugin may link elsewhere or nowhere. Without it a type node's `url` is null, as the server's is today where it knows no commit. `options.today` is the day the organization picture is drawn on, today in UTC where it is not given.
- The answer is the `Drawing` as it is today, field for field, with its `shape`. The server adds `model`, where the model came from, as it does now, so neither the chat server nor the widget changes.
- A shape that cannot draw throws a `DiagramError`, as `FlowError` does for a flow, with the codes the server's errors carry today for the same cases, `unknown_type`, `unknown_entity`, `invalid_argument` and `cannot_draw`, and the same details. Its sentences name no tool, so where the server's sentence today points at one of its own tools, as an unknown id points at `search`, the server says that when it turns the `DiagramError` into its own error, and its contract stays as it is.
- The cap of fifty nodes moves with the shapes, as `DIAGRAM_CAP`, since it is what a picture holds and not what a server allows.
- The eight helpers come along as private functions over the source. Of the server's `model.mjs`, nothing else moves.
- The two test files move and run against the example in this repository. The reference instance the server's tests also read, a company of one at an old core, is not this repository's to hold: where a test needs a model without a type, it reads the example against a core cut down for it, and where it needs a model of core alone, the example against core with its packs' pages left out. Of the two tests that read a `steps` file with bpmn-moddle, the one that finds the element each entity stands for reads the file's tags instead, as the file's own tests do, and the one that the reader opens the file with no warning stays with the server, since the lint's change reads every flow's file with bpmn-moddle here.

What stays in the server: the tool, its schema and its words, where the model came from, the mapping of a `DiagramError` to its error, and its contract tests, which run the tool end to end.

## The order

Each step is its own pull request, opened and left for the owner's word, and each release is the owner's.

1. **This repository:** the module with all fifteen shapes, `steps` beside the fourteen it joins, its tests, and a minor release. The tests are the server's, moved, and pass before the server takes them.
2. **The MCP server:** `lib/diagram.mjs` becomes the tool's adapter over this repository's, the two test files leave, and `./diagram` re-exports `processDiagram` from here for one release, so the sites keep building while they move. Its whole-picture tests pass unchanged on the four deployments' instances.
3. **The three sites and the talk's pictures:** each imports from `@companygraph/meta-model/diagram`, which they already depend on, in place of the server's.
4. **The MCP server again:** the re-export goes, in its next release.
5. **The Obsidian plugin, later:** a picture in a note, from the same function. Not part of this change.

The chat server and the widget change nothing, since the `Drawing` does not.

## What it costs

A release here before every change to a picture: the server's picture specs, from October to December, were each one pull request in one repository, and are two from now on. About 1,440 lines of code and 1,900 of tests join this repository, and its `verify` runs them. The server's specs that designed each shape stay where they are, as the record of what was decided; a new shape's spec is written here.
