// flowGraphOf, the reading of one flow out of a parsed instance: which nodes, lanes, sequence
// flows, data, parties and messages the pages say, before anything is laid out or written. Read
// on the meta-model's own example, whose three flows hold a merge, a split on a question and a
// message between two of them, and on the restaurant of the pack's tests, which holds what the
// example does not: a parallel split and its join, a call and a flow with no lanes.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { enumTokensOf } from "../lib/instance.mjs";
import { FlowError, flowGraphOf, flowLayoutOf } from "../lib/flow.mjs";
import { F, dataObject, edit, exampleGraph, flowsUnderTest, graphOf, step, steps, tree } from "./flow-fixture.mjs";

const graph = exampleGraph();
const idOf = (type, name) => graph.entities.find((e) => e.type === type && e.name === name).id;

test("Build a change reads as ten nodes in three lanes, with a split, a merge and a message", () => {
  const g = flowGraphOf(graph, idOf("flow", "Build a change"));
  assert.deepEqual(g.lanes.map((l) => l.name), ["Backend Engineer", "Build server", "Reviewer"]);
  assert.deepEqual(g.lanes.map((l) => l.seat !== null), [true, false, true]);
  assert.equal(g.nodes.filter((n) => n.kind === "step").length, 8);
  const gateways = g.nodes.filter((n) => n.kind === "gateway");
  // Sorted as strings, an unnamed gateway, "exclusive-gateway,", comes before a named one.
  assert.deepEqual(gateways.map((n) => [n.element, n.name]).sort(), [["exclusive-gateway", null], ["exclusive-gateway", "Change accepted?"]]);
  assert.equal(g.flows.length, 10);
  assert.deepEqual(g.flows.filter((f) => f.name).map((f) => f.name).sort(), ["no", "yes"]);
  assert.equal(g.data.length, 4);
  assert.deepEqual(g.parties.map((p) => p.name), ["Publish a release"]);
  assert.deepEqual(g.messages.map((m) => m.name), ["Reviewed change"]);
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

test("a message is named by its row, else by its step, in both flows' files, and else by the step of another flow it reaches", () => {
  // Build a change's last step sends Reviewed change to Publish a release's first, Release
  // requested, and both files name it so.
  assert.deepEqual(flowGraphOf(graph, idOf("flow", "Build a change")).messages.map((m) => m.name), ["Reviewed change"]);
  const release = flowGraphOf(graph, idOf("flow", "Publish a release"));
  const into = release.messages.filter((m) => release.nodes.some((n) => n.key === m.to));
  assert.equal(into.length, 1);
  assert.equal(into[0].name, "Reviewed change");
  // Credit a charge's steps name what they hear from the customer and what they tell them.
  assert.deepEqual(flowGraphOf(graph, idOf("flow", "Credit a charge")).messages.map((m) => m.name).sort(), ["Credit note", "Credit request", "Refusal with its reason"]);
  // The restaurant names no message: Tell the kitchen's is named in its own file by the step it
  // reaches, and the kitchen's file, where that step's name stands beside it, gives it none.
  const named = (r, flow) => flowGraphOf(r.graph, r.id("flow", flow)).messages.map((m) => m.name);
  const plain = restaurant();
  assert.deepEqual(named(plain, "Seat a party"), ["Order announced"]);
  assert.deepEqual(named(plain, "Cook an order"), [null, null]);
  // The step's `message` names it in both files, and the row's `Message` before it.
  const TELL = step("seat-a-party", "tell-the-kitchen");
  const told = restaurant(edit(TELL, "lane: Table tablet", "lane: Table tablet\nmessage: Table seated"));
  assert.deepEqual(named(told, "Seat a party"), ["Table seated"]);
  assert.deepEqual(named(told, "Cook an order")[0], "Table seated");
  const rowed = restaurant((m) => edit(TELL, "| Order announced | Cook an order | |", "| Order announced | Cook an order | Party at table 4 |")(edit(TELL, "lane: Table tablet", "lane: Table tablet\nmessage: Table seated")(m)));
  assert.deepEqual(named(rowed, "Seat a party"), ["Party at table 4"]);
  assert.deepEqual(named(rowed, "Cook an order")[0], "Party at table 4");
  // Two steps of one flow that send to each other, which the checks refuse: neither carries a name.
  const r = restaurant(edit(step("seat-a-party", "hand-out-the-menus"), "| Party seated | |",
    "| Party seated | |\n\n## Sends\n\n| Type | Entity | Owner | Message |\n| --- | --- | --- | --- |\n| step | Party arrived | Seat a party | |"));
  const seat = flowGraphOf(r.graph, r.id("flow", "Seat a party"));
  const inside = seat.messages.filter((m) => seat.nodes.some((n) => n.key === m.from) && seat.nodes.some((n) => n.key === m.to));
  assert.equal(inside.length, 1);
  assert.equal(inside[0].name, null);
});

test("a step that reads and writes one object uses it once, as both", () => {
  const g = flowGraphOf(graph, idOf("flow", "Build a change"));
  const fix = g.nodes.find((n) => n.name === "Fix the findings").key;
  const name = (key) => g.data.find((d) => d.key === key).name;
  assert.deepEqual(g.uses.filter((u) => u.node === fix).map((u) => [name(u.data), u.access]), [["Review findings", "reads"], ["Reviewed change", "both"]]);
});

// Every key of one flow graph, whatever it names.
const keysOf = (fg) => [fg.flow, ...fg.lanes, ...fg.nodes, ...fg.flows, ...fg.data, ...fg.uses, ...fg.parties, ...fg.messages].map((x) => x.key);

test("no two keys of a flow graph are the same", () => {
  for (const [name, fg] of flowsUnderTest()) assert.equal(new Set(keysOf(fg)).size, keysOf(fg).length, name);
});

test("two lanes whose words differ only in punctuation have two keys, the later one numbered", () => {
  const r = restaurant(edit(step("seat-a-party", "hand-out-the-menus"), "lane: Host\n", "lane: Table-tablet\n"));
  const fg = flowGraphOf(r.graph, r.id("flow", "Seat a party"));
  assert.deepEqual(fg.lanes.map((l) => l.name), ["Host", "Table-tablet", "Table tablet"]);
  const [, first, second] = fg.lanes.map((l) => l.key);
  assert.notEqual(first, second);
  assert.equal(second, `${first}_2`);
  assert.equal(new Set(keysOf(fg)).size, keysOf(fg).length);
});

const restaurant = (change) => {
  const g = graphOf(tree(change));
  return { ...g, id: (type, name) => g.graph.entities.find((e) => e.type === type && e.name === name).id };
};
const { id, ...g } = restaurant();
// The flows into and out of one step, each with the node at its other end.
const around = (fg, name) => {
  const key = fg.nodes.find((n) => n.name === name).key;
  const node = (k) => fg.nodes.find((n) => n.key === k);
  return { into: fg.flows.filter((f) => f.to === key).map((f) => node(f.from)), out: fg.flows.filter((f) => f.from === key).map((f) => node(f.to)) };
};

test("a parallel split and its join, a call and a flow with no lanes", () => {
  const seat = flowGraphOf(g.graph, id("flow", "Seat a party"));
  assert.deepEqual(seat.nodes.filter((n) => n.element === "parallel-gateway").length, 2);
  const evening = flowGraphOf(g.graph, id("flow", "Run an evening"));
  assert.deepEqual(evening.lanes, []);
  assert.equal(evening.nodes.find((n) => n.name === "Seating").calls, id("flow", "Seat a party"));
});

test("a step that asks a question and is where two paths meet gets a gateway on each side", () => {
  const r = restaurant((m) => {
    for (const [path, text] of steps("seat-a-party", [
      { h1: "Walk-in arrived", tagline: "A party with no booking stands at the door.", kind: "Start", leadsTo: ["Check the booking"] },
    ])) m.set(path, text);
    return m;
  });
  const { into, out } = around(flowGraphOf(r.graph, r.id("flow", "Seat a party")), "Check the booking");
  assert.deepEqual(into.map((n) => [n.kind, n.element, n.name]), [["gateway", "exclusive-gateway", null]]);
  assert.deepEqual(out.map((n) => [n.kind, n.element, n.name]), [["gateway", "exclusive-gateway", "Booking found?"]]);
});

test("a step with a join and a split gets a gateway on each side", () => {
  const r = restaurant((m) => [
    edit(step("seat-a-party", "party-seated"), "join: parallel\n", ""),
    edit(step("seat-a-party", "show-the-party-to-the-table"), "split: parallel\n", "split: parallel\njoin: parallel\n"),
  ].reduce((t, change) => change(t), m));
  const fg = flowGraphOf(r.graph, r.id("flow", "Seat a party"));
  const show = around(fg, "Show the party to the table");
  assert.deepEqual(show.into.map((n) => [n.kind, n.element]), [["gateway", "parallel-gateway"]]);
  assert.deepEqual(show.out.map((n) => [n.kind, n.element]), [["gateway", "parallel-gateway"]]);
  assert.deepEqual(around(fg, "Party seated").into.map((n) => [n.kind, n.element, n.name]), [["gateway", "exclusive-gateway", null]]);
});

test("two rows to one step are one sequence flow", () => {
  const row = "| Show the party to the table | |\n";
  const r = restaurant(edit(step("seat-a-party", "offer-a-free-table"), row, `${row}${row}`));
  const offer = r.graph.entities.find((e) => e.name === "Offer a free table");
  assert.equal(offer.sections.find((s) => s.heading === "Leads to").table.rows.length, 2);
  const once = flowGraphOf(g.graph, id("flow", "Seat a party"));
  const twice = flowGraphOf(r.graph, r.id("flow", "Seat a party"));
  assert.equal(twice.flows.length, once.flows.length);
  assert.equal(twice.nodes.length, once.nodes.length);
});

test("a flow with no steps, an id that is no flow, and a kind that names nothing are refused by code", () => {
  assert.throws(() => flowGraphOf(g.graph, id("flow", "Supplier")), (e) => e instanceof FlowError && e.code === "no_steps");
  assert.throws(() => flowGraphOf(g.graph, id("seat", "Host")), (e) => e.code === "not_a_flow");
  // A misspelt kind is refused by the parser, so the graph is built from a parsed one with the
  // step's kind taken away, as a consumer holding a graph from elsewhere could hand it over.
  const check = id("step", "Check the booking");
  const kindless = {
    ...g.graph,
    entities: g.graph.entities.map((e) => (e.id === check ? { ...e, fields: Object.fromEntries(Object.entries(e.fields).filter(([k]) => k !== "kind")) } : e)),
    edges: g.graph.edges.filter((e) => !(e.from === check && e.via === "kind")),
  };
  const seat = id("flow", "Seat a party");
  const unreadable = (e) => e instanceof FlowError && e.code === "unreadable" && e.message.includes("check-the-booking");
  assert.throws(() => flowGraphOf(kindless, seat), unreadable);
  // A kind whose element is none of the fifteen, and a row of `## Leads to` that leads nowhere.
  const task = id("step-kind", "Task");
  const unlisted = { ...g.graph, entities: g.graph.entities.map((e) => (e.id === task ? { ...e, fields: { ...e.fields, element: "user-tsak" } } : e)) };
  assert.throws(() => flowGraphOf(unlisted, seat), (e) => e instanceof FlowError && e.code === "unreadable");
  const nowhere = { ...g.graph, edges: g.graph.edges.filter((e) => !(e.from === check && e.via === "Leads to.Step")) };
  assert.throws(() => flowGraphOf(nowhere, seat), unreadable);
});

test("the order of entities and edges changes nothing", () => {
  const shuffled = { ...graph, entities: [...graph.entities].reverse(), edges: [...graph.edges].reverse() };
  assert.deepEqual(flowGraphOf(shuffled, idOf("flow", "Build a change")), flowGraphOf(graph, idOf("flow", "Build a change")));
});

test("a step and a data object whose names hold backticks are read as the pages write them", () => {
  const r = restaurant((m) => {
    edit(step("cook-an-order", "cook-the-dishes"), "# Cook the dishes", "# Cook the `dishes`")(m);
    edit(step("cook-an-order", "order-announced"), "| Cook the dishes |", "| Cook the `dishes` |")(m);
    m.set(`${F}/cook-an-order/flow-data-objects/the-ticket.md`, dataObject({ h1: "The `ticket`", tagline: "What the waiter wrote down." }));
    return edit(step("cook-an-order", "cook-the-dishes"), "| Dishes served | |", "| Dishes served | |\n\n## Data\n\n| Data object | Access |\n| --- | --- |\n| The `ticket` | reads |")(m);
  });
  const fg = flowGraphOf(r.graph, r.id("flow", "Cook an order"));
  const cook = fg.nodes.find((n) => n.name === "Cook the `dishes`");
  assert.ok(cook);
  assert.ok(fg.flows.some((f) => f.to === cook.key));
  assert.deepEqual(fg.data.map((d) => d.name), ["The `ticket`"]);
  assert.deepEqual(fg.uses.map((u) => [u.node, u.access]), [[cook.key, "reads"]]);
});

test("an answer is named without the backticks its cell is written in", () => {
  const r = restaurant(edit(step("seat-a-party", "check-the-booking"), "| Show the party to the table | yes |", "| Show the party to the table | `yes` |"));
  const fg = flowGraphOf(r.graph, r.id("flow", "Seat a party"));
  assert.deepEqual(fg.flows.filter((f) => f.name).map((f) => f.name).sort(), ["no", "yes"]);
});

test("a kind whose element the pack does not list is refused with the kind's name and the element it carries", () => {
  const task = id("step-kind", "Task");
  const unlisted = { ...g.graph, entities: g.graph.entities.map((e) => (e.id === task ? { ...e, fields: { ...e.fields, element: "user-tsak" } } : e)) };
  assert.throws(() => flowGraphOf(unlisted, id("flow", "Seat a party")),
    (e) => e instanceof FlowError && e.code === "unreadable" && e.message.includes("Task") && e.message.includes("user-tsak"));
});

test("a read on a start and a write on an end are left out, and a read on an end is kept", () => {
  // The standard gives an event that catches only an output and one that throws only an input.
  const data = (rows) => `\n## Data\n\n| Data object | Access |\n| --- | --- |\n${rows.map(([o, a]) => `| ${o} | ${a} |`).join("\n")}\n`;
  const r = restaurant((m) => {
    edit(step("seat-a-party", "party-arrived"), "| Check the booking | |", `| Check the booking | |\n${data([["Booking list", "reads"]])}`)(m);
    m.set(step("seat-a-party", "party-seated"), `${m.get(step("seat-a-party", "party-seated"))}${data([["Seated party", "writes"], ["Booking list", "reads"]])}`);
    return m;
  });
  const fg = flowGraphOf(r.graph, r.id("flow", "Seat a party"));
  const at = (name) => fg.uses.filter((u) => u.node === fg.nodes.find((n) => n.name === name).key).map((u) => [fg.data.find((d) => d.key === u.data).name, u.access]);
  assert.deepEqual(at("Party arrived"), []);
  assert.deepEqual(at("Party seated"), [["Booking list", "reads"]]);
});

test("a step that sends to itself sends no message and draws no line", () => {
  const r = restaurant(edit(step("seat-a-party", "tell-the-kitchen"), "| step | Order announced | Cook an order |",
    "| step | Order announced | Cook an order |\n| step | Tell the kitchen | Seat a party |"));
  const tell = r.graph.entities.find((e) => e.name === "Tell the kitchen");
  assert.ok(r.graph.edges.some((e) => e.from === tell.id && e.to === tell.id && e.via === "Sends.Entity"));
  const fg = flowGraphOf(r.graph, r.id("flow", "Seat a party"));
  assert.ok(!fg.messages.some((m) => m.from === m.to));
  assert.ok(!flowLayoutOf(fg).lines.some((x) => x.points.length === 2 && x.points[0].join() === x.points[1].join()));
});

test("a gateway names the step it was derived from", () => {
  for (const [name, fg] of flowsUnderTest()) for (const n of fg.nodes) {
    if (n.kind === "step") { assert.equal(n.of, null, name); continue; }
    const from = fg.nodes.find((x) => x.key === n.of);
    assert.equal(from?.kind, "step", `${name}: ${n.key}`);
    assert.ok(fg.flows.some((f) => (f.from === n.key && f.to === n.of) || (f.from === n.of && f.to === n.key)), `${name}: ${n.key}`);
  }
});

test("every element the step kind's schema lists is read, and no other", () => {
  // Read off the schema, so an element the pack gains is one the reading knows on the same day.
  const schema = fs.readFileSync(new URL("../packs/flow/step-kind-schema.md", import.meta.url), "utf8");
  const row = schema.split("\n").find((l) => l.startsWith("| `element` |")).split("|").map((c) => c.trim());
  const listed = enumTokensOf(row[4]);
  assert.equal(listed.length, 15);
  const task = id("step-kind", "Task"), check = id("step", "Check the booking");
  for (const element of listed) {
    const kinded = { ...g.graph, entities: g.graph.entities.map((e) => (e.id === task ? { ...e, fields: { ...e.fields, element } } : e)) };
    assert.equal(flowGraphOf(kinded, id("flow", "Seat a party")).nodes.find((n) => n.id === check).element, element);
  }
});
