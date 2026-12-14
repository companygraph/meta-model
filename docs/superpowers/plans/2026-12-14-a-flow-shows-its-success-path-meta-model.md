# A flow shows its success path — the meta-model's part

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** An end step may say `outcome: success`, the pack's checks hold where it stands, `successPathOf` finds the shortest way from a start to each marked end, and the `steps` picture answers with those ways.

**Architecture:** The mark is a field of the step schema and one declarative `standsOn` rule in `lib/checks.mjs`. The path is read from the flow graph `flowGraphOf` already returns, in a new export of `lib/flow.mjs`; neither the layout nor the file changes. `stepsDiagram` in `lib/diagram.mjs` adds `success` beside `path`, and with `file` the file's element ids on the path.

**Tech Stack:** Node ESM, JSDoc types built to `types/` by `tsc`, `node:test`.

**Spec:** `docs/superpowers/specs/2026-12-14-a-flow-shows-its-success-path-design.md` (cc94495). The plans for companygraph/mcp-server, companygraph/chat-server, robertblust/design and companygraph/mental-model are written when their turn comes.

## Global Constraints

- The field is `outcome`, an enum of one value, `success`; it stands only on a step whose kind's `element` is `end-event`, `message-end-event` or `terminate-end-event`, and no flow has to carry it.
- An unmarked end is never a success, a single end included.
- Shortest counts steps, not gateways; ties go by the starts in the flow graph's node order, then the rows of `## Leads to` in order.
- A parallel split on a way puts every branch from that split to its join on the way.
- `flowLayoutOf` and `flowFileOf` do not change, and no kept file in `verify/fixtures/flows/` changes.
- The answer's field is `success: { ways: { end: string, steps: string[] }[], elements?: string[] }`; `ways` is always present, `elements` only with `file`, each element once.
- The mark stands in no identifier: no `bpmn` in a name, a module or a field.
- A change to JSDoc is built with `npm run build` and the written `types/` committed with it; `npm run build:check` passes.
- Every new `verify/*.test.mjs` is named by a `test:*` script (`verify/every-test-runs.test.mjs`).
- Text that ships is en-US, and no README sentence writes a count that moves.
- Commits: `--author "Implementer <implementer@companygraph.io>"`, trailers `Process: Delivery`, `Phase: Implement`, `Track: Code`, then `Co-Authored-By`; messages in the git register of `conventions/WRITING.md`, ending `Verified: …`.

## Review Focus

- `outcome` written as another word or as a list (`Success`, `yes`, `- success`): the grammar (R8) refuses it, and the reading takes it as no mark rather than throwing. Test in Task 1 (check) and Task 2 (reading).
- A marked end no start reaches, beside one a start reaches, in a flow that fails other checks: the reading still answers, the unreachable end has no way and nothing throws. Test in Task 2.
- A loop on the way, as Build a change's Fix the findings back to Run the suite: the walk ends and the loop is not on the path. Test in Task 2.
- Two starts, a message start and a plain one, each reaching the marked end: the nearer wins, a tie goes to the start first in node order. Test in Task 2.
- A parallel split whose branches reach the marked end with no join between: every branch the split takes toward that end is on the way, and nothing throws. Test in Task 2.

---

### Task 1: The mark and the check

**Files:**

- Modify: `packs/flow/step-schema.md` (Frontmatter table, after the `join` row; Writing rules)
- Modify: `lib/checks.mjs:362-366` (the `step` entry's `standsOn`)
- Modify: `packs/flow/README.md` (“What the checks hold”)
- Modify: `verify/flow-fixture.mjs:50-59` (`stepPage` writes `outcome`)
- Test: `verify/flow.test.mjs`

**Interfaces:**

- Produces: `stepPage({ …, outcome })` in the fixture writes `outcome: <value>` after `join`; later tasks mark ends with it.

- [ ] **Step 1: Write the failing tests** in `verify/flow.test.mjs`, beside the `calls` case at line 132, with the file's own `failures`, `tree`, `edit`, `step` and `only` helpers:
  - `outcome on a step that is no end fails, and on an end or a message end it passes`: add `outcome: success` to `cook-the-dishes` (a Task) and expect one failure on `cook-the-dishes.md` naming `` `outcome` `` and `stands only on`; add it to an End step of the restaurant and to a `Message sent` end of the example and expect no failure naming `` `outcome` ``.
  - `outcome takes success and nothing else`: `outcome: yes` and `outcome: Success` on an End step each give one failure naming `` `outcome` `` (R8).
  - `a flow with several ends needs no mark`: the unedited restaurant gives no failure naming `` `outcome` ``.
- [ ] **Step 2: Run** `node --test verify/flow.test.mjs` — expected: the three new cases FAIL (the schema has no `outcome`).
- [ ] **Step 3: Add the schema row**, verbatim: ``| `outcome` | No | enum | `success`. The flow has done what it is for when it ends here. Written only on a step whose kind's `element` is `end-event`, `message-end-event` or `terminate-end-event`. |``, and the writing rule, verbatim: ``- `outcome` marks an end where the flow's tagline says it ends having done what it is for; an end that stops, declines or gives up is never marked, and a flow with one end marks it only where that end is such an end.``
- [ ] **Step 4: Add the rule** to `standsOn`: `{ places: [{ field: "outcome" }], via: "kind", by: "element", in: ["end-event", "message-end-event", "terminate-end-event"] }`, with no `always`, and extend the comment above the entry by one sentence saying an end may say it is a success and only an end may. Add `outcome` to `stepPage`.
- [ ] **Step 5: Add the README bullet** under “What the checks hold”: ``- `outcome` stands only on a step whose element is `end-event`, `message-end-event` or `terminate-end-event`; no flow has to carry it.``
- [ ] **Step 6: Run** `npm run test:instance-checks && npm run test:instance` — expected: PASS.
- [ ] **Step 7: Commit** — subject `An end step may say the flow succeeded there`.

### Task 2: The success path

**Files:**

- Modify: `lib/flow.mjs` (`FlowNode` typedef at line 31; step node at line 273; gateway node at line 263; new export after `flowGraphOf`)
- Modify: `example/model/flows/build-a-change/steps/change-handed-to-release.md`, `example/model/flows/credit-a-charge/steps/credit-note-sent.md`, `example/model/flows/publish-a-release/steps/change-released.md` (each gains `outcome: success`; `request-declined.md` stays unmarked)
- Create: `verify/flow-success.test.mjs`
- Modify: `package.json` (`test:flow` names the new file)
- Modify: `README.md:54` (the `./flow` sentence names `successPathOf`)
- Modify: `types/lib/flow.d.mts` (written by `npm run build`)

**Interfaces:**

- Consumes: `stepPage({ outcome })` from Task 1.
- Produces: `FlowNode.outcome: "success" | null` (null on every gateway and on a step without the field or with any other value); `export function successPathOf(flowGraph: FlowGraph): SuccessPath` where `SuccessPath = { ways: { end: string, nodes: string[], flows: string[] }[], nodes: string[], flows: string[] }` — `end` and `nodes` are node keys, `flows` sequence flow keys; a way's `nodes` in walk order from its start to its end; `ways` in the flow graph's order of nodes for their ends, one per marked end a start reaches; the top-level `nodes` and `flows` the union, each key once, in the order first met walking the ways in order.

- [ ] **Step 1: Mark the example's three good ends** (the frontmatter line `outcome: success` after `lane`, or after `kind` where there is no lane), and run `npm run test:flow` — expected: PASS, and `git status` shows no change under `verify/fixtures/flows/` (the file does not carry the mark).
- [ ] **Step 2: Write the failing tests** in `verify/flow-success.test.mjs`, reading the example through `exampleGraph()` and the restaurant through `tree`, `edit` and `graphOf` from `verify/flow-fixture.mjs`; name nodes by `name` and gateways by `of` to keep keys out of the assertions:
  - `Build a change has one way, past the merge and the split, and not round Fix the findings`: one way; its steps by name are `Specification approved, Write the change, Run the suite, Review the change, Write the draft page, Read the draft page, Change handed to release`; it holds both gateways; no node named `Fix the findings`; `flows.length === nodes.length - 1`.
  - `Credit a charge goes to the credit note and not to the decline`: one way, ending at `Credit note sent`; no node named `Request declined`.
  - `a flow with no marked end has no path`: unmark the restaurant's ends (or use one unmarked) — `{ ways: [], nodes: [], flows: [] }`.
  - `two marked ends each have a way, and what they share is in the union once`: in the restaurant, mark two ends of one flow whose ways share their first steps; two ways in node order of their ends; the union holds each shared key once.
  - `a tie goes to the row written first`: a restaurant flow edited so two routes of equal length reach the marked end; the way takes the first row of the step where they part; swapping the two rows swaps the way.
  - `of two starts the nearer wins, and a tie goes to the start first in node order`.
  - `a marked end no start reaches has no way, beside one that is reached`: edit a marked end so nothing leads to it; `flowGraphOf` still answers (the flow fails a check, the reading does not throw); one way, to the reached end.
  - `a parallel split puts every branch on the way`: Seat a party with `Party seated` marked — both branches between the parallel gateways are on the way, and both gateways.
  - `a parallel split with no join before the marked end puts every branch toward it on the way`: edit Seat a party so the branches meet at the end without `join`; no throw; every branch that reaches the end is on the way.
  - `outcome written otherwise is no mark`: `outcome: yes` and `outcome:` as a list on the end each read as `outcome === null` and give no way.
  - `the layout and the file do not change`: for each example flow, `flowFileOf(g, flowLayoutOf(g))` equals the kept file in `verify/fixtures/flows/`.
- [ ] **Step 3: Run** `node --test verify/flow-success.test.mjs` — expected: FAIL (`successPathOf` is not exported).
- [ ] **Step 4: Read `outcome`** on the step node (`"success"` where the field is the string `success`, else `null`; `null` on `gatewayNode`), and **implement `successPathOf`** after `flowGraphOf`. For each marked end in node order, find the cheapest way from any start, a step costing one and a gateway nothing, over `flowGraph.flows` in their order (0-1 breadth-first search from the starts in node order, keeping the first predecessor found on a tie, gives the tie rule). Then, for each parallel split gateway on the way, add every node and flow that lies on a route from that gateway to its join gateway, or, with no join before the end, to the end itself. A JSDoc `SuccessPath` typedef sits beside `FlowGraph`.
- [ ] **Step 5: Run** `node --test verify/flow-success.test.mjs && npm run test:flow` — expected: PASS.
- [ ] **Step 6: Name the file** in `test:flow`, add `successPathOf(flowGraph)` to the `./flow` sentence of `README.md` (“…and `successPathOf(flowGraph)` gives the shortest way from a start to each end a step marks a success”), run `npm run build && npm run build:check && node --test verify/every-test-runs.test.mjs` — expected: PASS.
- [ ] **Step 7: Commit** — subject `A flow's success path is the shortest way to each marked end`, with `types/` and the example's three pages.

### Task 3: The answer names the ways

**Files:**

- Modify: `lib/diagram.mjs:1395-1420` (the comment and JSDoc of `stepsDiagram`), `:1504-1510` (its return), `:1520-1530` (`fileOf` takes the path)
- Test: `verify/diagram-steps.test.mjs`
- Modify: `README.md:54` (the `./diagram` sentence says a flow's answer names its success path)
- Modify: `types/lib/diagram.d.mts` (written by `npm run build`)

**Interfaces:**

- Consumes: `successPathOf` and `SuccessPath` from Task 2.
- Produces: `steps` answers `success: { ways: { end: string; steps: string[] }[]; elements?: string[] }` — `end` and `steps` entity ids (a way's step nodes in walk order, gateways left out), `elements` with `file` only: the way's node keys and flow keys from the top-level union, which are the file's element ids, each once.

- [ ] **Step 1: Write the failing tests** in `verify/diagram-steps.test.mjs`, with its `steps`, `S`, `F` and `I` helpers:
  - `the success path names each way's end and steps`: Build a change — `d.success` deep-equals `{ ways: [{ end: B("change-handed-to-release"), steps: [B("specification-approved"), B("write-the-change"), B("run-the-suite"), B("review-the-change"), B("write-the-draft-page"), B("read-the-draft-page"), B("change-handed-to-release")] }] }`, and has no `elements`.
  - `with the file, every element of the success path is an element of the file, once`: each id in `d.success.elements` occurs as `id="…"` in `d.xml`; no id twice; the ids of the two gateways are there and the id of Fix the findings is not.
  - `a flow with no marked end answers an empty success path`: `{ ways: [] }`, and with `file` `{ ways: [], elements: [] }`.
  - Extend the existing loop at the end of `the path is every row of Leads to with its answer` so `"success"` is among the fields no other shape carries.
- [ ] **Step 2: Run** `npm run test:diagram` — expected: the new cases FAIL.
- [ ] **Step 3: Implement**: `stepsDiagram` calls `successPathOf(graph)` once, maps each way to `{ end, steps }` by the step nodes' `id`, and passes the union to `fileOf`, which returns `elements` on `success` beside `xml`; extend the comment block above `stepsDiagram` by one sentence for `success` and its `elements`, in the comment's register.
- [ ] **Step 4: Run** `npm run test:diagram && npm run build && npm run build:check` — expected: PASS.
- [ ] **Step 5: Run the whole suite** `npm test`, then `sh conventions/conventions-check` and `sh conventions/conventions-format` — expected: every script passes and both checks report clean; read the exit code of `npm test` on its own.
- [ ] **Step 6: Commit** — subject `A flow's picture names its success path`, with `types/`.

After Task 3 the branch is pushed, a pull request opened and the work stops for the owner's merge word; the release, its number and its notes are the owner's.
