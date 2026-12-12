# A flow is drawn, part 1: the meta-model Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The meta-model reads one flow out of a parsed instance, lays it out on a grid and writes it as a BPMN 2.0 file with coordinates; `companygraph flow` writes that file from the command line; and two readers a consumer needs are exported, what an owner must hold and where a check holds a plain-text cell to an entity's name.

**Architecture:** One new module, `lib/flow.mjs`, exported as `./flow`, holds three pure functions a consumer can stop at: `flowGraphOf` applies the pack's mapping to a parsed instance, `flowLayoutOf` places every shape and line, `flowFileOf` writes the XML. Nothing in it reads a file or takes a dependency. `listingsOf` joins the parser's readers of a schema in `lib/instance.mjs`, and the checks read an owner's listing through it. `nameCellsOf` joins `lib/checks.mjs`, where the type rows it reads live.

**Tech Stack:** Node ES modules with no dependencies, `node --test`, TypeScript only for the JSDoc declarations in `types/`, git.

**Spec:** `docs/superpowers/specs/2026-12-12-a-flow-is-drawn-design.md`, Part 1. The pack it draws: `docs/superpowers/specs/2026-12-12-the-flow-pack-design.md` and `packs/flow/README.md`, whose mapping table this plan applies.

This plan covers the meta-model only. The MCP server, the design system's widget, the chat server and the plugin each get a plan of their own when their turn comes, since each builds on what the part before it shipped.

## Global Constraints

- The mark stands in no identifier: no module, function, type, constant, command, flag, field, test name or file under `lib/`, `bin/` or `verify/` carries it. The module is `flow`. Prose in comments and documents says what the file is, a BPMN 2.0 file; the one place the letters stand in a name is the standard's own file extension, `.bpmn`, and the standard's own XML namespaces and element names inside the file. Where a page uses the mark it follows the pack's rules: an adjective in capitals, ™ at its first use on the page, the legal line once, and never compliant, conformant, certified or enabled.
- `lib/flow.mjs` imports nothing but, where it needs them, readers from `lib/instance.mjs`. It reads no file, no clock and no environment. The repository takes no new dependency, development ones included.
- The same input gives the same output, byte for byte, in every function, whatever order `graph.entities` and `graph.edges` come in.
- The writer draws what the pages say and judges nothing: a flow that fails a check of the pack is still drawn. It refuses only what it cannot read, by throwing `FlowError` with one of the codes `not_a_flow`, `no_steps`, `unreadable`.
- A parsed instance is `parseInstance`'s result as it is today: an entity has `id`, `type`, `name`, `tagline`, `fields`, `sections` with their `table`, `owner` (the owner's id) and `address`; an edge has `from`, `to`, `via` and `attrs`. A step's `## Leads to` rows are edges with `via: "Leads to.Step"` and `attrs.When`; its `## Data` rows `via: "Data.Data object"` and `attrs.Access`; its `## Sends` rows `via: "Sends.Entity"` with `attrs.Type` and `attrs.Owner`; its kind `via: "kind"`; a flow's `## Realizes` row `via: "Realizes.Entity"` with `attrs.Type`. The order of rows is the order of `sections[].table.rows`, never the order of `edges`.
- Every id in the file is made from an entity's id with a prefix that says what it is, so it is a valid XML id and the same in every run and release. The file names no version of the tooling, holds no color and uses no vendor's namespace.
- No core schema and no pack schema changes. The checks behave exactly as before: `npm run test:instance-checks` is the proof and runs in every task that touches `lib/checks.mjs`.
- `lib/` carries its types as JSDoc and `types/` holds the declarations built from it, committed. A task that adds or changes a type runs `npm run typecheck`, then `npm run build`, and commits `types/` with it; `npm run build:check` confirms.
- Test fixtures name no real company, product or person. The fixtures are the restaurant of `verify/flow.test.mjs` and the meta-model's own example.
- No version bump in this plan. The release, its number and its notes are the owner's.
- Every commit is authored `Implementer <implementer@companygraph.io>`, prose in the git register, ending with a `Verified:` line naming the commands actually run, then `Process: Delivery`, `Phase: Implement`, `Track: Code` and the `Co-Authored-By` line the session gives. No commit message writes the mark.
- Before any `node`, `npm` or `gh` command: `export PATH="/opt/homebrew/bin:$PATH"`.
- Work in a worktree `../meta-model-a-flow-is-drawn-build` on a branch `a-flow-is-drawn-build`, made from `a-flow-is-drawn`, which carries the spec and this plan.
- Every Markdown file written or edited passes `sh conventions/conventions-format` and `sh conventions/conventions-check` before it is committed.

## Review Focus

- A flow that fails the pack's checks is still drawn and nothing hangs: a flow with no start, a step that leads to itself, and two steps that lead only to each other each give a layout that keeps every invariant. Pinned in Tasks 4 and 5.
- A name with the characters `&`, `<`, `>`, `"` and `'` in a step, a question, a lane or a party comes out escaped, and the file's tags still balance. Pinned in Task 6.
- A step that asks a question and is also where two paths come together gets a gateway before it and one after it, and a step with both `join` and `split` likewise. Pinned in Task 3.
- Two rows that lead to the same step give one sequence flow, not two lines on top of each other. Pinned in Task 3.
- A message from a step in an upper lane to a party below passes no box on its way down. Pinned in Task 5.

---

### Task 1: The meta-model says what an owner must hold

**Files:**

- Modify: `lib/instance.mjs` (`listingOf`, `listingsOf`)
- Modify: `lib/checks.mjs` (`ownerListings` reads the listing through `listingOf`)
- Modify: `types/lib/instance.d.mts`, `types/lib/checks.d.mts` (built)
- Test: `verify/instance.test.mjs`

**Interfaces:**

- Produces: `listingOf(schemaText: string, ownedType: string): { section: string, column: string, required: boolean } | null`, the first table section of an owner's schema with a column declared `ref → <ownedType>`, and whether the sections table marks that section required. `listingsOf(schemas: Files): Map<string, { owned: string, section: string | null, column: string | null, required: boolean }[]>`, keyed by owner type, one entry for each type that owner owns, sorted by the owned type's name; `section` and `column` are `null` and `required` is `false` where the owner lists none.

- [ ] **Step 1: Write the failing tests**

```js
test("an owner must hold what a required table of its schema lists, and nothing else", () => {
  const all = listingsOf(exampleSchemas());
  assert.deepEqual(all.get("process"), [
    { owned: "phase", section: "Phases", column: "Phase", required: true },
    { owned: "track", section: "Tracks", column: "Track", required: true },
  ]);
  assert.deepEqual(all.get("profile"), [{ owned: "experience", section: null, column: null, required: false }]);
  assert.deepEqual(all.get("flow"), [
    { owned: "flow-data-object", section: null, column: null, required: false },
    { owned: "step", section: null, column: null, required: false },
  ]);
  assert.equal(all.has("seat"), false);
});

test("a listing in a section that is not required is listed and not required", () => {
  const schema = fs.readFileSync(new URL("../core/process-schema.md", import.meta.url), "utf8").replace("| `## Phases` | Yes |", "| `## Phases` | No |");
  assert.deepEqual(listingOf(schema, "phase"), { section: "Phases", column: "Phase", required: false });
  assert.equal(listingOf(schema, "seat"), null);
});
```

- [ ] **Step 2: Run them and see them fail**

Run: `node --test verify/instance.test.mjs`

Expected: FAIL, `listingsOf` is not exported.

- [ ] **Step 3: Write `listingOf` and `listingsOf` in `lib/instance.mjs`, beside `ownerTypesOf`**

`listingOf` reads the schema's `## Sections` the way the parser's other readers do. `ownerListings` in `lib/checks.mjs` finds its section and column through `listingOf` in place of its own scan, and nothing else about it changes.

- [ ] **Step 4: Run, build the types, and commit**

Run: `node --test verify/instance.test.mjs && npm run test:instance-checks && npm run test:instance && npm run typecheck && npm run build && npm run build:check`

Expected: PASS.

Subject: `The meta-model says what an owner must hold`

### Task 2: The meta-model says where a name stands as plain text

**Files:**

- Modify: `lib/checks.mjs` (`nameCellsOf`, exported)
- Modify: `types/lib/checks.d.mts` (built)
- Create: `verify/flow-fixture.mjs` (the restaurant of `verify/flow.test.mjs`, moved so two test files share it)
- Modify: `verify/flow.test.mjs` (imports the fixture)
- Create: `verify/name-cells.test.mjs`
- Modify: `package.json` (`test:instance-checks` gains `verify/name-cells.test.mjs` after `verify/flow.test.mjs`)

**Interfaces:**

- Produces: `nameCellsOf(graph: InstanceGraph, types: TypeEntry[], id: string): { entity: string, path: string, section: string, column: string, row: number }[]`. For the entity `id`, each table cell that a check holds to its name: the id and path of the page that carries the cell, the section, the column and the zero-based row. `types` is what `vocabularyOf(...).types` gives.
- Produces, in `verify/flow-fixture.mjs`: `tree(change)`, `edit(path, from, to)`, `F`, `K`, `step(flowDir, slug)`, `kind(h1, element)` and `PACKS` as `verify/flow.test.mjs` has them today, and new `graphOf(files): { graph: InstanceGraph, schemas: Files, types: TypeEntry[] }`, which reads a fixture tree as an instance would be read: the pages under `model/` keyed without that prefix, the schemas under `meta/core/` keyed `<type>-schema.md` and under `meta/flow/` keyed `flow/<type>-schema.md`, parsed by `parseInstance`, with `types` from `vocabularyOf({ core: "meta/core", packs: PACKS })`.

The rule, read from the type row that carries `inside` and naming no type: an entity `E` whose owner `O` is of a type with `inside`, where `O` has an edge `via` `<inside.section>.<inside.entity>` whose `attrs[inside.type]` is `inside.is`, leading to an entity `P`; and where a page of `inside.produces.of` owned by `O` names `E` in `<produces.in.section>.<produces.in.column>` with `attrs[where.column]` equal to `where.is`. Then every row of `P`'s `produces.section` table whose `produces.column` cell is `E`'s name is a cell. No cell is given where another entity of `O`'s type also leads to `P` by the same edge and owns a page, named as `E` is, that one of its `produces.of` pages names the same way.

- [ ] **Step 1: Move the fixture, and see the pack's tests still pass**

Run: `node --test verify/flow.test.mjs`

Expected: PASS, every test as before.

- [ ] **Step 2: Write the failing tests**

```js
const { graph, types } = graphOf(tree());
const idOf = (type, name) => graph.entities.find((e) => e.type === type && e.name === name).id;

test("a data object a phase names as a deliverable has that cell", () => {
  const cells = nameCellsOf(graph, types, idOf("flow-data-object", "Seated party"));
  assert.deepEqual(cells, [{ entity: idOf("phase", "Seating"), path: "processes/service/phases/seating.md", section: "What it produces", column: "Deliverable", row: 0 }]);
});

test("a data object no phase names, a step and a flow have none", () => {
  assert.deepEqual(nameCellsOf(graph, types, idOf("flow-data-object", "Booking list")), []);
  assert.deepEqual(nameCellsOf(graph, types, idOf("step", "Check the booking")), []);
  assert.deepEqual(nameCellsOf(graph, types, idOf("flow", "Seat a party")), []);
});

test("a data object a step only reads is not what the phase names", () => {
  const g = graphOf(tree(edit(step("seat-a-party", "show-the-party-to-the-table"), "| Seated party | writes |", "| Seated party | reads |")));
  assert.deepEqual(nameCellsOf(g.graph, g.types, g.graph.entities.find((e) => e.name === "Seated party").id), []);
});

test("where a second flow realizes the phase and writes an object of that name, the cell is not given", () => {
  const g = graphOf(tree((m) => {
    m.set(`${F}/cook-an-order/cook-an-order.md`, `${m.get(`${F}/cook-an-order/cook-an-order.md`)}\n## Realizes\n\n| Type | Entity | Owner |\n| --- | --- | --- |\n| phase | Seating | Service |\n`);
    m.set(`${F}/cook-an-order/flow-data-objects/seated-party.md`, m.get(`${F}/seat-a-party/flow-data-objects/seated-party.md`));
    return edit(step("cook-an-order", "cook-the-dishes"), "lane: Cook", "lane: Cook\n\n## Data\n\n| Data object | Access |\n| --- | --- |\n| Seated party | writes |")(m);
  }));
  const first = g.graph.entities.find((e) => e.name === "Seated party" && e.address.includes("seat-a-party"));
  assert.deepEqual(nameCellsOf(g.graph, g.types, first.id), []);
});
```

The last test's edit puts a `## Data` section inside a step's frontmatter text as written; build the edit so the section lands in the page's body, after its tagline, and keep the assertion.

- [ ] **Step 3: Run them and see them fail**

Run: `node --test verify/name-cells.test.mjs`

Expected: FAIL, `nameCellsOf` is not exported.

- [ ] **Step 4: Write `nameCellsOf` in `lib/checks.mjs`, after `checkInstance`**

It reads `graph` only, never a file, and its JSDoc says in one sentence what it gives and that it reads the `inside` row.

- [ ] **Step 5: Run, build the types, and commit**

Run: `node --test verify/name-cells.test.mjs verify/flow.test.mjs && npm run test:instance-checks && npm run test:rules && npm run typecheck && npm run build && npm run build:check`

Expected: PASS.

Subject: `The meta-model says where a name stands as plain text`

### Task 3: A flow is read out of an instance

**Files:**

- Create: `lib/flow.mjs` (`FlowError`, `flowGraphOf`, and the typedefs)
- Modify: `package.json` (the export `./flow`, with its types; a script `test:flow` running `verify/flow-graph.test.mjs`)
- Modify: `.github/workflows/ci.yml` (both jobs run `npm run test:flow` where they run `npm run test:instance-checks`)
- Create: `types/lib/flow.d.mts` (built)
- Create: `verify/flow-graph.test.mjs`

**Interfaces:**

- Produces:

```js
/**
 * @typedef {object} FlowGraph
 * @property {{ key: string, id: string, name: string, tagline: string }} flow
 * @property {{ key: string, name: string, seat: string | null }[]} lanes        in the order the path first reaches them
 * @property {FlowNode[]} nodes                                                  in the order of one walk from the starts
 * @property {{ key: string, from: string, to: string, name: string | null }[]} flows   sequence flows, by node key
 * @property {{ key: string, id: string, name: string }[]} data
 * @property {{ key: string, node: string, data: string, access: "reads" | "writes" }[]} uses
 * @property {{ key: string, name: string, id: string | null }[]} parties        other flows by id, outside parties with id null
 * @property {{ key: string, from: string, to: string, name: string | null }[]} messages   an end is a node key, a party key or the flow's own key
 */
/**
 * @typedef {object} FlowNode
 * @property {string} key
 * @property {"step" | "gateway"} kind
 * @property {string} element      a step's kind's element, or "exclusive-gateway" or "parallel-gateway"
 * @property {string | null} name  a step's name, a split's question, null for a merge and for parallel gateways
 * @property {string | null} id    the step's entity id, null for a gateway
 * @property {string | null} tagline
 * @property {string | null} lane  a lane's key, null where the flow has no lanes
 * @property {string | null} calls the called flow's id
 */
export class FlowError extends Error { /** @param {"not_a_flow" | "no_steps" | "unreadable"} code @param {string} message */ constructor(code, message) }
/** @param {InstanceGraph} graph @param {string} id @returns {FlowGraph} */
export function flowGraphOf(graph, id)
```

Keys are stable and valid XML ids: a prefix and the entity's id for what has one (`Flow_`, `Step_`, `Data_`, `Party_`), the step's id and `_before` or `_after` for a gateway, the seat's id for a lane that is a seat, and a slug of the words for a lane or a party that is a name. The exact forms are the builder's; later tasks read keys and never build them.

The rules are the spec's “The mapping, applied”, and these settle what it leaves open:

- The walk that orders nodes and lanes starts at each step whose element is a start, in the order of the steps' addresses, and follows `## Leads to` rows in row order, depth first. A step no walk reaches comes after them, in address order. A gateway stands in the walk where its flow passes.
- Two rows of one step that lead to the same step are one sequence flow, named by the first row's `When`.
- A gateway after a step is asked for by more than one distinct step led to, not by more than one row.
- A step with more than one distinct step led to and neither `question` nor `split` gets an unnamed exclusive gateway, as the pages imply.
- An outside party named in `message-to` or `message-from` is one party for one spelling of the words.
- A message into this flow from another flow's `## Sends` row is found by reading every step of every other flow.
- `unreadable` is thrown for a step whose `kind` edge is missing or whose kind's `element` is not one of the pack's fifteen, and for a `## Leads to` row whose name is no step of the flow; the message names the page.

- [ ] **Step 1: Write the failing tests**

On the example, read with `parseInstance` over `example/model` and `exampleSchemas()`:

```js
test("Build a change reads as ten nodes in three lanes, with a split, a merge and a message", () => {
  const g = flowGraphOf(graph, idOf("flow", "Build a change"));
  assert.deepEqual(g.lanes.map((l) => l.name), ["Backend Engineer", "Build server", "Reviewer"]);
  assert.deepEqual(g.lanes.map((l) => l.seat !== null), [true, false, true]);
  assert.equal(g.nodes.filter((n) => n.kind === "step").length, 8);
  const gateways = g.nodes.filter((n) => n.kind === "gateway");
  assert.deepEqual(gateways.map((n) => [n.element, n.name]).sort(), [["exclusive-gateway", "Change accepted?"], ["exclusive-gateway", null]]);
  assert.equal(g.flows.length, 10);
  assert.deepEqual(g.flows.filter((f) => f.name).map((f) => f.name).sort(), ["no", "yes"]);
  assert.equal(g.data.length, 4);
  assert.deepEqual(g.parties.map((p) => p.name), ["Publish a release"]);
  assert.deepEqual(g.messages.map((m) => m.name), ["Release requested"]);
});

test("a step that names no lane sits with the step before it, a start with the step after it, a gateway with its step", () => {
  const g = flowGraphOf(graph, idOf("flow", "Build a change"));
  const lane = (name) => g.lanes.find((l) => l.key === g.nodes.find((n) => n.name === name).lane).name;
  assert.equal(lane("Specification approved"), "Backend Engineer");
  assert.equal(lane("Change handed to release"), "Reviewer");
  assert.equal(lane("Change accepted?"), "Reviewer");
  assert.equal(g.lanes.find((l) => l.key === g.nodes.find((n) => n.kind === "gateway" && n.name === null).lane).name, "Build server");
});

test("a message into a flow comes from the other flow as a party, and an outside party is one party", () => {
  const release = flowGraphOf(graph, idOf("flow", "Publish a release"));
  assert.deepEqual(release.parties.map((p) => [p.name, p.id !== null]), [["Build a change", true]]);
  const credit = flowGraphOf(graph, idOf("flow", "Credit a charge"));
  assert.deepEqual(credit.parties.map((p) => [p.name, p.id]), [["Customer", null]]);
  assert.equal(credit.messages.length, 3);
});
```

On the restaurant, through `graphOf(tree(...))`:

```js
test("a parallel split and its join, a call and a flow with no lanes", () => {
  const seat = flowGraphOf(g.graph, id("flow", "Seat a party"));
  assert.deepEqual(seat.nodes.filter((n) => n.element === "parallel-gateway").length, 2);
  const evening = flowGraphOf(g.graph, id("flow", "Run an evening"));
  assert.deepEqual(evening.lanes, []);
  assert.equal(evening.nodes.find((n) => n.name === "Seating").calls, id("flow", "Seat a party"));
});

test("a step that asks a question and is where two paths meet gets a gateway on each side", () => { /* Check the booking gains a second step leading to it: one merge before, one split after */ });
test("a step with a join and a split gets a gateway on each side", () => { /* Party seated's join moved onto Show the party to the table, which keeps its split */ });
test("two rows to one step are one sequence flow", () => { /* a duplicated Leads to row: flows count unchanged */ });
test("a flow with no steps, an id that is no flow, and a kind that names nothing are refused by code", () => {
  assert.throws(() => flowGraphOf(g.graph, id("flow", "Supplier")), (e) => e instanceof FlowError && e.code === "no_steps");
  assert.throws(() => flowGraphOf(g.graph, id("seat", "Host")), (e) => e.code === "not_a_flow");
  /* a step whose kind is misspelled: the fixture's parse must still succeed, so build that graph by removing the step's `kind` edge and field from a parsed graph */
});
test("the order of entities and edges changes nothing", () => {
  const shuffled = { ...graph, entities: [...graph.entities].reverse(), edges: [...graph.edges].reverse() };
  assert.deepEqual(flowGraphOf(shuffled, idOf("flow", "Build a change")), flowGraphOf(graph, idOf("flow", "Build a change")));
});
```

Write each commented test in full, with the edit and the assertion its name states.

- [ ] **Step 2: Run them and see them fail**

Run: `node --test verify/flow-graph.test.mjs`

Expected: FAIL, `lib/flow.mjs` does not exist.

- [ ] **Step 3: Write `FlowError` and `flowGraphOf`, the export and the script**

- [ ] **Step 4: Run, build the types, and commit**

Run: `npm run test:flow && npm run test:rules && npm run typecheck && npm run build && npm run build:check && npm run verify`

Expected: PASS; `test:rules` holds that the new test file runs in a script.

Subject: `A flow is read out of an instance`

### Task 4: Every shape of a flow has its place

**Files:**

- Modify: `lib/flow.mjs` (`flowLayoutOf`, shapes only)
- Modify: `types/lib/flow.d.mts` (built)
- Create: `verify/flow-invariants.mjs` (the invariants as one function, shared by the tests of Tasks 4 to 6)
- Create: `verify/flow-layout.test.mjs`
- Modify: `package.json` (`test:flow` gains `verify/flow-layout.test.mjs`)

**Interfaces:**

- Produces:

```js
/** @typedef {{ x: number, y: number, w: number, h: number }} Box */
/**
 * @typedef {object} FlowLayout
 * @property {number} width
 * @property {number} height
 * @property {Box & { key: string }} pool
 * @property {(Box & { key: string })[]} lanes
 * @property {(Box & { key: string })[]} nodes
 * @property {(Box & { key: string, use: string })[]} refs     one data reference for each entry of `uses`
 * @property {(Box & { key: string })[]} parties
 * @property {{ key: string, kind: "flow" | "message" | "association", from: string, to: string, back: boolean, points: [number, number][] }[]} lines   empty until Task 5
 * @property {(Box & { of: string })[]} labels                  empty until Task 5
 */
/** @param {FlowGraph} flowGraph @returns {FlowLayout} */
export function flowLayoutOf(flowGraph)
```

- Produces, in `verify/flow-invariants.mjs`: `violationsOf(flowGraph, layout): string[]`, one sentence for each invariant broken, empty when all hold.

The rules are the spec's “The layout”: columns by the longest distance from a start with the flows that close a circle left out, a band for each lane with rows inside it, a data band above a row that needs one, columns as wide as their widest content, parties as closed pools below. These settle what it leaves open:

- A flow that closes a circle is found by one depth-first walk in the order of `flowGraph.nodes`: a flow that leads to a node still open on the walk closes one.
- A flow with no start is laid out from its first node. A node no start reaches takes the column after its predecessor's, or the first column where it has none.
- Coordinates are whole numbers. All sizes are constants at the head of the module, starting from the hand-made page's: a task 128 by 64, an event 36 across, a gateway 50 across, a data reference 36 by 50, the lane-name and pool-name strips 30 wide, a closed pool 60 high.
- An event's name, a gateway's question and a data reference's name need room outside the shape; the column and the row give it.

- [ ] **Step 1: Write the invariants, shapes first**

```js
// verify/flow-invariants.mjs
const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const within = (a, b) => a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h;
const whole = (b) => [b.x, b.y, b.w, b.h].every(Number.isInteger) && b.w > 0 && b.h > 0;

export function violationsOf(g, l) {
  const out = [];
  const shapes = [...l.nodes, ...l.refs, ...l.parties];
  for (const s of [l.pool, ...l.lanes, ...shapes]) if (!whole(s)) out.push(`${s.key} has no whole, positive box`);
  shapes.forEach((a, i) => shapes.slice(i + 1).forEach((b) => { if (overlap(a, b)) out.push(`${a.key} and ${b.key} overlap`); }));
  for (const key of g.nodes.map((n) => n.key)) if (!l.nodes.some((n) => n.key === key)) out.push(`${key} has no shape`);
  for (const u of g.uses) if (!l.refs.some((r) => r.use === u.key)) out.push(`${u.key} has no data reference`);
  for (const p of g.parties) if (!l.parties.some((b) => b.key === p.key)) out.push(`${p.key} has no pool`);
  for (const n of l.nodes) {
    const lane = g.nodes.find((x) => x.key === n.key).lane;
    const home = lane ? l.lanes.find((b) => b.key === lane) : l.pool;
    if (!within(n, home)) out.push(`${n.key} lies outside ${home.key}`);
  }
  for (const r of l.refs) if (!within(r, l.pool)) out.push(`${r.key} lies outside the pool`);
  const bands = [...l.lanes].sort((a, b) => a.y - b.y);
  if (bands.length) {
    if (bands[0].y !== l.pool.y || bands.at(-1).y + bands.at(-1).h !== l.pool.y + l.pool.h) out.push("the lanes do not fill the pool");
    bands.slice(1).forEach((b, i) => { if (b.y !== bands[i].y + bands[i].h) out.push(`${b.key} does not follow ${bands[i].key}`); });
    if (bands.map((b) => b.key).join() !== g.lanes.map((x) => x.key).join()) out.push("the lanes are out of order");
  }
  for (const p of l.parties) if (p.y < l.pool.y + l.pool.h) out.push(`${p.key} is not below the pool`);
  return out;
}
```

- [ ] **Step 2: Write the failing tests**

```js
for (const [name, g] of flowsUnderTest()) {
  test(`${name}: every shape has its place and none overlaps`, () => {
    const l = flowLayoutOf(g);
    assert.deepEqual(violationsOf(g, l), []);
    assert.equal(JSON.stringify(flowLayoutOf(g)), JSON.stringify(l));
  });
}

test("a path reads from left to right: each step lies right of the step that leads to it, but for the path that comes back", () => {
  const g = flowGraphOf(graph, idOf("flow", "Build a change")), l = flowLayoutOf(g);
  const x = (name) => l.nodes.find((n) => n.key === g.nodes.find((s) => s.name === name).key).x;
  assert.ok(x("Specification approved") < x("Write the change") && x("Write the change") < x("Run the suite") && x("Run the suite") < x("Review the change"));
  assert.ok(x("Fix the findings") > x("Run the suite"));
});

test("a flow with no start, a step that leads to itself and two steps that lead only to each other are laid out", () => { /* three edited fixtures; each: violationsOf is empty */ });
```

`flowsUnderTest()` gives the example's three flows and the restaurant's `Seat a party`, `Cook an order` and `Run an evening`, each as `[name, flowGraph]`, and is exported from the test's helper so Tasks 5 and 6 run over the same set.

- [ ] **Step 3: Run them and see them fail, then write `flowLayoutOf` for shapes**

Run: `node --test verify/flow-layout.test.mjs`

Expected before: FAIL, `flowLayoutOf` is not exported. After: PASS.

- [ ] **Step 4: Build the types and commit**

Run: `npm run test:flow && npm run typecheck && npm run build && npm run build:check`

Expected: PASS.

Subject: `Every shape of a flow has its place`

### Task 5: Every line of a flow has its way

**Files:**

- Modify: `lib/flow.mjs` (`flowLayoutOf`: `lines` and `labels`)
- Modify: `verify/flow-invariants.mjs`, `verify/flow-layout.test.mjs`

**Interfaces:**

- Consumes: `FlowLayout` of Task 4. Produces its `lines`, one for each sequence flow (`kind: "flow"`, `key` the flow's), each message (`kind: "message"`) and each use (`kind: "association"`, from the reference to the node where the step reads, from the node to the reference where it writes), and its `labels`, one for each event, each named gateway, each data reference, each named sequence flow and each named message, `of` the key it names.

The rules are the spec's: right angles only; vertical travel in the gaps between columns and long horizontal travel in the band between rows, neither of which holds a box; a flow that closes a circle runs back above its row; lines that share a gap or a band take tracks of their own; a message runs to or from the upper edge of its party's pool. These settle what it leaves open:

- A line starts and ends on the border of its two ends, never inside them.
- A flow between neighbors in one row is one straight segment.
- A data association is one vertical segment between the reference and the step below it.
- A label is sized from its text, at a fixed width for each character and a fixed line height, wrapped at a fixed width; the constants stand with the sizes.

- [ ] **Step 1: Add the line invariants to `violationsOf`**

```js
const segments = (points) => points.slice(1).map((p, i) => [points[i], p]);
const enters = ([[x1, y1], [x2, y2]], b) => Math.max(x1, x2) > b.x && Math.min(x1, x2) < b.x + b.w && Math.max(y1, y2) > b.y && Math.min(y1, y2) < b.y + b.h;
const span = ([[x1, y1], [x2, y2]]) => (y1 === y2 ? { at: y1, lo: Math.min(x1, x2), hi: Math.max(x1, x2), flat: true } : { at: x1, lo: Math.min(y1, y2), hi: Math.max(y1, y2), flat: false });
const along = (s, t) => { const a = span(s), b = span(t); return a.flat === b.flat && a.at === b.at && Math.min(a.hi, b.hi) > Math.max(a.lo, b.lo); };

// appended inside violationsOf:
for (const key of [...g.flows.map((f) => f.key), ...g.messages.map((m) => m.key), ...g.uses.map((u) => u.key)])
  if (!l.lines.some((x) => x.key === key)) out.push(`${key} has no line`);
for (const line of l.lines) {
  if (line.points.length < 2) out.push(`${line.key} has no way`);
  for (const s of segments(line.points)) {
    if (s[0][0] !== s[1][0] && s[0][1] !== s[1][1]) out.push(`${line.key} runs at a slant`);
    for (const b of shapes) if (enters(s, b)) out.push(`${line.key} enters ${b.key}`);
  }
  if (line.kind === "flow" && !line.back && line.points.at(-1)[0] <= line.points[0][0]) out.push(`${line.key} does not run to the right`);
}
const solid = l.lines.filter((x) => x.kind !== "association");
// Two lines that leave one node or reach one node may share the stub that touches it.
solid.forEach((a, i) => solid.slice(i + 1).forEach((b) => {
  if (a.from === b.from || a.to === b.to) return;
  if (segments(a.points).some((s) => segments(b.points).some((t) => along(s, t)))) out.push(`${a.key} and ${b.key} run along each other`);
}));
for (const label of l.labels) for (const b of shapes) if (b.key !== label.of && overlap(label, b)) out.push(`the label of ${label.of} overlaps ${b.key}`);
```

- [ ] **Step 2: See the tests of Task 4 fail on the new invariants**

Run: `node --test verify/flow-layout.test.mjs`

Expected: FAIL, every flow has sequence flows with no line.

- [ ] **Step 3: Write the tests the invariants do not make**

```js
test("the path that comes back is marked and runs above its row", () => {
  const g = flowGraphOf(graph, idOf("flow", "Build a change")), l = flowLayoutOf(g);
  const back = l.lines.filter((x) => x.back);
  assert.equal(back.length, 1);
  const from = l.nodes.find((n) => n.key === back[0].from);
  assert.ok(Math.min(...back[0].points.map((p) => p[1])) < from.y);
});

test("a message from a step in an upper lane to a party below passes no box", () => { /* the restaurant's Tell the kitchen, moved to the first lane by an edit: violationsOf is empty and the message's last point lies on the party's upper edge */ });
test("each named thing has a label: events, the question, the answers, data references and the message", () => { /* Build a change: the labels' `of` keys are exactly those */ });
```

- [ ] **Step 4: Write the lines and the labels, run, and commit**

Run: `npm run test:flow && npm run typecheck && npm run build && npm run build:check`

Expected: PASS for every flow under test and for the three flows that fail the pack's checks.

Subject: `Every line of a flow has its way`

### Task 6: A flow is written as a file

**Files:**

- Modify: `lib/flow.mjs` (`flowFileOf`)
- Modify: `types/lib/flow.d.mts` (built)
- Create: `verify/flow-file.test.mjs`
- Create: `verify/fixtures/flows/build-a-change.bpmn`, `publish-a-release.bpmn`, `credit-a-charge.bpmn` (written by the tests' update switch, then committed)
- Modify: `package.json` (`test:flow` gains `verify/flow-file.test.mjs`)

**Interfaces:**

- Produces: `flowFileOf(flowGraph: FlowGraph, layout: FlowLayout): string`, the file, ending in one newline, with Unix line endings.

What the file holds is the spec's “The file”. These settle what it leaves open:

- The root is `definitions` in the standard's model namespace as the default, with the standard's `bpmndi`, `dc` and `di` namespaces, a `targetNamespace` that is one constant of the module, and an `id`.
- A `collaboration` with a `participant` for the flow, naming its `process`, one for each party with no process, and the `messageFlow`s. A message's end that is the flow's own key is the flow's participant.
- The `process` is not executable and holds a `laneSet` where there are lanes, each `lane` listing its nodes; the nodes; the `sequenceFlow`s with `name` and no condition; one `dataObject` for each data object and one `dataObjectReference` for each use.
- The elements, by `element`: `task`, `userTask`, `serviceTask`, `subProcess`, `callActivity` with `calledElement` naming the called flow's process id, `startEvent`, `intermediateCatchEvent`, `intermediateThrowEvent`, `endEvent`, with a `messageEventDefinition`, `timerEventDefinition` or `terminateEventDefinition` child where the element names one; `exclusiveGateway` and `parallelGateway`. A plain intermediate event is an `intermediateThrowEvent` with no definition.
- A step's and the flow's tagline is a `documentation` child.
- Data associations are written as Camunda's modeler writes them: a `dataOutputAssociation` under the step for a write; for a read, a `property` under the step and a `dataInputAssociation` whose target is that property. A read or a write on an event that the standard gives no association is left out of the file and out of nothing else.
- The diagram: one `BPMNDiagram` with one `BPMNPlane` on the collaboration; a `BPMNShape` with `Bounds` for the pool, each lane, each node, each data reference and each party, pools and lanes horizontal, a sub-process and a call collapsed, a gateway with its marker shown; a `BPMNEdge` with `waypoint`s for each line; and a `BPMNLabel` with `Bounds` wherever the layout has a label.
- Text and attribute values are escaped for XML, and nothing else is changed in a name.

- [ ] **Step 1: Write the failing tests**

```js
const tags = (xml) => [...xml.matchAll(/<(\/?)([A-Za-z][\w:.-]*)((?:\s+[\w:.-]+="[^"<]*")*)\s*(\/?)>/g)];

test("the file's tags balance, its ids are unique and valid, and every reference names an id in it", () => {
  for (const [name, g] of flowsUnderTest()) {
    const xml = flowFileOf(g, flowLayoutOf(g));
    assert.ok(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>\n') && xml.endsWith("\n") && !xml.includes("\r"), name);
    const open = [];
    for (const [, close, tag, , self] of tags(xml)) { if (self) continue; if (close) assert.equal(open.pop(), tag, name); else open.push(tag); }
    assert.deepEqual(open, [], name);
    const ids = [...xml.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
    assert.equal(new Set(ids).size, ids.length, name);
    for (const id of ids) assert.match(id, /^[A-Za-z_][\w.-]*$/, name);
    const refs = [...xml.matchAll(/\s(?:sourceRef|targetRef|processRef|bpmnElement|dataObjectRef)="([^"]+)"/g)].map((m) => m[1]);
    const inner = [...xml.matchAll(/<(?:flowNodeRef|sourceRef|targetRef)>([^<]+)</g)].map((m) => m[1]);
    for (const r of [...refs, ...inner]) assert.ok(ids.includes(r), `${name}: ${r}`);
  }
});

test("a call names the called flow's process, which is in the called flow's own file under the same id", () => { /* Run an evening's file: calledElement equals the process id in Seat a party's file */ });

test("every node, line and label of the layout is in the diagram, at its place", () => {
  const g = flowGraphOf(graph, idOf("flow", "Build a change")), l = flowLayoutOf(g), xml = flowFileOf(g, l);
  for (const n of l.nodes) assert.ok(xml.includes(`bpmnElement="${n.key}"`), n.key);
  const first = l.nodes[0];
  assert.ok(xml.includes(`<dc:Bounds x="${first.x}" y="${first.y}" width="${first.w}" height="${first.h}"`));
  assert.equal((xml.match(/<bpmndi:BPMNEdge /g) ?? []).length, l.lines.length);
});

test("the elements are the standard's: a message end, a service task, two exclusive gateways, a call and a timer", () => { /* Build a change and the restaurant's Run an evening, with a timer step added by an edit: each element name and definition child is in the file */ });
test("a name with &, <, >, a double and a single quote is escaped and the tags still balance", () => { /* a step, its question, its lane and an outside party renamed in a parsed graph */ });
test("the file names no version and holds no color, and the same pages give the same file", () => { /* no exporterVersion, no color attribute or namespace; two runs equal; a reversed graph equal */ });

for (const slug of ["build-a-change", "publish-a-release", "credit-a-charge"])
  test(`the example's ${slug} is the file kept beside the tests`, () => { /* compared whole with verify/fixtures/flows/<slug>.bpmn; with UPDATE_FLOW_FILES=1 the test writes the file and passes */ });
```

- [ ] **Step 2: Run them and see them fail, then write `flowFileOf`**

Run: `node --test verify/flow-file.test.mjs`

Expected before: FAIL, `flowFileOf` is not exported.

- [ ] **Step 3: Write the three kept files, read one, and commit**

Run: `UPDATE_FLOW_FILES=1 node --test verify/flow-file.test.mjs && npm run test:flow && npm run typecheck && npm run build && npm run build:check && npm run verify`

Expected: PASS. Read `verify/fixtures/flows/build-a-change.bpmn` from top to bottom against the spec's “The file” before committing it; a kept file nobody read pins a mistake.

Subject: `A flow is written as a file`

### Task 7: The command line writes a flow's file

**Files:**

- Modify: `bin/companygraph.mjs` (the usage text, the `flow` command, the dispatch)
- Modify: `types/bin/*.d.mts` if the build writes any
- Modify: `verify/cli.test.mjs`

**Interfaces:**

- Consumes: `flowGraphOf`, `flowLayoutOf`, `flowFileOf`, `FlowError`; `readInstance` of `lib/history.mjs`, as `seats` and `commits` read an instance.
- Produces: `companygraph flow [<folder>]` with `--name <flow>` and `--out <file>`. In the usage text, one line among the commands, `flow [<folder>]     write one flow of an instance as a BPMN 2.0 file, or list its flows`, and one line among the flags, `flow: --name <flow>  --out <file>`.

Behavior, each with its exit code:

- With `--name`, the flow of that canonical name is written to `--out`, or to the terminal with nothing else beside it; exit 0. With `--out`, one line says what was written and where.
- With no `--name`, the instance's flows are listed by name, one a line, with the number of steps each has; exit 0. An instance that holds none says so; exit 0.
- An instance that does not take the pack is told that it takes no flow pack and how to take it; exit 1.
- A name that is no flow is refused with the names that are; exit 1. A flow the writer refuses is refused with the writer's message; exit 1.
- `--out` without `--name` is refused; exit 1.

- [ ] **Step 1: Write the failing tests, after the tests of `init --pack flow`**

```js
test("flow --name writes a flow's file to the terminal, and --out to a file", () => {
  const root = temp();
  run(["init", root, "--name", "Acme", "--agent", "claude", "--pack", "flow"]);
  writeFlow(root); // three step kinds and one flow of three steps, written by this test's helper
  const out = run(["flow", root, "--name", "Take an order"]);
  assert.ok(out.startsWith('<?xml version="1.0" encoding="UTF-8"?>'));
  assert.match(out, /name="Take an order"/);
  const file = path.join(root, "take-an-order.bpmn");
  assert.match(run(["flow", root, "--name", "Take an order", "--out", file]), /take-an-order\.bpmn/);
  assert.equal(fs.readFileSync(file, "utf8"), out);
});

test("flow with no name lists the flows, and says so where there are none", () => { /* "Take an order" and its three steps in the list; a fresh instance: a sentence, exit 0 */ });
test("flow refuses an instance without the pack, a name that is no flow, a flow with no steps and --out alone, each with exit 1", () => { /* spawnSync, status 1, the sentence in stderr */ });
```

- [ ] **Step 2: Run them and see them fail, then write the command**

Run: `npm run test:cli`

Expected before: FAIL, `flow is no command of this tooling`.

- [ ] **Step 3: Run and commit**

Run: `npm run test:cli && npm run typecheck && npm run build && npm run build:check && npm run verify`

Expected: PASS.

Subject: `The command line writes a flow's file`

### Task 8: The pack's pages say what the tooling writes

**Files:**

- Modify: `packs/flow/README.md`
- Modify: `README.md`
- Modify: `docs/superpowers/specs/2026-12-12-the-flow-pack-design.md` (one line under “Out of scope”)

- [ ] **Step 1: `packs/flow/README.md`**

In “The name and the license”, the sentence that the pack takes less than the smallest sub-class and draws nothing becomes: the pack defines no notation of its own; the tooling writes a flow as a BPMN 2.0 file with its diagram, laid out by the tooling, and what draws that file uses the standard's shapes. The claim stays as it is. After the paragraph on how an instance takes the pack, one sentence names the command, `companygraph flow`, and what it writes. In the mapping table, the row on shapes and positions says that the pages hold none and the tooling's layout gives them when it writes the file. “Left for later” loses nothing and gains: reading a file into pages; positions kept in the pages.

- [ ] **Step 2: Root `README.md`**

In the paragraph on packs, the sentences on `flow` gain one clause: the tooling writes a flow as a BPMN 2.0 file that a modeling tool opens. Where the README lists what the command line does, `flow` joins the list in the form its neighbors have. The mark already carries its symbol at its first use on the page and the legal line once; check that both still hold after the edit.

- [ ] **Step 3: The flow pack's spec**

Under “Out of scope”, after the sentence on a generator, one sentence: decided otherwise on December 12, 2026, in `2026-12-12-a-flow-is-drawn-design.md`. The sentence before it stays as it was decided on its day.

- [ ] **Step 4: Check and commit**

Run: `sh conventions/conventions-format && sh conventions/conventions-check && npm run verify`

Expected: PASS. Then, by reading: the mark is an adjective at every use on the two pages, its symbol stands at the first use of each, the legal line stands once on each, and no page says compliant, conformant, certified or enabled as a claim.

Subject: `The flow pack's pages say what the tooling writes`

### Task 9: The flows are looked at before the release

This task commits nothing. It answers the one thing the invariants cannot: whether the pictures read well.

**Files:**

- Create, outside the repository: a folder under the session's scratch directory holding one page and the files it shows.

- [ ] **Step 1: Write every flow under test to a file**

The example's three flows and the restaurant's three, by `flowFileOf`, and the three flows that fail the pack's checks from Task 4.

- [ ] **Step 2: Draw them with the library that will draw them**

The hand-made page of the design, kept under the main clone's `dist/research/flow-picture-mock/`, already loads bpmn-js's navigated viewer over one file in the family's colors and both themes; its `index.html` and `build/page.mjs` show how. Make a page from it that draws each of the nine files under its name, one below the other, with the theme switch.

- [ ] **Step 3: Look**

Serve the folder on 127.0.0.1, take a screenshot of each picture in both themes with the Playwright the design repository has installed, read every screenshot, and write down per flow: whether the viewer reported a warning on opening the file, and what reads badly, a line that takes a needless detour, a label on a line, a crowded gap. Stop the server by its process id.

- [ ] **Step 4: Report, and fix only what is a defect**

A warning from the viewer is a defect in `flowFileOf` and is fixed in this branch with a test. What reads badly but breaks no invariant goes to the owner as a list with the screenshots, and the owner says which of it is fixed before the release. The page stays served for the owner to look at.

Then open the pull request and stop.
