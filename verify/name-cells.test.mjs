// verify/name-cells.test.mjs
// Where a name stands as plain text: the cells a check holds to an entity's name, read from the
// restaurant of flow-fixture.mjs as a parsed instance. A phase's deliverable is such a cell, since
// core's phase knows no flow and the cell is text, which nothing that follows references sees.
import test from "node:test";
import assert from "node:assert/strict";
import { nameCellsOf } from "../lib/checks.mjs";
import { tree, edit, F, step, steps, graphOf } from "./flow-fixture.mjs";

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
    // The section goes after the step's body, below its tagline and its Leads to, as the pack's
    // own tests add a section; a heading in the frontmatter would be no section.
    const cook = step("cook-an-order", "cook-the-dishes");
    return m.set(cook, `${m.get(cook)}\n## Data\n\n| Data object | Access |\n| --- | --- |\n| Seated party | writes |\n`);
  }));
  const first = g.graph.entities.find((e) => e.name === "Seated party" && e.address.includes("seat-a-party"));
  assert.deepEqual(nameCellsOf(g.graph, g.types, first.id), []);
});

test("a step named as the data object the phase names, in the same flow, has no cell, and the data object keeps its own", () => {
  const g = graphOf(tree((m) => {
    for (const [path, text] of steps("seat-a-party", [{ h1: "Seated party", tagline: "A step that shares the data object's name.", kind: "Task", lane: "Host" }])) m.set(path, text);
    return m;
  }));
  const named = (type) => g.graph.entities.find((e) => e.type === type && e.name === "Seated party").id;
  assert.deepEqual(nameCellsOf(g.graph, g.types, named("step")), []);
  assert.equal(nameCellsOf(g.graph, g.types, named("flow-data-object")).length, 1);
});
