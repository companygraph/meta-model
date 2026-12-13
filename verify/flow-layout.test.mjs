// flowLayoutOf, the place of every shape of one flow on a grid: the pool, its lanes, the steps and
// gateways, the data references and the other parties, the way of every line between them and the
// box of every name outside a shape. Held to the invariants of flow-invariants.mjs on every flow
// under test, and on three flows the pack's checks refuse, which are drawn all the same.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { flowFileOf, flowGraphOf, flowLayoutOf } from "../lib/flow.mjs";
import { F, K, dataObject, edit, exampleGraph, failures, flow as flowPage, flowsUnderTest, graphOf, kind, step, steps, tree } from "./flow-fixture.mjs";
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
  // message's step has a lane below it and the message turns round what stands there. Hand out
  // the menus reads the seated party, so its reference stands above it and it keeps its own
  // column rather than standing under the split.
  const { graph: restaurant } = graphOf(tree((m) => {
    edit(step("seat-a-party", "tell-the-kitchen"), "lane: Table tablet", "lane: Host")(m);
    edit(step("seat-a-party", "hand-out-the-menus"), "lane: Host", "lane: Table tablet")(m);
    edit(step("seat-a-party", "hand-out-the-menus"), "| Party seated | |", "| Party seated | |\n\n## Data\n\n| Data object | Access |\n| --- | --- |\n| Seated party | reads |")(m);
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
    flow("yes"), flow("no"), ...l.refs.map((r) => r.key), g.messages.find((m) => m.name === "Reviewed change").key,
  ];
  assert.equal(l.refs.length, g.uses.length);
  assert.deepEqual(l.labels.map((x) => x.of).sort(), expected.sort());
});

test("a name's box is wider than its text, so the viewer keeps \"no\" on one line", () => {
  // The viewer wraps a name that is not narrower than its box; the layout measures seven pixels
  // a character and fifteen a line.
  for (const name of ["Build a change", "Credit a charge"]) {
    const g = flowGraphOf(graph, idOf("flow", name)), l = flowLayoutOf(g);
    const no = l.labels.find((x) => x.of === g.flows.find((f) => f.name === "no").key);
    assert.equal(no.h, 15, name);
    assert.ok(no.w > "no".length * 7, name);
  }
});

test("a name under its shape keeps a gap above its lane's lower border", () => {
  for (const [name, g] of flowsUnderTest()) {
    const l = flowLayoutOf(g);
    for (const label of l.labels) {
      const node = g.nodes.find((n) => n.key === label.of);
      if (!node) continue;
      const home = node.lane ? l.lanes.find((b) => b.key === node.lane) : l.pool;
      assert.ok(label.y + label.h + 6 <= home.y + home.h, `${name}: ${node.name}`);
    }
  }
});

test("the invariants catch a name of a node that leaves its lane, or the pool where there are no lanes", () => {
  const g = flowGraphOf(graph, idOf("flow", "Build a change")), l = flowLayoutOf(g);
  const named = l.labels.find((x) => g.nodes.some((n) => n.key === x.of));
  const lane = l.lanes.find((b) => b.key === g.nodes.find((n) => n.key === named.of).lane);
  const moved = structuredClone(l);
  moved.labels.find((x) => x.of === named.of).y = lane.y + lane.h - 2;
  assert.ok(violationsOf(g, moved).includes(`the label of ${named.of} lies outside ${lane.key}`));
  const [, evening] = flowsUnderTest().find(([name]) => name === "Run an evening"), le = flowLayoutOf(evening);
  const first = le.labels.find((x) => evening.nodes.some((n) => n.key === x.of));
  const out = structuredClone(le);
  out.labels.find((x) => x.of === first.of).y = le.pool.y + le.pool.h - 2;
  assert.ok(violationsOf(evening, out).includes(`the label of ${first.of} lies outside ${evening.flow.key}`));
});

test("a data reference's name stands above it, and a step's names stand side by side, inside their shares where all fit", () => {
  // A name keeps to its share of the step, but where one of its words is wider, its share widens
  // and the row of names with it, and still no name reaches over its neighbor's.
  for (const [name, g] of flowsUnderTest()) {
    const l = flowLayoutOf(g);
    for (const step of l.nodes) {
      const mine = g.uses.filter((u) => u.node === step.key);
      const names = mine.map((u) => {
        const r = l.refs.find((x) => x.use === u.key), label = l.labels.find((x) => x.of === r.key);
        assert.ok(label.y + label.h <= r.y, `${name}: ${r.key} is not under its name`);
        return label;
      });
      if (mine.length < 2) continue;
      const share = Math.floor(step.w / mine.length);
      names.slice(1).forEach((b, i) => assert.ok(names[i].x + names[i].w <= b.x, `${name}: two names over ${step.key} reach over each other`));
      if (names.every((x) => x.w <= share)) names.forEach((x, i) => assert.ok(x.x >= step.x + i * share && x.x + x.w <= step.x + (i + 1) * share, `${name}: a name over ${step.key} leaves its share`));
    }
  }
});

test("the invariants catch a data reference that does not stand over its step", () => {
  const g = flowGraphOf(graph, idOf("flow", "Build a change")), l = flowLayoutOf(g);
  const [ref] = l.refs, step = l.nodes.find((n) => n.key === g.uses.find((u) => u.key === ref.use).node);
  const moved = (change) => { const c = structuredClone(l); change(c.refs[0]); return violationsOf(g, c); };
  assert.ok(moved((r) => { r.y = step.y + step.h + 40; }).includes(`${ref.key} does not stand over its step`));
  assert.ok(moved((r) => { r.x = step.x + step.w + 200; }).includes(`${ref.key} does not stand over its step`));
});

test("a data reference's name that is one long word stands on one line in a box that holds it, as wide as its column needs", () => {
  // Two references share a task; the first one's name is one word wider than its share of the
  // task, so the column widens and the name keeps whole, clear of its neighbor's.
  const word = "Specificationsdocument";
  const g = {
    ...drawn({ lanes: ["Desk"], nodes: [["s", "start-event", "Desk"], ["w", "task", "Desk", "Write it"], ["e", "end-event", "Desk"]], flows: [["s", "w"], ["w", "e"]] }),
    data: [{ key: "Data_a", id: "a", name: word }, { key: "Data_b", id: "b", name: "Reviewed change" }],
    uses: [{ key: "Use_w_a", node: "w", data: "Data_a", access: "reads" }, { key: "Use_w_b", node: "w", data: "Data_b", access: "writes" }],
  };
  const l = flowLayoutOf(g);
  assert.deepEqual(violationsOf(g, l), []);
  const name = l.labels.find((x) => x.of === "Reference_w_a");
  assert.equal(name.h, 15);
  assert.ok(name.w > word.length * 7);
});

test("the invariants catch a data reference's name that does not stand over it", () => {
  const g = flowGraphOf(graph, idOf("flow", "Build a change")), l = flowLayoutOf(g);
  const [ref] = l.refs, moved = structuredClone(l);
  moved.labels.find((x) => x.of === ref.key).x = ref.x + ref.w;
  assert.ok(violationsOf(g, moved).includes(`the label of ${ref.key} does not stand over it`));
});

test("references whose names are long single words each stand under their own name, and their lines run straight down", () => {
  // Each name is one word of twenty-three letters, wider than its share of the task. Over File
  // the papers the two stand in a row centred over the task, and each reference stands under its
  // own name, spread out as far as its line can still run straight down into its share. Over
  // Check the papers, three such names leave no place in a row where each reference stands more
  // under its own name than under another's, so the three take a level each, as above an event.
  const words = ["Abnahmeprotokollentwurf", "Rechnungskorrekturbeleg", "Lieferscheinsammelliste"];
  const files = tree(written("Check the papers", [
    { h1: "Papers arrived", tagline: "The papers are on the desk.", kind: "Start", lane: "Desk", leadsTo: ["Check the papers"] },
    { h1: "Check the papers", tagline: "The desk reads the papers.", kind: "Task", lane: "Desk", leadsTo: ["File the papers"], data: words.map((w) => [w, "reads"]) },
    { h1: "File the papers", tagline: "The desk files the papers.", kind: "Task", lane: "Desk", leadsTo: ["Papers filed"], data: [[words[0], "writes"], [words[2], "writes"]] },
    { h1: "Papers filed", tagline: "The papers are filed.", kind: "End", lane: "Desk" },
  ], words));
  assert.deepEqual(failures(files), []);
  const { graph: papers } = graphOf(files);
  const g = flowGraphOf(papers, papers.entities.find((e) => e.type === "flow" && e.name === "Check the papers").id), l = flowLayoutOf(g);
  assert.deepEqual(violationsOf(g, l), []);
  const refsOf = (name) => {
    const step = g.nodes.find((n) => n.name === name).key;
    return g.uses.filter((u) => u.node === step).map((u) => l.refs.find((r) => r.use === u.key));
  };
  const [check, file] = [refsOf("Check the papers"), refsOf("File the papers")];
  assert.equal(check.length, 3);
  assert.equal(file.length, 2);
  for (const r of [...check, ...file]) {
    const name = l.labels.find((x) => x.of === r.key), line = l.lines.find((x) => x.key === r.use);
    assert.ok(name.x < r.x + r.w && r.x < name.x + name.w, `${r.key} stands off its name`);
    assert.equal(line.points.length, 2);
    assert.equal(line.points[0][0], line.points[1][0]);
  }
  const step = l.nodes.find((n) => n.key === g.nodes.find((x) => x.name === "File the papers").key);
  assert.equal(file[0].y, file[1].y);
  assert.ok(file[0].x < step.x + 1 && file[1].x + file[1].w > step.x + step.w - 1);
  assert.equal(new Set(check.map((r) => r.y)).size, 3);
});

test("the invariants catch a node that touches its lane's border, or the pool's where there are no lanes", () => {
  const g = flowGraphOf(graph, idOf("flow", "Build a change")), l = flowLayoutOf(g);
  const node = l.nodes.find((n) => g.nodes.find((x) => x.key === n.key).kind === "step");
  const lane = l.lanes.find((b) => b.key === g.nodes.find((x) => x.key === node.key).lane);
  const moved = structuredClone(l);
  moved.nodes.find((n) => n.key === node.key).y = lane.y + lane.h - node.h;
  assert.ok(violationsOf(g, moved).includes(`${node.key} touches the border of ${lane.key}`));
  const [, evening] = flowsUnderTest().find(([name]) => name === "Run an evening"), le = flowLayoutOf(evening);
  const out = structuredClone(le);
  out.nodes[0].x = le.pool.x;
  assert.ok(violationsOf(evening, out).includes(`${le.nodes[0].key} touches the border of ${evening.flow.key}`));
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

// How often a line crosses the sequence flows: a stretch of it across a stretch of theirs, each
// strictly inside the other.
const crossingsOf = (l, key) => {
  const stretches = (points) => points.slice(1).map((q, i) => [points[i], q]);
  const mine = stretches(l.lines.find((x) => x.key === key).points);
  let n = 0;
  for (const f of l.lines.filter((x) => x.kind === "flow")) for (const s of stretches(f.points)) for (const t of mine) {
    const [flat, upright] = s[0][1] === s[1][1] ? [s, t] : [t, s];
    if (flat[0][1] !== flat[1][1] || upright[0][0] !== upright[1][0]) continue;
    const x = upright[0][0], y = flat[0][1];
    if (x > Math.min(flat[0][0], flat[1][0]) && x < Math.max(flat[0][0], flat[1][0]) && y > Math.min(upright[0][1], upright[1][1]) && y < Math.max(upright[0][1], upright[1][1])) n++;
  }
  return n;
};

test("a message goes down the gap at its step's left where the gap at its right holds a line it would cross", () => {
  // Take the order stands in the first column with Kitchen opened below it, whose line runs on
  // through the gap at Take the order's right; nothing runs in the gap at its left.
  const g = drawn({
    lanes: ["Front", "Back"],
    nodes: [["t", "task", "Front", "Take the order"], ["w", "end-event", "Front", "Order taken"], ["u", "start-event", "Back", "Kitchen opened"], ["v", "end-event", "Back", "Kitchen closed"]],
    flows: [["t", "w"], ["u", "v"]], parties: partiesOf(1), messages: [{ key: "Message_t", from: "t", to: "Party_1", name: "order" }],
  });
  const l = flowLayoutOf(g);
  assert.deepEqual(violationsOf(g, l), []);
  assert.equal(crossingsOf(l, "Message_t"), 0);
});

test("a message goes down the gap whose lines it crosses fewer of", () => {
  // Below Tell the kitchen stands Cook, led to from the left by one line and leading on to the
  // right by two: down the gap at the right the message would cross two, at the left one.
  const g = drawn({
    lanes: ["Front", "Back"],
    nodes: [["s", "start-event", "Front", "Party arrived"], ["t", "message-throw-event", "Front", "Tell the kitchen"], ["w", "end-event", "Front", "Party told"],
      ["p", "start-event", "Back", "Kitchen opened"], ["u", "task", "Back", "Cook"], ["x", "end-event", "Back", "Dish served"], ["y", "end-event", "Back", "Dish thrown away"]],
    flows: [["s", "t"], ["t", "w"], ["p", "u"], ["u", "x"], ["u", "y"]], parties: partiesOf(1), messages: [{ key: "Message_t", from: "t", to: "Party_1", name: "order" }],
  });
  const l = flowLayoutOf(g);
  assert.deepEqual(violationsOf(g, l), []);
  assert.equal(crossingsOf(l, "Message_t"), 1);
});

test("in a parallel split into three branches, the message from the step inside the branches crosses one sequence flow, the fewest it can", () => {
  // Seat a party with branches of one, two and three steps, as the page of drawn flows has it:
  // Tell the kitchen stands inside a ring of sequence flows, from the split along the hosts' two
  // steps to the join and back along the waiters' three, so every way down from it crosses one.
  const { g, l } = seatOf((m) => {
    for (const [path, text] of steps("seat-a-party", [
      { h1: "Take the drinks order", tagline: "The host asks what the table drinks.", kind: "Task", lane: "Host", leadsTo: ["Party seated"] },
      { h1: "Pour the water", tagline: "The waiter pours water for the table.", kind: "Task", lane: "Waiter", leadsTo: ["Bring the bread"] },
      { h1: "Bring the bread", tagline: "The waiter brings bread to the table.", kind: "Task", lane: "Waiter", leadsTo: ["Light the candle"] },
      { h1: "Light the candle", tagline: "The waiter lights the table's candle.", kind: "Task", lane: "Waiter", leadsTo: ["Party seated"] },
    ])) m.set(path, text);
    edit(step("seat-a-party", "hand-out-the-menus"), "| Party seated |", "| Take the drinks order |")(m);
    return edit(step("seat-a-party", "show-the-party-to-the-table"), "| Tell the kitchen |", "| Tell the kitchen |\n| Pour the water |")(m);
  });
  assert.equal(g.lanes.length, 3);
  assert.deepEqual(violationsOf(g, l), []);
  const tell = g.nodes.find((n) => n.name === "Tell the kitchen").key;
  assert.equal(crossingsOf(l, g.messages.find((m) => m.from === tell).key), 1);
});

test("a step that sends to a party and hears back from it shows the name of what it sends, clear of both lines", () => {
  // Cook the dishes answers Tell the kitchen, so Tell the kitchen both sends to Cook an order and
  // hears from it. What it sends is named by the step it reaches; what it hears reaches Tell the
  // kitchen itself, whose name stands beside it, and carries none.
  const { g, l } = seatOf(edit(step("cook-an-order", "cook-the-dishes"), "| Dishes served | |",
    "| Dishes served | |\n\n## Sends\n\n| Type | Entity | Owner | Message |\n| --- | --- | --- | --- |\n| step | Tell the kitchen | Seat a party | |"));
  const tell = g.nodes.find((n) => n.name === "Tell the kitchen").key;
  const sent = g.messages.filter((m) => m.from === tell), heard = g.messages.filter((m) => m.to === tell);
  assert.equal(sent.length, 1);
  assert.equal(heard.length, 1);
  assert.ok(sent[0].name && l.labels.some((x) => x.of === sent[0].key));
  assert.ok(heard[0].name === null && !l.labels.some((x) => x.of === heard[0].key));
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
    .map((name) => `| step | ${name} | Seat a party | |`);
  const { graph: restaurant } = graphOf(tree(edit(step("cook-an-order", "cook-the-dishes"), "| Dishes served | |",
    ["| Dishes served | |", "", "## Sends", "", "| Type | Entity | Owner | Message |", "| --- | --- | --- | --- |", ...rows].join("\n"))));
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

test("a flow whose source's row is clear up to the column before its target runs along that row and turns once", () => {
  // Write the draft leads past one column to Publish in the lane below, and nothing of the upper
  // lane stands in that column, so the line keeps to Write the draft's row up to the gap before
  // Publish and goes down there, where it climbed to the band between the lanes before.
  const g = drawn({
    lanes: ["Upper", "Lower"],
    nodes: [["s", "start-event", "Upper"], ["w", "task", "Upper", "Write the draft"], ["c", "task", "Lower", "Check the draft"],
      ["k", "task", "Lower", "Keep the draft"], ["p", "task", "Lower", "Publish"], ["e", "end-event", "Lower"]],
    flows: [["s", "w"], ["s", "c"], ["c", "k"], ["k", "p"], ["w", "p"], ["p", "e"]],
  });
  const l = flowLayoutOf(g);
  assert.deepEqual(violationsOf(g, l), []);
  const box = (key) => l.nodes.find((n) => n.key === key);
  const [w, k, p] = ["w", "k", "p"].map(box), mid = w.y + w.h / 2;
  const points = l.lines.find((x) => x.key === "Sequence_w_p").points;
  assert.equal(points.length, 4);
  assert.deepEqual(points[0], [w.x + w.w, mid]);
  assert.equal(points[1][1], mid);
  assert.ok(points[1][0] > k.x + k.w && points[1][0] < p.x);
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

test("two messages from one party into one step are two lines", () => {
  // A flow of seed 45024 shrunk to the eight messages that broke it: six reach Do part 01, four of
  // them from one party, two reach Work arrived. In the room above the first party one message's
  // way down stood on another's way up, which no order of more than seven tracks may do.
  const g = drawn({
    lanes: ["Warehouse", "Expert", "Desk"],
    nodes: [["arrived", "message-start-event", "Warehouse", "Work arrived"], ["p1", "message-catch-event", "Expert", "Do part 01"], ["m2", "exclusive-gateway", "Expert", null],
      ["p2", "message-catch-event", "Expert", "Do part 02"], ["p3", "message-catch-event", "Desk", "Do part 03"], ["j3", "parallel-gateway", "Desk", null], ["done", "end-event", "Expert", "Work done"]],
    flows: [["arrived", "p1"], ["p1", "m2"], ["m2", "p2"], ["p2", "p3"], ["p3", "j3"], ["j3", "done"], ["j3", "m2"]],
    parties: [["Party_back", "Work in the back office"], ["Party_branch", "Work of the regional branch"], ["Party_fifth", "Work of the fifth desk"]].map(([key, name]) => ({ key, name, id: key })),
    messages: [["Party_back", "arrived"], ["Party_branch", "arrived"], ["Party_back", "p1"], ["Party_back", "p1"], ["Party_back", "p1"], ["Party_back", "p1"], ["Party_branch", "p1"], ["Party_fifth", "p1"]]
      .map(([from, to], i) => ({ key: `Message_${i}`, from, to, name: null })),
  });
  assert.deepEqual(violationsOf(g, flowLayoutOf(g)), []);
});

test("a flow with sixty messages to and from twelve parties is laid out in well under a second", () => {
  // Every message claims a track in the room above the first party, so that room holds sixty; its
  // order is found move by move, each counted by what it changes. This takes a few milliseconds;
  // the bound is generous, so a slow machine does not fail it.
  const nodes = ["s", "a", "b", "c", "d", "e"];
  const g = drawn({
    lanes: ["Front", "Back"],
    nodes: [["s", "message-start-event", "Front", "Order received"], ["a", "task", "Front", "Take the order"], ["b", "message-catch-event", "Back", "Answer heard"],
      ["c", "task", "Back", "Check the order"], ["d", "message-catch-event", "Front", "Payment heard"], ["e", "end-event", "Front", "Order done"]],
    flows: [["s", "a"], ["a", "b"], ["b", "c"], ["c", "d"], ["d", "e"]],
    parties: Array.from({ length: 12 }, (_, i) => ({ key: `Party_${i}`, name: `Party ${i}`, id: null })),
    messages: Array.from({ length: 60 }, (_, i) => {
      const node = /** @type {string} */ (nodes[(i * 7) % nodes.length]), party = `Party_${(i * 5) % 12}`;
      return node === "a" || node === "c" ? { key: `Message_${i}`, from: node, to: party, name: `message ${i}` } : { key: `Message_${i}`, from: party, to: node, name: null };
    }),
  });
  const started = performance.now(), l = flowLayoutOf(g), took = performance.now() - started;
  assert.deepEqual(violationsOf(g, l), []);
  assert.ok(took < 1000, `${Math.round(took)} ms`);
});

// A flow of the restaurant's tree written anew: its page, its data objects and its steps, under
// a folder named from its name. A flow has one plain start, so a second start is a timer's, and
// the tree gains that kind where a page names it.
const written = (name, pages, objects = []) => (m) => {
  if (pages.some((p) => p.kind === "Timer start")) m.set(`${K}/timer-start.md`, kind("Timer start", "timer-start-event"));
  const dir = name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  m.set(`${F}/${dir}/${dir}.md`, flowPage({ h1: name, tagline: "A flow the layout is held to." }));
  if (!objects.length) m.set(`${F}/${dir}/flow-data-objects/README.md`, "# flow-data-objects\n\n> Nothing yet.\n");
  for (const o of objects) m.set(`${F}/${dir}/flow-data-objects/${o.toLowerCase().replace(/ /g, "-")}.md`, dataObject({ h1: o, tagline: "What the work keeps." }));
  for (const [path, text] of steps(dir, pages)) m.set(path, text);
  return m;
};

test("two desks that each send one answer to the other's merge draw the two answers as two lines", () => {
  // Each desk asks a question, and one answer of each crosses to the merge before the other
  // desk's next step, so the two answers run along one band between the desks, the one down and
  // the other up, at both of its ends.
  const files = tree(written("Sort the post", [
    { h1: "Letter arrived", tagline: "A letter is in the box.", kind: "Start", lane: "Front desk", leadsTo: ["Read the letter"] },
    { h1: "Read the letter", tagline: "The front desk reads the letter.", kind: "Task", lane: "Front desk", question: "For the back office?",
      leadsTo: [["File the letter", "no"], ["Answer the parcel note", "yes"]] },
    { h1: "File the letter", tagline: "The letter goes in the file.", kind: "Task", lane: "Front desk", leadsTo: ["Letter filed"] },
    { h1: "Letter filed", tagline: "The letter is in the file.", kind: "End", lane: "Front desk" },
    { h1: "Parcel arrived", tagline: "A parcel is at the back door.", kind: "Timer start", lane: "Back office", leadsTo: ["Open the parcel"] },
    { h1: "Open the parcel", tagline: "The back office opens the parcel.", kind: "Task", lane: "Back office", question: "For the front desk?",
      leadsTo: [["Answer the parcel note", "no"], ["File the letter", "yes"]] },
    { h1: "Answer the parcel note", tagline: "The back office answers the note in the parcel.", kind: "Task", lane: "Back office", leadsTo: ["Note answered"] },
    { h1: "Note answered", tagline: "The note is answered.", kind: "End", lane: "Back office" },
  ]));
  assert.deepEqual(failures(files), []);
  const { graph: sorted } = graphOf(files);
  const g = flowGraphOf(sorted, sorted.entities.find((e) => e.type === "flow" && e.name === "Sort the post").id);
  assert.equal(g.lanes.length, 2);
  assert.deepEqual(violationsOf(g, flowLayoutOf(g)), []);
});

// A generator of numbers from a seed, the same on every run and every machine (mulberry32).
const numbers = (seed) => {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

// Random flows of the restaurant's tree from one seed: five to eighteen steps in one to four
// lanes, each step leading to the next, many also further on or back, on a question or a
// parallel split; some have a second start that joins the path halfway, some steps read and write
// data and some send to a customer. The rich ones run to thirty steps in five lanes, with a second
// start that may catch a message from an outside party, a step that sends to another flow, a
// step that reads and writes one object, and an object named by one long word. Those with many
// parties are rich and more: some steps catch a message, and tasks send to steps that catch in
// the flows before them, so a step can hear from several parties at once. The long ones have
// many parties and give some answers of three lines, which arrive beside steps that have data and
// send to the party above. Each flow is named `Work <seed>-<k>`, and the same seed gives the same
// flows in the same order.
/** @param {number} seed @param {number} count @param {"plain" | "rich" | "parties" | "long"} mode */
const randomFlows = (seed, count, mode) => {
  const rich = mode !== "plain", parties = mode === "parties" || mode === "long", long = mode === "long";
  const LONG = ["when the customer has not paid yet", "maybe when the order is not complete yet", "only if the expert asks for it"];
  const random = numbers(seed), below = (n) => Math.floor(random() * n);
  const LANES = ["Desk", "Expert", "Finance", "Warehouse", "Legal"].slice(0, rich ? 5 : 4);
  const OBJECTS = ["Order", "Invoice", "Delivery note", "Specificationsdocument"].slice(0, rich ? 4 : 3);
  const flows = Array.from({ length: count }, (_, k) => {
    const n = 5 + below(rich ? 26 : 14), lanes = LANES.slice(0, 1 + below(LANES.length)), objects = new Set(), second = random() < 0.3 ? 2 + below(n - 3) : 0;
    const stepName = (i) => (i === 0 ? "Work arrived" : i === n - 1 ? "Work done" : i === n ? "More work arrived" : `Do part ${String(i).padStart(2, "0")}`);
    const pages = Array.from({ length: n }, (_, i) => {
      const p = { h1: stepName(i), tagline: "A part of the work.", kind: i === 0 ? "Start" : i === n - 1 ? "End" : "Task", lane: lanes[below(lanes.length)] };
      if (parties && i === 0 && random() < 0.5) p.kind = "Message start";
      if (parties && i > 0 && i < n - 1 && random() < 0.2) p.kind = "Message catch";
      if (i === n - 1) return p;
      const targets = new Set([i + 1]);
      if (i > 0 && random() < 0.6) for (let j = 1 + below(2); j > 0; j--) targets.add(random() < 0.3 && i > 2 ? 1 + below(i - 1) : Math.min(n - 1, i + 2 + below(4)));
      const list = [...targets];
      if (list.length === 1) p.leadsTo = [stepName(list[0])];
      else if (random() < 0.75) Object.assign(p, { question: `Is part ${i} good?`, leadsTo: list.map((t, j) => [stepName(t), long && random() < 0.4 ? LONG[j] : ["yes", "no", "later"][j]]) });
      else Object.assign(p, { split: "parallel", leadsTo: list.map(stepName) });
      if (i > 0 && random() < 0.3) {
        const named = [...new Set(Array.from({ length: 1 + below(3) }, () => OBJECTS[below(OBJECTS.length)]))];
        for (const o of named) objects.add(o);
        p.data = named.map((o) => [o, random() < 0.5 ? "reads" : "writes"]);
        if (rich && random() < 0.3) p.data.push([named[0], p.data[0][1] === "reads" ? "writes" : "reads"]);
      }
      const sends = !parties || p.kind === "Task";
      if (i > 0 && random() < 0.1 && sends) p.messageTo = "Customer";
      if (rich && i > 0 && random() < 0.05 && sends) p.sends = [["step", "Order announced", "Cook an order"]];
      if (parties && k > 0 && sends && random() < 0.4) p.sends = [...(p.sends ?? []), ...Array.from({ length: 1 + below(3) }, () => ({ flow: below(k), pick: below(1000) }))];
      return p;
    });
    if (second) {
      const start = { h1: stepName(n), tagline: "More work comes in.", kind: rich && random() < 0.6 ? "Message start" : "Timer start", lane: lanes[below(lanes.length)], leadsTo: [stepName(second)] };
      if (start.kind === "Message start") start.messageFrom = random() < 0.5 ? "Customer" : "Bank";
      pages.push(start);
    }
    return { name: `Work ${seed}-${String(k).padStart(3, "0")}`, pages, objects: [...objects] };
  });
  // A send to a flow before names one of its steps that catch, and a step that catches what no
  // flow of the batch sends hears from an outside party.
  const heard = new Set();
  for (const f of flows) for (const p of f.pages) if (p.sends) p.sends = p.sends.map((x) => {
    if (Array.isArray(x)) return x;
    const o = /** @type {(typeof flows)[number]} */ (flows[x.flow]), catching = o.pages.filter((q) => q.kind === "Message catch" || q.kind === "Message start");
    const step = (catching.length ? catching[x.pick % catching.length] : o.pages[x.pick % o.pages.length]).h1;
    heard.add(`${o.name}\u0000${step}`);
    return ["step", step, o.name];
  });
  for (const f of flows) for (const p of f.pages)
    if ((p.kind === "Message catch" || p.kind === "Message start") && !p.messageFrom && !heard.has(`${f.name}\u0000${p.h1}`)) p.messageFrom = p.h1.length % 2 ? "Customer" : "Bank";
  return flows;
};

test("random flows the pack's checks pass are drawn with every invariant held, whatever order the graph is in", () => {
  // Several seeds, plain, rich and with many parties, written into one tree, which the checks
  // read once; every flow they pass is laid out and held to the invariants, and read again from
  // the graph in another order. A run is drawn whole and only its flows from the given one on are
  // written, since the checks cost most of the time. Seeds 5 and 6 end in two starts, the second a
  // timer's, that cross to neighboring columns, Work 5-068 and Work 6-055, which once drew two
  // flows as one line; the five rich flows of seed 1 carry three to five messages each, to and
  // from parties in more than one room below the pool; in the eight flows of seed 10 the first
  // hears from the seven after it, two messages from one party at one step, which once drew two
  // messages as one line; in the eight flows of seed 156 with long answers, Work 156-001 once drew
  // a message to the party above through an answer's name of three lines.
  const RUNS = [[5, 69, "plain", 49], [6, 56, "plain", 36], [1003, 8, "rich", 0], [1, 5, "rich", 0], [10, 8, "parties", 0], [156, 8, "long", 0]];
  const flows = RUNS.flatMap(([seed, count, mode, from]) => randomFlows(seed, count, mode).slice(from));
  const files = tree((m) => { m.set(`${K}/message-catch.md`, kind("Message catch", "message-catch-event")); for (const f of flows) written(f.name, f.pages, f.objects)(m); return m; });
  const failing = new Set(failures(files).map((f) => f.match(/^model\/flows\/(work-\d+-\d+)\//)?.[1] ?? f));
  const { graph } = graphOf(files);
  const random = numbers(7), below = (n) => Math.floor(random() * n);
  const shuffle = (list) => {
    const out = [...list];
    for (let i = out.length - 1; i > 0; i--) { const j = below(i + 1); [out[i], out[j]] = [out[j], out[i]]; }
    return out;
  };
  const shuffled = { ...graph, entities: shuffle(graph.entities), edges: shuffle(graph.edges) };
  const kept = flows.map((f) => f.name).filter((name) => !failing.has(name.toLowerCase().replace(/ /g, "-")));
  assert.ok(kept.length > flows.length / 2, `${kept.length} of ${flows.length} flows pass the checks`);
  const broken = [];
  for (const name of kept) {
    const id = graph.entities.find((e) => e.type === "flow" && e.name === name).id, g = flowGraphOf(graph, id);
    const found = violationsOf(g, flowLayoutOf(g));
    if (found.length) broken.push(`${name}: ${found[0]}`);
    assert.deepEqual(flowGraphOf(shuffled, id), g, name);
  }
  assert.deepEqual(broken, []);
});

test("two desks whose first steps each lead to the other desk's next step draw the two flows as two lines", () => {
  // Read the letter leads down to Answer the parcel and Open the parcel up to File the parcel,
  // each to the next column: an X between neighboring columns, whose stubs once shared a row.
  const files = tree(written("Swap the desks", [
    { h1: "Letter arrived", tagline: "A letter is in the box.", kind: "Start", lane: "Front desk", leadsTo: ["Read the letter"] },
    { h1: "Read the letter", tagline: "The front desk reads the letter.", kind: "Task", lane: "Front desk", leadsTo: ["Answer the parcel"] },
    { h1: "File the parcel", tagline: "The front desk files the parcel.", kind: "Task", lane: "Front desk", leadsTo: ["Letter filed"] },
    { h1: "Letter filed", tagline: "The letter is in the file.", kind: "End", lane: "Front desk" },
    { h1: "Parcel arrived", tagline: "A parcel is at the back door.", kind: "Timer start", lane: "Back office", leadsTo: ["Open the parcel"] },
    { h1: "Open the parcel", tagline: "The back office opens the parcel.", kind: "Task", lane: "Back office", leadsTo: ["File the parcel"] },
    { h1: "Answer the parcel", tagline: "The back office answers the note in the parcel.", kind: "Task", lane: "Back office", leadsTo: ["Parcel answered"] },
    { h1: "Parcel answered", tagline: "The parcel is answered.", kind: "End", lane: "Back office" },
  ]));
  assert.deepEqual(failures(files), []);
  const { graph: swapped } = graphOf(files);
  const g = flowGraphOf(swapped, swapped.entities.find((e) => e.type === "flow" && e.name === "Swap the desks").id);
  assert.deepEqual(violationsOf(g, flowLayoutOf(g)), []);
});

test("two splits whose answers cross to two merges, every facing top and bottom taken, draw the two answers as two lines", () => {
  // x and y each send one answer to the other's merge in the next column; x's bottom goes on to
  // q and y's top to r, which lie further, and each merge takes another flow from further on that
  // side. The answer turned has no top or bottom to leave by, so it turns into its target's row
  // just before the target, right of every track in the gap.
  const g = drawn({
    lanes: ["L0", "L1", "L2", "L3"],
    nodes: [["v", "task", "L0"], ["x", "exclusive-gateway", "L1", null], ["y", "exclusive-gateway", "L2", null], ["w", "task", "L3"],
      ["r", "task", "L0"], ["m1", "exclusive-gateway", "L1", null], ["m2", "exclusive-gateway", "L2", null], ["q", "task", "L3"],
      ["n1", "task", "L1"], ["n2", "task", "L2"]],
    flows: [["x", "m2"], ["x", "q"], ["y", "m1"], ["y", "r"], ["w", "m1"], ["v", "m2"], ["m1", "n1"], ["m2", "n2"]],
  });
  assert.deepEqual(violationsOf(g, flowLayoutOf(g)), []);
});

test("a flow turned out of a merge leaves by no side a flow comes in by, and the merge keeps its top", () => {
  // a leads down into the merge m, which takes it on its top; m and u each lead into the other's
  // lane in the next column, an X, so the last pass turns m's flow. The side that faces its
  // target is m's top, where a's flow comes in, so m's flow takes another way.
  const g = drawn({
    lanes: ["L0", "L1"],
    nodes: [["a", "task", "L0"], ["s", "start-event", "L1"], ["u", "task", "L0"], ["m", "exclusive-gateway", "L1", null], ["t", "task", "L1"], ["v", "task", "L0"], ["e", "end-event", "L0"]],
    flows: [["a", "u"], ["a", "m"], ["s", "m"], ["u", "t"], ["m", "v"], ["t", "e"], ["v", "e"]],
  });
  const l = flowLayoutOf(g);
  assert.deepEqual(violationsOf(g, l), []);
  const m = l.nodes.find((n) => n.key === "m"), top = [m.x + m.w / 2, m.y];
  assert.deepEqual(l.lines.find((x) => x.key === "Sequence_a_m").points.at(-1), top);
  assert.notDeepEqual(l.lines.find((x) => x.key === "Sequence_m_v").points[0], top);
});

// The centre across of a node's box, and the nodes of one lane.
const centreOf = (l, key) => { const b = l.nodes.find((n) => n.key === key); return b.x + b.w / 2; };

test("a step whose only way in comes from another lane stands over or under that node, and the flow runs straight between them", () => {
  // In Build a change both answers of Change accepted? climb into the Backend Engineer lane, so
  // both could stand over the split; Fix the findings leads back, to the merge before Run the
  // suite, and takes the split's column and its top before Write the draft page, which leads on
  // and takes the next column. The lane keeps one row, and the picture is 1476 × 844, a row lower
  // than before (1414 × 1060) and a column wider than with Write the draft page over the split.
  const g = flowGraphOf(graph, idOf("flow", "Build a change")), l = flowLayoutOf(g);
  assert.deepEqual(violationsOf(g, l), []);
  const key = (name) => g.nodes.find((n) => n.name === name).key, box = (name) => l.nodes.find((n) => n.key === key(name));
  const split = box("Change accepted?"), fix = box("Fix the findings"), draft = box("Write the draft page");
  assert.equal(centreOf(l, key("Fix the findings")), centreOf(l, key("Change accepted?")));
  assert.ok(fix.y + fix.h < split.y);
  const no = l.lines.find((x) => x.from === key("Change accepted?") && x.to === key("Fix the findings"));
  assert.deepEqual(no.points, [[split.x + split.w / 2, split.y], [fix.x + fix.w / 2, fix.y + fix.h]]);
  assert.ok(draft.x > split.x + split.w);
  const engineer = g.lanes[0].key;
  assert.equal(new Set(g.nodes.filter((n) => n.lane === engineer && n.kind === "step").map((n) => l.nodes.find((b) => b.key === n.key).y + l.nodes.find((b) => b.key === n.key).h / 2)).size, 1);
  assert.ok(l.width < 1500 && l.height < 910, `${l.width} × ${l.height}`);
});

// Two lanes or three, a node P in one and N, led to only by P, in another, with what the case puts
// in the column P stands in.
const sharing = ({ lanes, nodes, flows }) => {
  const g = drawn({ lanes, nodes, flows });
  return { g, l: flowLayoutOf(g) };
};

test("a step keeps the next column where its place in the column before is taken", () => {
  // N in the upper lane is led to only by P in the lower one; the upper lane's place in P's
  // column holds q.
  const { g, l } = sharing({
    lanes: ["Upper", "Lower"],
    nodes: [["s", "start-event", "Upper"], ["q", "task", "Upper", "Keep the queue"],
      ["t", "start-event", "Lower"], ["p", "task", "Lower", "Pack the box"], ["n", "task", "Upper", "Note the box"], ["f", "end-event", "Upper"]],
    flows: [["s", "q"], ["t", "p"], ["p", "n"], ["n", "f"]],
  });
  assert.deepEqual(violationsOf(g, l), []);
  assert.equal(centreOf(l, "q"), centreOf(l, "p"));
  assert.ok(centreOf(l, "n") > centreOf(l, "p"));
  // Without q, n stands over p.
  const free = sharing({
    lanes: ["Upper", "Lower"],
    nodes: [["s", "start-event", "Upper"], ["t", "start-event", "Lower"], ["p", "task", "Lower", "Pack the box"], ["n", "task", "Upper", "Note the box"], ["f", "end-event", "Upper"]],
    flows: [["t", "p"], ["p", "n"], ["n", "f"]],
  });
  assert.deepEqual(violationsOf(free.g, free.l), []);
  assert.equal(centreOf(free.l, "n"), centreOf(free.l, "p"));
});

test("a step keeps the next column where a shape stands between it and the node before", () => {
  // N in the top lane is led to only by P in the bottom one; the middle lane holds m in P's column.
  const { g, l } = sharing({
    lanes: ["Top", "Middle", "Bottom"],
    nodes: [["s", "start-event", "Middle"], ["m", "task", "Middle", "Mind the middle"], ["e", "end-event", "Middle"],
      ["t", "start-event", "Bottom"], ["p", "task", "Bottom", "Pack the box"], ["n", "task", "Top", "Note the box"], ["f", "end-event", "Top"]],
    flows: [["s", "m"], ["m", "e"], ["t", "p"], ["p", "n"], ["n", "f"]],
  });
  assert.deepEqual(violationsOf(g, l), []);
  assert.equal(centreOf(l, "m"), centreOf(l, "p"));
  assert.ok(centreOf(l, "n") > centreOf(l, "p"));
  // Without m, n stands over p.
  const clear = sharing({
    lanes: ["Top", "Middle", "Bottom"],
    nodes: [["t", "start-event", "Bottom"], ["p", "task", "Bottom", "Pack the box"], ["n", "task", "Top", "Note the box"], ["f", "end-event", "Top"]],
    flows: [["t", "p"], ["p", "n"], ["n", "f"]],
  });
  assert.deepEqual(violationsOf(clear.g, clear.l), []);
  assert.equal(centreOf(clear.l, "n"), centreOf(clear.l, "p"));
});

test("a step with data keeps the next column where it would stand under the node before", () => {
  // N in the lower lane reads an object, so its reference stands above it, where the line from P
  // would come down.
  const base = drawn({
    lanes: ["Upper", "Lower"],
    nodes: [["t", "start-event", "Upper"], ["p", "task", "Upper", "Pack the box"], ["n", "task", "Lower", "Note the box"], ["f", "end-event", "Lower"]],
    flows: [["t", "p"], ["p", "n"], ["n", "f"]],
  });
  const g = { ...base, data: [{ key: "Data_list", id: "list", name: "Packing list" }], uses: [{ key: "Use_n_list", node: "n", data: "Data_list", access: "reads" }] };
  const l = flowLayoutOf(g);
  assert.deepEqual(violationsOf(g, l), []);
  assert.ok(centreOf(l, "n") > centreOf(l, "p"));
  // Without the data, n stands under p.
  const bare = flowLayoutOf(base);
  assert.deepEqual(violationsOf(base, bare), []);
  assert.equal(centreOf(bare, "n"), centreOf(bare, "p"));
});

test("of two steps that could stand over one node and neither leads back, the first in the nodes' order does", () => {
  // Ready? sends both its answers up into the upper lane; Note it comes first and stands over the
  // split, File it takes the next column.
  const { g, l } = sharing({
    lanes: ["Upper", "Lower"],
    nodes: [["s", "start-event", "Lower"], ["x", "exclusive-gateway", "Lower", "Ready?"], ["a", "task", "Upper", "Note it"], ["b", "task", "Upper", "File it"],
      ["e", "end-event", "Upper"], ["f", "end-event", "Upper"]],
    flows: [["s", "x"], ["x", "a", "yes"], ["x", "b", "no"], ["a", "e"], ["b", "f"]],
  });
  assert.deepEqual(violationsOf(g, l), []);
  assert.equal(centreOf(l, "a"), centreOf(l, "x"));
  assert.ok(centreOf(l, "b") > centreOf(l, "x"));
});

test("where the step that leads back cannot stand over the node, the step that leads on does", () => {
  // Ready? sends Redo it, which leads back to the start, and Note it, which leads on, up into the
  // upper lane. Redo it comes first, but its place in the split's column, the upper lane's second
  // row, holds Queue two, so it keeps its own column; Note it, in the row below, stands over the
  // split, and the split's top is its own.
  const { g, l } = sharing({
    lanes: ["Upper", "Lower"],
    nodes: [["u", "start-event", "Upper"], ["q0", "task", "Upper", "Queue one"], ["q1", "task", "Upper", "Queue two"], ["r", "task", "Upper", "Read the queue"],
      ["s", "start-event", "Lower"], ["x", "exclusive-gateway", "Lower", "Ready?"], ["b", "task", "Upper", "Redo it"], ["a", "task", "Upper", "Note it"],
      ["e", "end-event", "Upper"], ["f", "end-event", "Upper"]],
    flows: [["u", "q0"], ["u", "q1"], ["q0", "r"], ["r", "f"], ["s", "x"], ["x", "b", "no"], ["x", "a", "yes"], ["b", "s"], ["a", "e"]],
  });
  assert.deepEqual(violationsOf(g, l), []);
  assert.equal(centreOf(l, "q1"), centreOf(l, "x"));
  assert.ok(centreOf(l, "b") > centreOf(l, "x"));
  assert.equal(centreOf(l, "a"), centreOf(l, "x"));
  const x = l.nodes.find((n) => n.key === "x");
  assert.deepEqual(l.lines.find((y) => y.key === "Sequence_x_a").points[0], [x.x + x.w / 2, x.y]);
});

test("the invariants catch a sequence flow that ends left of where it starts, or at its x by more than one stretch", () => {
  const g = flowGraphOf(graph, idOf("flow", "Build a change")), l = flowLayoutOf(g);
  const line = l.lines.find((x) => x.kind === "flow" && !x.back), moved = structuredClone(l);
  const points = moved.lines.find((x) => x.key === line.key).points, [x0] = points[0];
  points.splice(0, points.length, ...points.map(([, y], i) => [i === 0 ? x0 : x0 - 1, y]));
  assert.ok(violationsOf(g, moved).includes(`${line.key} ends left of where it starts`));
  // A flow that comes back to its start's x by a way of three stretches is named; one straight up
  // or down is not.
  const round = structuredClone(l), [[x, y]] = line.points;
  round.lines.find((z) => z.key === line.key).points = [[x, y], [x + 20, y], [x + 20, y - 30], [x, y - 30]];
  assert.ok(violationsOf(g, round).includes(`${line.key} ends above or below where it starts but is not one vertical stretch`));
  const yes = l.lines.find((z) => z.points.length === 2 && z.kind === "flow" && z.points[0][0] === z.points[1][0]);
  assert.ok(yes && !violationsOf(g, l).some((v) => v.startsWith(yes.key)));
});

test("a long answer that alone reaches a step keeps its name in the room above the step's row, clear of the band", () => {
  // Do it stands under the question, so its line to the merge runs along the band above the
  // lower lane, past the column where the long answer to Third carries its name; the name is the
  // only one into Third, and is taller than the row above its line.
  const long = "maybe when the order is not complete yet and the guest still waits at the door";
  const g = drawn({
    lanes: ["Front", "Back"],
    nodes: [["s", "start-event", "Front"], ["x", "exclusive-gateway", "Front", "Is it ready?"], ["d", "task", "Back", "Do it"], ["t", "task", "Back", "Third"],
      ["m", "exclusive-gateway", "Front", null], ["e", "end-event", "Front"]],
    flows: [["s", "x"], ["x", "d", "yes"], ["x", "m", "no"], ["x", "t", long], ["d", "m"], ["t", "m"], ["m", "e"]],
  });
  const l = flowLayoutOf(g);
  assert.deepEqual(violationsOf(g, l), []);
  const name = l.labels.find((x) => x.of === "Sequence_x_t"), lane = l.lanes.find((b) => b.key === "Back");
  assert.ok(name.y >= lane.y && name.y + name.h <= lane.y + lane.h);
});

test("with two other parties the first stands above the pool and its message runs straight down from it", () => {
  // Cook an order hears from Seat a party, the first party its path meets, and tells the Guest.
  const [, g] = flowsUnderTest().find(([name]) => name === "Cook an order"), l = flowLayoutOf(g);
  assert.deepEqual(violationsOf(g, l), []);
  assert.equal(g.parties.length, 2);
  const [first, second] = g.parties.map((p) => l.parties.find((b) => b.key === p.key));
  assert.ok(first.y + first.h < l.pool.y && second.y > l.pool.y + l.pool.h);
  // Each party has one message, and its room is as high above the pool as the other's below.
  assert.equal(l.pool.y - (first.y + first.h), second.y - (l.pool.y + l.pool.h));
  const heard = l.lines.find((x) => x.kind === "message" && x.from === g.parties[0].key);
  const start = l.nodes.find((n) => n.key === heard.to);
  assert.deepEqual(heard.points, [[start.x + start.w / 2, first.y + first.h], [start.x + start.w / 2, start.y]]);
});

test("a flow with two parties and messages to each in turn keeps every message within the pools' width", () => {
  // Four tasks, each sending to one party and hearing from the other, the parties taking turns.
  const tasks = ["a", "b", "c", "d"];
  const g = drawn({
    lanes: ["Front", "Back"],
    nodes: [["s", "start-event", "Front"], ...tasks.map((k, i) => [k, "task", i % 2 ? "Back" : "Front", `Step ${k}`]), ["e", "end-event", "Front"]],
    flows: [["s", "a"], ["a", "b"], ["b", "c"], ["c", "d"], ["d", "e"]],
    parties: partiesOf(2),
    messages: tasks.flatMap((k, i) => [
      { key: `Message_${k}_out`, from: k, to: `Party_${1 + (i % 2)}`, name: `news from ${k}` },
      { key: `Message_${k}_in`, from: `Party_${2 - (i % 2)}`, to: k, name: null },
    ]),
  });
  const l = flowLayoutOf(g);
  assert.deepEqual(violationsOf(g, l), []);
  for (const line of l.lines.filter((x) => x.kind === "message"))
    for (const [x] of line.points) assert.ok(x >= l.pool.x && x <= l.pool.x + l.pool.w, `${line.key} leaves the pools' width at ${x}`);
});

test("a step with data sends to the party above from its top, past its references, which stay where they are", () => {
  // Write it reads two objects and sends to the first party, which stands above the pool.
  const base = drawn({
    lanes: ["Desk"],
    nodes: [["s", "start-event", "Desk"], ["w", "task", "Desk", "Write it"], ["e", "end-event", "Desk"]],
    flows: [["s", "w"], ["w", "e"]], parties: partiesOf(2),
    messages: [{ key: "Message_w", from: "w", to: "Party_1", name: "draft" }, { key: "Message_e", from: "e", to: "Party_2", name: "done" }],
  });
  const data = { data: [{ key: "Data_a", id: "a", name: "Order" }, { key: "Data_b", id: "b", name: "Invoice" }],
    uses: [{ key: "Use_w_a", node: "w", data: "Data_a", access: "reads" }, { key: "Use_w_b", node: "w", data: "Data_b", access: "writes" }] };
  const g = { ...base, ...data }, l = flowLayoutOf(g);
  assert.deepEqual(violationsOf(g, l), []);
  const step = l.nodes.find((n) => n.key === "w"), line = l.lines.find((x) => x.key === "Message_w");
  assert.equal(line.points[0][1], step.y);
  assert.ok(line.points[0][0] > step.x && line.points[0][0] < step.x + step.w);
  // Its references stand over the step as they do with no message at all.
  const quiet = { ...g, messages: [], parties: [] }, lq = flowLayoutOf(quiet), sq = lq.nodes.find((n) => n.key === "w");
  for (const r of l.refs) {
    const q = lq.refs.find((x) => x.key === r.key);
    assert.deepEqual([r.x - step.x, step.y - r.y], [q.x - sq.x, sq.y - q.y], r.key);
  }
});

test("a message to the party above passes no name on its way from under a step's references to the gap", () => {
  // Write it has two references and sends to Customer, the first of two parties, so its message
  // runs along the room under the references into a gap. "only if the expert asks for it", three
  // lines, arrives at its left and reaches above its row; with a name of three lines on its own
  // way out, the gap at its right holds one too, and the message passes above both, its
  // references raised over it; with only the name at its right, it takes the gap at its left.
  const of = (arriving, leaving) => drawn({
    lanes: ["Desk", "Expert"],
    nodes: [["s", "start-event", "Desk", "Work arrived"], ["m", "exclusive-gateway", "Desk", null], ["a", "task", "Desk", "Check it"], ["x", "exclusive-gateway", "Desk", "Is it ready?"],
      ["b", "task", "Expert", "Do it"], ["c", "message-catch-event", "Expert", "Wait"], ["w", "task", "Expert", "Write it"], ["e", "end-event", "Expert", "Work done"], ["f", "end-event", "Expert", "Work written"]],
    flows: [["s", "m"], ["m", "a"], ["a", "x"], ["x", "b", "yes"], ["x", "c", "no"], ["x", "w", arriving], ["b", "e"], ["c", "m"], ["w", "f", leaving]],
    parties: [{ key: "Party_1", name: "Customer", id: null }, { key: "Party_2", name: "Supplier", id: null }],
    messages: [{ key: "Message_w", from: "w", to: "Party_1", name: null }, { key: "Message_c", from: "Party_2", to: "c", name: null }],
  });
  const data = { data: [{ key: "Data_a", id: "a", name: "Order" }, { key: "Data_b", id: "b", name: "Invoice" }],
    uses: [{ key: "Use_w_a", node: "w", data: "Data_a", access: "writes" }, { key: "Use_w_b", node: "w", data: "Data_b", access: "writes" }] };
  const leaving = "when the order is complete at last";
  for (const [arriving, side] of [["only if the expert asks for it", "above"], ["later", "left"]]) {
    const g = { ...of(arriving, leaving), ...data }, l = flowLayoutOf(g);
    assert.deepEqual(violationsOf(g, l), [], arriving);
    const step = l.nodes.find((n) => n.key === "w"), [, [, y], [x]] = l.lines.find((z) => z.key === "Message_w").points;
    const names = l.labels.filter((z) => z.of === "Sequence_x_w" || z.of === "Sequence_w_f");
    if (side === "above") assert.ok(names.every((z) => y < z.y), `${y} under a name`);
    else assert.ok(x < step.x, `${x} not left of the step`);
    for (const r of l.refs) assert.ok(r.y + r.h < y, `${r.key} stands on the message`);
  }
});

// An event that hears four messages from the first of two parties and writes two objects, and a
// task that sends to that party and hears from it, with three references.
const crowded = () => drawn({
  lanes: ["Desk"],
  nodes: [["s", "start-event", "Desk", "Work arrived"], ["c", "message-catch-event", "Desk", "Answers heard"], ["t", "task", "Desk", "Sort the answers"], ["e", "end-event", "Desk", "Work done"]],
  flows: [["s", "c"], ["c", "t"], ["t", "e"]],
  parties: partiesOf(2),
  messages: [...[1, 2, 3, 4].map((i) => ({ key: `Message_c${i}`, from: "Party_1", to: "c", name: null })),
    { key: "Message_t_out", from: "t", to: "Party_1", name: "sorted" }, { key: "Message_t_in", from: "Party_1", to: "t", name: null }, { key: "Message_e", from: "e", to: "Party_2", name: "done" }],
});
const crowdedData = {
  data: [{ key: "Data_a", id: "a", name: "Order" }, { key: "Data_b", id: "b", name: "Invoice" }, { key: "Data_c", id: "c", name: "Specificationsdocument" }],
  uses: [{ key: "Use_c_a", node: "c", data: "Data_a", access: "writes" }, { key: "Use_c_b", node: "c", data: "Data_b", access: "writes" },
    { key: "Use_t_a", node: "t", data: "Data_a", access: "reads" }, { key: "Use_t_b", node: "t", data: "Data_b", access: "both" }, { key: "Use_t_c", node: "t", data: "Data_c", access: "writes" }],
};

test("a message to the party above ends a track or more from every data line on its step, however crowded the top", () => {
  // Answers heard, 36 px across, has two references and hears four messages from the party above:
  // no place on its top keeps a track from both lines where they stand, so its references take
  // levels, their lines come in at the top's left end, and the four messages share one place at
  // its right. Sort the answers sends and hears, beside three references with four lines.
  const g = { ...crowded(), ...crowdedData }, l = flowLayoutOf(g);
  assert.deepEqual(violationsOf(g, l), []);
  for (const node of ["c", "t"]) {
    const box = l.nodes.find((n) => n.key === node);
    const lines = l.lines.filter((x) => x.kind === "association" && (x.from === node || x.to === node)).map((x) => (x.from === node ? x.points[0] : x.points.at(-1))[0]);
    const ends = l.lines.filter((x) => x.kind === "message" && (x.from === node || x.to === node) && (x.from === "Party_1" || x.to === "Party_1"))
      .map((x) => (x.from === node ? x.points[0] : x.points.at(-1)));
    assert.ok(ends.length > 1);
    for (const [x, y] of ends) {
      assert.equal(y, box.y, node);
      for (const at of lines) assert.ok(Math.abs(x - at) >= 10, `${node}: a message ends at ${x}, a data line at ${at}`);
    }
  }
  const refs = l.refs.filter((r) => r.use.startsWith("Use_c_"));
  assert.notEqual(refs[0].y, refs[1].y);
});

test("the invariants catch a message along a data line, and a message that ends less than a track from one", () => {
  const g = { ...crowded(), ...crowdedData }, l = flowLayoutOf(g);
  const moved = (change) => { const c = structuredClone(l); change(c); return violationsOf(g, c); };
  const line = l.lines.find((x) => x.key === "Use_t_a"), [[x, y]] = line.points.slice(-1);
  const message = l.lines.find((x) => x.key === "Message_t_out");
  assert.ok(moved((c) => { const m = c.lines.find((z) => z.key === message.key); m.points[0] = [x + 4, y]; m.points[1] = [x + 4, m.points[1][1]]; })
    .includes(`${message.key} and ${line.key} end less than a track apart on t`));
  assert.ok(moved((c) => { const m = c.lines.find((z) => z.key === message.key); m.points.splice(0, 2, [x, y], [x, y - 10], [m.points[1][0], y - 10]); })
    .includes(`${message.key} and ${line.key} run along each other`));
});

test("a message passes no name of its own step's way out, at its bottom or at its top", () => {
  // Pages the pack's checks refuse for one reason only, a When on a single Leads to row (R16),
  // which the writer still draws. In Write the work, Write it has one named way out that falls to
  // the next column and sends to the one party, below; the last pass turns that flow, and its
  // bottom holds the message. In Swap the desks, Open the parcel has one named way out that climbs
  // across Read the letter's, and sends to the first of two parties, above; the last pass turns
  // that flow, and its top holds the message. A turned flow takes no side where a message ends.
  const long = "when the supplier of spare parts and tools has not answered by the end of the second week";
  const when = "when the parcel note asks for an answer by return";
  const cases = [
    ["Write the work", [
      { h1: "Work arrived", tagline: "Work comes in.", kind: "Start", lane: "Desk", leadsTo: ["Check it"] },
      { h1: "Check it", tagline: "The desk checks it.", kind: "Task", lane: "Desk", leadsTo: ["Ask the expert"] },
      { h1: "Ask the expert", tagline: "The expert is asked.", kind: "Task", lane: "Expert", question: "Is it ready?",
        leadsTo: [["Do it", long], ["Wait", "only if the expert asks for it"], ["Write it", "yes"]] },
      { h1: "Do it", tagline: "The expert does it.", kind: "Task", lane: "Expert", leadsTo: ["Work done"] },
      { h1: "Wait", tagline: "The expert waits.", kind: "Message catch", lane: "Expert", messageFrom: "Customer", leadsTo: ["Check it"] },
      { h1: "Write it", tagline: "The desk writes it.", kind: "Task", lane: "Desk", leadsTo: [["Work written", long]], messageTo: "Customer" },
      { h1: "Work done", tagline: "It is done.", kind: "End", lane: "Desk" },
      { h1: "Work written", tagline: "It is written.", kind: "End", lane: "Expert" },
    ], "write-it", "work-written"],
    ["Swap the desks", [
      { h1: "Letter arrived", tagline: "A letter is in the box.", kind: "Start", lane: "Front desk", leadsTo: ["Read the letter"] },
      { h1: "Read the letter", tagline: "The front desk reads the letter.", kind: "Task", lane: "Front desk", leadsTo: [["Answer the parcel", when]], messageTo: "Bank" },
      { h1: "File the parcel", tagline: "The front desk files the parcel.", kind: "Task", lane: "Front desk", leadsTo: ["Letter filed"], messageTo: "Customer" },
      { h1: "Letter filed", tagline: "The letter is in the file.", kind: "End", lane: "Front desk" },
      { h1: "Parcel arrived", tagline: "A parcel is at the back door.", kind: "Timer start", lane: "Back office", leadsTo: ["Open the parcel"] },
      { h1: "Open the parcel", tagline: "The back office opens the parcel.", kind: "Task", lane: "Back office", leadsTo: [["File the parcel", when]], messageTo: "Bank" },
      { h1: "Answer the parcel", tagline: "The back office answers the note in the parcel.", kind: "Task", lane: "Back office", leadsTo: ["Parcel answered"] },
      { h1: "Parcel answered", tagline: "The parcel is answered.", kind: "End", lane: "Back office" },
    ], "open-the-parcel", "file-the-parcel"],
  ];
  for (const [name, pages, from, to] of cases) {
    const files = tree((m) => { m.set(`${K}/message-catch.md`, kind("Message catch", "message-catch-event")); return written(name, pages)(m); });
    assert.ok(failures(files).every((x) => !x.includes(name.toLowerCase().replace(/ /g, "-")) || x.includes("asks no `question`")), name);
    const { graph: pageGraph } = graphOf(files);
    const g = flowGraphOf(pageGraph, pageGraph.entities.find((e) => e.type === "flow" && e.name === name).id), l = flowLayoutOf(g);
    assert.deepEqual(violationsOf(g, l), [], name);
    const flow = g.flows.find((f) => f.from.endsWith(from) && f.to.endsWith(to)), step = l.nodes.find((n) => n.key === flow.from);
    const [[, y]] = l.lines.find((x) => x.key === flow.key).points;
    assert.ok(y !== step.y && y !== step.y + step.h, `${name}: the named way out leaves by a side that holds a message`);
  }
});

test("a message to a party below passes no name of its step's turned way out, in a drawn graph", () => {
  // The re-review's graph: Write it has two references, sends to and hears from the party above,
  // sends to the party below, and has one named way out that the last pass turns down.
  const long = "when the supplier of spare parts and tools has not answered by the end of the second week";
  const g = {
    ...drawn({
      lanes: ["Desk", "Expert"],
      nodes: [["s", "start-event", "Desk", "Work arrived"], ["m", "exclusive-gateway", "Desk", null], ["a", "task", "Desk", "Check it"], ["x", "exclusive-gateway", "Expert", "Is it ready?"],
        ["b", "task", "Expert", "Do it"], ["c", "message-catch-event", "Expert", "Wait"], ["w", "task", "Desk", "Write it"], ["e", "end-event", "Desk", "Work done"], ["f", "end-event", "Expert", "Work written"]],
      flows: [["s", "m"], ["m", "a"], ["a", "x"], ["x", "b", long], ["x", "c", "only if the expert asks for it"], ["x", "w", "yes"], ["b", "e"], ["c", "m"], ["w", "f", long]],
      parties: [{ key: "Party_1", name: "Customer", id: null }, { key: "Party_2", name: "Supplier", id: null }],
      messages: [["Message_w0", "Party_1", "w", null], ["Message_w1", "w", "Party_1", null], ["Message_wd", "w", "Party_2", "down"], ["Message_c", "Party_2", "c", null], ["Message_a", "a", "Party_1", null]]
        .map(([key, from, to, name]) => ({ key, from, to, name })),
    }),
    data: [{ key: "Data_0", id: "d0", name: "Order" }, { key: "Data_1", id: "d1", name: "Invoice" }],
    uses: [{ key: "Use_w_0", node: "w", data: "Data_0", access: "writes" }, { key: "Use_w_1", node: "w", data: "Data_1", access: "both" }],
  };
  assert.deepEqual(violationsOf(g, flowLayoutOf(g)), []);
});

test("a flow with one other party draws it below the pool as before, byte for byte", () => {
  // The example's three flows each have one other party, and their files are kept beside the tests.
  for (const slug of ["build-a-change", "publish-a-release", "credit-a-charge"]) {
    const name = slug[0].toUpperCase() + slug.slice(1).replace(/-/g, " "), g = flowGraphOf(graph, idOf("flow", name)), l = flowLayoutOf(g);
    assert.equal(g.parties.length, 1, name);
    assert.ok(l.parties[0].y > l.pool.y + l.pool.h, name);
    assert.equal(flowFileOf(g, l), fs.readFileSync(new URL(`./fixtures/flows/${slug}.bpmn`, import.meta.url), "utf8"), name);
  }
});

test("the invariants catch a party on the pool and a message that ends off the edge of a party above that faces the pool", () => {
  const [, g] = flowsUnderTest().find(([name]) => name === "Cook an order"), l = flowLayoutOf(g);
  const moved = (change) => { const c = structuredClone(l); change(c); return violationsOf(g, c); };
  const first = g.parties[0].key, heard = l.lines.find((x) => x.kind === "message" && x.from === first).key;
  assert.ok(moved((c) => { c.parties.find((b) => b.key === first).y = l.pool.y + 10; }).includes(`${first} lies neither above nor below the pool`));
  assert.ok(moved((c) => { const p = c.parties.find((b) => b.key === first); c.lines.find((x) => x.key === heard).points[0][1] = p.y; })
    .includes(`${heard} starts off the border of ${first}`));
});

test("in Build a change the path back turns up two tracks left of where yes turns in, both between the two steps", () => {
  // The path back leaves Fix the findings at its right and turns up in the gap; yes comes up the
  // same gap and turns into Write the draft page on the same row. A track apart, the two stretches
  // on that row passed for one line, so a track stays free between the two turns, and the gap,
  // and with it the picture, is that one track wider.
  const g = flowGraphOf(graph, idOf("flow", "Build a change")), l = flowLayoutOf(g);
  const box = (name) => l.nodes.find((n) => n.key === g.nodes.find((s) => s.name === name).key);
  const fix = box("Fix the findings"), draft = box("Write the draft page"), row = fix.y + fix.h / 2;
  const back = l.lines.find((x) => x.back && x.from === fix.key).points, yes = l.lines.find((x) => x.key === g.flows.find((f) => f.name === "yes").key).points;
  const up = back[1][0], into = yes.at(-2)[0];
  assert.deepEqual([back[0], back[1], back[2][0]], [[fix.x + fix.w, row], [up, row], up]);
  assert.ok(back[2][1] < row);
  assert.deepEqual([yes.at(-3)[0], yes.at(-2), yes.at(-1)], [into, [into, row], [draft.x, row]]);
  assert.equal(into - up, 20);
  assert.ok(fix.x + fix.w < up && into < draft.x);
  assert.deepEqual([l.width, l.height], [1486, 844]);
});

test("a message that turns into a band over the place where a flow turns out of it downwards stands two tracks above that flow", () => {
  // Answer the customer stands over the split after Weigh the parcel, so its message to the
  // customer cannot run straight down: it turns into the band between the two rows. Out of the
  // split's top, yes climbs into the same band and runs along it to the merge before Close the
  // day. The message comes into the band from above and yes leaves it downwards at one place
  // across; a track apart, the two would be read as one line down the column. The band is a
  // track higher, and nothing else moves.
  const files = tree(written("Answer the post", [
    { h1: "Letter arrived", tagline: "A letter is in the box.", kind: "Start", lane: "Front desk", leadsTo: ["Read the letter"] },
    { h1: "Read the letter", tagline: "The front desk reads the letter.", kind: "Task", lane: "Front desk", leadsTo: ["Answer the customer"] },
    { h1: "Answer the customer", tagline: "The front desk writes back.", kind: "Task", lane: "Front desk", messageTo: "Customer", leadsTo: ["Close the day"] },
    { h1: "Close the day", tagline: "The front desk closes the day.", kind: "Task", lane: "Front desk", leadsTo: ["Day closed"] },
    { h1: "Day closed", tagline: "The day is closed.", kind: "End", lane: "Front desk" },
    { h1: "Parcel arrived", tagline: "A parcel is at the back door.", kind: "Timer start", lane: "Back office", leadsTo: ["Weigh the parcel"] },
    { h1: "Weigh the parcel", tagline: "The back office weighs the parcel.", kind: "Task", lane: "Back office", question: "Too heavy?",
      leadsTo: [["Store the parcel", "no"], ["Close the day", "yes"]] },
    { h1: "Store the parcel", tagline: "The parcel goes on the shelf.", kind: "Task", lane: "Back office", leadsTo: ["Parcel stored"] },
    { h1: "Parcel stored", tagline: "The parcel is on the shelf.", kind: "End", lane: "Back office" },
  ]));
  assert.deepEqual(failures(files), []);
  const { graph: post } = graphOf(files);
  const g = flowGraphOf(post, post.entities.find((e) => e.type === "flow" && e.name === "Answer the post").id), l = flowLayoutOf(g);
  const box = (name) => l.nodes.find((n) => n.key === g.nodes.find((s) => s.name === name).key);
  const answer = box("Answer the customer"), split = box("Too heavy?"), x = split.x + split.w / 2;
  const message = l.lines.find((m) => m.kind === "message").points, yes = l.lines.find((f) => f.key === g.flows.find((s) => s.name === "yes").key).points;
  assert.deepEqual([message[0], message[1][0]], [[x, answer.y + answer.h], x]);
  assert.deepEqual([yes[0], yes[1][0]], [[x, split.y], x]);
  assert.equal(yes[1][1] - message[1][1], 20);
  assert.ok(answer.y + answer.h < message[1][1] && yes[1][1] < split.y);
  assert.deepEqual(violationsOf(g, l), []);
  assert.deepEqual([l.width, l.height], [943, 438]);
});

test("a flow in which no two lines would pass for one is drawn as before, byte for byte", () => {
  // The restaurant's Seat a party and the example's Credit a charge hold no two turns that a free
  // track parts, so each is the file the layout wrote before it left any track free.
  const [, seat] = flowsUnderTest().find(([name]) => name === "Seat a party");
  for (const [slug, g] of [["seat-a-party", seat], ["credit-a-charge", flowGraphOf(graph, idOf("flow", "Credit a charge"))]])
    assert.equal(flowFileOf(g, flowLayoutOf(g)), fs.readFileSync(new URL(`./fixtures/flows/${slug}.bpmn`, import.meta.url), "utf8"), slug);
});

test("a room below the pool that needs a free track only until the gaps have theirs keeps no track unused", () => {
  // The party's messages come up to c and d in the order they leave the pool, each right of the
  // one before and its name, so where a message's last stretch stands is no column's place. Before
  // any gap is wider, the last stretch of what d sends stands under where d hears, a track apart
  // in the room below the pool. The free track in the first gap then moves d, and the two no
  // longer meet: the room is made again without the track, as high as its lines and the tallest
  // name beside the party need.
  const g = drawn({
    lanes: ["Desk", "Post"],
    nodes: [["a", "task", "Desk"], ["c", "message-catch-event", "Post", "Heard it"], ["b", "task", "Desk"], ["d", "task", "Post"]],
    flows: [["c", "a"], ["b", "d"]],
    parties: partiesOf(1),
    messages: [{ key: "Message_c_in", from: "Party_1", to: "c", name: "from Party_1" }, { key: "Message_c_out", from: "c", to: "Party_1", name: "to Party_1" },
      { key: "Message_d_out", from: "d", to: "Party_1", name: "a long message name about the order" },
      { key: "Message_d_in1", from: "Party_1", to: "d", name: null }, { key: "Message_d_in2", from: "Party_1", to: "d", name: null }],
  });
  const l = flowLayoutOf(g);
  assert.deepEqual(violationsOf(g, l), []);
  // Below the pool: a track for each of the five messages, then the tallest name between its gaps.
  assert.equal(l.parties[0].y - (l.pool.y + l.pool.h), 5 * 10 + 2 * 6 + 60);
  assert.deepEqual([l.width, l.height], [477, 440]);
});

test("a room above the pool that needs a free track only once the gaps have theirs holds it, and no line runs on the pool's edge", () => {
  // The first party stands above the pool, and b's and a's messages go up to it side by side.
  // Once the first gap is a track wider, the last stretch of a's first message stands over where
  // its second comes up the gap, a track apart in the room below the party. The room is made
  // again a track higher; made for the tracks found first, its lowest line would run along the
  // pool's upper edge.
  const g = {
    ...drawn({
      lanes: ["Desk", "Post", "Store"],
      nodes: [["x", "exclusive-gateway", "Post", "Ready?"], ["a", "task", "Store"], ["b", "task", "Desk"], ["c", "task", "Desk"], ["m", "exclusive-gateway", "Store", null]],
      flows: [["x", "a", "yes"], ["x", "c", "later"], ["b", "m"]],
      parties: partiesOf(2),
      messages: [{ key: "Message_a_1", from: "a", to: "Party_1", name: null }, { key: "Message_a_2", from: "a", to: "Party_1", name: "a long message name about the order a" },
        { key: "Message_b_1", from: "b", to: "Party_1", name: "to Party_1" }, { key: "Message_b_2", from: "b", to: "Party_1", name: "a long message name about the order b" }],
    }),
    data: [{ key: "Data_a", id: "a", name: "Order" }], uses: [{ key: "Use_b_a", node: "b", data: "Data_a", access: "writes" }],
  };
  const l = flowLayoutOf(g);
  assert.deepEqual(violationsOf(g, l), []);
  const runs = l.lines.filter((x) => x.kind === "message").flatMap((x) => x.points.slice(1).flatMap((q, i) => (q[1] === x.points[i][1] && q[1] <= l.pool.y ? [q[1]] : [])));
  assert.deepEqual([...new Set(runs)].sort((p, q) => p - q).map((y) => l.pool.y - y), [50, 30, 10]);
  assert.deepEqual([l.width, l.height], [636, 882]);
});

test("messages that share their way into one step are no two lines that pass for one, and keep no track free", () => {
  // Fourteen messages meet the bottom of Take the order, more than fit there side by side, so
  // some share a place and their way from it down to where they part. There one goes on along the
  // other's stretch and no end of one faces an end of the other: the room below the pool holds a
  // track for each message and none more, and the picture is the size it was.
  const g = told(Array.from({ length: 14 }, (_, i) => (i % 3
    ? { key: `Message_${i}`, from: "a", to: "Party_1", name: `message number ${i} with a long name` }
    : { key: `Message_${i}`, from: "Party_1", to: "a", name: `message number ${i} with a long name` })), 1);
  const l = flowLayoutOf(g);
  assert.deepEqual(violationsOf(g, l), []);
  assert.deepEqual([l.width, l.height], [1448, 424]);
});

test("the invariants catch two stretches on one straight line whose facing ends stand less than two tracks apart", () => {
  // Build a change with the path back's turn moved a track towards where yes turns in.
  const g = flowGraphOf(graph, idOf("flow", "Build a change")), l = structuredClone(flowLayoutOf(g));
  const back = l.lines.find((x) => x.back), yes = l.lines.find((x) => x.key === g.flows.find((f) => f.name === "yes").key);
  back.points[1][0] = back.points[2][0] = yes.points.at(-2)[0] - 10;
  assert.ok(violationsOf(g, l).includes(`${yes.key} and ${back.key} have stretches on one straight line less than two tracks apart`));
});
