# The flow pack Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** An instance can take the `flow` pack with `init --pack flow` or `upgrade --pack flow`, write flows, steps, flow data objects and step kinds against four schemas vendored beside core, and be held by the checks the spec lists. The example takes the pack with three flows that pass every one of them.

**Architecture:** A pack is a unit beside core: `PACKS` in `lib/checks.mjs` states its types, and the CLI, `bin/check-instance.mjs` and `verify/check.mjs` loop over it, so a fifth pack is a `PACKS` entry and a `packs/flow/` folder. Every check is stated on a type's row and reads its fields, sections and tokens from there; six keys are new (`path`, `splits`, `single`, `standsOn`, `sends`, `inside`) and one existing key stretches (`gathers` counts a table column as well as a field, within the owner where the type is owned). What a single page says, every enum, every reference, `ref?` staying a string, is held by the grammar already.

**Tech Stack:** Node ES modules with no dependencies, `node --test`, TypeScript only for the JSDoc declarations in `types/`, git.

**Spec:** `docs/superpowers/specs/2026-12-12-the-flow-pack-design.md`

This plan covers meta-model only. An instance taking the pack, and a generator of any kind, are out of scope, as the spec says.

## Global Constraints

- The pack's name is `flow`. Its folder is `packs/flow/`, in an instance `<units>/flow/`, and a manifest lists it as `"packs": ["flow"]` beside any other.
- Four types, exactly: `flow` at `flows/<flow>` owning `step` and `flow-data-object`; `step` at `flows/<flow>/steps`; `flow-data-object` at `flows/<flow>/flow-data-objects`; `step-kind` at `step-kinds`.
- The frontmatter tables, sections tables and column tables of the four schemas are the ones the spec gives in “The flow”, “The step”, “The data object” and “The kind”, field for field, in the spec's order and with the spec's Descriptions. Where the spec gives a Description as running text, the schema writes each enum as R8 reads it: backticked tokens, comma-separated, the last after `or`, then a period, and the rest of the sentence after it.
- The `element` tokens, in this order: `task`, `user-task`, `service-task`, `sub-process`, `call-activity`, `start-event`, `message-start-event`, `timer-start-event`, `intermediate-event`, `message-catch-event`, `message-throw-event`, `timer-catch-event`, `end-event`, `message-end-event`, `terminate-end-event`.
- The token groups the checks read, stated on the rows and never in a check's code: starts are `start-event`, `message-start-event`, `timer-start-event`; ends are `end-event`, `message-end-event`, `terminate-end-event`; a step that may send is `task`, `user-task`, `service-task`, `message-throw-event` or `message-end-event`; one that must send is `message-throw-event` or `message-end-event`; one that receives is `message-start-event` or `message-catch-event`.
- `PACKS.flow` ends this plan as exactly these four rows, built up over Tasks 1 to 8:

  ```js
  { type: "step-kind", folder: "step-kinds", gathers: { by: "step", field: "kind", least: 1 } },
  {
    type: "flow", folder: "flows/<flow>", owns: ["step", "flow-data-object"], single: "Realizes",
    inside: {
      section: "Realizes", type: "Type", entity: "Entity", owner: "Owner", is: "phase",
      lanes: { of: "step", field: "lane", among: ["owner", "escalation-authority", "executed-by", "supported-by", "gate-approvers"], each: "executed-by" },
      produces: { section: "What it produces", column: "Deliverable", of: "step", in: { section: "Data", column: "Data object" }, where: { column: "Access", is: "writes" } },
    },
  },
  {
    type: "step", folder: "flows/<flow>/steps", owner: "flow",
    path: { section: "Leads to", column: "Step", via: "kind", by: "element", starts: ["start-event", "message-start-event", "timer-start-event"], ends: ["end-event", "message-end-event", "terminate-end-event"], closed: ["question", "split"], join: "join" },
    splits: { section: "Leads to", column: "When", question: "question", split: "split" },
    standsOn: [
      { places: [{ field: "calls" }], via: "kind", by: "element", in: ["call-activity"], always: ["call-activity"] },
      { places: [{ section: "Sends" }, { field: "message-to" }], via: "kind", by: "element", in: ["task", "user-task", "service-task", "message-throw-event", "message-end-event"], always: ["message-throw-event", "message-end-event"] },
      { places: [{ field: "message-from" }], via: "kind", by: "element", in: ["message-start-event", "message-catch-event"] },
    ],
    sends: { section: "Sends", type: "Type", entity: "Entity", owner: "Owner", via: "kind", by: "element", lands: ["message-start-event", "message-catch-event"], or: "message-from" },
  },
  { type: "flow-data-object", folder: "flows/<flow>/flow-data-objects", owner: "flow", gathers: { by: "step", section: "Data", column: "Data object", least: 1 } },
  ```

- No check names a type, a field, a section or a token in its code; each reads them from the type's row and cites R16. Each new key is documented on `TypeEntry` in JSDoc, one sentence saying what it holds and which findings are another check's.
- One cause is one finding. A value R4 or R8 already refuses, a `kind` naming nothing, an `element` off the list, a row naming no step, is that check's, and every check of this plan stays silent on the page, or on the flow where the path cannot be read without it.
- No core schema changes; core's `TYPES` array is not edited. R20 holds: the pack's schemas name `source`, `feature`, `phase`, `process`, `seat`, `concept` and their own four types, and nothing from another pack.
- The landscape pack's and core's `gathers` rows behave exactly as before: `npm run test:instance-checks` is the proof and runs in every task.
- The mark. BPMN is written only in `packs/flow/README.md`, `packs/flow/step-schema.md`, `packs/flow/step-kind-schema.md` and the root `README.md`. In each it is an adjective in capitals (a BPMN process, the BPMN specification, the BPMN element), never a noun, a plural or a possessive; it carries ™ at its first use on the page; and the page carries this line once, word for word: `BPMN and Business Process Model and Notation are either registered trademarks or trademarks of Object Management Group, Inc. in the United States and/or other countries.` In a schema the line is the last sentence of `## Purpose`, since the fixed shape has no other place for it. No name of a type, field, file, key, test or check carries the mark, and no example page, fixture or commit message writes it. Nothing says compliant, conformant, certified or enabled; the claim is “based on the BPMN 2.0 specification”.
- No part of the specification is reproduced: no figure, no schema file, no sentence. The two PDFs under the main clone's ignored `dist/research/` are never copied, committed or linked.
- Each schema id is a fresh UUID version 7 from `node bin/companygraph.mjs id`, lowercase. Every new example page gets one the same way; no id is copied.
- `packs/flow/manifest.json` carries the `version` of `core/manifest.json` at the time of the commit, read from that file.
- Test fixtures and example content name no real company, product or person, and nothing from the private sources `LOCAL.md` lists. Fixtures use the restaurant of Task 1. The example's fictional company is Beacon Systems; commit messages do not name it.
- No version bump in this plan. The release, its number and its notes are the owner's.
- Every commit is authored `Implementer <implementer@companygraph.io>`, prose in the git register, ending with a `Verified:` line naming the commands actually run, then `Process: Delivery`, `Phase: Implement`, `Track: Code` and the `Co-Authored-By` line the session gives. After each commit, `git log -1 --format='[%s]'` shows the subject alone.
- `lib/` carries its types as JSDoc and `types/` holds the declarations built from it, committed. A task that changes `TypeEntry` runs `npm run typecheck`, then `npm run build`, and commits `types/` with it; `npm run build:check` confirms.
- Before any `node`, `npm` or `gh` command: `export PATH="/opt/homebrew/bin:$PATH"`.
- Work in a worktree `../meta-model-the-flow-pack-build` on a branch `the-flow-pack-build`, made from `the-flow-pack-plan`, which carries the spec and this plan.
- Every Markdown file written or edited passes `sh conventions/conventions-format` and `sh conventions/conventions-check` before it is committed.

## Calls this plan makes

The spec leaves these open, and each is settled here so that the owner can overrule it before the build:

1. **Three flows in the example, not two.** The spec's cost paragraph puts a feature a system realizes and a data object that realizes a concept on the flow that realizes a phase of the delivery process. The example's features and concepts are all about billing, and a flow about building a change runs on none of them. So the example gets a third flow, a short billing process that is a phase of nothing, which carries both and shows the pack's second use. This plan's branch changes that one sentence of the spec to match.
2. **“A task” that may send a message** is `task`, `user-task` or `service-task`, and not `sub-process` or `call-activity`.
3. **`question` and `split` never stand together** on any step, whatever the number of its rows; the spec says it of a step with more than one.
4. **A flow with no steps holds its data objects to nothing,** as a kind is held to nothing while the instance has no step.
5. **A field or a section stands** where it is written with a value, or holds at least one row under the schema's header.
6. **The two schemas that name a BPMN element carry the mark,** with the legal line as the last sentence of `## Purpose`. The other way is two schemas that say “the standard's element” and leave the mark to the README.

## Review Focus

- A step whose `kind` names nothing, or whose kind carries an `element` off the list, is one finding, R4's or R8's, and no check of the pack adds a second: the flow's path is not judged, and the step is skipped where a check reads its element. Pinned in Task 2.
- Two steps that lead to each other and never to an end are each reported once as reaching no end, and the walk ends. Pinned in Task 2.
- Two flows that each have a step of one name: a `## Leads to` row resolves in the step's own flow, a `## Sends` row by its `Owner`, and a receiving step counts as named only by a row whose `Owner` is its own flow. Pinned in Task 6.
- A flow with no steps passes whole: no start is asked of it, it may be sent to as a flow and called, and a data object in it is held to nothing. Pinned in Tasks 2 and 7.
- A lane that names no seat passes on a flow that realizes a phase, a lane that names a seat the phase does not name fails, and a flow whose `## Realizes` row is a `process` is held to neither lanes nor deliverables. Pinned in Task 8.

---

### Task 1: The pack ships its four schemas, and a small instance written in them passes

**Files:**

- Create: `packs/flow/flow-schema.md`, `packs/flow/step-schema.md`, `packs/flow/flow-data-object-schema.md`, `packs/flow/step-kind-schema.md`
- Create: `packs/flow/manifest.json`, `packs/flow/README.md`
- Modify: `lib/checks.mjs` (`PACKS`: add `flow`, bare rows with the step kind's `gathers` only)
- Create: `verify/flow.test.mjs`
- Modify: `package.json` (`test:instance-checks` gains `verify/flow.test.mjs` directly after `verify/requirements.test.mjs`)

**Interfaces:**

- Produces: `PACKS.flow` as the four rows of Global Constraints without `single`, `inside`, `path`, `splits`, `standsOn`, `sends` and the data object's `gathers`, which Tasks 2 to 8 add.
- Produces, in `verify/flow.test.mjs`: `tree(change)`, `failures(files)`, `edit(path, from, to)` and `only(f, ...words)`, with the bodies `verify/requirements.test.mjs` gives them; `F = "model/flows"`, `K = "model/step-kinds"`; and `step(flowDir, slug)` returning `${F}/${flowDir}/steps/${slug}.md`. Tasks 2 to 8 append tests to this file.

The fixture, a restaurant. The pack's four schemas are read from `packs/flow/` on disk under `meta/flow/`. `source`, `seat`, `feature` and `concept` are bare schemas as `verify/landscape.test.mjs` writes them. `process` and `phase` are slim schemas written in the test: `process` with no fields, `phase` with `**Owner:** process`, the fields `owner` and `escalation-authority` (`ref → seat`), `executed-by`, `supported-by` and `gate-approvers` (`array of ref → seat`), and a table section `## What it produces` with the columns `Deliverable` and `Description`, both `Yes`, `string`. Every page is rendered one field per line in schema order and with pipe tables of single spaces, so that the edits below find their text.

| Page | What it holds |
| --- | --- |
| `model/sources/local.md` | `Local` |
| `model/seats/host.md`, `cook.md`, `dishwasher.md` | `Host`, `Cook`, `Dishwasher` |
| `model/features/table-booking.md` | `Table booking` |
| `model/concepts/booking.md` | `Booking` |
| `model/processes/service/service.md` | `Service` |
| `model/processes/service/phases/seating.md` | `Seating`: `owner: Host`, `escalation-authority: Host`, `executed-by` Host, `supported-by` Cook, `gate-approvers` Host; produces `Seated party` |
| `${K}/task.md`, `call.md`, `start.md`, `message-start.md`, `message-throw.md`, `end.md`, `message-end.md` | `Task` (`task`), `Call` (`call-activity`), `Start` (`start-event`), `Message start` (`message-start-event`), `Message throw` (`message-throw-event`), `End` (`end-event`), `Message end` (`message-end-event`) |
| `${F}/seat-a-party/seat-a-party.md` | `Seat a party`: `features` Table booking; `## Realizes` row `phase`, `Seating`, `Service` |
| `${F}/seat-a-party/flow-data-objects/booking-list.md`, `seated-party.md` | `Booking list` with `realizes: Booking`; `Seated party` |
| `${F}/cook-an-order/cook-an-order.md` | `Cook an order`, no `## Realizes` |
| `${F}/run-an-evening/run-an-evening.md` | `Run an evening`: `## Realizes` row `process`, `Service`, blank owner |
| `${F}/supplier/supplier.md` | `Supplier`, no steps |

| Flow | Step | `kind` | `lane` | Other fields | `## Leads to` | `## Data`, `## Sends` |
| --- | --- | --- | --- | --- | --- | --- |
| Seat a party | Party arrived | Start | | | Check the booking | |
| Seat a party | Check the booking | Task | Host | `question: Booking found?` | Show the party to the table, `yes`; Offer a free table, `no` | Data: Booking list, `reads` |
| Seat a party | Offer a free table | Task | Host | | Show the party to the table | |
| Seat a party | Show the party to the table | Task | Host | `split: parallel` | Hand out the menus; Tell the kitchen | Data: Seated party, `writes` |
| Seat a party | Hand out the menus | Task | Host | | Party seated | |
| Seat a party | Tell the kitchen | Message throw | Table tablet | | Party seated | Sends: `step`, Order announced, Cook an order |
| Seat a party | Party seated | End | | `join: parallel` | | |
| Cook an order | Order announced | Message start | | | Cook the dishes | |
| Cook an order | Cook the dishes | Task | Cook | | Dishes served | |
| Cook an order | Dishes served | Message end | | `message-to: Guest` | | |
| Run an evening | Doors opened | Start | | | Seating | |
| Run an evening | Seating | Call | | `calls: Seat a party` | Doors closed | |
| Run an evening | Doors closed | End | | | | |

- [ ] **Step 1: Write the failing tests**

```js
test("a small instance written in the pack passes: two messages, a call, a flow with no steps and a lane that is no seat", () => {
  assert.deepEqual(failures(tree()), []);
});

test("a lane that names no seat stays a string, and a misspelled seat does too", () => {
  assert.deepEqual(failures(tree(edit(step("cook-an-order", "cook-the-dishes"), "lane: Cook", "lane: Cok"))), []);
});

test("what one page says is the grammar's: each of these is one finding under the rule named", () => {
  const cases = [
    [`${K}/task.md`, "element: task", "element: gateway", "(R8)"],
    [step("seat-a-party", "party-seated"), "join: parallel", "join: exclusive", "(R8)"],
    [step("seat-a-party", "check-the-booking"), "| Booking list | reads |", "| Booking list | updates |", "(R8)"],
    [step("seat-a-party", "tell-the-kitchen"), "| step | Order announced | Cook an order |", "| gateway | Order announced | Cook an order |", "(R8)"],
    [step("seat-a-party", "tell-the-kitchen"), "| step | Order announced | Cook an order |", "| step | Order announced | Wash up |", "(R4)"],
    [step("run-an-evening", "seating"), "calls: Seat a party", "calls: Seat a guest", "(R4)"],
    [`${F}/seat-a-party/seat-a-party.md`, "| phase | Seating | Service |", "| phase | Seating | |", "(R4)"],
    [`${F}/seat-a-party/flow-data-objects/booking-list.md`, "realizes: Booking", "realizes: Reservation", "(R4)"],
    [step("seat-a-party", "hand-out-the-menus"), "| Party seated |", "| Dishes served |", "(R5)"],
  ];
  for (const [path, from, to, rule] of cases) {
    const f = failures(tree(edit(path, from, to)));
    assert.equal(f.length, 1, `${to}\n${f.join("\n")}`);
    assert.ok(f[0].includes(rule), f[0]);
  }
});

test("a kind no step names fails once, as vocabulary nobody uses", () => {
  const f = failures(tree((m) => m.set(`${K}/timer.md`, kind("Timer", "timer-catch-event"))));
  assert.equal(only(f, "timer.md", "gathers at least 1").length, 1, f.join("\n"));
  assert.equal(f.length, 1);
});
```

`kind(h1, element)` is the fixture's renderer of a step kind page. Where a later task makes one of these edits fail a second check, that task changes the case, never the rule that one cause is one finding.

- [ ] **Step 2: Run them and see them fail**

Run: `node --test verify/flow.test.mjs`

Expected: FAIL, the schemas under `packs/flow/` cannot be read.

- [ ] **Step 3: Write the four schemas, the manifest and the `PACKS` entry**

Each schema follows the fixed shape `verify` holds: an `id` in frontmatter, `# <Title> Schema`, `> Required structure for <noun> files.`, the `**Owner:** flow` line on `step` and `flow-data-object`, then `## File Location`, `## Frontmatter`, `## Sections`, `## Purpose` and `## Writing rules`, in that order. `## File Location` gives the path and one paragraph on why the type is a folder, a file in its owner or a file in the container, as `packs/software/concept-design-schema.md` and `packs/landscape/system-kind-schema.md` do. Tables, Purpose and writing rules come from the spec's section on the type. Every table section gets its column table under the caption R9 fixes, and `## References` is `What`, `URL` on all four. `## Purpose` is one paragraph. The mark follows Global Constraints.

- [ ] **Step 4: Write `packs/flow/README.md`**

In the order `packs/landscape/README.md` uses: the title `# CompanyGraph — the flow pack`; a tagline saying it is vocabulary for a company that describes its processes step by step, based on the BPMN™ 2.0 specification, level 1; how an instance takes it; the table of the four types with `What it is` and `Owned by`; two paragraphs from the spec's “Levels and edges” on how the types hang together and how a flow meets a system and a use case through core's feature; `## Sources`, a table with the specification at `https://www.omg.org/spec/BPMN/2.0.2/` and the two best-practice pages the spec links; `## The name and the license`, from the spec's “The name and the claim”, with the legal line; `## Mapping to the BPMN 2.0 specification`, the spec's table row for row; `## Where it departs from its sources`, the spec's ten; `## What the checks hold`, one line per check of the spec's list and the norm issue 385 holds open; `## Left for later`, from the spec's “What was left out”.

- [ ] **Step 5: Run the tests and the repository's own suite**

Run: `node --test verify/flow.test.mjs && npm run verify && npm run test:instance-checks && npm run test:rules`

Expected: PASS. `verify` holds the four schemas to the fixed shape and the manifest to core's version; `test:rules` holds that the new test file runs.

- [ ] **Step 6: Format, check and commit**

Run: `sh conventions/conventions-format && sh conventions/conventions-check`

Subject: `The flow pack ships its four types`

### Task 2: A flow that has steps runs from a start to an end

**Files:**

- Modify: `lib/checks.mjs` (`TypeEntry`: `path`; two helpers and one check inside `instanceChecks`; `PACKS.flow` step row gains `path`)
- Modify: `types/lib/checks.d.mts` (built)
- Test: `verify/flow.test.mjs`

**Interfaces:**

- Produces, inside `instanceChecks`, for Tasks 3, 5, 6 and 8:
  - `carriedOf(type: string, via: string, by: string): (path: string, text: string) => string | null`. The token the entity a page's `via` field names carries in its enum field `by`; `null` where the field names nothing or the token is none its schema declares.
  - `ownedBy(type: string): Map<string, { owner: { path: string, name: string | null }, pages: { path: string, text: string, name: string | null }[] }>`. The pages of an owned type grouped by their owner's folder, with the owner's own page; an owner with no page of the type is present with an empty list.
  - `pathsOf(t: TypeEntry & { path: object }): { owner, whole: boolean, steps: Map<string, { path: string, text: string, element: string | null, next: string[] }> }[]`. One entry per owner: its pages by H1, each with its element and the names its `section` table gives in `column` that are pages of the same owner. `whole` is false where a page's element is unknown or a row names no page of the owner, which are R4's, R5's or R8's findings.

- [ ] **Step 1: Write the failing tests**

```js
test("a flow whose steps name no start fails once on the flow, and no step is reported unreached", () => {
  const f = failures(tree(edit(step("cook-an-order", "order-announced"), "kind: Message start", "kind: Task")));
  assert.equal(only(f, "cook-an-order.md", "no start").length, 1, f.join("\n"));
  assert.equal(only(f, "is reached from no start").length, 0);
});

test("a flow whose steps name no end fails once on the flow", () => {
  const f = failures(tree(edit(step("run-an-evening", "doors-closed"), "kind: End", "kind: Task")));
  assert.equal(only(f, "run-an-evening.md", "no end").length, 1, f.join("\n"));
  assert.equal(only(f, "reaches no end").length, 0);
});

test("a step no path reaches from a start fails, naming the step", () => {
  const f = failures(tree(edit(step("seat-a-party", "check-the-booking"), "| Offer a free table | no |\n", "")));
  assert.equal(only(f, "offer-a-free-table.md", "is reached from no start").length, 1, f.join("\n"));
});

test("two steps that lead only to each other each reach no end, once", () => {
  const f = failures(tree((m) => {
    edit(step("seat-a-party", "hand-out-the-menus"), "| Party seated |", "| Offer a free table |")(m);
    edit(step("seat-a-party", "offer-a-free-table"), "| Show the party to the table |", "| Hand out the menus |")(m);
    return m;
  }));
  assert.equal(only(f, "reaches no end").length, 2, f.join("\n"));
});

test("a kind that names nothing is R4's alone, and the flow's path waits on it", () => {
  const f = failures(tree(edit(step("cook-an-order", "cook-the-dishes"), "kind: Task", "kind: Tusk")));
  assert.equal(f.length, 1, f.join("\n"));
  assert.ok(f[0].includes("(R4)"));
});

test("a flow with no steps is asked for no start and no end", () => {
  assert.equal(only(failures(tree()), "supplier").length, 0);
});
```

The third test's edit leaves `Check the booking` with a `question` and one row, which Task 4 must leave passing.

- [ ] **Step 2: Run them and see them fail**

Run: `node --test verify/flow.test.mjs`

Expected: the five new tests that expect a finding FAIL with a count of 0.

- [ ] **Step 3: Add `path` to `TypeEntry`, the three helpers, and the check `a flow runs from a start to an end`**

```js
/** @property {{ section: string, column: string, via: string, by: string, starts: string[], ends: string[], closed: string[], join: string }} [path] */
```

The check reads every type with `path`. For each owner with at least one page, and only where its entry is `whole`: no page whose element is in `starts` is one finding on the owner's page, `its steps name no start; a flow that has steps begins at a start (R16)`; no page in `ends` likewise, `its steps name no end; a flow that has steps finishes at an end (R16)`. Where there is a start, each page no walk along `next` reaches from one is `is reached from no start along "## <section>" (R16)`; where there is an end, each page from which no walk reaches one is `reaches no end along "## <section>" (R16)`. Both walks keep a visited set.

- [ ] **Step 4: Run, build the types, and commit**

Run: `node --test verify/flow.test.mjs && npm run test:instance-checks && npm run typecheck && npm run build && npm run build:check`

Expected: PASS.

Subject: `A flow that has steps runs from a start to an end`

### Task 3: Nothing leads to a start, an end leads nowhere, and a join stands where paths meet

**Files:**

- Modify: `lib/checks.mjs` (one check reading `path.closed` and `path.join`)
- Test: `verify/flow.test.mjs`

**Interfaces:**

- Consumes: `pathsOf` from Task 2.

- [ ] **Step 1: Write the failing tests**

```js
test("a row that leads to a start fails on the page that carries it", () => {
  const f = failures(tree(edit(step("cook-an-order", "cook-the-dishes"), "| Dishes served | |", "| Dishes served | |\n| Order announced | |")));
  assert.equal(only(f, "cook-the-dishes.md", "Order announced", "nothing leads to a start").length, 1, f.join("\n"));
});

test("an end that leads on, asks a question or splits fails for each", () => {
  const f = failures(tree(edit(step("run-an-evening", "doors-closed"), "kind: End", "kind: End\nquestion: Anyone left?\nsplit: parallel")));
  assert.equal(only(f, "doors-closed.md", "an end leads nowhere").length, 2, f.join("\n"));
  const g = failures(tree((m) => m.set(step("run-an-evening", "doors-closed"), `${m.get(step("run-an-evening", "doors-closed"))}\n## Leads to\n\n| Step | When |\n| --- | --- |\n| Seating | |\n`)));
  assert.equal(only(g, "doors-closed.md", "an end leads nowhere").length, 1, g.join("\n"));
});

test("a join on a step that one step leads to fails", () => {
  const f = failures(tree(edit(step("cook-an-order", "cook-the-dishes"), "lane: Cook", "lane: Cook\njoin: parallel")));
  assert.equal(only(f, "cook-the-dishes.md", "`join`", "more than one").length, 1, f.join("\n"));
});
```

The first test's edit leaves a step with two rows and neither a question nor a split, and the second's first edit puts `question` and `split` on one step; both are Task 4's findings, and `only` keeps the count to this check's.

- [ ] **Step 2: Run them and see them fail**

Run: `node --test verify/flow.test.mjs`

Expected: the three new tests FAIL with a count of 0.

- [ ] **Step 3: Add the check `a start is led to by nothing, an end leads nowhere, and a join stands where paths meet`**

It reads the same `path` key, and judges a page only where its own element is known. A `next` name that is a start: `a "## <section>" row names "<name>", a start; nothing leads to a start (R16)`. An end with rows in `section`, or with a field of `closed` written: one finding for each, `is an end and carries <"## section" | \`field\`>; an end leads nowhere (R16)`. A page with `join` written that fewer than two distinct pages lead to: `carries \`<join>\`, and <n> step leads to it; a join stands where more than one step leads in (R16)`.

- [ ] **Step 4: Run and commit**

Run: `node --test verify/flow.test.mjs && npm run test:instance-checks`

Expected: PASS.

Subject: `Nothing leads to a start, and an end leads nowhere`

### Task 4: A split says its question or that every path is taken, and a flow is the inside of one thing

**Files:**

- Modify: `lib/checks.mjs` (`TypeEntry`: `splits`, `single`; two checks; the step row gains `splits`, the flow row `single`)
- Modify: `types/lib/checks.d.mts` (built)
- Test: `verify/flow.test.mjs`

- [ ] **Step 1: Write the failing tests**

```js
const CHECK = step("seat-a-party", "check-the-booking"), SHOW = step("seat-a-party", "show-the-party-to-the-table");

test("a step that leads to two steps and says neither a question nor a split fails", () => {
  const f = failures(tree(edit(SHOW, "split: parallel\n", "")));
  assert.equal(only(f, "show-the-party-to-the-table.md", "neither").length, 1, f.join("\n"));
});

test("a question and a split on one step fail, whatever its rows", () => {
  const f = failures(tree(edit(CHECK, "question: Booking found?", "question: Booking found?\nsplit: parallel")));
  assert.equal(only(f, "check-the-booking.md", "`question` and `split`").length, 1, f.join("\n"));
});

test("with a question, a row without an answer fails, and so do two rows with one answer", () => {
  const a = failures(tree(edit(CHECK, "| Offer a free table | no |", "| Offer a free table | |")));
  assert.equal(only(a, "check-the-booking.md", "carries no `When`").length, 1, a.join("\n"));
  const b = failures(tree(edit(CHECK, "| Offer a free table | no |", "| Offer a free table | yes |")));
  assert.equal(only(b, "check-the-booking.md", '"yes"', "twice").length, 1, b.join("\n"));
});

test("without a question, a row that carries an answer fails", () => {
  const f = failures(tree(edit(SHOW, "| Tell the kitchen | |", "| Tell the kitchen | always |")));
  assert.equal(only(f, "show-the-party-to-the-table.md", "no `question`").length, 1, f.join("\n"));
});

test("a flow that names two things it is the inside of fails once", () => {
  const f = failures(tree(edit(`${F}/seat-a-party/seat-a-party.md`, "| phase | Seating | Service |", "| phase | Seating | Service |\n| process | Service | |")));
  assert.equal(only(f, "seat-a-party.md", "## Realizes", "one at most").length, 1, f.join("\n"));
  assert.equal(f.length, 1);
});
```

- [ ] **Step 2: Run them and see them fail**

Run: `node --test verify/flow.test.mjs`

Expected: the five new tests FAIL with a count of 0.

- [ ] **Step 3: Add the two keys and the two checks**

```js
/** @property {{ section: string, column: string, question: string, split: string }} [splits] */
/** @property {string} [single] */
```

`a split says its question, or that every path is taken` reads one page at a time through `schemaTableOf`, so a table off the schema's header is the column check's. Its findings: more than one row and neither field, `leads to <n> steps and says neither \`<question>\` nor \`<split>\` (R16)`; both fields written, `carries \`<question>\` and \`<split>\`; a path splits on a question or is taken whole (R16)`; with `question`, each row whose `column` is blank, `a "## <section>" row to "<name>" carries no \`<column>\`, and the step asks \`<question>\` (R16)`, and each answer written on more than one row, once, `answers "<value>" twice (R16)`; without `question`, each row with a `column`, `a "## <section>" row carries \`<column>\` "<value>", and the step asks no \`<question>\` (R16)`.

`a section that names one thing holds one row` reads `single`: `"## <section>" holds <n> rows; it holds one at most (R16)`.

- [ ] **Step 4: Run, build the types, and commit**

Run: `node --test verify/flow.test.mjs && npm run test:instance-checks && npm run typecheck && npm run build && npm run build:check`

Expected: PASS.

Subject: `A split says its question, or that every path is taken`

### Task 5: A field stands only on a step whose kind allows it

**Files:**

- Modify: `lib/checks.mjs` (`TypeEntry`: `standsOn`; one check; the step row gains `standsOn`)
- Modify: `types/lib/checks.d.mts` (built)
- Test: `verify/flow.test.mjs`

**Interfaces:**

- Consumes: `carriedOf` from Task 2.

- [ ] **Step 1: Write the failing tests**

```js
test("calls on a step that is no call fails, and a call without calls fails", () => {
  const a = failures(tree(edit(step("cook-an-order", "cook-the-dishes"), "lane: Cook", "lane: Cook\ncalls: Seat a party")));
  assert.equal(only(a, "cook-the-dishes.md", "`calls`", "stands only on").length, 1, a.join("\n"));
  const b = failures(tree(edit(step("run-an-evening", "seating"), "calls: Seat a party\n", "")));
  assert.equal(only(b, "seating.md", "call-activity", "carries none of").length, 1, b.join("\n"));
});

test("a start that sends, and a task that says who its message is from, each fail", () => {
  const a = failures(tree(edit(step("run-an-evening", "doors-opened"), "kind: Start", "kind: Start\nmessage-to: Guest")));
  assert.equal(only(a, "doors-opened.md", "`message-to`", "stands only on").length, 1, a.join("\n"));
  const b = failures(tree(edit(step("cook-an-order", "cook-the-dishes"), "lane: Cook", "lane: Cook\nmessage-from: Guest")));
  assert.equal(only(b, "cook-the-dishes.md", "`message-from`", "stands only on").length, 1, b.join("\n"));
});

test("a message end that names nobody it sends to fails, and a task may send or not", () => {
  const f = failures(tree(edit(step("cook-an-order", "dishes-served"), "message-to: Guest\n", "")));
  assert.equal(only(f, "dishes-served.md", "carries none of").length, 1, f.join("\n"));
  assert.deepEqual(failures(tree(edit(step("cook-an-order", "cook-the-dishes"), "lane: Cook", "lane: Cook\nmessage-to: Guest"))), []);
});
```

- [ ] **Step 2: Run them and see them fail**

Run: `node --test verify/flow.test.mjs`

Expected: the three new tests FAIL with a count of 0.

- [ ] **Step 3: Add `standsOn` and the check `a field or a section stands only where the page's kind allows it`**

```js
/** @property {{ places: ({ field: string } | { section: string })[], via: string, by: string, in: string[], always?: string[] }[]} [standsOn] */
```

For each entry and each page whose `carriedOf` token is known: a place that stands on a page whose token is not in `in` is one finding per place, `carries <\`field\` | "## section">, and its <via> "<name>" is a <token>; it stands only on <in, comma-separated> (R16)`; a page whose token is in `always` and on which no place stands, `its <via> "<name>" is a <token>, and it carries none of <places>; such a step carries at least one (R16)`. A field stands where it is written with a value; a section where `schemaTableOf` reads at least one row.

- [ ] **Step 4: Run, build the types, and commit**

Run: `node --test verify/flow.test.mjs && npm run test:instance-checks && npm run typecheck && npm run build && npm run build:check`

Expected: PASS.

Subject: `A field stands only on a step whose kind allows it`

### Task 6: A message goes to another flow and lands on a step that receives

**Files:**

- Modify: `lib/checks.mjs` (`TypeEntry`: `sends`; one check; the step row gains `sends`)
- Modify: `types/lib/checks.d.mts` (built)
- Test: `verify/flow.test.mjs`

**Interfaces:**

- Consumes: `carriedOf` and `ownedBy` from Task 2.

- [ ] **Step 1: Write the failing tests**

```js
const TELL = step("seat-a-party", "tell-the-kitchen"), ROW = "| step | Order announced | Cook an order |";

test("a message to a step of the sender's own flow fails, and so does one to its own flow", () => {
  const a = failures(tree(edit(TELL, ROW, "| step | Party seated | Seat a party |")));
  assert.equal(only(a, "tell-the-kitchen.md", "its own flow").length, 1, a.join("\n"));
  const b = failures(tree(edit(TELL, ROW, "| flow | Seat a party | |")));
  assert.equal(only(b, "tell-the-kitchen.md", "its own flow").length, 1, b.join("\n"));
});

test("a message that lands on a task fails, naming what it may land on", () => {
  const f = failures(tree(edit(TELL, ROW, "| step | Cook the dishes | Cook an order |")));
  assert.equal(only(f, "tell-the-kitchen.md", "Cook the dishes", "message-start-event").length, 1, f.join("\n"));
});

test("a message to a flow with no steps passes", () => {
  const f = failures(tree(edit(TELL, ROW, `${ROW}\n| flow | Supplier | |`)));
  assert.deepEqual(f, []);
});

test("a receiving step that nobody sends to and that names no sender fails, and naming one in words passes", () => {
  const f = failures(tree(edit(TELL, ROW, "| flow | Supplier | |")));
  assert.equal(only(f, "order-announced.md", "nobody sends").length, 1, f.join("\n"));
  const g = failures(tree((m) => {
    edit(TELL, ROW, "| flow | Supplier | |")(m);
    edit(step("cook-an-order", "order-announced"), "kind: Message start", "kind: Message start\nmessage-from: Table tablet")(m);
    return m;
  }));
  assert.deepEqual(g, []);
});

test("a step named like a receiving step of another flow does not count as that one", () => {
  const f = failures(tree((m) => {
    m.set(step("run-an-evening", "order-announced"), m.get(step("cook-an-order", "order-announced")).replace("| Cook the dishes |", "| Seating |"));
    return m;
  }));
  assert.equal(only(f, "run-an-evening/steps/order-announced.md", "nobody sends").length, 1, f.join("\n"));
  assert.equal(only(f, "cook-an-order/steps/order-announced.md").length, 0);
});
```

- [ ] **Step 2: Run them and see them fail**

Run: `node --test verify/flow.test.mjs`

Expected: the four tests that expect a finding FAIL with a count of 0.

- [ ] **Step 3: Add `sends` and the check `a message goes to another flow and lands on a step that receives`**

```js
/** @property {{ section: string, type: string, entity: string, owner: string, via: string, by: string, lands: string[], or: string }} [sends] */
```

It reads each page's `section` table through `schemaTableOf`. A row whose `type` cell is the page's own type is resolved by its `owner` and `entity` cells among `ownedBy`; one whose `type` is the owner's type by its `entity`. A row that resolves to nothing, or whose `type` is neither, is R4's or R8's and is skipped. A row naming the page's own owner, or a page of it, is this finding and is read no further: `a "## <section>" row names "<entity>", of its own <owner type>; a message goes from one <owner type> to another (R16)`. A row naming a page whose token is known and not in `lands`: `a "## <section>" row names "<entity>" of "<owner>", a <token>; a message lands on <lands, joined with " or "> (R16)`. Then every page whose token is in `lands`, that leaves `or` unwritten and that no row names: `receives a message nobody sends: it carries no \`<or>\`, and no "## <section>" row names it (R16)`. For this last finding a row that resolved to nothing counts as naming every page whose name is its `entity` cell, so a misspelled owner stays one finding.

- [ ] **Step 4: Run, build the types, and commit**

Run: `node --test verify/flow.test.mjs && npm run test:instance-checks && npm run typecheck && npm run build && npm run build:check`

Expected: PASS.

Subject: `A message lands on a step that receives it`

### Task 7: A flow data object is read or written by a step of its flow

**Files:**

- Modify: `lib/checks.mjs` (`TypeEntry.gathers` and the check `an entity that gathers others gathers enough of them`; the data object's row gains `gathers`)
- Modify: `types/lib/checks.d.mts` (built)
- Test: `verify/flow.test.mjs`

**Interfaces:**

- Consumes: `ownedBy` from Task 2.

- [ ] **Step 1: Write the failing tests**

```js
test("a data object no step of its flow reads or writes fails once", () => {
  const f = failures(tree(edit(step("seat-a-party", "check-the-booking"), "\n## Data\n\n| Data object | Access |\n| --- | --- |\n| Booking list | reads |\n", "")));
  assert.equal(only(f, "booking-list.md", "gathers at least 1").length, 1, f.join("\n"));
});

test("a data object of one flow is not counted for a step of another that names its like", () => {
  const f = failures(tree((m) => m.set(`${F}/cook-an-order/flow-data-objects/seated-party.md`, m.get(`${F}/seat-a-party/flow-data-objects/seated-party.md`))));
  assert.equal(only(f, "cook-an-order/flow-data-objects/seated-party.md", "gathers at least 1").length, 1, f.join("\n"));
});

test("a data object in a flow with no steps is held to nothing", () => {
  const f = failures(tree((m) => m.set(`${F}/supplier/flow-data-objects/price-list.md`, m.get(`${F}/seat-a-party/flow-data-objects/seated-party.md`).replace("# Seated party", "# Price list"))));
  assert.deepEqual(f, []);
});
```

- [ ] **Step 2: Run them and see them fail**

Run: `node --test verify/flow.test.mjs`

Expected: the first two FAIL with a count of 0.

- [ ] **Step 3: Stretch `gathers`**

```js
/** @property {{ by: string, field: string, least: number } | { by: string, section: string, column: string, least: number }} [gathers] */
```

With `section` and `column`, what is counted is the pages of `by` whose table names the entity in that column, a page once however many rows. Where the gathering type is owned, only pages of `by` under the same owner count, and an owner with fewer than `least` pages of `by` holds its entities to nothing. The finding names the place as it is written, `` `field` `` or `` `column` in "## section" ``, and is otherwise the sentence the check gives today. The JSDoc sentence says both.

- [ ] **Step 4: Run, build the types, and commit**

Run: `node --test verify/flow.test.mjs && npm run test:instance-checks && npm run typecheck && npm run build && npm run build:check`

Expected: PASS, with `verify/landscape.test.mjs`, `verify/product-kind.test.mjs` and `verify/question-kind.test.mjs` unchanged.

Subject: `A flow data object is read or written by a step of its flow`

### Task 8: A flow that realizes a phase is held against it

**Files:**

- Modify: `lib/checks.mjs` (`TypeEntry`: `inside`; one check; the flow row gains `inside`)
- Modify: `types/lib/checks.d.mts` (built)
- Test: `verify/flow.test.mjs`

**Interfaces:**

- Consumes: `ownedBy` from Task 2.

- [ ] **Step 1: Write the failing tests**

```js
const SEATING = "model/processes/service/phases/seating.md";

test("a lane that is a seat the phase does not name fails on the step", () => {
  const f = failures(tree(edit(step("seat-a-party", "hand-out-the-menus"), "lane: Host", "lane: Dishwasher")));
  assert.equal(only(f, "hand-out-the-menus.md", "Dishwasher", "Seating").length, 1, f.join("\n"));
});

test("a lane that is a seat the phase names as support passes, and a lane that is no seat passes", () => {
  assert.deepEqual(failures(tree(edit(step("seat-a-party", "hand-out-the-menus"), "lane: Host", "lane: Cook"))), []);
  assert.deepEqual(failures(tree(edit(step("seat-a-party", "hand-out-the-menus"), "lane: Host", "lane: Waiter"))), []);
});

test("a seat the phase is executed by that is no step's lane fails on the flow", () => {
  const f = failures(tree(edit(SEATING, "executed-by:\n  - Host", "executed-by:\n  - Host\n  - Cook")));
  assert.equal(only(f, "seat-a-party.md", "Cook", "executed-by").length, 1, f.join("\n"));
});

test("a deliverable of the phase that no step writes fails on the flow, whether the object is missing or only read", () => {
  const a = failures(tree(edit(SEATING, "| Seated party |", "| Seated guests |")));
  assert.equal(only(a, "seat-a-party.md", "Seated guests", "produces").length, 1, a.join("\n"));
  const b = failures(tree(edit(step("seat-a-party", "show-the-party-to-the-table"), "| Seated party | writes |", "| Seated party | reads |")));
  assert.equal(only(b, "seat-a-party.md", "Seated party", "produces").length, 1, b.join("\n"));
});

test("a flow that realizes a whole process is held to neither", () => {
  const f = failures(tree(edit(step("run-an-evening", "seating"), "kind: Call", "kind: Call\nlane: Dishwasher")));
  assert.deepEqual(f, []);
});
```

- [ ] **Step 2: Run them and see them fail**

Run: `node --test verify/flow.test.mjs`

Expected: the three tests that expect a finding FAIL with a count of 0.

- [ ] **Step 3: Add `inside` and the check `a page that is the inside of another agrees with it`**

```js
/**
 * @property {{ section: string, type: string, entity: string, owner: string, is: string,
 *   lanes: { of: string, field: string, among: string[], each: string },
 *   produces: { section: string, column: string, of: string, in: { section: string, column: string }, where: { column: string, is: string } } }} [inside]
 */
```

A page is judged where its `section` table holds exactly one row whose `type` cell is `is` and whose entity resolves, by `owner` where that type is owned; anything else is `single`'s, R4's or R8's, or no claim at all. The seat type is the one the `lanes.field` of `lanes.of` declares. For each page of `lanes.of` under the judged page whose `lanes.field` names an entity of that type, not found in any of the `among` fields of the entity realized: on that page, `` `<field>` names the <seat type> "<name>", which <is> "<entity>" names in none of <among>; the <lanes.of> of a <type> that realizes a <is> are done by its seats (R16)``. For each value of `each` on the entity realized that is no such page's `lanes.field`: on the judged page, `realizes <is> "<entity>", whose \`<each>\` names "<name>", and no <lanes.of> has it as its \`<field>\` (R16)`. For each cell of `produces.column` in the realized entity's `produces.section`: unless a page of `produces.of` under the judged page names it in `produces.in` on a row whose `where.column` is `where.is`, on the judged page, `realizes <is> "<entity>", which produces "<cell>", and no <produces.of> <where.is> a <target type> of that name (R16)`, the target type read from the column's declaration.

- [ ] **Step 4: Run, build the types, and commit**

Run: `node --test verify/flow.test.mjs && npm run test:instance-checks && npm run typecheck && npm run build && npm run build:check`

Expected: PASS.

Subject: `A flow that realizes a phase is held against it`

### Task 9: The example describes how a change is built, released and a charge credited

**Files:**

- Modify: `verify/example.mjs` (`EXAMPLE_PACKS` gains `"flow"`)
- Create: `example/model/step-kinds/README.md` and six kinds
- Create: `example/model/flows/README.md` and three flow folders, each with its flow page, `steps/` and `flow-data-objects/`
- Modify: `example/model/README.md`

**Interfaces:**

- Consumes: every check of Tasks 1 to 8, through `npm run verify`.

The two folder READMEs are the ones `init --pack flow` writes into a scratch folder, copied. Every page has `source: Local` and a fresh id. Names follow the step schema's writing rules, and every tagline is one sentence under them. No page writes the mark.

| Step kind | `element` | `> [Summary]` |
| --- | --- | --- |
| Task | `task` | Work a person does in one sitting. |
| Automated step | `service-task` | Work a system does with nobody at the keyboard. |
| Start | `start-event` | What sets a flow going, where no message does. |
| Message received | `message-start-event` | A message from another party that sets a flow going. |
| End | `end-event` | Where a flow has done what it was started for. |
| Message sent | `message-end-event` | Where a flow ends by telling another party what came of it. |

| Flow | Frontmatter and `## Realizes` | Tagline |
| --- | --- | --- |
| Build a change | `## Realizes`: `phase`, `Build`, `Delivery` | Starts when a specification is approved and ends when the reviewed change and its draft page are handed to release. |
| Publish a release | `## Realizes`: `phase`, `Release`, `Delivery` | Starts when a reviewed change is handed over and ends when it runs for users and its page is live. |
| Credit a charge | `features`: Credit notes; no `## Realizes` | Starts when a customer disputes a charge and ends when they hold a credit note or the reason there is none. |

| Flow | Step | `kind` | `lane` | Other fields | `## Leads to` | `## Data`, `## Sends` |
| --- | --- | --- | --- | --- | --- | --- |
| Build a change | Specification approved | Start | | | Write the change | |
| Build a change | Write the change | Task | Backend Engineer | | Run the suite | Specification, `reads`; Reviewed change, `writes` |
| Build a change | Run the suite | Automated step | Build server | | Review the change | Reviewed change, `reads` |
| Build a change | Review the change | Task | Reviewer | `question: Change accepted?` | Write the draft page, `yes`; Fix the findings, `no` | Reviewed change, `reads`; Review findings, `writes` |
| Build a change | Fix the findings | Task | Backend Engineer | | Run the suite | Review findings, `reads`; Reviewed change, `reads` and `writes` |
| Build a change | Write the draft page | Task | Backend Engineer | | Read the draft page | Specification, `reads`; Draft page, `writes` |
| Build a change | Read the draft page | Task | Reviewer | | Change handed to release | Draft page, `reads` |
| Build a change | Change handed to release | Message sent | | | | Sends: `step`, Release requested, Publish a release |
| Publish a release | Release requested | Message received | | | Merge and tag the release | |
| Publish a release | Merge and tag the release | Task | Reviewer | | Publish the page | Released change, `writes` |
| Publish a release | Publish the page | Task | Backend Engineer | | Watch the release | Published page, `writes` |
| Publish a release | Watch the release | Task | Reviewer | | Change released | Released change, `reads` |
| Publish a release | Change released | End | | | | |
| Credit a charge | Credit requested | Message received | | `message-from: Customer` | Check the charge | |
| Credit a charge | Check the charge | Task | Billing desk | `question: Charge wrong?` | Issue the credit note, `yes`; Request declined, `no` | Disputed invoice, `reads` |
| Credit a charge | Issue the credit note | Task | Billing desk | | Credit note sent | Disputed invoice, `reads`; Credit note, `writes` |
| Credit a charge | Credit note sent | Message sent | | `message-to: Customer` | | |
| Credit a charge | Request declined | Message sent | | `message-to: Customer` | | |

| Flow | Flow data object | `realizes` |
| --- | --- | --- |
| Build a change | Specification, Reviewed change, Review findings, Draft page | none |
| Publish a release | Released change, Published page | none |
| Credit a charge | Disputed invoice | Invoice |
| Credit a charge | Credit note | Credit note |

What this proves on content: a split and its answers; a path that comes back, `Fix the findings` to `Run the suite`, which two steps then lead to with no `join`; a lane that is a seat and one that stays a name; a message to a step of another flow; messages to and from a party outside the model; a feature the Billing service realizes; a data object that realizes a concept and ones that realize none; and two flows held against their phases, each `executed-by` seat with a step and each deliverable written. A call, a message to a flow with no steps, a parallel split and join and a flow that realizes a whole process are proven in Task 1's fixture. The steps of `Build a change` and `Publish a release` cover the activities of their phases one for one, which is the norm issue 385 holds open and a reader holds here.

- [ ] **Step 1: Add `"flow"` to `EXAMPLE_PACKS` and run `npm run verify`**

Expected: PASS, with nothing of the pack in the example yet.

- [ ] **Step 2: Write the six kinds, the three flows, their steps and data objects, and the two READMEs**

Each kind's `## What it means` says what a step of it is and which steps are not of it, in two or three sentences.

- [ ] **Step 3: Update `example/model/README.md`**

The sentence listing the packs gains “and the `flow` pack, whose types are `flow`, `step`, `flow-data-object` and `step-kind`”. The tree gains, after the `use-case-realizations/` line, `step-kinds/` with its six files and one block per flow in the form `processes/delivery/` has, `flows/<flow>/` with `steps/` and `flow-data-objects/` listing their files. The closing paragraph's list of folders the instance is read beside gains `packs/flow/`.

- [ ] **Step 4: Break it once to see the example is held**

Run: change `lane: Reviewer` to `lane: Backend Engineer` in `read-the-draft-page.md` and `review-the-change.md`, then `npm run verify`.

Expected: FAIL, naming `build-a-change.md` and `Reviewer` under `executed-by`. Revert both lines.

- [ ] **Step 5: Run everything that reads the example, and commit**

Run: `npm run verify && npm run test:instance && npm run test:instance-checks && npm run test:judge && npm run test:cli && sh conventions/conventions-format && sh conventions/conventions-check`

Expected: PASS. A test that pins what the example holds is updated by reading the diff, never by copying a number from the failure.

Subject: `The example says how a change is built, released and a charge credited`

### Task 10: The CLI takes the flow pack, and the README names it

**Files:**

- Modify: `verify/cli.test.mjs`
- Modify: `README.md`

- [ ] **Step 1: Write the failing test, directly after the requirements pack's**

```js
test("init --pack flow vendors the pack, and the instance it writes passes check", () => {
  const root = temp();
  run(["init", root, "--name", "Acme", "--agent", "claude", "--pack", "flow"]);
  const manifest = JSON.parse(fs.readFileSync(path.join(root, ".companygraph/manifest.json"), "utf8"));
  assert.deepEqual(manifest.packs, ["flow"]);
  for (const n of ["flow", "step", "flow-data-object", "step-kind"]) assert.ok(fs.existsSync(path.join(root, "meta/flow", `${n}-schema.md`)), n);
  assert.ok(fs.existsSync(path.join(root, "model/flows")), "the flow's folder is made");
  assert.ok(fs.existsSync(path.join(root, "model/step-kinds")), "the kind's folder is made");
  assert.doesNotThrow(() => run(["check", root]));
});

test("upgrade --pack flow on an instance that took landscape lists both", () => {
  const root = temp();
  run(["init", root, "--name", "Acme", "--agent", "claude", "--pack", "landscape"]);
  run(["upgrade", root, "--pack", "flow"]);
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(root, ".companygraph/manifest.json"), "utf8")).packs, ["landscape", "flow"]);
});
```

- [ ] **Step 2: Run it**

Run: `npm run test:cli`

Expected: PASS already if Tasks 1 to 8 are in, since the CLI loops over `PACKS`; a failure here is a place that lists the packs by hand, and is fixed there.

- [ ] **Step 3: Add the pack to the root README's paragraph on packs**

After the sentences on `requirements` and before “Each pack's schemas are in”: `flow`, for a company that describes its processes step by step, with its four types in one sentence each, the split written on the step before it, a message written on its sender, a flow that realizes a phase held against that phase, the meeting with the landscape and requirements packs at core's feature, and the claim, based on the BPMN™ 2.0 specification, with the pack's README named as the place of the mapping. The legal line follows as the paragraph's last sentence. The sentence that the software pack's feature design refines the same features stays where it is.

- [ ] **Step 4: Search for a place that still lists the packs without it**

Run: `grep -rn "requirements" --include='*.md' --include='*.mjs' --include='*.json' --include='*.yml' . | grep -v node_modules | grep -v docs/superpowers | grep -v '^./dist' | grep -v '^./example/model/' | grep -v '^./packs/requirements' | grep -v '^./verify/requirements'`

Expected: every hit either names the requirements pack alone or already names `flow` beside it.

- [ ] **Step 5: Run the whole suite and commit**

Run: `npm run verify && npm run build:check && npm run test:instance && npm run test:instance-checks && npm run test:rules && npm run test:plan && npm run test:instance-files && npm run test:form && npm run test:pins && npm run test:cli && npm run test:ids && npm run test:localization && npm run test:judge && npm run test:seats && npm run test:gate && npm run test:consumer && npm run test:obsidian && sh conventions/conventions-format && sh conventions/conventions-check`

Expected: PASS.

Subject: `The CLI takes the flow pack, and the README names it`

Then open the pull request and stop. Its body ends with the leak search's result against the names `LOCAL.md` lists, run first on `LOCAL.md` itself to show it can hit, and with the reminder that the owner files the mark's request form once the pack is released.
