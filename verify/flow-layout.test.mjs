// flowLayoutOf, the place of every shape of one flow on a grid: the pool, its lanes, the steps and
// gateways, the data references and the other parties, the way of every line between them and the
// box of every name outside a shape. Held to the invariants of flow-invariants.mjs on every flow
// under test, and on three flows the pack's checks refuse, which are drawn all the same.
import test from "node:test";
import assert from "node:assert/strict";
import { flowGraphOf, flowLayoutOf } from "../lib/flow.mjs";
import { edit, exampleGraph, flowsUnderTest, graphOf, step, steps, tree } from "./flow-fixture.mjs";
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

test("the path that comes back is marked and runs above its row", () => {
  const g = flowGraphOf(graph, idOf("flow", "Build a change")), l = flowLayoutOf(g);
  const back = l.lines.filter((x) => x.back);
  assert.equal(back.length, 1);
  const from = l.nodes.find((n) => n.key === back[0].from);
  assert.ok(Math.min(...back[0].points.map((p) => p[1])) < from.y);
});

test("a message from a step in an upper lane to a party below passes no box", () => {
  // Tell the kitchen moves up into Host and Hand out the menus down into Table tablet, so the
  // message's step has a lane below it and the message turns round what stands there.
  const { graph: restaurant } = graphOf(tree((m) => {
    edit(step("seat-a-party", "tell-the-kitchen"), "lane: Table tablet", "lane: Host")(m);
    edit(step("seat-a-party", "hand-out-the-menus"), "lane: Host", "lane: Table tablet")(m);
    return m;
  }));
  const g = flowGraphOf(restaurant, restaurant.entities.find((e) => e.type === "flow" && e.name === "Seat a party").id), l = flowLayoutOf(g);
  const tell = g.nodes.find((n) => n.name === "Tell the kitchen");
  assert.equal(g.lanes.length, 2);
  assert.equal(tell.lane, g.lanes[0].key);
  assert.deepEqual(violationsOf(g, l), []);
  const message = g.messages.find((m) => m.from === tell.key);
  const points = l.lines.find((x) => x.key === message.key).points;
  assert.ok(points.length > 2);
  const [x, y] = points.at(-1);
  const party = l.parties.find((p) => p.key === message.to);
  assert.equal(y, party.y);
  assert.ok(x > party.x && x < party.x + party.w);
});

test("each named thing has a label: events, the question, the answers, data references and the message", () => {
  const g = flowGraphOf(graph, idOf("flow", "Build a change")), l = flowLayoutOf(g);
  const node = (name) => g.nodes.find((n) => n.name === name).key;
  const flow = (name) => g.flows.find((f) => f.name === name).key;
  const expected = [
    node("Specification approved"), node("Change handed to release"), node("Change accepted?"),
    flow("yes"), flow("no"), ...l.refs.map((r) => r.key), g.messages.find((m) => m.name === "Release requested").key,
  ];
  assert.equal(l.refs.length, g.uses.length);
  assert.deepEqual(l.labels.map((x) => x.of).sort(), expected.sort());
});

// Seat a party's question, Booking found?, given other answers: two new steps in Host, a party
// turned away and one sent to wait at the bar, and Check the booking's Leads to written anew.
const answers = (rows) => (m) => {
  for (const [path, text] of steps("seat-a-party", [
    { h1: "Turn the party away", tagline: "The host sends a party away when the room is full.", kind: "End", lane: "Host" },
    { h1: "Wait at the bar", tagline: "The party waits at the bar for a table.", kind: "Task", lane: "Host", leadsTo: ["Show the party to the table"] },
  ])) m.set(path, text);
  return edit(step("seat-a-party", "check-the-booking"), "| Show the party to the table | yes |\n| Offer a free table | no |", rows.join("\n"))(m);
};
const seatOf = (change) => {
  const { graph: restaurant } = graphOf(tree(change));
  const g = flowGraphOf(restaurant, restaurant.entities.find((e) => e.type === "flow" && e.name === "Seat a party").id);
  return { g, l: flowLayoutOf(g) };
};

// Three answers: one straight on and two below, so two leave by the same side; four: one more that
// passes over the straight one.
const three = ["| Offer a free table | no |", "| Wait at the bar | later |", "| Turn the party away | full |"];
for (const [name, rows] of [["three", three], ["four", ["| Show the party to the table | yes |", ...three]]]) {
  test(`a question with ${name} answers in one lane gives each answer's name a place of its own`, () => {
    const { g, l } = seatOf(answers(rows));
    const named = g.flows.filter((f) => f.name);
    assert.equal(named.length, rows.length);
    assert.ok(named.every((f) => g.nodes.find((n) => n.key === f.to).lane === g.lanes[0].key));
    assert.deepEqual(violationsOf(g, l), []);
    assert.deepEqual(named.map((f) => l.labels.filter((x) => x.of === f.key).length), named.map(() => 1));
  });
}

test("a step that sends to a party and hears back from it shows both names, apart and clear of both lines", () => {
  // Cook the dishes answers Tell the kitchen, so Tell the kitchen both sends to Cook an order and
  // hears from it.
  const { g, l } = seatOf(edit(step("cook-an-order", "cook-the-dishes"), "| Dishes served | |",
    "| Dishes served | |\n\n## Sends\n\n| Type | Entity | Owner |\n| --- | --- | --- |\n| step | Tell the kitchen | Seat a party |"));
  const tell = g.nodes.find((n) => n.name === "Tell the kitchen").key;
  const both = g.messages.filter((m) => m.from === tell || m.to === tell);
  assert.equal(both.length, 2);
  assert.ok(both.every((m) => m.name && l.labels.some((x) => x.of === m.key)));
  assert.deepEqual(violationsOf(g, l), []);
});

test("the invariants catch two names on one another, a line through a name, and two lines along each other past where they part", () => {
  const g = flowGraphOf(graph, idOf("flow", "Build a change")), l = flowLayoutOf(g);
  const moved = (change) => { const c = structuredClone(l); change(c); return violationsOf(g, c); };
  const [a, b] = l.labels;
  assert.ok(moved((c) => { Object.assign(c.labels[1], { x: a.x, y: a.y }); }).includes(`the labels of ${a.of} and ${b.of} overlap`));
  const line = l.lines.find((x) => x.kind === "flow" && x.points.length === 2);
  const [[x1, y1], [x2]] = line.points;
  assert.ok(moved((c) => { Object.assign(c.labels[0], { x: Math.min(x1, x2) + 1, y: y1 - 2 }); }).includes(`${line.key} runs through the label of ${a.of}`));
  // Two lines out of one node share the stretch from it to where they part, and no more: past
  // the right of the drawing, a pair that share their first stretch, and a pair that part and then
  // run along each other again.
  const x = l.width + 100;
  const out = (key, to, points) => ({ key, kind: "flow", from: "Away", to, back: false, points });
  const parted = moved((c) => { c.lines.push(out("Up", "A", [[x, 0], [x + 60, 0], [x + 60, -50]]), out("Down", "B", [[x, 0], [x + 100, 0], [x + 100, 50]])); });
  assert.deepEqual(parted.filter((v) => v.includes("run along")), []);
  const again = moved((c) => { c.lines.push(out("Near", "A", [[x, 0], [x + 50, 0], [x + 50, 100], [x + 300, 100]]), out("Far", "B", [[x, 0], [x + 100, 0], [x + 100, 100], [x + 300, 100]])); });
  assert.ok(again.includes("Near and Far run along each other"));
});

// A flow graph written out by hand, for shapes neither the example nor the restaurant holds:
// nodes as [key, element, lane, name], a merge with no name; flows as [from, to, name]; parties
// and messages as a flow graph has them.
const drawn = ({ lanes = [], nodes, flows, parties = [], messages = [] }) => ({
  flow: { key: "Flow_drawn", id: "drawn", name: "Drawn", tagline: "" },
  lanes: lanes.map((key) => ({ key, name: key, seat: null })),
  nodes: nodes.map(([key, element, lane = null, name = key]) => {
    const gateway = element.endsWith("gateway");
    return { key, kind: gateway ? "gateway" : "step", element, name, id: gateway ? null : key, tagline: null, lane, calls: null };
  }),
  flows: flows.map(([from, to, name = null]) => ({ key: `Sequence_${from}_${to}`, from, to, name })),
  data: [], uses: [], parties, messages,
});
// The stretch of a line right under a name: a horizontal segment two pixels below it that spans it.
const under = (line, label) => line.points.slice(1).some((q, i) => {
  const p = line.points[i];
  return p[1] === q[1] && p[1] === label.y + label.h + 2 && Math.min(p[0], q[0]) <= label.x && Math.max(p[0], q[0]) >= label.x + label.w;
});

test("answers from two questions that arrive at one merge each carry their name over a stretch of their own", () => {
  const g = drawn({
    nodes: [["s", "start-event"], ["x", "exclusive-gateway", null, "First?"], ["a", "task"], ["b", "task"], ["y", "exclusive-gateway", null, "Second?"],
      ["c", "task"], ["d", "task"], ["j", "exclusive-gateway", null, null], ["t", "task"], ["e", "end-event"]],
    flows: [["s", "x"], ["x", "a", "one a"], ["x", "b", "one b"], ["x", "y", "one goes on"], ["x", "j", "from the first question"],
      ["y", "c", "two c"], ["y", "d", "two d"], ["y", "j", "from the second question"],
      ["a", "e"], ["b", "e"], ["c", "e"], ["d", "e"], ["j", "t"], ["t", "e"]],
  });
  const l = flowLayoutOf(g);
  assert.deepEqual(violationsOf(g, l), []);
  for (const key of ["Sequence_x_j", "Sequence_y_j"]) {
    const label = l.labels.find((x) => x.of === key);
    assert.ok(under(l.lines.find((x) => x.key === key), label));
    assert.ok(!l.lines.some((x) => x.key !== key && under(x, label)));
  }
});

test("a long answer at a stub in a lower lane keeps its name inside its own lane", () => {
  const long = "when the booking was found in the book and the guests";
  const g = drawn({
    lanes: ["Front", "Desk", "Back"],
    nodes: [["s", "start-event", "Front"], ["w", "exclusive-gateway", "Front", "Which?"], ["q", "end-event", "Front", "Party leaves the room now"],
      ["x", "exclusive-gateway", "Desk", "Booked?"], ["a", "task", "Desk"], ["b", "task", "Back"], ["e", "end-event", "Desk"]],
    flows: [["s", "w"], ["w", "q", "stop"], ["w", "x", "go"], ["x", "a", long], ["x", "b", "no"], ["a", "e"], ["b", "e"]],
  });
  const l = flowLayoutOf(g);
  assert.deepEqual(violationsOf(g, l), []);
  const label = l.labels.find((x) => x.of === "Sequence_x_a"), lane = l.lanes.find((x) => x.key === "Desk");
  assert.ok(label.h > 2 * 14 && label.y >= lane.y && label.y + label.h <= lane.y + lane.h);
});

test("a narrow flow with many named messages to one party grows to hold them, each on the party's edge", () => {
  // Cook the dishes tells every step of Seat a party, so Cook an order sends it eight named messages.
  const rows = ["Party arrived", "Check the booking", "Offer a free table", "Show the party to the table", "Hand out the menus", "Tell the kitchen", "Party seated"]
    .map((name) => `| step | ${name} | Seat a party |`);
  const { graph: restaurant } = graphOf(tree(edit(step("cook-an-order", "cook-the-dishes"), "| Dishes served | |",
    ["| Dishes served | |", "", "## Sends", "", "| Type | Entity | Owner |", "| --- | --- | --- |", ...rows].join("\n"))));
  const g = flowGraphOf(restaurant, restaurant.entities.find((e) => e.type === "flow" && e.name === "Cook an order").id), l = flowLayoutOf(g);
  const party = g.parties.find((p) => p.name === "Seat a party").key;
  assert.equal(g.messages.filter((m) => m.from === party || m.to === party).length, 8);
  assert.deepEqual(violationsOf(g, l), []);
});

test("the invariants catch a line that ends off its end's border and a line or a name off the drawing", () => {
  const g = flowGraphOf(graph, idOf("flow", "Build a change")), l = flowLayoutOf(g);
  const moved = (change) => { const c = structuredClone(l); change(c); return violationsOf(g, c); };
  const flow = l.lines.find((x) => x.kind === "flow"), message = l.lines.find((x) => x.kind === "message");
  assert.ok(moved((c) => { c.lines[0].points.at(-1)[0] -= 5; }).includes(`${flow.key} ends off the border of ${flow.to}`));
  assert.ok(moved((c) => { c.lines.find((x) => x.key === message.key).points.at(-1)[0] = -5; }).includes(`${message.key} leaves the drawing`));
  assert.ok(moved((c) => { c.lines.find((x) => x.key === message.key).points.at(-1)[1] -= 1; }).includes(`${message.key} ends off the border of ${message.to}`));
  assert.ok(moved((c) => { c.labels[0].x = c.width; }).includes(`the label of ${l.labels[0].of} leaves the drawing`));
});

// Parties 1 to n, and a flow of a start, one task and an end with messages between them.
const partiesOf = (n) => Array.from({ length: n }, (_, i) => ({ key: `Party_${i + 1}`, name: `Party ${i + 1}`, id: null }));
const told = (messages, n) => drawn({
  nodes: [["s", "message-start-event", null, "Order received"], ["a", "task", null, "Take the order"], ["e", "message-end-event", null, "Order done"]],
  flows: [["s", "a"], ["a", "e"]], parties: partiesOf(n), messages,
});

test("an event caught from five parties, or telling six, takes every message within its border", () => {
  const caught = told(partiesOf(5).map((p, i) => ({ key: `Message_${i}`, from: p.key, to: "s", name: `order from channel ${i + 1}` })), 5);
  const telling = told(partiesOf(6).map((p, i) => ({ key: `Message_${i}`, from: "e", to: p.key, name: `news for party ${i + 1}` })), 6);
  for (const g of [caught, telling]) assert.deepEqual(violationsOf(g, flowLayoutOf(g)), []);
});

test("a task with fourteen messages to and from one party takes every one within its border", () => {
  const g = told(Array.from({ length: 14 }, (_, i) => (i % 3
    ? { key: `Message_${i}`, from: "a", to: "Party_1", name: `message number ${i} with a long name` }
    : { key: `Message_${i}`, from: "Party_1", to: "a", name: `message number ${i} with a long name` })), 1);
  const l = flowLayoutOf(g);
  assert.deepEqual(violationsOf(g, l), []);
  assert.equal(l.labels.filter((x) => x.of.startsWith("Message_")).length, 14);
});
