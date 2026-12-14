// verify/flow.test.mjs
// The flow pack through its real schemas, held to the restaurant of flow-fixture.mjs, which says
// how that instance is built.
import test from "node:test";
import assert from "node:assert/strict";
import { tree, edit, F, K, step, kind, flow, steps, nothingYet, failures, only } from "./flow-fixture.mjs";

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

test("a flow whose steps name no start fails once on the flow, and no step is reported unreached", () => {
  const f = failures(tree(edit(step("run-an-evening", "doors-opened"), "kind: Start", "kind: Task")));
  assert.equal(only(f, "run-an-evening.md", "no start").length, 1, f.join("\n"));
  assert.equal(f.length, 1);
});

test("a flow whose steps name no end fails once on the flow", () => {
  const f = failures(tree(edit(step("run-an-evening", "doors-closed"), "kind: End", "kind: Task")));
  assert.equal(only(f, "run-an-evening.md", "no end").length, 1, f.join("\n"));
  assert.equal(f.length, 1);
});

test("a step no path reaches from a start fails, naming the step", () => {
  const f = failures(tree(edit(step("seat-a-party", "check-the-booking"), "| Offer a free table | no |\n", "")));
  assert.equal(only(f, "offer-a-free-table.md", "is reached from no start").length, 1, f.join("\n"));
});

test("two steps that lead only to each other each reach no end, once, and the join they left has one step leading in", () => {
  const f = failures(tree((m) => {
    edit(step("seat-a-party", "hand-out-the-menus"), "| Party seated |", "| Offer a free table |")(m);
    edit(step("seat-a-party", "offer-a-free-table"), "| Show the party to the table |", "| Hand out the menus |")(m);
    return m;
  }));
  assert.equal(only(f, "reaches no end").length, 2, f.join("\n"));
  assert.equal(only(f, "party-seated.md", "`join`").length, 1);
  assert.equal(f.length, 3);
});

test("a kind that names nothing is R4's alone, and the flow's path waits on it", () => {
  const f = failures(tree(edit(step("cook-an-order", "cook-the-dishes"), "kind: Task", "kind: Tusk")));
  assert.equal(f.length, 1, f.join("\n"));
  assert.ok(f[0].includes("(R4)"));
});

test("a flow with no steps is asked for no start and no end", () => {
  assert.equal(only(failures(tree()), "supplier").length, 0);
});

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

test("with a question, two rows that lead to one step fail once, naming it", () => {
  const f = failures(tree(edit(CHECK, "| Offer a free table | no |", "| Offer a free table | no |\n| Offer a free table | full |")));
  assert.equal(only(f, "check-the-booking.md", '"Offer a free table" in two rows').length, 1, f.join("\n"));
  assert.equal(f.length, 1);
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

test("calls on a step that is no call fails, and a call without calls fails", () => {
  const a = failures(tree(edit(step("cook-an-order", "cook-the-dishes"), "lane: Cook", "lane: Cook\ncalls: Seat a party")));
  assert.equal(only(a, "cook-the-dishes.md", "`calls`", "stands only on").length, 1, a.join("\n"));
  const b = failures(tree(edit(step("run-an-evening", "seating"), "calls: Seat a party\n", "")));
  assert.equal(only(b, "seating.md", "call-activity", "carries none of").length, 1, b.join("\n"));
});

test("outcome on a step that is no end fails, and on an end or a message end it passes", () => {
  const a = failures(tree(edit(step("cook-an-order", "cook-the-dishes"), "lane: Cook", "lane: Cook\noutcome: success")));
  assert.equal(only(a, "cook-the-dishes.md", "`outcome`", "stands only on").length, 1, a.join("\n"));
  const b = failures(tree(edit(step("run-an-evening", "doors-closed"), "kind: End", "kind: End\noutcome: success")));
  assert.equal(only(b, "`outcome`").length, 0, b.join("\n"));
  const c = failures(tree(edit(step("cook-an-order", "dishes-served"), "kind: Message end", "kind: Message end\noutcome: success")));
  assert.equal(only(c, "`outcome`").length, 0, c.join("\n"));
});

test("outcome takes success and nothing else", () => {
  for (const v of ["yes", "Success"]) {
    const f = failures(tree(edit(step("run-an-evening", "doors-closed"), "kind: End", `kind: End\noutcome: ${v}`)));
    assert.equal(only(f, "doors-closed.md", "`outcome`").length, 1, f.join("\n"));
  }
});

test("a flow with one end, unmarked, needs no mark", () => {
  assert.equal(only(failures(tree()), "`outcome`").length, 0);
});

test("a flow with several ends, none marked, needs no mark", () => {
  const second = (m) => { for (const [path, text] of steps("run-an-evening", [{ h1: "Doors shut", tagline: "The restaurant is shut early.", kind: "End" }])) m.set(path, text); return m; };
  const f = failures(tree(second, edit(step("run-an-evening", "seating"), "| Doors closed | |", "| Doors closed | |\n| Doors shut | |")));
  assert.equal(only(f, "`outcome`").length, 0, f.join("\n"));
});

test("outcome on an end whose kind is a terminate end passes", () => {
  const f = failures(tree(
    (m) => m.set(`${K}/terminate.md`, kind("Terminate", "terminate-end-event")),
    edit(step("run-an-evening", "doors-closed"), "kind: End", "kind: Terminate\noutcome: success")));
  assert.equal(only(f, "`outcome`").length, 0, f.join("\n"));
});

// R8's change, owed separately, refuses a list; until then the checks let it pass and the draw
// reads no mark from it.
// An enum holds one of its values (R8): a field written as a list would say the page carries
// the mark while the reading, which takes one value, draws nothing, so the list fails here
// rather than passing in silence. `join` shows the rule is R8's and not the flow pack's.
test("an outcome or a join written as a list fails, since an enum holds one value", () => {
  for (const [field, value] of [["outcome", "success"], ["join", "parallel"]]) {
    for (const written of [`${field}:\n  - ${value}`, `${field}: [${value}]`]) {
      const f = failures(tree(edit(step("run-an-evening", "doors-closed"), "kind: End", `kind: End\n${written}`)));
      assert.equal(only(f, "doors-closed.md", `\`${field}\``, "carries a list", "(R8)").length, 1, `${written}\n${f.join("\n")}`);
    }
  }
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

test("a message whose step is misspelled is R4's alone", () => {
  const f = failures(tree(edit(TELL, ROW, "| step | Order anounced | Cook an order |")));
  assert.equal(f.length, 1, f.join("\n"));
  assert.ok(f[0].includes("(R4)"), f[0]);
});

test("a data object no step of its flow reads or writes fails once", () => {
  const f = failures(tree(edit(step("seat-a-party", "check-the-booking"), "\n## Data\n\n| Data object | Access |\n| --- | --- |\n| Booking list | reads |\n", "")));
  assert.equal(only(f, "booking-list.md", "is named by at least 1", "name it from one or remove it").length, 1, f.join("\n"));
  assert.equal(f.length, 1);
});

test("a data object of one flow is not counted for a step of another that names its like", () => {
  const f = failures(tree((m) => m.set(`${F}/cook-an-order/flow-data-objects/seated-party.md`, m.get(`${F}/seat-a-party/flow-data-objects/seated-party.md`))));
  assert.equal(only(f, "cook-an-order/flow-data-objects/seated-party.md", "is named by at least 1").length, 1, f.join("\n"));
});

test("a data object in a flow with no steps is held to nothing", () => {
  const f = failures(tree((m) => m.set(`${F}/supplier/flow-data-objects/price-list.md`, m.get(`${F}/seat-a-party/flow-data-objects/seated-party.md`).replace("# Seated party", "# Price list"))));
  assert.deepEqual(f, []);
});

// A flow's schema lists neither its steps nor its data objects, so a flow's folder need hold
// neither folder (R6): Git keeps a folder only with a file in it, and asking for one asked for a
// page that need not exist. Cook an order names no data object; its folder held only a README.
test("a flow with no data objects passes", () => {
  assert.deepEqual(failures(tree((m) => { m.delete(`${F}/cook-an-order/flow-data-objects/README.md`); return m; })), []);
});

test("a flow with no steps yet passes", () => {
  const f = failures(tree((m) => {
    m.delete(`${F}/supplier/steps/README.md`);
    m.delete(`${F}/supplier/flow-data-objects/README.md`);
    return m;
  }));
  assert.deepEqual(f, []);
});

test("an owned folder that is there is read as before", () => {
  const f = failures(tree((m) => {
    m.delete(`${F}/cook-an-order/flow-data-objects/README.md`);
    return edit(step("cook-an-order", "cook-the-dishes"), "kind: Task", "kind: Tusk")(m);
  }));
  assert.equal(f.length, 1, f.join("\n"));
  assert.ok(f[0].includes("cook-the-dishes.md") && f[0].includes("(R4)"), f[0]);
});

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

test("a data object nobody names is told so in its own words, not as vocabulary", () => {
  const f = failures(tree(edit(step("seat-a-party", "check-the-booking"), "\n## Data\n\n| Data object | Access |\n| --- | --- |\n| Booking list | reads |\n", "")));
  assert.equal(only(f, "booking-list.md", "0 step pages of its flow name it").length, 1, f.join("\n"));
  assert.equal(only(f, "vocabulary").length, 0);
});

test("a flow with no steps that realizes a phase is held to neither its seats nor its deliverables", () => {
  const f = failures(tree((m) => {
    m.set(`${F}/seat-a-large-party/seat-a-large-party.md`, flow({
      h1: "Seat a large party", tagline: "A party too large for one table arrives; nobody has written its inside.", realizes: [["phase", "Seating", "Service"]],
    }));
    m.set(...nothingYet(`${F}/seat-a-large-party/steps/README.md`));
    m.set(...nothingYet(`${F}/seat-a-large-party/flow-data-objects/README.md`));
    return m;
  }));
  assert.deepEqual(f, []);
});

const DISHES = step("cook-an-order", "dishes-served"), OFF = "| Type | Entity | Flow |", SENDS = "\n## Sends\n\n| Type | Entity | Owner | Message |\n| --- | --- | --- | --- |\n| flow | Supplier | | |\n";

test("a message end whose Sends table is off the schema's header is the column check's alone", () => {
  const f = failures(tree((m) => m.set(DISHES, `${m.get(DISHES).replace("message-to: Guest\n", "")}${SENDS.replace("| Type | Entity | Owner |", OFF)}`)));
  assert.equal(f.length, 1, f.join("\n"));
  assert.ok(f[0].includes("Type|Entity|Flow"), f[0]);
});

test("a Sends table off the schema's header is the column check's alone, and the step it meant to reach waits on it", () => {
  const f = failures(tree(edit(TELL, "| Type | Entity | Owner |", OFF)));
  assert.equal(f.length, 1, f.join("\n"));
  assert.ok(f[0].includes("Type|Entity|Flow"), f[0]);
});

test("a Data table off the schema's header is the column check's alone, and the flow's data objects wait on it", () => {
  const f = failures(tree(edit(step("seat-a-party", "check-the-booking"), "| Data object | Access |", "| Object | Access |")));
  assert.equal(f.length, 1, f.join("\n"));
  assert.ok(f[0].includes("Object|Access"), f[0]);
});

test("a misspelled data object is R4's alone, and the flow's data objects wait on it", () => {
  const f = failures(tree(edit(step("seat-a-party", "check-the-booking"), "| Booking list | reads |", "| Booking lst | reads |")));
  assert.equal(f.length, 1, f.join("\n"));
  assert.ok(f[0].includes("(R4)"), f[0]);
});

const WASH = ["Service ended", "Clear the tables", "Wash the dishes", "Dry the dishes", "Put them away", "Kitchen clean"];
const washUp = (m) => {
  m.set(`${F}/wash-up/wash-up.md`, flow({ h1: "Wash up", tagline: "The last guest leaves, and the flow ends when the kitchen is clean." }));
  m.set(...nothingYet(`${F}/wash-up/flow-data-objects/README.md`));
  for (const [path, text] of steps("wash-up", WASH.map((h1, i) => ({
    h1, tagline: `${h1}.`, kind: i === 0 ? "Start" : i === WASH.length - 1 ? "End" : "Task", lane: i === 0 || i === WASH.length - 1 ? "" : "Dishwasher",
    leadsTo: i < WASH.length - 1 ? [WASH[i + 1]] : [],
  })))) m.set(path, text);
  return m;
};

test("a step that lost its Leads to reaches no end alone, and only the step after it is reached from no start", () => {
  assert.deepEqual(failures(tree(washUp)), []);
  const f = failures(tree((m) => edit(step("wash-up", "wash-the-dishes"), "\n## Leads to\n\n| Step | When |\n| --- | --- |\n| Dry the dishes | |\n", "\n")(washUp(m))));
  assert.equal(only(f, "wash-the-dishes.md", "reaches no end").length, 1, f.join("\n"));
  assert.equal(only(f, "dry-the-dishes.md", "is reached from no start").length, 1, f.join("\n"));
  assert.equal(f.length, 2);
});

test("a step with answers and neither a question nor a split fails once", () => {
  const f = failures(tree(edit(CHECK, "question: Booking found?\n", "")));
  assert.equal(only(f, "check-the-booking.md", "neither").length, 1, f.join("\n"));
  assert.equal(f.length, 1);
});

test("two rows naming one start fail once as a start, and once as two rows under a split", () => {
  const f = failures(tree((m) => {
    edit(step("cook-an-order", "cook-the-dishes"), "lane: Cook", "lane: Cook\nsplit: parallel")(m);
    edit(step("cook-an-order", "cook-the-dishes"), "| Dishes served | |", "| Dishes served | |\n| Order announced | |\n| Order announced | |")(m);
    return m;
  }));
  assert.equal(only(f, "cook-the-dishes.md", "Order announced", "nothing leads to a start").length, 1, f.join("\n"));
  assert.equal(only(f, "cook-the-dishes.md", '"Order announced" in two rows; with `split`').length, 1, f.join("\n"));
  assert.equal(f.length, 2);
});

test("a seat named twice in executed-by that is no step's lane fails once", () => {
  const f = failures(tree(edit(SEATING, "executed-by:\n  - Host", "executed-by:\n  - Host\n  - Cook\n  - Cook")));
  assert.equal(only(f, "seat-a-party.md", "Cook", "executed-by").length, 1, f.join("\n"));
  assert.equal(f.length, 1);
});

test("a step that leads to itself does not count toward its own join", () => {
  const f = failures(tree((m) => {
    edit(step("cook-an-order", "cook-the-dishes"), "lane: Cook", "lane: Cook\njoin: parallel\nquestion: Done?")(m);
    edit(step("cook-an-order", "cook-the-dishes"), "| Dishes served | |", "| Dishes served | yes |\n| Cook the dishes | no |")(m);
    return m;
  }));
  assert.equal(only(f, "cook-the-dishes.md", "`join`", "1 step leads to it").length, 1, f.join("\n"));
  assert.equal(f.length, 1);
});

test("a join that nothing leads to says so in the plural", () => {
  const f = failures(tree(edit(step("run-an-evening", "doors-opened"), "kind: Start", "kind: Start\njoin: parallel")));
  assert.equal(only(f, "doors-opened.md", "0 steps lead to it").length, 1, f.join("\n"));
  assert.equal(f.length, 1);
});

test("two rows naming one step are reported as rows that name one step", () => {
  const f = failures(tree(edit(step("cook-an-order", "cook-the-dishes"), "| Dishes served | |", "| Dishes served | |\n| Dishes served | |")));
  assert.equal(only(f, "cook-the-dishes.md", '"## Leads to" holds 2 rows that name one step and says neither').length, 1, f.join("\n"));
  assert.equal(f.length, 1);
});

test("Sends on a step that may not send fails once", () => {
  const f = failures(tree((m) => m.set(step("run-an-evening", "doors-opened"), `${m.get(step("run-an-evening", "doors-opened"))}${SENDS}`)));
  assert.equal(only(f, "doors-opened.md", '"## Sends"', "stands only on").length, 1, f.join("\n"));
  assert.equal(f.length, 1);
});

// What a file made from a flow is linted for, held on the pages: one plain start, a split only
// where the path leads to more than one step, each step in one row under a split, and a message
// named only where one is sent or received.
const walkIn = (k, field = "") => (m) => m.set(step("seat-a-party", "walk-in"), [
  "---", "source: Local", `kind: ${k}`, ...(field ? [field] : []), "---", "", "# Walk in", "", "> A party walks in with no booking.", "",
  "## Leads to", "", "| Step | When |", "| --- | --- |", "| Offer a free table | |", "",
].join("\n"));

test("a flow with two plain starts fails once, naming both", () => {
  const f = failures(tree(walkIn("Start")));
  assert.equal(only(f, "seat-a-party.md", "2 of start-event", '"Party arrived", "Walk in"', "one at most").length, 1, f.join("\n"));
  assert.equal(f.length, 1);
});

test("a start by a message beside a plain start passes", () => {
  assert.deepEqual(failures(tree(walkIn("Message start", "message-from: Guest"))), []);
});

test("a question or a split on a step that leads to one step fails once", () => {
  const OFFER = step("seat-a-party", "offer-a-free-table");
  const asked = failures(tree((m) => edit(OFFER, "| Show the party to the table | |", "| Show the party to the table | yes |")(edit(OFFER, "lane: Host", "lane: Host\nquestion: Table free?")(m))));
  assert.equal(only(asked, "offer-a-free-table.md", "carries `question`", "leads to one step").length, 1, asked.join("\n"));
  assert.equal(asked.length, 1);
  const split = failures(tree(edit(OFFER, "lane: Host", "lane: Host\nsplit: parallel")));
  assert.equal(only(split, "offer-a-free-table.md", "carries `split`", "leads to one step").length, 1, split.join("\n"));
  assert.equal(split.length, 1);
  // Two rows to one step under a split lead to one step, and that is the finding.
  const twice = failures(tree(edit(SHOW, "| Hand out the menus | |\n", "| Tell the kitchen | |\n")));
  assert.equal(only(twice, "show-the-party-to-the-table.md", "carries `split`", "leads to one step").length, 1, twice.join("\n"));
});

test("a split that names one step in two rows fails once", () => {
  const f = failures(tree(edit(SHOW, "| Tell the kitchen | |", "| Tell the kitchen | |\n| Tell the kitchen | |")));
  assert.equal(only(f, "show-the-party-to-the-table.md", '"Tell the kitchen" in two rows; with `split`').length, 1, f.join("\n"));
  assert.equal(f.length, 1);
});

test("a message named on a step that sends and receives nothing fails once", () => {
  const f = failures(tree(edit(step("seat-a-party", "hand-out-the-menus"), "lane: Host", "lane: Host\nmessage: Menus")));
  assert.equal(only(f, "hand-out-the-menus.md", "carries `message`", "`message-to`, `message-from`, \"## Sends\"").length, 1, f.join("\n"));
  assert.equal(f.length, 1);
});

test("a message named beside message-to, message-from or a Sends row passes, and a Message on a row too", () => {
  const f = failures(tree((m) => {
    edit(DISHES, "message-to: Guest", "message-to: Guest\nmessage: Dishes")(m);
    edit(TELL, "lane: Table tablet", "lane: Table tablet\nmessage: Table seated")(m);
    edit(TELL, `${ROW} |`, `${ROW} Party at table 4 |`)(m);
    return walkIn("Message start", "message-from: Guest\nmessage: Walk-in request")(m);
  }));
  assert.deepEqual(f, []);
});

test("a message beside a Sends table off the schema's header is the column check's alone", () => {
  const f = failures(tree((m) => edit(TELL, "lane: Table tablet", "lane: Table tablet\nmessage: Table seated")(edit(TELL, "| Type | Entity | Owner |", OFF)(m))));
  assert.equal(f.length, 1, f.join("\n"));
  assert.ok(f[0].includes("Type|Entity|Flow"), f[0]);
});
