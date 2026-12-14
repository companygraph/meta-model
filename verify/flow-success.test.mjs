// successPathOf, the shortest way from a start to each end a step marks a success, read from the
// flow graph flowGraphOf gives. Read on the meta-model's own example, whose three flows each mark
// one end, and on the restaurant of the pack's tests, edited to hold what the example does not: two
// marked ends, two starts, a tie, an end nothing leads to and a parallel split. The tests name
// steps by name and gateways by the step they stand beside, so no key is written here.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { flowFileOf, flowGraphOf, flowLayoutOf, successPathOf } from "../lib/flow.mjs";
import { edit, exampleGraph, failures, graphOf, step, steps, tree } from "./flow-fixture.mjs";

const example = exampleGraph();
const exampleFlow = (name) => flowGraphOf(example, example.entities.find((e) => e.type === "flow" && e.name === name).id);
const restaurantFlow = (name, ...changes) => {
  const { graph } = graphOf(tree((m) => changes.reduce((acc, change) => change(acc), m)));
  return flowGraphOf(graph, graph.entities.find((e) => e.type === "flow" && e.name === name).id);
};
// The names of the steps among a list of node keys, in its order, and the steps the gateways
// among it stand beside.
const stepNames = (g, keys) => keys.map((k) => g.nodes.find((n) => n.key === k)).filter((n) => n.kind === "step").map((n) => n.name);
const gatewaysBeside = (g, keys) => keys.map((k) => g.nodes.find((n) => n.key === k)).filter((n) => n.kind === "gateway")
  .map((n) => g.nodes.find((s) => s.key === n.of).name);
const nameOf = (g, key) => g.nodes.find((n) => n.key === key).name;
const mark = (dir, slug, kind) => edit(step(dir, slug), `kind: ${kind}`, `kind: ${kind}\noutcome: success`);
const add = (dir, pages) => (m) => { for (const [path, text] of steps(dir, pages)) m.set(path, text); return m; };
const SEATED = mark("seat-a-party", "party-seated", "End");
const SERVED = mark("cook-an-order", "dishes-served", "Message end");

test("Build a change has one way, past the merge and the split, and not round Fix the findings", () => {
  const g = exampleFlow("Build a change");
  const path = successPathOf(g);
  assert.equal(path.ways.length, 1);
  const [way] = path.ways;
  assert.deepEqual(stepNames(g, way.nodes), [
    "Specification approved", "Write the change", "Run the suite", "Review the change", "Write the draft page", "Read the draft page", "Change handed to release",
  ]);
  assert.deepEqual(gatewaysBeside(g, way.nodes), ["Run the suite", "Review the change"]);
  assert.equal(nameOf(g, way.end), "Change handed to release");
  assert.ok(!stepNames(g, path.nodes).includes("Fix the findings"));
  assert.equal(way.flows.length, way.nodes.length - 1);
  // Each flow of the way leads from one of its nodes to the next.
  way.flows.forEach((key, i) => {
    const f = g.flows.find((x) => x.key === key);
    assert.deepEqual([f.from, f.to], [way.nodes[i], way.nodes[i + 1]]);
  });
  assert.deepEqual(path.nodes, way.nodes);
  assert.deepEqual(path.flows, way.flows);
});

test("Credit a charge goes to the credit note and not to the decline", () => {
  const g = exampleFlow("Credit a charge");
  const path = successPathOf(g);
  assert.equal(path.ways.length, 1);
  assert.equal(nameOf(g, path.ways[0].end), "Credit note sent");
  assert.ok(!stepNames(g, path.nodes).includes("Request declined"));
  assert.deepEqual(stepNames(g, path.nodes), ["Credit requested", "Check the charge", "Issue the credit note", "Credit note sent"]);
});

test("a flow with no marked end has no path", () => {
  for (const name of ["Seat a party", "Cook an order", "Run an evening"])
    assert.deepEqual(successPathOf(restaurantFlow(name)), { ways: [], nodes: [], flows: [] }, name);
});

test("two marked ends each have a way, and what they share is in the union once", () => {
  // Offer a free table leads to an end of its own, Party left, which is marked as Party seated is.
  const g = restaurantFlow("Seat a party", SEATED,
    add("seat-a-party", [{ h1: "Party left", tagline: "The party goes elsewhere.", kind: "End", outcome: "success" }]),
    edit(step("seat-a-party", "offer-a-free-table"), "| Show the party to the table | |", "| Party left | |"));
  const path = successPathOf(g);
  assert.deepEqual(path.ways.map((w) => nameOf(g, w.end)), ["Party seated", "Party left"]);
  const [seated, left] = path.ways;
  assert.deepEqual(stepNames(g, left.nodes), ["Party arrived", "Check the booking", "Offer a free table", "Party left"]);
  const shared = seated.nodes.filter((k) => left.nodes.includes(k));
  assert.deepEqual(stepNames(g, shared), ["Party arrived", "Check the booking"]);
  assert.deepEqual(gatewaysBeside(g, shared), ["Check the booking"]);
  assert.ok(seated.flows.some((k) => left.flows.includes(k)));
  assert.deepEqual(path.nodes, [...new Set([...seated.nodes, ...left.nodes])]);
  assert.deepEqual(path.flows, [...new Set([...seated.flows, ...left.flows])]);
});

test("a tie goes to the row written first", () => {
  // Check the booking leads straight to the two branches of the parallel split, each a step from
  // Party seated, so the two routes there are as long as each other.
  const CHECK = step("seat-a-party", "check-the-booking");
  const rows = (first, second) => edit(CHECK, "| Show the party to the table | yes |\n| Offer a free table | no |",
    `| ${first} | yes |\n| ${second} | no |`);
  const taken = (first, second) => {
    const g = restaurantFlow("Seat a party", SEATED, rows(first, second));
    const path = successPathOf(g);
    assert.equal(path.ways.length, 1);
    return stepNames(g, path.ways[0].nodes);
  };
  assert.deepEqual(taken("Hand out the menus", "Tell the kitchen"), ["Party arrived", "Check the booking", "Hand out the menus", "Party seated"]);
  assert.deepEqual(taken("Tell the kitchen", "Hand out the menus"), ["Party arrived", "Check the booking", "Tell the kitchen", "Party seated"]);
});

test("of two starts the nearer wins, and a tie goes to the start first in node order", () => {
  // Walk-in order is a second start of Cook an order, after Order announced in node order.
  const walkIn = (to) => add("cook-an-order", [{ h1: "Walk-in order", tagline: "A guest orders at the counter.", kind: "Start", leadsTo: [to] }]);
  const nearer = restaurantFlow("Cook an order", SERVED, walkIn("Dishes served"));
  assert.deepEqual(stepNames(nearer, successPathOf(nearer).ways[0].nodes), ["Walk-in order", "Dishes served"]);
  const tied = restaurantFlow("Cook an order", SERVED, walkIn("Cook the dishes"));
  assert.ok(tied.nodes.findIndex((n) => n.name === "Order announced") < tied.nodes.findIndex((n) => n.name === "Walk-in order"));
  assert.deepEqual(stepNames(tied, successPathOf(tied).ways[0].nodes), ["Order announced", "Cook the dishes", "Dishes served"]);
});

test("a marked end no start reaches has no way, beside one that is reached", () => {
  const changes = [SEATED, add("seat-a-party", [{ h1: "Party left", tagline: "The party goes elsewhere.", kind: "End", outcome: "success" }])];
  // The flow fails a check, since nothing leads to Party left; the reading answers all the same.
  assert.ok(failures(tree((m) => changes.reduce((acc, change) => change(acc), m))).some((f) => f.includes("party-left")));
  const g = restaurantFlow("Seat a party", ...changes);
  assert.equal(g.nodes.find((n) => n.name === "Party left").outcome, "success");
  const path = successPathOf(g);
  assert.deepEqual(path.ways.map((w) => nameOf(g, w.end)), ["Party seated"]);
  assert.ok(!stepNames(g, path.nodes).includes("Party left"));
});

test("a parallel split puts every branch on the way", () => {
  const g = restaurantFlow("Seat a party", SEATED);
  const path = successPathOf(g);
  assert.equal(path.ways.length, 1);
  const [way] = path.ways;
  assert.deepEqual(stepNames(g, way.nodes), ["Party arrived", "Check the booking", "Show the party to the table", "Hand out the menus", "Tell the kitchen", "Party seated"]);
  const parallel = g.nodes.filter((n) => n.element === "parallel-gateway").map((n) => n.key);
  assert.equal(parallel.length, 2);
  for (const key of parallel) assert.ok(way.nodes.includes(key));
  // Every flow into and out of the two branches is on the way.
  const branches = g.nodes.filter((n) => n.name === "Hand out the menus" || n.name === "Tell the kitchen").map((n) => n.key);
  for (const f of g.flows.filter((x) => branches.includes(x.from) || branches.includes(x.to))) assert.ok(way.flows.includes(f.key), f.key);
  assert.ok(!stepNames(g, way.nodes).includes("Offer a free table"));
  assert.equal(new Set(way.nodes).size, way.nodes.length);
  assert.equal(new Set(way.flows).size, way.flows.length);
});

test("a parallel split with no join before the marked end puts every branch toward it on the way", () => {
  // Without join, the two branches meet where alternative paths merge, which is no join.
  const unjoined = edit(step("seat-a-party", "party-seated"), "join: parallel\n", "");
  const g = restaurantFlow("Seat a party", SEATED, unjoined);
  assert.equal(g.nodes.filter((n) => n.element === "parallel-gateway").length, 1);
  const [way] = successPathOf(g).ways;
  assert.deepEqual(stepNames(g, way.nodes), ["Party arrived", "Check the booking", "Show the party to the table", "Hand out the menus", "Tell the kitchen", "Party seated"]);
  const branches = g.nodes.filter((n) => n.name === "Hand out the menus" || n.name === "Tell the kitchen").map((n) => n.key);
  for (const f of g.flows.filter((x) => branches.includes(x.from) || branches.includes(x.to))) assert.ok(way.flows.includes(f.key), f.key);
  // Where one branch is longer, its steps still come before the end: the way ends at its end.
  const longer = restaurantFlow("Seat a party", SEATED, unjoined,
    add("seat-a-party", [{ h1: "Ring the bell", tagline: "The tablet rings in the kitchen.", kind: "Task", lane: "Table tablet", leadsTo: ["Party seated"] }]),
    edit(step("seat-a-party", "tell-the-kitchen"), "| Party seated | |", "| Ring the bell | |"));
  const [long] = successPathOf(longer).ways;
  assert.deepEqual(stepNames(longer, long.nodes), ["Party arrived", "Check the booking", "Show the party to the table", "Hand out the menus", "Tell the kitchen", "Ring the bell", "Party seated"]);
  assert.equal(long.nodes[long.nodes.length - 1], long.end);
  // A branch that does not reach the marked end is not on the way: Tell the kitchen ends the flow
  // where it is, at an end of its own.
  const apart = restaurantFlow("Seat a party", SEATED, unjoined,
    add("seat-a-party", [{ h1: "Kitchen told", tagline: "The kitchen knows.", kind: "End" }]),
    edit(step("seat-a-party", "tell-the-kitchen"), "| Party seated | |", "| Kitchen told | |"));
  const [only] = successPathOf(apart).ways;
  assert.deepEqual(stepNames(apart, only.nodes), ["Party arrived", "Check the booking", "Show the party to the table", "Hand out the menus", "Party seated"]);
});

// A flow graph written by hand, for the shapes the restaurant has no page for: a node is a step
// or a gateway beside a step, a flow is a pair of node keys.
const node = (key, element = "task", outcome = null) => ({ key, kind: "step", element, name: key, id: key, of: null, outcome });
const gateway = (key, element, of) => ({ key, kind: "gateway", element, name: null, id: null, of, outcome: null });
const graphOfFlows = (nodes, pairs) => ({ nodes, flows: pairs.map(([from, to]) => ({ key: `${from}_${to}`, from, to, name: null })) });

test("a loop inside one parallel branch stays off the way, as the branch's shortest route is taken", () => {
  const g = graphOfFlows(
    [node("S", "start-event"), node("T1"), gateway("P", "parallel-gateway", "T1"), node("A"), gateway("X", "exclusive-gateway", "A"), node("F"), node("B"),
      gateway("J", "parallel-gateway", "C"), node("C"), node("E", "end-event", "success")],
    [["S", "T1"], ["T1", "P"], ["P", "A"], ["P", "B"], ["A", "X"], ["X", "J"], ["X", "F"], ["F", "A"], ["B", "J"], ["J", "C"], ["C", "E"]]);
  const [way] = successPathOf(g).ways;
  assert.deepEqual(way.nodes, ["S", "T1", "P", "A", "B", "X", "J", "C", "E"]);
  assert.ok(!way.nodes.includes("F"));
});

test("nested parallel splits meet at their own joins, and the end comes last", () => {
  const g = graphOfFlows(
    [node("S", "start-event"), node("T"), gateway("P", "parallel-gateway", "T"), node("A"), gateway("P2", "parallel-gateway", "A"), node("A1"), node("A2"),
      gateway("J2", "parallel-gateway", "M"), node("M"), node("B"), gateway("J", "parallel-gateway", "C"), node("C"), node("E", "end-event", "success")],
    [["S", "T"], ["T", "P"], ["P", "A"], ["P", "B"], ["A", "P2"], ["P2", "A1"], ["P2", "A2"], ["A1", "J2"], ["A2", "J2"], ["J2", "M"], ["M", "J"], ["B", "J"], ["J", "C"], ["C", "E"]]);
  const [way] = successPathOf(g).ways;
  assert.deepEqual(way.nodes, ["S", "T", "P", "A", "B", "P2", "A1", "A2", "J2", "M", "J", "C", "E"]);
  assert.equal(way.nodes[way.nodes.length - 1], way.end);
  assert.equal(way.flows.length, 14);
  assert.equal(new Set(way.flows).size, 14);
});

test("a mark on a step that is no end gives no way", () => {
  const g = graphOfFlows(
    [node("S", "start-event"), node("T1", "task", "success"), gateway("X", "exclusive-gateway", "T1"), node("E", "end-event", "success")],
    [["S", "T1"], ["T1", "X"], ["X", "T1"], ["X", "E"]]);
  assert.deepEqual(successPathOf(g).ways.map((w) => w.end), ["E"]);
});

test("outcome written otherwise is no mark", () => {
  const SEATED_PAGE = step("seat-a-party", "party-seated");
  for (const written of ["outcome: yes", "outcome:\n  - success"]) {
    const g = restaurantFlow("Seat a party", edit(SEATED_PAGE, "kind: End", `kind: End\n${written}`));
    assert.equal(g.nodes.find((n) => n.name === "Party seated").outcome, null, written);
    assert.deepEqual(successPathOf(g), { ways: [], nodes: [], flows: [] }, written);
  }
  const g = restaurantFlow("Seat a party", SEATED);
  assert.equal(g.nodes.find((n) => n.name === "Party seated").outcome, "success");
  for (const n of g.nodes.filter((x) => x.name !== "Party seated")) assert.equal(n.outcome, null, n.key);
});

test("the layout and the file do not change", () => {
  for (const [name, slug] of [["Build a change", "build-a-change"], ["Publish a release", "publish-a-release"], ["Credit a charge", "credit-a-charge"]]) {
    const g = exampleFlow(name);
    assert.equal(flowFileOf(g, flowLayoutOf(g)), fs.readFileSync(new URL(`./fixtures/flows/${slug}.bpmn`, import.meta.url), "utf8"), name);
  }
});
