# The pictures move to the meta-model

The meta-model writes one kind of picture, a flow as a BPMN 2.0 file, in `lib/flow.mjs`. Every other picture of a model is drawn by the MCP server, in its `lib/diagram.mjs`: fifteen shapes in about 1,440 lines, from the concepts and their relations to a system in its landscape, each as Mermaid source with the entities it shows. The flow's spec put its writer here because the mapping it applies is the pack's, and because more than one client should call one function. This spec asks whether the same holds for the other fourteen, and answers that it does.

Status: proposed on December 13, 2026, for the owner to decide. Read against companygraph/mcp-server at `c64aad7` (v0.79.0), and against this repository at `2eef0cb` (v0.102.0).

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

- `diagram(source, request)` and the shapes' own functions where a caller wants one, `processDiagram` first, since the sites call it. `request` is the server's today: `shape` and the one argument each shape takes, `id`, `domain`, `type` and `unit`, and `file` for `steps`.
- `source` is `{ graph, vocabulary, constraints }`, the outputs of `parseInstance`, `parseSchemas` and `constraintsOf`, which the server's snapshot already holds; and an optional `schemaUrl(schema)` that gives a type node its link, since only the caller knows the commit and the repository it serves. Without it, a type node has no `url`.
- The answer is the `Drawing` as it is today, field for field, so neither the chat server nor the widget changes.
- A shape that cannot draw throws a `DiagramError` with the code and the details the server's `cannot_draw` and `invalid_argument` errors carry today, as `FlowError` does for a flow. The server turns it into its own error with the same code and details, and its contract stays as it is.
- The cap of fifty nodes moves with the shapes, as `DIAGRAM_CAP`, since it is what a picture holds and not what a server allows.
- The eight helpers come along as private functions, written over `{ graph, vocabulary, constraints }`. Of the server's `model.mjs`, nothing else moves.
- The two test files move, against the example in this repository instead of a pinned fixture of it.

What stays in the server: the tool, its schema and its words, where the model came from, the mapping of a `DiagramError` to its error, and its contract tests, which run the tool end to end.

## The order

Each step is its own pull request, opened and left for the owner's word, and each release is the owner's.

1. **This repository:** the module, its tests, and a minor release. The tests are the server's, moved, and pass before the server takes them.
2. **The MCP server:** `lib/diagram.mjs` becomes the tool's adapter over this repository's, the two test files leave, and `./diagram` re-exports `processDiagram` from here for one release, so the sites keep building while they move. Its whole-picture tests pass unchanged on the four deployments' instances.
3. **The three sites and the talk's pictures:** each imports from `@companygraph/meta-model/diagram`, which they already depend on, in place of the server's.
4. **The MCP server again:** the re-export goes, in its next release.
5. **The Obsidian plugin, later:** a picture in a note, from the same function. Not part of this change.

The chat server and the widget change nothing, since the `Drawing` does not.

## What it costs

A release here before every change to a picture: the server's picture specs, from October to December, were each one pull request in one repository, and are two from now on. About 1,440 lines of code and 1,900 of tests join this repository, and its `verify` runs them. The server's specs that designed each shape stay where they are, as the record of what was decided; a new shape's spec is written here.

## Open for the owner

1. The module's name: `diagram`, as the server's tool and the sites call it, or `picture`, which is the word a reader uses. This spec says `diagram` so that nothing a caller writes changes but the package.
2. Whether a type node's link stays a function the caller passes, or the module builds it from a repository and a commit the caller names.
3. Whether the move is one release of this repository, or one shape at a time, `process` first, since that is the one the sites need.
