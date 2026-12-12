// verify/flow.test.mjs
// The flow pack through its real schemas: packs/flow/ is read from disk, so the test fails if the
// schemas and the checks part. The core types a flow, a step and a data object name are bare, as
// landscape.test.mjs has them, but for a process and a phase: a phase is slim and written here,
// since a flow that realizes one is held against its seats and its deliverables.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { checkInstance } from "../lib/checks.mjs";

const pack = (n) => fs.readFileSync(new URL(`../packs/flow/${n}-schema.md`, import.meta.url), "utf8");
const head = (type, location) => [`# ${type[0].toUpperCase()}${type.slice(1)} Schema`, "", `> A ${type}.`, "", "## File Location", "", `\`${location}\``, ""];
const bare = (type, location) => [...head(type, location), "## Frontmatter", "", "No YAML frontmatter.", "",
  "## Sections", "", "| Section | Required | Description |", "| --- | --- | --- |", ""].join("\n");
const fields = (rows) => ["| Field | Required | Type | Description |", "| --- | --- | --- | --- |", ...rows.map((r) => `| ${r.join(" | ")} |`)];
const phaseSchema = [
  "# Phase Schema", "", "> A phase.", "", "**Owner:** process", "", "## File Location", "", "`model/processes/<process>/phases/*.md`", "",
  "## Frontmatter", "", ...fields([
    ["`owner`", "Yes", "ref → seat", "The seat accountable for the phase"],
    ["`escalation-authority`", "Yes", "ref → seat", "The seat that decides when the gate cannot be met"],
    ["`executed-by`", "Yes", "array of ref → seat", "The seats that do the work"],
    ["`supported-by`", "No", "array of ref → seat", "The seats consulted"],
    ["`gate-approvers`", "Yes", "array of ref → seat", "The seats that approve passage out of the phase"],
  ]), "",
  "## Sections", "", "| Section | Required | Description |", "| --- | --- | --- |",
  "| `## What it produces` | Yes | Table. What leaves the phase; its columns are declared below. |", "",
  "`## What it produces` is a table with these columns:", "",
  "| Column | Required | Type | Description |", "| --- | --- | --- | --- |",
  "| `Deliverable` | Yes | string | What leaves the phase |", "| `Description` | Yes | string | What it is |", "",
].join("\n");
const PACKS = [{ name: "flow", dir: "meta/flow" }];
const F = "model/flows";
const K = "model/step-kinds";
const step = (flowDir, slug) => `${F}/${flowDir}/steps/${slug}.md`;
const list = (field, names) => `${field}:\n${names.map((n) => `  - ${n}`).join("\n")}`;
const page = (h1, tagline) => `# ${h1}\n\n> ${tagline}\n`;
// A blank cell is one space, as a hand-written table has it, so an edit can find `| |`.
const row = (cells) => `|${cells.map((c) => (c ? ` ${c} ` : " ")).join("|")}|`;
const table = (cols, rows) => `${row(cols)}\n${row(cols.map(() => "---"))}\n${rows.map(row).join("\n")}\n`;
const section = (name, cols, rows) => (rows.length ? ["", `## ${name}`, "", table(cols, rows).trimEnd()] : []);
const kind = (h1, element) => ["---", "source: Local", `element: ${element}`, "---", "", `# ${h1}`, "", `> A kind of step.`, "",
  "## What it means", "", "What a step of this kind is, and which steps are not of it.", ""].join("\n");
const flow = ({ h1, tagline, features = [], realizes = [] }) => [
  "---", "source: Local", ...(features.length ? [list("features", features)] : []), "---", "", `# ${h1}`, "", `> ${tagline}`,
  ...section("Realizes", ["Type", "Entity", "Owner"], realizes), "",
].join("\n");
const stepPage = ({ h1, tagline, kind: k, lane, calls, question, split, join, messageTo, messageFrom, leadsTo = [], data = [], sends = [] }) => [
  "---", "source: Local", `kind: ${k}`,
  ...(lane ? [`lane: ${lane}`] : []), ...(calls ? [`calls: ${calls}`] : []), ...(question ? [`question: ${question}`] : []),
  ...(split ? [`split: ${split}`] : []), ...(join ? [`join: ${join}`] : []),
  ...(messageTo ? [`message-to: ${messageTo}`] : []), ...(messageFrom ? [`message-from: ${messageFrom}`] : []),
  "---", "", `# ${h1}`, "", `> ${tagline}`,
  ...section("Leads to", ["Step", "When"], leadsTo.map((r) => (Array.isArray(r) ? r : [r, ""]))),
  ...section("Data", ["Data object", "Access"], data),
  ...section("Sends", ["Type", "Entity", "Owner"], sends), "",
].join("\n");
const dataObject = ({ h1, tagline, realizes }) => ["---", "source: Local", ...(realizes ? [`realizes: ${realizes}`] : []), "---", "", page(h1, tagline)].join("\n");
const slug = (h1) => h1.toLowerCase().replace(/ /g, "-");
const steps = (dir, pages) => pages.map((p) => [step(dir, slug(p.h1)), stepPage(p)]);
const nothingYet = (path) => [path, `# ${path.split("/").slice(-2, -1)[0]}\n\n> Nothing yet.\n`];

const tree = (change = (m) => m) => change(new Map([
  ["meta/flow/flow-schema.md", pack("flow")],
  ["meta/flow/step-schema.md", pack("step")],
  ["meta/flow/flow-data-object-schema.md", pack("flow-data-object")],
  ["meta/flow/step-kind-schema.md", pack("step-kind")],
  ["meta/core/source-schema.md", bare("source", "model/sources/*.md")],
  ["meta/core/seat-schema.md", bare("seat", "model/seats/*.md")],
  ["meta/core/feature-schema.md", bare("feature", "model/features/*.md")],
  ["meta/core/concept-schema.md", bare("concept", "model/concepts/*.md")],
  ["meta/core/process-schema.md", bare("process", "model/processes/<process>/<process>.md")],
  ["meta/core/phase-schema.md", phaseSchema],
  ["model/sources/local.md", page("Local", "Here.")],
  ["model/seats/host.md", page("Host", "Seats the guests.")],
  ["model/seats/cook.md", page("Cook", "Cooks what is ordered.")],
  ["model/seats/dishwasher.md", page("Dishwasher", "Washes up.")],
  ["model/features/table-booking.md", page("Table booking", "A guest books a table for a time.")],
  ["model/concepts/booking.md", page("Booking", "A table held for a guest at a time.")],
  ["model/processes/service/service.md", page("Service", "An evening of guests, from the doors opening to their closing.")],
  ["model/processes/service/phases/seating.md", [
    "---", "owner: Host", "escalation-authority: Host", list("executed-by", ["Host"]), list("supported-by", ["Cook"]), list("gate-approvers", ["Host"]), "---", "",
    "# Seating", "", "> Every party that arrives sits at a table.", "", "## What it produces", "",
    table(["Deliverable", "Description"], [["Seated party", "A party at its table, which the kitchen knows of"]]),
  ].join("\n")],
  nothingYet("model/processes/service/tracks/README.md"),
  [`${K}/task.md`, kind("Task", "task")],
  [`${K}/call.md`, kind("Call", "call-activity")],
  [`${K}/start.md`, kind("Start", "start-event")],
  [`${K}/message-start.md`, kind("Message start", "message-start-event")],
  [`${K}/message-throw.md`, kind("Message throw", "message-throw-event")],
  [`${K}/end.md`, kind("End", "end-event")],
  [`${K}/message-end.md`, kind("Message end", "message-end-event")],
  [`${F}/seat-a-party/seat-a-party.md`, flow({
    h1: "Seat a party", tagline: "A party arrives at the door, and the flow ends when it sits at a table the kitchen knows of.",
    features: ["Table booking"], realizes: [["phase", "Seating", "Service"]],
  })],
  [`${F}/seat-a-party/flow-data-objects/booking-list.md`, dataObject({ h1: "Booking list", tagline: "The evening's bookings, by time and name.", realizes: "Booking" })],
  [`${F}/seat-a-party/flow-data-objects/seated-party.md`, dataObject({ h1: "Seated party", tagline: "A party at its table, with the time it sat down." })],
  ...steps("seat-a-party", [
    { h1: "Party arrived", tagline: "A party stands at the door.", kind: "Start", leadsTo: ["Check the booking"] },
    { h1: "Check the booking", tagline: "The host looks the party up in the evening's bookings.", kind: "Task", lane: "Host", question: "Booking found?",
      leadsTo: [["Show the party to the table", "yes"], ["Offer a free table", "no"]], data: [["Booking list", "reads"]] },
    { h1: "Offer a free table", tagline: "The host offers a party with no booking a table that is free.", kind: "Task", lane: "Host", leadsTo: ["Show the party to the table"] },
    { h1: "Show the party to the table", tagline: "The host takes the party to its table.", kind: "Task", lane: "Host", split: "parallel",
      leadsTo: ["Hand out the menus", "Tell the kitchen"], data: [["Seated party", "writes"]] },
    { h1: "Hand out the menus", tagline: "Each guest at the table gets a menu.", kind: "Task", lane: "Host", leadsTo: ["Party seated"] },
    { h1: "Tell the kitchen", tagline: "The table tablet tells the kitchen a party has sat down.", kind: "Message throw", lane: "Table tablet",
      leadsTo: ["Party seated"], sends: [["step", "Order announced", "Cook an order"]] },
    { h1: "Party seated", tagline: "The party sits with its menus, and the kitchen knows.", kind: "End", join: "parallel" },
  ]),
  [`${F}/cook-an-order/cook-an-order.md`, flow({ h1: "Cook an order", tagline: "An order reaches the kitchen, and the flow ends when its dishes are served." })],
  nothingYet(`${F}/cook-an-order/flow-data-objects/README.md`),
  ...steps("cook-an-order", [
    { h1: "Order announced", tagline: "The kitchen hears of an order.", kind: "Message start", leadsTo: ["Cook the dishes"] },
    { h1: "Cook the dishes", tagline: "The cook cooks what was ordered.", kind: "Task", lane: "Cook", leadsTo: ["Dishes served"] },
    { h1: "Dishes served", tagline: "The dishes reach the guest.", kind: "Message end", messageTo: "Guest" },
  ]),
  [`${F}/run-an-evening/run-an-evening.md`, flow({
    h1: "Run an evening", tagline: "The doors open, and the flow ends when they close.", realizes: [["process", "Service", ""]],
  })],
  nothingYet(`${F}/run-an-evening/flow-data-objects/README.md`),
  ...steps("run-an-evening", [
    { h1: "Doors opened", tagline: "The restaurant is open for the evening.", kind: "Start", leadsTo: ["Seating"] },
    { h1: "Seating", tagline: "Every party that arrives is seated.", kind: "Call", calls: "Seat a party", leadsTo: ["Doors closed"] },
    { h1: "Doors closed", tagline: "The restaurant is closed for the evening.", kind: "End" },
  ]),
  [`${F}/supplier/supplier.md`, flow({ h1: "Supplier", tagline: "Whoever delivers what the kitchen orders; nobody has written its inside." })],
  nothingYet(`${F}/supplier/steps/README.md`),
  nothingYet(`${F}/supplier/flow-data-objects/README.md`),
]));
const failures = (files) => checkInstance(files, { core: "meta/core", model: "model", packs: PACKS }).failures;
const edit = (path, from, to) => (m) => m.set(path, m.get(path).replace(from, to));
const only = (f, ...words) => f.filter((x) => words.every((w) => x.includes(w)));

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

const DISHES = step("cook-an-order", "dishes-served"), OFF = "| Type | Entity | Flow |", SENDS = "\n## Sends\n\n| Type | Entity | Owner |\n| --- | --- | --- |\n| flow | Supplier | |\n";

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

test("two rows naming one start fail once", () => {
  const f = failures(tree((m) => {
    edit(step("cook-an-order", "cook-the-dishes"), "lane: Cook", "lane: Cook\nsplit: parallel")(m);
    edit(step("cook-an-order", "cook-the-dishes"), "| Dishes served | |", "| Dishes served | |\n| Order announced | |\n| Order announced | |")(m);
    return m;
  }));
  assert.equal(only(f, "cook-the-dishes.md", "Order announced", "nothing leads to a start").length, 1, f.join("\n"));
  assert.equal(f.length, 1);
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
