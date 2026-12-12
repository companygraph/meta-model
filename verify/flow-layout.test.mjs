// flowLayoutOf, the place of every shape of one flow on a grid: the pool, its lanes, the steps and
// gateways, the data references and the other parties. Held to the invariants of
// flow-invariants.mjs on every flow under test, and on three flows the pack's checks refuse, which
// are drawn all the same.
import test from "node:test";
import assert from "node:assert/strict";
import { flowGraphOf, flowLayoutOf } from "../lib/flow.mjs";
import { edit, exampleGraph, flowsUnderTest, graphOf, step, tree } from "./flow-fixture.mjs";
import { violationsOf } from "./flow-invariants.mjs";

const graph = exampleGraph();
const idOf = (type, name) => graph.entities.find((e) => e.type === type && e.name === name).id;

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

test("a flow with no start, a step that leads to itself and two steps that lead only to each other are laid out", () => {
  const laidOut = (change, flowName) => {
    const { graph: g } = graphOf(tree(change));
    const fg = flowGraphOf(g, g.entities.find((e) => e.type === "flow" && e.name === flowName).id);
    return { fg, l: flowLayoutOf(fg) };
  };
  // The edits are the pack's own tests' for the same three failures.
  const noStart = laidOut(edit(step("run-an-evening", "doors-opened"), "kind: Start", "kind: Task"), "Run an evening");
  const itself = laidOut((m) => {
    edit(step("cook-an-order", "cook-the-dishes"), "lane: Cook", "lane: Cook\njoin: parallel\nquestion: Done?")(m);
    edit(step("cook-an-order", "cook-the-dishes"), "| Dishes served | |", "| Dishes served | yes |\n| Cook the dishes | no |")(m);
    return m;
  }, "Cook an order");
  const eachOther = laidOut((m) => {
    edit(step("seat-a-party", "hand-out-the-menus"), "| Party seated |", "| Offer a free table |")(m);
    edit(step("seat-a-party", "offer-a-free-table"), "| Show the party to the table |", "| Hand out the menus |")(m);
    return m;
  }, "Seat a party");
  // Each edit did what it says: no start is left; Cook an order, which had no circle, closes one,
  // a flow to a node the walk met no later than the node it leaves; and the two steps lead to
  // each other, each through the merge the other one's second way in puts before it.
  assert.ok(!noStart.fg.nodes.some((n) => n.element.endsWith("start-event")));
  const circles = ({ fg }) => fg.flows.some((f) => fg.nodes.findIndex((n) => n.key === f.to) <= fg.nodes.findIndex((n) => n.key === f.from));
  assert.ok(circles(itself));
  const { nodes, flows } = eachOther.fg;
  const keyOf = (name) => nodes.find((n) => n.name === name).key;
  const merge = (key) => nodes.find((n) => n.key === key).kind === "gateway";
  const leads = (from, to) => flows.some((f) => f.from === keyOf(from)
    && (f.to === keyOf(to) || (merge(f.to) && flows.some((h) => h.from === f.to && h.to === keyOf(to)))));
  assert.ok(leads("Hand out the menus", "Offer a free table") && leads("Offer a free table", "Hand out the menus"));
  for (const { fg, l } of [noStart, itself, eachOther]) {
    assert.deepEqual(violationsOf(fg, l), []);
    assert.equal(l.nodes.length, fg.nodes.length);
  }
});
